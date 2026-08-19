"""
app.py
------
Streamlit UI for the GraphRAG pipeline. Same logic as ask.py (in fact it
reuses ask.py's answer_question() function directly) — just a text box,
a button, and an answer area instead of the command line.

Usage:
    streamlit run app.py
"""

import streamlit as st

from ask import answer_question, build_resources, load_env

st.set_page_config(page_title="GraphRAG over your PDFs", page_icon="📄")

st.title("📄 GraphRAG over your PDFs")
st.caption("Vector search + Neo4j knowledge-graph traversal, answered by Claude.")


@st.cache_resource
def get_resources():
    """Build the LLM/Neo4j/vector-store connections once per Streamlit
    session instead of on every question."""
    return build_resources(load_env())


question = st.text_input("Ask a question about your documents:")
ask_clicked = st.button("Ask", type="primary")

if ask_clicked:
    if not question.strip():
        st.warning("Please enter a question first.")
    else:
        try:
            resources = get_resources()
        except SystemExit:
            st.error("Missing .env variables. Copy .env.example to .env and fill in your credentials.")
            st.stop()

        with st.spinner("Searching vector index and traversing graph..."):
            try:
                answer, facts, chunks = answer_question(question, resources)
            except Exception as e:
                st.error(f"Something went wrong: {e}")
                st.stop()

        st.subheader("Answer")
        st.write(answer)

        st.subheader(f"Graph facts used ({len(facts)})")
        if facts:
            for f in facts:
                st.markdown(f"- `{f}`")
        else:
            st.info(
                "No graph facts were found for this question. In the Neo4j Browser, run "
                "`MATCH ()-[r]->() RETURN DISTINCT type(r)` to check what relationship "
                "types actually exist in your graph."
            )

        with st.expander("Retrieved document chunks (vector search results)"):
            for i, c in enumerate(chunks, start=1):
                source = c.metadata.get("source", "unknown")
                st.markdown(f"**Chunk {i}** (source: `{source}`)")
                st.text(c.page_content)
