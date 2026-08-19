import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** The empty-state welcome, shown centered in the scroll area before the
 * first question is asked. Self-animates on mount since it only exists
 * conditionally (there's nothing to stagger it against from the parent). */
export function Header() {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      if (prefersReducedMotion() || !ref.current) return;
      gsap.fromTo(
        ref.current,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.7, ease: "power2.out" }
      );
    },
    { scope: ref }
  );

  return (
    <div ref={ref} className="text-center px-6">
      <p className="label-caps text-[13px] mb-3">Knowledge-graph question answering</p>
      <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight text-ink leading-[1.15] max-w-xl mx-auto">
        GraphRAG: Multi-Cancer Prediction Research
      </h1>
      <p className="mt-4 text-[16px] text-ink-muted max-w-lg mx-auto leading-relaxed">
        Ask a question and get an answer grounded in sixteen peer-reviewed
        papers on prostate, lung, colorectal, and ovarian cancer prediction,
        traced through the graph of entities that connects them.
      </p>
    </div>
  );
}
