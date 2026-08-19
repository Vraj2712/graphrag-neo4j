"""
backend/main.py
----------------
FastAPI server exposing the existing GraphRAG pipeline (ask.py) over HTTP so
the React frontend can call it.

Reuses ask.py's build_resources()/answer_question() as-is — no retrieval or
prompting logic is duplicated here. The LLM client, Neo4j connection, and
embedding-backed vector store are built ONCE at startup (not per request),
since spinning those up is the expensive part.

Run with:
    uvicorn backend.main:app --reload --port 8000
(from the project root, so ask.py is importable)
"""

import glob
import os
import sys
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# ask.py lives at the project root, one level up from backend/. Add it to
# sys.path so `from ask import ...` works regardless of the working
# directory uvicorn is launched from.
PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from ask import answer_question, build_resources, load_env  # noqa: E402

DOCS_DIR = PROJECT_ROOT / "docs"

app = FastAPI(title="GraphRAG API")

# Allow the Vite dev server, plus any deployed frontend origin(s) set via
# ALLOWED_ORIGINS (comma-separated, e.g. "https://your-app.vercel.app") —
# set this on Render once you know your Vercel URL, or the browser will
# block every request with a CORS error even though VITE_API_URL is correct.
_extra_origins = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", *_extra_origins],
    allow_methods=["*"],
    allow_headers=["*"],
)

_resources = None


@app.on_event("startup")
def startup():
    # Building resources (embedding model, Neo4j connection, LLM client)
    # takes a few seconds — do it once here rather than per-request.
    global _resources
    env = load_env()
    _resources = build_resources(env)


class AskRequest(BaseModel):
    question: str


class AskResponse(BaseModel):
    answer: str
    graph_facts: list[str]
    papers: list[str]


@app.post("/ask", response_model=AskResponse)
def ask(req: AskRequest):
    question = req.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="question must not be empty")

    try:
        answer, facts, chunks = answer_question(question, _resources)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    papers = sorted({
        os.path.basename(c.metadata["source"])
        for c in chunks
        if c.metadata.get("source")
    })

    return AskResponse(answer=answer, graph_facts=facts, papers=papers)


@app.get("/papers")
def list_papers():
    """All source PDFs in docs/, for the 'papers reviewed' panel."""
    paths = sorted(glob.glob(str(DOCS_DIR / "*.pdf")))
    return {"papers": [os.path.basename(p) for p in paths]}
