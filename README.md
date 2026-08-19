# GraphRAG over your PDFs

Ask questions about your own PDF documents using a hybrid **GraphRAG** pipeline:

1. **Ingest** (`build_graph.py`): PDFs → text chunks → Gemini extracts entities
   & relationships → written to a **Neo4j** knowledge graph → a vector index
   is built over the chunks.
2. **Query** (`ask.py` / `app.py`): your question → vector search finds
   relevant chunks → the graph is traversed from those chunks' entities to
   pull in related facts → both are given to Gemini to produce a grounded
   answer.

Built entirely on free tiers: **Neo4j Aura Free** + **Google Gemini (AI Studio
API key)**.

## Stack

| Purpose | Library |
|---|---|
| Graph DB | Neo4j Aura (free) via `langchain-neo4j` |
| LLM + embeddings | Google Gemini (AI Studio) via `langchain-google-genai` |
| Entity/relationship extraction | `LLMGraphTransformer` (`langchain-experimental`) |
| PDF loading | `PyPDFLoader` (`langchain-community`) |
| UI | Streamlit |

## 1. Setup

### 1.1 Create a Neo4j Aura Free instance
1. Go to https://console.neo4j.io and create a free "AuraDB Free" instance.
2. When it's created, download/copy the **connection URI**, **username**
   (usually `neo4j`), and **password** — Aura only shows the password once.

### 1.2 Get a free Gemini API key
1. Go to https://aistudio.google.com/app/apikey
2. Create an API key. This uses the **free AI Studio tier** — no Google Cloud
   project or billing required.

### 1.3 Install dependencies
```bash
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

### 1.4 Configure credentials
```bash
cp .env.example .env
```
Then edit `.env` and fill in `NEO4J_URI`, `NEO4J_USERNAME`, `NEO4J_PASSWORD`,
and `GOOGLE_API_KEY`. Never commit this file (it's already in `.gitignore`).

### 1.5 Add your PDFs
Put the PDF files you want to ask questions about into the `./docs` folder.

## 2. Build the knowledge graph

```bash
python build_graph.py
```

This reads every PDF in `./docs`, splits them into ~1000-character chunks,
sends each chunk to Gemini to extract entities/relationships, writes them to
Neo4j, and builds a vector index (`chunk_vector_index`) over the chunks.

- It processes **one chunk at a time** with a short sleep in between, and
  retries with exponential backoff on rate-limit (429) errors, to stay within
  free-tier limits.
- If a chunk fails to process, it's skipped (logged) and the run continues.
- **This can take a while** for large PDFs — that's expected on the free tier.
  Re-run it any time you add new PDFs (it's safe to run repeatedly; Neo4j
  `MERGE`s nodes rather than duplicating them).

## 3. Ask questions

Command line:
```bash
python ask.py "What is the main topic of these documents?"
```

Or the Streamlit UI:
```bash
streamlit run app.py
```

Both print/show the generated answer **and** the graph facts (entity
relationships) that were pulled from Neo4j and used as context — this is what
makes it GraphRAG rather than plain vector-only RAG.

## Troubleshooting

**"Model not found" (404) error**
Gemini model names change over time. Open `build_graph.py` and `ask.py` and
look at the `LLM_MODEL` / `EMBED_MODEL` constants near the top of each file —
try one of the fallback names listed in the comment right above them (e.g.
`gemini-2.0-flash` or `gemini-1.5-flash` for the LLM, `models/text-embedding-004`
for embeddings). Keep the constants **identical** in both files.

**Graph traversal returns no facts**
`LLMGraphTransformer` decides entity/relationship names based on your
documents' content — they're not fixed in advance. Open the Neo4j Browser for
your Aura instance and run:
```cypher
MATCH ()-[r]->() RETURN DISTINCT type(r)
```
to see what relationship types actually exist, and:
```cypher
MATCH (n:__Entity__) RETURN DISTINCT labels(n)
```
to see the entity types. If the traversal query in `ask.py`
(`get_graph_facts`) isn't matching anything, adjust it based on what you see.

**429 / rate limit errors during `build_graph.py`**
This is expected occasionally on the free tier — the script retries with
exponential backoff automatically. If it keeps failing, increase
`SLEEP_BETWEEN_CHUNKS` at the top of `build_graph.py`.

**No PDFs found**
Make sure your PDF files are directly inside `./docs` (not a subfolder).

## Project structure

```
.
├── docs/               # put your PDFs here
├── build_graph.py      # run once: PDFs -> Neo4j knowledge graph + vector index
├── ask.py              # CLI: ask a question, get a GraphRAG answer
├── app.py              # Streamlit UI version of ask.py
├── requirements.txt
├── .env.example
└── .env                # your real credentials (not committed)
```
