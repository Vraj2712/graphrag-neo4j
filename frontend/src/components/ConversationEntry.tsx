import { useEffect, useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import Markdown from "react-markdown";
import type { Components } from "react-markdown";
import { GraphFactsPanel } from "@/components/GraphFactsPanel";
import type { Turn } from "@/types";

gsap.registerPlugin(useGSAP);

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const markdownComponents: Components = {
  h1: ({ children }) => (
    <h3 className="font-display text-xl font-bold text-ink mt-6 mb-2 first:mt-0">{children}</h3>
  ),
  h2: ({ children }) => (
    <h3 className="font-display text-lg font-bold text-ink mt-5 mb-2 first:mt-0">{children}</h3>
  ),
  h3: ({ children }) => (
    <h4 className="font-display text-base font-bold text-ink mt-4 mb-1.5 first:mt-0">{children}</h4>
  ),
  p: ({ children }) => (
    <p className="text-[16px] leading-[1.75] text-ink mb-4 last:mb-0">{children}</p>
  ),
  ul: ({ children }) => (
    <ul className="list-disc pl-5 mb-4 space-y-1.5 text-[16px] leading-[1.7] text-ink">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal pl-5 mb-4 space-y-1.5 text-[16px] leading-[1.7] text-ink">{children}</ol>
  ),
  li: ({ children }) => <li>{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-ink">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,
  code: ({ children }) => (
    <code className="rounded bg-ink/[0.06] px-1.5 py-0.5 font-mono text-[13px] text-ink">{children}</code>
  ),
  blockquote: ({ children }) => (
    <blockquote className="border-l-2 border-accent pl-4 italic text-ink-muted my-4">{children}</blockquote>
  ),
  a: ({ children, href }) => (
    <a href={href} target="_blank" rel="noreferrer" className="text-accent underline decoration-accent/40 underline-offset-2 hover:decoration-accent">
      {children}
    </a>
  ),
};

function LoadingSkeleton() {
  return (
    <div className="space-y-3 animate-pulse" aria-hidden="true">
      <div className="h-3.5 w-[92%] rounded bg-ink/[0.08]" />
      <div className="h-3.5 w-full rounded bg-ink/[0.08]" />
      <div className="h-3.5 w-[78%] rounded bg-ink/[0.08]" />
      <div className="h-3.5 w-[85%] rounded bg-ink/[0.08]" />
    </div>
  );
}

interface ConversationEntryProps {
  turn: Turn;
  registerRef: (id: string, el: HTMLElement | null) => void;
}

/** One question/answer pair in the conversation thread. Animates in once,
 * on mount (i.e. the moment it's appended to the thread) — motivated by
 * feedback: it marks the moment a new turn joined the conversation. */
export function ConversationEntry({ turn, registerRef }: ConversationEntryProps) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion() || !ref.current) return;
      gsap.fromTo(
        ref.current,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.6, ease: "power2.out" }
      );
    },
    { scope: ref }
  );

  // Report this entry's DOM node so the history sidebar can scroll to it.
  useEffect(() => {
    registerRef(turn.id, ref.current);
    return () => registerRef(turn.id, null);
  }, [turn.id, registerRef]);

  return (
    <article ref={ref} className="py-8 first:pt-0">
      <p className="font-display italic text-[15px] text-ink-muted mb-4">{turn.question}</p>
      <p className="label-caps text-[12px] mb-4">Answer</p>

      {turn.status === "loading" && <LoadingSkeleton />}

      {turn.status === "error" && (
        <p className="text-[15px] text-ink-muted">
          Something went wrong reaching the research assistant: {turn.error}. Please try again.
        </p>
      )}

      {turn.status === "done" && turn.answer && (
        <Markdown components={markdownComponents}>{turn.answer}</Markdown>
      )}

      {turn.status === "done" && turn.facts && turn.facts.length > 0 && (
        <GraphFactsPanel facts={turn.facts} />
      )}
    </article>
  );
}
