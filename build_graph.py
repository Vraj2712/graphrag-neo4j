"""
build_graph.py
--------------
Run this ONCE (or whenever you add new PDFs) to:
  1. Load every PDF in ./docs
  2. Split each PDF into overlapping text chunks
  3. Use Claude (via LLMGraphTransformer) to extract entities + relationships
     from each chunk and write them into Neo4j as a knowledge graph
  4. Build a vector index over the chunks (local HuggingFace embeddings) so
     ask.py can do similarity search

Usage:
    python build_graph.py                # full run: extraction + vector index
    python build_graph.py --index-only    # skip extraction, only (re)build the
                                           # vector index over chunks already in
                                           # Neo4j — use this if extraction already
                                           # succeeded but the index step failed
"""

import os
import sys
import time
import random
import glob
import argparse

from dotenv import load_dotenv
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_anthropic import ChatAnthropic
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_experimental.graph_transformers import LLMGraphTransformer
from langchain_neo4j import Neo4jGraph, Neo4jVector

# ---------------------------------------------------------------------------
# MODEL NAME CONSTANTS
# ---------------------------------------------------------------------------
# LLM: Claude (paid API key, no restrictive free-tier rate limits). Haiku is
# cheap/fast and good enough for entity/relationship extraction — if
# extraction quality looks weak, swap to a stronger model, e.g.
# "claude-sonnet-4-5-20250929".
LLM_MODEL = "claude-haiku-4-5-20251001"

# Embeddings: a local HuggingFace sentence-transformers model — runs on your
# machine, no API key, no quota/rate limits. Downloads (~80MB) once on first
# use and is cached locally after that. Swap for another sentence-transformers
# model name if you want higher quality embeddings (e.g. "sentence-transformers/all-mpnet-base-v2").
EMBED_MODEL = "sentence-transformers/all-MiniLM-L6-v2"

# ---------------------------------------------------------------------------
# OTHER CONSTANTS
# ---------------------------------------------------------------------------
DOCS_DIR = "./docs"
CHUNK_SIZE = 4000        # ~10 papers -> keep chunk count manageable
CHUNK_OVERLAP = 200
VECTOR_INDEX_NAME = "chunk_vector_index"
NODE_LABEL = "Document"          # label used for the source-chunk nodes
TEXT_PROPERTY = "text"           # property on those nodes holding chunk text

SLEEP_BETWEEN_CHUNKS = 1.0       # seconds; Claude has no restrictive free-tier cap,
                                  # this is just a courtesy pause between calls
MAX_RETRIES = 5                  # exponential backoff attempts on 429s / transient errors


def load_env():
    load_dotenv()
    required = ["NEO4J_URI", "NEO4J_USERNAME", "NEO4J_PASSWORD", "ANTHROPIC_API_KEY"]
    missing = [v for v in required if not os.getenv(v)]
    if missing:
        print(f"Missing required .env variables: {', '.join(missing)}")
        print("Copy .env.example to .env and fill in your credentials.")
        sys.exit(1)
    return {v: os.getenv(v) for v in required}


def load_and_split_pdfs():
    """Load every PDF in DOCS_DIR and split into overlapping chunks.

    Chunks overlap so that an entity/relationship mentioned near a chunk
    boundary isn't lost entirely from either half.
    """
    pdf_paths = glob.glob(os.path.join(DOCS_DIR, "*.pdf"))
    if not pdf_paths:
        print(f"No PDF files found in {DOCS_DIR}/. Add some PDFs there and re-run.")
        sys.exit(0)

    print(f"Found {len(pdf_paths)} PDF(s) in {DOCS_DIR}/")

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE, chunk_overlap=CHUNK_OVERLAP
    )

    all_chunks = []
    for path in pdf_paths:
        try:
            pages = PyPDFLoader(path).load()
            chunks = splitter.split_documents(pages)
            all_chunks.extend(chunks)
            print(f"  {os.path.basename(path)}: {len(pages)} page(s) -> {len(chunks)} chunk(s)")
        except Exception as e:
            # A single unreadable/corrupt PDF shouldn't stop the whole run.
            print(f"  Skipping {path} (failed to load): {e}")

    print(f"Total chunks to process: {len(all_chunks)}")
    return all_chunks


def call_with_backoff(fn, *args, **kwargs):
    """Retry `fn` with exponential backoff, mainly to survive free-tier 429s."""
    delay = 2.0
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            return fn(*args, **kwargs)
        except Exception as e:
            is_rate_limit = "429" in str(e) or "ResourceExhausted" in str(e) or "quota" in str(e).lower()
            if attempt == MAX_RETRIES:
                raise
            wait = delay * (2 ** (attempt - 1)) + random.uniform(0, 1)
            reason = "rate limit" if is_rate_limit else "transient error"
            print(f"    {reason} on attempt {attempt}/{MAX_RETRIES}, retrying in {wait:.1f}s...")
            time.sleep(wait)


def run_extraction(env):
    """Load PDFs, extract entities/relationships with Claude, write to Neo4j."""
    chunks = load_and_split_pdfs()

    # LLM used for graph extraction. temperature=0 for consistent, deterministic
    # entity/relationship extraction rather than creative variation.
    llm = ChatAnthropic(model=LLM_MODEL, temperature=0, anthropic_api_key=env["ANTHROPIC_API_KEY"])

    # LLMGraphTransformer prompts the LLM to read each chunk and return a
    # structured list of (entity, relationship, entity) triples.
    llm_transformer = LLMGraphTransformer(llm=llm)

    graph = Neo4jGraph(
        url=env["NEO4J_URI"],
        username=env["NEO4J_USERNAME"],
        password=env["NEO4J_PASSWORD"],
    )

    print("\nExtracting entities/relationships and writing to Neo4j...")
    print("(processing one chunk at a time; short pause between calls)\n")

    succeeded, failed = 0, 0
    for i, chunk in enumerate(chunks, start=1):
        try:
            graph_documents = call_with_backoff(
                llm_transformer.convert_to_graph_documents, [chunk]
            )

            # include_source=True: link every extracted entity back to the
            #   source chunk (via a MENTIONS relationship) so ask.py can later
            #   go "vector-matched chunk -> entities mentioned in it -> their
            #   relationships" — this linkage IS the GraphRAG step.
            # baseEntityLabel=True: every extracted entity also gets a shared
            #   "__Entity__" label (in addition to its specific type label,
            #   e.g. "Person", "Company"), which makes it easy to query across
            #   all entity types at once.
            graph.add_graph_documents(
                graph_documents,
                baseEntityLabel=True,
                include_source=True,
            )
            succeeded += 1
            print(f"  [{i}/{len(chunks)}] OK "
                  f"({sum(len(gd.nodes) for gd in graph_documents)} entities, "
                  f"{sum(len(gd.relationships) for gd in graph_documents)} relationships)")

        except Exception as e:
            # One bad chunk (weird formatting, transient API error, etc.)
            # should never kill the whole ingestion run.
            failed += 1
            print(f"  [{i}/{len(chunks)}] FAILED, skipping: {e}")

        time.sleep(SLEEP_BETWEEN_CHUNKS)

    print(f"\nGraph extraction done: {succeeded} chunk(s) succeeded, {failed} failed.")

    if succeeded == 0:
        print("No chunks were successfully processed — skipping vector index creation.")
        sys.exit(1)


def build_vector_index(env, embeddings):
    """(Re)build the vector index over the Document (chunk) nodes already in
    Neo4j. Reusing those nodes (instead of a separate embeddings store) is
    what lets ask.py jump from "semantically similar chunk" straight to
    "entities mentioned in that chunk" via the existing MENTIONS relationships.

    Safe to re-run on its own (e.g. via --index-only) any time after
    extraction has already populated Neo4j — it doesn't touch the graph
    itself, only computes+stores embeddings and the index over it.
    """
    print(f"\nBuilding vector index '{VECTOR_INDEX_NAME}' over :{NODE_LABEL} nodes...")
    try:
        Neo4jVector.from_existing_graph(
            embedding=embeddings,
            url=env["NEO4J_URI"],
            username=env["NEO4J_USERNAME"],
            password=env["NEO4J_PASSWORD"],
            index_name=VECTOR_INDEX_NAME,
            node_label=NODE_LABEL,
            text_node_properties=[TEXT_PROPERTY],
            embedding_node_property="embedding",
        )
        print("Vector index built successfully.")
    except Exception as e:
        print(f"Failed to build vector index: {e}")
        sys.exit(1)

    print("\nDone! You can now run: python ask.py \"your question here\"")
    print("Tip: to see what relationship types were extracted, run this in the Neo4j browser:")
    print("     MATCH ()-[r]->() RETURN DISTINCT type(r)")


def main():
    parser = argparse.ArgumentParser(description="Build a GraphRAG knowledge graph in Neo4j from PDFs.")
    parser.add_argument(
        "--index-only",
        action="store_true",
        help="Skip LLM extraction and only (re)build the vector index over chunks "
             "already in Neo4j. Use this if extraction already succeeded but the "
             "vector index step failed (e.g. hit an embeddings quota/rate limit).",
    )
    args = parser.parse_args()

    env = load_env()

    # Local embeddings: no API key, no quota — runs entirely on your machine.
    embeddings = HuggingFaceEmbeddings(model_name=EMBED_MODEL)

    if not args.index_only:
        run_extraction(env)
    else:
        print("--index-only: skipping LLM extraction, building vector index over chunks already in Neo4j.")

    build_vector_index(env, embeddings)


if __name__ == "__main__":
    main()
