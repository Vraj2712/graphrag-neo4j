const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export interface AskResponse {
  answer: string;
  graph_facts: string[];
  papers: string[];
}

export async function askQuestion(question: string): Promise<AskResponse> {
  const res = await fetch(`${API_URL}/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });

  if (!res.ok) {
    const detail = await res.json().catch(() => null);
    throw new Error(detail?.detail ?? `Request failed (${res.status})`);
  }

  return res.json();
}

export async function fetchPapers(): Promise<string[]> {
  const res = await fetch(`${API_URL}/papers`);
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  const data = await res.json();
  return data.papers;
}
