import { useState } from "react";
import { CaretDown, ShareNetwork } from "@phosphor-icons/react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

const RELATION_PATTERN = /^(.+?) -\[(.+?)\]-> (.+)$/;
const STANDALONE_PATTERN = /^(.+?) \(type: (.+)\)$/;

function FactRow({ fact }: { fact: string }) {
  const relation = fact.match(RELATION_PATTERN);
  if (relation) {
    const [, subject, predicate, object] = relation;
    return (
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 py-2.5 text-[14px]">
        <span className="font-medium text-ink">{subject}</span>
        <span className="label-caps text-[11px] text-accent">{predicate.replace(/_/g, " ")}</span>
        <span className="font-medium text-ink">{object}</span>
      </div>
    );
  }

  const standalone = fact.match(STANDALONE_PATTERN);
  if (standalone) {
    const [, entity, type] = standalone;
    return (
      <div className="flex items-center gap-2 py-2.5 text-[14px]">
        <span className="font-medium text-ink">{entity}</span>
        <span className="text-ink-faint text-[12px]">{type}</span>
      </div>
    );
  }

  return <div className="py-2.5 text-[14px] text-ink">{fact}</div>;
}

interface GraphFactsPanelProps {
  facts: string[];
}

export function GraphFactsPanel({ facts }: GraphFactsPanelProps) {
  const [open, setOpen] = useState(false);

  if (facts.length === 0) return null;

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="mt-8 border-t border-rule pt-6">
      <CollapsibleTrigger className="group flex w-full items-center justify-between text-left">
        <span className="label-caps flex items-center gap-2 text-[12px]">
          <ShareNetwork size={14} weight="bold" className="text-accent" />
          Graph facts used ({facts.length})
        </span>
        <CaretDown
          size={14}
          weight="bold"
          className={cn(
            "text-ink-faint transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]",
            open && "rotate-180"
          )}
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="overflow-hidden data-[state=open]:animate-[collapsible-down_0.3s_cubic-bezier(0.32,0.72,0,1)] data-[state=closed]:animate-[collapsible-up_0.3s_cubic-bezier(0.32,0.72,0,1)]">
        {/* Capped height + its own scroll so 50 facts don't push the rest of
            the thread down — Radix measures this wrapper's rendered height
            (already capped) for the open/close animation, not the full
            uncapped list height. */}
        <div className="max-h-[320px] divide-y divide-rule overflow-y-auto">
          {facts.map((fact, i) => (
            <FactRow key={`${fact}-${i}`} fact={fact} />
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
