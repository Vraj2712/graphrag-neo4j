import { EnvelopeSimple, GithubLogo, Globe, LinkedinLogo, Phone } from "@phosphor-icons/react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { AUTHOR } from "@/about";

interface AboutDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PIPELINE_STEPS = [
  {
    title: "Ingestion",
    description: "PDFs are loaded and split into overlapping text chunks.",
  },
  {
    title: "Graph extraction",
    description:
      "Claude reads each chunk and extracts entities and relationships, which are written into a Neo4j graph database.",
  },
  {
    title: "Embeddings & vector index",
    description:
      "Chunks are embedded with a local HuggingFace MiniLM model and indexed for semantic search.",
  },
  {
    title: "Retrieval",
    description:
      "A question triggers vector search for relevant chunks, then graph traversal pulls in the connected entities and relationships — this is the GraphRAG step.",
  },
  {
    title: "Answer generation",
    description:
      "Claude generates a grounded answer from the combined text and graph context, and the app shows exactly which graph facts were used.",
  },
];

const TECH_STACK = [
  { role: "Graph database", tools: "Neo4j" },
  { role: "Extraction & answers", tools: "Anthropic Claude" },
  { role: "Embeddings", tools: "HuggingFace sentence-transformers" },
  { role: "Backend API", tools: "FastAPI" },
  { role: "Frontend", tools: "React, Vite, TypeScript, Tailwind, shadcn/ui" },
  { role: "Animation", tools: "framer-motion, GSAP" },
];

const LINKS = [
  { label: "GitHub", href: AUTHOR.github, icon: GithubLogo },
  { label: "LinkedIn", href: AUTHOR.linkedin, icon: LinkedinLogo },
  { label: "Portfolio", href: AUTHOR.portfolio, icon: Globe },
  { label: "Email", href: `mailto:${AUTHOR.email}`, icon: EnvelopeSimple },
  { label: "Phone", href: `tel:${AUTHOR.phone.replace(/[^\d+]/g, "")}`, icon: Phone },
];

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-rule pt-8 mt-8 first:mt-0 first:border-t-0 first:pt-0">
      <p className="label-caps text-[12px] mb-4">{label}</p>
      {children}
    </section>
  );
}

export function AboutDrawer({ open, onOpenChange }: AboutDrawerProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <p className="label-caps text-[12px] mb-2">About</p>
        <DialogTitle className="font-display text-3xl font-bold leading-tight text-ink mb-2">
          GraphRAG
        </DialogTitle>
        <DialogDescription className="text-[15px] text-ink-muted leading-relaxed">
          A knowledge-graph question-answering system over cancer-prediction research.
        </DialogDescription>

        <Section label="What it is">
          <p className="text-[15px] leading-[1.75] text-ink-muted">
            GraphRAG is a knowledge-graph question-answering system built over a corpus
            of sixteen peer-reviewed cancer-prediction research papers, spanning
            prostate, lung, colorectal, and ovarian cancer. Rather than plain
            vector-search retrieval, it builds a knowledge graph of the entities and
            relationships described in the papers, so every answer is grounded in
            connected knowledge rather than isolated passages. Each answer arrives
            with the graph facts it drew on, so it can be checked and explained.
          </p>
        </Section>

        <Section label="How it works">
          <ol className="space-y-5">
            {PIPELINE_STEPS.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <span className="w-5 shrink-0 font-display text-[15px] font-bold text-accent">
                  {i + 1}
                </span>
                <div>
                  <p className="text-[15px] font-medium text-ink">{step.title}</p>
                  <p className="mt-0.5 text-[14px] leading-relaxed text-ink-muted">
                    {step.description}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Section>

        <Section label="Tech stack">
          <dl className="space-y-3">
            {TECH_STACK.map((row) => (
              <div key={row.role} className="flex gap-4 text-[14px] leading-relaxed">
                <dt className="w-40 shrink-0 text-ink-faint">{row.role}</dt>
                <dd className="text-ink">{row.tools}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section label="Why GraphRAG over plain RAG">
          <p className="text-[15px] leading-[1.75] text-ink-muted">
            Plain vector RAG retrieves isolated text chunks ranked by similarity,
            which struggles with multi-hop questions that span several papers or
            require connecting entities that never appear together in one passage.
            GraphRAG instead traverses the relationships between entities in the
            graph, pulling in connected context beyond what similarity search alone
            would surface, and every fact it uses stays visible and traceable rather
            than buried in a black box.
          </p>
        </Section>

        <Section label="About the author">
          <p className="font-display text-xl font-bold text-ink">{AUTHOR.name}</p>
          <p className="label-caps text-[12px] mt-1 mb-3">{AUTHOR.role}</p>
          <p className="text-[15px] leading-[1.75] text-ink-muted">{AUTHOR.bio}</p>

          <div className="mt-5 flex gap-2">
            {LINKS.map(({ label, href, icon: Icon }) => {
              const isExternal = href.startsWith("http");
              return (
                <a
                  key={label}
                  href={href}
                  target={isExternal ? "_blank" : undefined}
                  rel={isExternal ? "noreferrer" : undefined}
                  aria-label={label}
                  title={label}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-rule text-ink-muted transition-colors duration-200 hover:border-accent hover:text-accent"
                >
                  <Icon size={16} weight="bold" />
                </a>
              );
            })}
          </div>
        </Section>
      </DialogContent>
    </Dialog>
  );
}
