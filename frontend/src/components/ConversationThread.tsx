import { ConversationEntry } from "@/components/ConversationEntry";
import type { Turn } from "@/types";

interface ConversationThreadProps {
  turns: Turn[];
  registerRef: (id: string, el: HTMLElement | null) => void;
}

/** Chronological, oldest-first list of past Q&A turns. New turns are
 * appended below older ones (rather than replacing them), inside the
 * scrollable thread area — the fixed composer below stays put. */
export function ConversationThread({ turns, registerRef }: ConversationThreadProps) {
  if (turns.length === 0) return null;

  return (
    <div className="divide-y divide-rule">
      {turns.map((turn) => (
        <ConversationEntry key={turn.id} turn={turn} registerRef={registerRef} />
      ))}
    </div>
  );
}
