# GraphRAG — Multi-Cancer Prediction Research

*A knowledge-graph question-answering system over sixteen peer-reviewed cancer-prediction research papers — grounded, explainable, and traceable back to the source graph.*

[![Live Demo](https://img.shields.io/badge/Live%20Demo-graphrag--neo4j.vercel.app-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://graphrag-neo4j.vercel.app)

![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?logo=fastapi&logoColor=white)
![Neo4j](https://img.shields.io/badge/Neo4j-Aura-008CC1?logo=neo4j&logoColor=white)
![Claude](https://img.shields.io/badge/LLM-Claude%20Haiku-D97757)
![Gemini](https://img.shields.io/badge/Embeddings-Gemini-4285F4?logo=google&logoColor=white)
![Render](https://img.shields.io/badge/Backend%20Host-Render-46E3B7?logo=render&logoColor=white)
![Vercel](https://img.shields.io/badge/Frontend%20Host-Vercel-000000?logo=vercel&logoColor=white)

---

## Table of Contents

1. [What It Does](#what-it-does)
2. [Why GraphRAG Over Plain RAG](#why-graphrag-over-plain-rag)
3. [Architecture](#architecture)
4. [How It Works](#how-it-works)
5. [Tech Stack](#tech-stack)
6. [Features](#features)
7. [Local Setup](#local-setup)
8. [Deployment](#deployment)
9. [Limitations & Honest Notes](#limitations--honest-notes)
10. [What I Learned / Skills Demonstrated](#what-i-learned--skills-demonstrated)
11. [Future Improvements](#future-improvements)
12. [Author](#author)

---

## What It Does

![GraphRAG app screenshot](./assets/screenshot.png)

GraphRAG lets you ask natural-language questions about a corpus of **sixteen peer-reviewed cancer-prediction research papers** spanning **prostate, lung, colorectal, and ovarian** cancer. Instead of just retrieving similar-sounding text (plain RAG), it builds a **knowledge graph** of the entities and relationships described in the papers — datasets, models, methods, outcomes — and traverses that graph at query time. Every answer ships with the **exact graph facts it used**, so it's explainable rather than a black box.

**Live demo:** **[graphrag-neo4j.vercel.app](https://graphrag-neo4j.vercel.app)**

> ⏱️ The backend runs on Render's free tier, which spins down after ~15 minutes of inactivity. **The first request after a period of idleness can take ~50 seconds** while it cold-starts — this is a free-tier tradeoff, not a bug. Subsequent requests are fast.

---

## Why GraphRAG Over Plain RAG

Plain vector-search RAG retrieves the top-*k* text chunks most similar to a question and hands them to an LLM. That works well for questions answerable from a single passage, but it struggles with:

- **Multi-hop questions** — "How is the PLCO dataset connected to XGBoost?" requires connecting two facts that may never appear in the same sentence, or even the same paper.
- **Connected reasoning** — similarity search has no notion of *relationship*; it can't tell you that Paper A's dataset is the same one Paper B evaluated a different model against.
- **Explainability** — a chunk of retrieved text tells you *what* the model read, not *why* a given fact is relevant.

GraphRAG addresses this by extracting entities and relationships into a **Neo4j graph** during ingestion. At query time, it does both:

1. **Vector search** — same as plain RAG, finds the most relevant chunks.
2. **Graph traversal** — pulls in the entities those chunks mention *and* their connections to other entities, one hop out.

The LLM then answers from both the retrieved text *and* the connected graph facts — and the app shows you exactly which facts it used, so the answer is traceable back to the graph rather than opaque.

---

## Architecture

### Ingestion & knowledge graph construction

```mermaid
flowchart TD
    A["16 PDF research papers<br/>(prostate · lung · colorectal · ovarian)"] --> B["Load & split into chunks<br/>(~4000 chars, overlapping)"]
    B --> C(["~305 document chunks"])
    C --> D["Claude Haiku<br/>extracts entities & relationships"]
    C --> E["Gemini gemini-embedding-001<br/>768-dim embeddings"]
    D --> F[("Neo4j — Entity nodes<br/>+ relationships between them")]
    E --> G[("Neo4j — Document nodes<br/>embedding property + vector index")]
    F -. "MENTIONS: Document → Entity" .-> G
```

`Document` nodes do double duty: they carry the embedding used for vector search *and* a `MENTIONS` relationship into the entities extracted from their text. That shared identity is what lets a vector-matched chunk jump straight into the graph.

### Runtime: answering a question

```mermaid
sequenceDiagram
    actor U as User
    participant FE as React Frontend (Vercel)
    participant BE as FastAPI Backend (Render)
    participant N4J as Neo4j Aura
    participant GM as Gemini (embeddings)
    participant CL as Claude (LLM)

    U->>FE: Types a question
    FE->>BE: POST /ask { question }
    BE->>GM: Embed the question
    GM-->>BE: 768-dim query vector
    BE->>N4J: Vector search (top-k chunks)
    N4J-->>BE: Matching Document nodes
    BE->>N4J: Graph traversal (MENTIONS + entity relationships)
    N4J-->>BE: Connected entities & relationships
    BE->>CL: Prompt = question + chunks + graph facts
    CL-->>BE: Grounded answer
    BE-->>FE: { answer, graph_facts, papers }
    FE-->>U: Renders answer + explainable graph facts
```

---

## How It Works

| Step | What happens |
|---|---|
| **1. Ingestion** | PDFs are loaded (`PyPDFLoader`) and split into ~4000-character overlapping chunks. |
| **2. Graph extraction** | Claude Haiku reads each chunk (via LangChain's `LLMGraphTransformer`) and extracts entities and relationships, written into Neo4j as graph nodes/edges. Each entity is also linked back to its source chunk via a `MENTIONS` relationship. |
| **3. Embeddings & vector index** | Each chunk is embedded with Gemini (`gemini-embedding-001`, truncated to 768 dimensions) and indexed in a Neo4j vector index (`chunk_vector_index`). |
| **4. Retrieval** | A question triggers vector search to find the most relevant chunks, then graph traversal from those chunks' `MENTIONS` entities pulls in their connected relationships — the actual "GraphRAG" step. |
| **5. Answer generation** | Claude Haiku generates a grounded answer from the combined chunk text + graph facts. The app displays the exact facts used, formatted as `Entity → RELATIONSHIP → Entity`. |

---

## Tech Stack

| Layer | Technology | Used for |
|---|---|---|
| Graph database | **Neo4j (Aura, free tier)** | Stores entities, relationships, and the chunk-level vector index |
| LLM | **Anthropic Claude (Haiku)** | Entity/relationship extraction during ingestion, and grounded answer generation at query time |
| Embeddings | **Google Gemini** (`gemini-embedding-001`, 768-dim) | Text embeddings for chunk-level vector search |
| Orchestration | **LangChain** | `LLMGraphTransformer` for extraction, `Neo4jVector`/`Neo4jGraph` for retrieval and traversal |
| Backend | **FastAPI** | REST API (`POST /ask`, `GET /papers`) exposing the pipeline to the frontend |
| Frontend | **React + Vite + TypeScript + Tailwind CSS + shadcn/ui-style components** | Single-page chat interface |
| Animation | **framer-motion, GSAP** | Animated background, entrance transitions |
| Frontend hosting | **Vercel** | Static build + edge delivery |
| Backend hosting | **Render (free tier)** | FastAPI service |

---

## Features

- 💬 **Natural-language Q&A** over the research corpus, in a bottom-pinned chat interface (Claude/ChatGPT-style)
- 🔍 **Explainable graph facts** — every answer shows the exact `Entity → RELATIONSHIP → Entity` facts it drew on, collapsible so they don't overwhelm the answer
- 📚 **Papers-reviewed panel** — all 16 papers, grouped by cancer type, with real titles and per-answer highlighting of which papers were actually used
- 🕘 **Conversation history** — a left sidebar tracking every question asked this session, click to jump back to it; persisted via `sessionStorage` so a refresh doesn't lose it, but it clears when the tab closes
- 🌗 **Light & dark mode** — full theme support with a persisted, system-aware toggle
- ✨ **Animated UI** — a subtle flowing-paths background (framer-motion) and restrained entrance motion (GSAP), both gated behind `prefers-reduced-motion`

---

## Local Setup

### Prerequisites

- Python 3.12+
- Node.js 20+
- A [Neo4j Aura](https://console.neo4j.io) free instance
- An [Anthropic API key](https://console.anthropic.com/settings/keys) (paid — used for extraction and generation)
- A free [Google AI Studio API key](https://aistudio.google.com/app/apikey) (used only for embeddings)

### 1. Backend

```bash
pip install -r requirements.txt
cp .env.example .env   # fill in the values below
```

`.env` needs (see `.env.example` for the full template with comments):

| Variable | Purpose |
|---|---|
| `NEO4J_URI`, `NEO4J_USERNAME`, `NEO4J_PASSWORD` | Neo4j Aura connection |
| `ANTHROPIC_API_KEY` | Claude — extraction + answer generation |
| `GOOGLE_API_KEY` | Gemini — embeddings only |

Build the knowledge graph (put your PDFs in `./docs` first):

```bash
python build_graph.py                # full run: extraction + graph + vector index
python build_graph.py --index-only   # rebuild only the vector index over existing chunks
python build_graph.py --reembed      # re-embed existing chunks with the current embedding
                                      # model/dimensions and rebuild the index (no LLM calls) —
                                      # use this after changing the embedding model
```

Run the API:

```bash
uvicorn backend.main:app --reload --port 8000
```

> A minimal Streamlit UI (`app.py`, `streamlit run app.py`) also exists in the repo as a lightweight alternative to the React frontend — useful for quick local testing without a frontend build.

### 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env   # only needed if the backend isn't at localhost:8000
npm run dev
```

`frontend/.env.example` sets `VITE_API_URL` — if unset, it falls back to `http://localhost:8000`.

---

## Deployment

```mermaid
flowchart LR
    subgraph Vercel["Vercel — Frontend"]
        FE["React + Vite build"]
    end
    subgraph Render["Render — Backend (free tier)"]
        BE["FastAPI"]
    end
    subgraph Cloud["Managed cloud services"]
        N4J[("Neo4j Aura<br/>free tier")]
        CL["Anthropic Claude API"]
        GM["Google Gemini API"]
    end

    FE -- "HTTPS (CORS)" --> BE
    BE --> N4J
    BE --> CL
    BE --> GM
```

- **Frontend** is built and hosted on **Vercel**. The backend base URL is injected at build time via the `VITE_API_URL` environment variable (set in the Vercel project settings), not hardcoded.
- **Backend** runs on **Render's free tier** as a FastAPI service. CORS is configured to allow the Vercel origin via an `ALLOWED_ORIGINS` environment variable (comma-separated), alongside `localhost` for local dev.
- **Neo4j Aura** (free tier) is the graph database, reached over `neo4j+s://` from the backend.

---

## Limitations & Honest Notes

This is a technical demo, and I'd rather be upfront about its rough edges than oversell it:

- **Entity extraction is LLM-based and imperfect.** The graph contains some noisy or irrelevant entities — e.g. author-disclosure or funding-source relationships get extracted alongside genuinely useful ones (datasets, models, outcomes), since the LLM doesn't distinguish "interesting" from "just present in the text."
- **Retrieval quality depends on what's in the top-k retrieved chunks.** Specific questions ("How is the PLCO dataset connected to XGBoost?") work well. Broad aggregate questions ("How many papers total discuss X?") are weaker, because no single chunk holds that global count — the system retrieves relevant passages, it doesn't reason over the whole corpus.
- **This runs entirely on free tiers**, with the tradeoffs that implies:
  - The Render backend sleeps after ~15 minutes idle (cold-start delay on the first request).
  - The Neo4j Aura free instance pauses when idle.
  - Gemini's free-tier embedding quota is a real limit, not a theoretical one — during the initial build, ~60 of 305 chunks hit the daily cap partway through and had to be re-embedded in a later run (this is what the `--reembed` mode above is for).
- **This is not medical advice.** It's a research and engineering demo built to explore GraphRAG architecture, not a validated or clinical tool. Don't use it to inform real medical decisions.

---

## What I Learned / Skills Demonstrated

- **Graph databases & Cypher** — modeling entities/relationships in Neo4j, writing traversal queries, building and managing vector indexes alongside a property graph.
- **GraphRAG architecture** — combining vector search with graph traversal, and structuring a pipeline where the same nodes serve both retrieval and reasoning roles.
- **LLM orchestration with LangChain** — `LLMGraphTransformer` for structured extraction, prompt construction that grounds generation in retrieved context.
- **Embedding-model tradeoffs under real constraints** — started with a local HuggingFace/`sentence-transformers` model, then switched to the Gemini embeddings API after the local model's memory footprint (`torch`) caused out-of-memory crashes on a 512MB deploy target. That switch meant re-embedding the entire corpus at a new vector dimension without re-running (expensive) LLM extraction — the `--reembed` build mode exists specifically to solve that cleanly.
- **Full-stack development** — FastAPI backend, React/TypeScript/Tailwind frontend, designed and built as a cohesive single-page app rather than a demo script glued to a UI.
- **Cloud deployment** — Vercel + Render + Neo4j Aura, including the less glamorous but necessary parts: environment variable wiring across build-time and runtime, and CORS configuration between separately-hosted frontend and backend.

---

## Future Improvements

- Add explicit `:Paper` metadata nodes (title, cancer type, one node per paper) distinct from chunk-level `:Document` nodes, so aggregate "how many / which papers" questions have something to actually query against.
- Increase or dynamically tune `top_k` for vector retrieval based on question complexity.
- Post-process extracted entities to filter out low-value noise (funding/disclosure boilerplate) before they reach the graph.
- Add an in-app graph visualization so users can see the retrieved subgraph, not just the fact list.
- Move off free-tier hosting (or add a keep-alive ping) to remove the backend cold-start delay.

---

## Author

**Vraj Shaileshbhai Patel** — Machine Learning & Data Science

[![GitHub](https://img.shields.io/badge/GitHub-Vraj2712-181717?logo=github&logoColor=white)](https://github.com/Vraj2712)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/vraj-s-patel-89329622a/)
[![Portfolio](https://img.shields.io/badge/Portfolio-Visit-000000?logo=vercel&logoColor=white)](https://vraj-patel-portfolio-peach.vercel.app/)
[![Email](https://img.shields.io/badge/Email-pvraj0019%40gmail.com-D14836?logo=gmail&logoColor=white)](mailto:pvraj0019@gmail.com)
