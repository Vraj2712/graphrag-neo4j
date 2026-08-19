"""
ask.py
------
Command-line GraphRAG query tool. Given a question, this:
  1. Runs vector similarity search to find the most relevant chunk(s)
  2. For each matched chunk, traverses the graph to pull in the entities
     mentioned in it AND those entities' relationships to other entities
     (this graph-traversal step is what makes this "GraphRAG" rather than
     plain vector RAG)
  3. Feeds the chunk text + graph facts to Claude and prints a grounded answer,
     along with the graph facts that were used

Usage:
    python ask.py "What did X do in relation to Y?"
"""

import os
import sys
from dataclasses import dataclass

from dotenv import load_dotenv
from langchain_anthropic import ChatAnthropic
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_neo4j import Neo4jGraph, Neo4jVector

# ---------------------------------------------------------------------------
# MODEL NAME CONSTANTS
# ---------------------------------------------------------------------------
# LLM: Claude (paid API key, no restrictive free-tier rate limits). Haiku is
# cheap/fast; if answer quality looks weak, swap to a stronger model, e.g.
# "claude-sonnet-4-5-20250929".
LLM_MODEL = "claude-haiku-4-5-20251001"

# Embeddings: Gemini API (NOT a local model) — this only embeds one short
# question per request, so it stays well within the free tier, and it uses
# almost no RAM, which matters on small deploy targets (e.g. Render's free
# 512MB tier, where the old local HuggingFace/torch model OOM'd on startup).
# MUST match build_graph.py's EMBED_MODEL exactly, since the vector index
# was built with these embeddings — the two are NOT interchangeable
# (different dimensions), see build_graph.py for the rebuild procedure.
# Fallbacks if this 404s: "models/embedding-001" (older), or
# "models/gemini-embedding-001" (newer, higher-dimensional).
EMBED_MODEL = "models/gemini-embedding-001"

# gemini-embedding-001 supports truncating its output via
# output_dimensionality (Matryoshka representation learning). MUST match
# build_graph.py's EMBED_DIMENSIONS EXACTLY — stored vectors (written by
# build_graph.py) and query vectors (computed here) have to be the same
# length, or retrieval silently returns nothing.
EMBED_DIMENSIONS = 768

# ---------------------------------------------------------------------------
VECTOR_INDEX_NAME = "chunk_vector_index"
TOP_K_CHUNKS = 4          # how many similar chunks to retrieve
GRAPH_HOPS_LABEL_FILTER = None  # set to a label string to restrict traversal, e.g. "Person"


def load_env():
    load_dotenv()
    required = ["NEO4J_URI", "NEO4J_USERNAME", "NEO4J_PASSWORD", "ANTHROPIC_API_KEY", "GOOGLE_API_KEY"]
    missing = [v for v in required if not os.getenv(v)]
    if missing:
        print(f"Missing required .env variables: {', '.join(missing)}")
        print("Copy .env.example to .env and fill in your credentials.")
        sys.exit(1)
    return {v: os.getenv(v) for v in required}


def get_vector_store(env, embeddings):
    """Connect to the existing Neo4j vector index built by build_graph.py.

    The custom retrieval_query below adds elementId(node) to each result's
    metadata — we need that id afterwards to look up which graph entities
    are linked to the matched chunk.
    """
    retrieval_query = """
    RETURN node.text AS text, score,
           {source: node.source, elementId: elementId(node)} AS metadata
    """
    return Neo4jVector.from_existing_index(
        embedding=embeddings,
        url=env["NEO4J_URI"],
        username=env["NEO4J_USERNAME"],
        password=env["NEO4J_PASSWORD"],
        index_name=VECTOR_INDEX_NAME,
        retrieval_query=retrieval_query,
    )


def get_graph_facts(graph, chunk_element_ids):
    """Given the Neo4j element IDs of vector-matched chunks, traverse the
    graph one hop out from the entities those chunks mention.

    NOTE ON RELATIONSHIP/LABEL NAMES:
    LLMGraphTransformer decides relationship and entity-type names itself
    based on what it reads in your documents (e.g. "FOUNDED", "WORKS_AT",
    "Person", "Organization" ...). They are NOT fixed ahead of time. This
    query deliberately does NOT filter on a specific relationship type — it
    matches any relationship `(e)-[r]-(e2)`. If you want to see exactly what
    got extracted for your documents, run this in the Neo4j Browser:

        MATCH ()-[r]->() RETURN DISTINCT type(r)

    and adjust/filter this Cypher query accordingly if needed.
    """
    if not chunk_element_ids:
        return []

    cypher = """
    MATCH (d:Document)
    WHERE elementId(d) IN $ids
    MATCH (d)-[:MENTIONS]->(e)
    OPTIONAL MATCH (e)-[r]-(e2)
    WHERE e2:__Entity__
    RETURN DISTINCT
        e.id AS entity,
        labels(e) AS entity_labels,
        type(r) AS rel_type,
        e2.id AS related_entity,
        labels(e2) AS related_labels
    LIMIT 50
    """
    try:
        return graph.query(cypher, params={"ids": chunk_element_ids})
    except Exception as e:
        print(f"Warning: graph traversal query failed ({e}). "
              f"Falling back to vector-search-only context.")
        return []


def format_graph_facts(rows):
    """Turn raw Cypher rows into human-readable 'A -[REL]-> B' fact strings."""
    facts = []
    seen = set()
    for row in rows:
        entity = row.get("entity")
        rel_type = row.get("rel_type")
        related = row.get("related_entity")
        if not entity:
            continue
        if rel_type and related:
            fact = f"{entity} -[{rel_type}]-> {related}"
        else:
            # Entity mentioned in the chunk but with no further connections found.
            labels = [l for l in (row.get("entity_labels") or []) if l != "__Entity__"]
            label = labels[0] if labels else "Entity"
            fact = f"{entity} (type: {label})"
        if fact not in seen:
            seen.add(fact)
            facts.append(fact)
    return facts


def build_prompt(question, chunks, facts):
    chunk_text = "\n\n".join(f"[Chunk {i+1}] {c.page_content}" for i, c in enumerate(chunks))
    facts_text = "\n".join(f"- {f}" for f in facts) if facts else "(no graph facts found)"

    return f"""You are answering a question using only the context below, which comes
from the user's own PDF documents (retrieved via vector search) and a knowledge
graph built from those documents (retrieved via graph traversal).

If the context doesn't contain enough information to answer, say so honestly
instead of guessing.

=== Retrieved document chunks ===
{chunk_text}

=== Related graph facts (entities and relationships) ===
{facts_text}

=== Question ===
{question}

Answer:"""


@dataclass
class GraphRAGResources:
    """The expensive-to-create objects needed to answer a question: the LLM
    client, the Neo4j connection, and the vector store. Build these ONCE
    (build_resources) and reuse them across many calls to answer_question —
    e.g. once at FastAPI/Streamlit startup, not per-request.
    """
    llm: ChatAnthropic
    graph: Neo4jGraph
    vector_store: Neo4jVector


def build_resources(env=None) -> GraphRAGResources:
    """Construct the LLM, Neo4j connection, and vector store used to answer
    questions. Call this once and pass the result into answer_question()."""
    if env is None:
        env = load_env()

    # Gemini API embeddings — must match build_graph.py's model + dimensions exactly.
    embeddings = GoogleGenerativeAIEmbeddings(
        model=EMBED_MODEL,
        google_api_key=env["GOOGLE_API_KEY"],
        output_dimensionality=EMBED_DIMENSIONS,
    )
    llm = ChatAnthropic(model=LLM_MODEL, temperature=0, anthropic_api_key=env["ANTHROPIC_API_KEY"])

    graph = Neo4jGraph(
        url=env["NEO4J_URI"],
        username=env["NEO4J_USERNAME"],
        password=env["NEO4J_PASSWORD"],
    )

    vector_store = get_vector_store(env, embeddings)

    return GraphRAGResources(llm=llm, graph=graph, vector_store=vector_store)


def answer_question(question, resources: GraphRAGResources):
    """Run the full GraphRAG pipeline for `question` and return (answer, facts, chunks)."""
    # Step 1: vector search over chunk text.
    results = resources.vector_store.similarity_search(question, k=TOP_K_CHUNKS)

    # Step 2: graph traversal from the matched chunks' mentioned entities.
    element_ids = [r.metadata.get("elementId") for r in results if r.metadata.get("elementId")]
    graph_rows = get_graph_facts(resources.graph, element_ids)
    facts = format_graph_facts(graph_rows)

    # Step 3: feed both vector results and graph facts to Claude.
    prompt = build_prompt(question, results, facts)
    response = resources.llm.invoke(prompt)
    answer = response.content

    return answer, facts, results


def main():
    if len(sys.argv) < 2:
        print('Usage: python ask.py "your question here"')
        sys.exit(1)

    question = " ".join(sys.argv[1:])
    env = load_env()
    resources = build_resources(env)

    print(f"Question: {question}\n")
    print("Searching...\n")

    answer, facts, chunks = answer_question(question, resources)

    print("=" * 70)
    print("ANSWER")
    print("=" * 70)
    print(answer)

    print("\n" + "=" * 70)
    print(f"GRAPH FACTS USED ({len(facts)})")
    print("=" * 70)
    if facts:
        for f in facts:
            print(f"  - {f}")
    else:
        print("  (none found — try: MATCH ()-[r]->() RETURN DISTINCT type(r) in Neo4j Browser "
              "to check what was actually extracted)")


if __name__ == "__main__":
    main()
