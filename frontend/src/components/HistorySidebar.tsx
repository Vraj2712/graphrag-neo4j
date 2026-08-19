import { forwardRef } from "react";
import { cn } from "@/lib/utils";
import type { Turn } from "@/types";

interface HistorySidebarProps {
  open: boolean;
  turns: Turn[];
  onSelect: (id: string) => void;
}

/** Collapsible left sidebar tracking past questions, Claude/ChatGPT-style.
 * The inner column keeps a fixed width and the outer <aside> clips it via
 * overflow-hidden, so the width transition reveals/hides content smoothly
 * instead of reflowing it. */
export const HistorySidebar = forwardRef<HTMLElement, HistorySidebarProps>(
  ({ open, turns, onSelect }, ref) => {
    return (
      <aside
        ref={ref}
        className={cn(
          "shrink-0 overflow-hidden bg-paper-raised transition-[width] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]",
          open ? "w-64 border-r border-rule" : "w-0"
        )}
      >
        <div className="flex h-full w-64 flex-col px-4 py-5">
          <p className="label-caps text-[11px] mb-3">History</p>

          {turns.length === 0 ? (
            <p className="text-[13px] text-ink-faint leading-relaxed">
              Your questions will appear here.
            </p>
          ) : (
            <ul className="flex-1 space-y-1 overflow-y-auto">
              {turns.map((turn) => (
                <li key={turn.id}>
                  <button
                    type="button"
                    onClick={() => onSelect(turn.id)}
                    title={turn.question}
                    className="block w-full truncate rounded-md px-2.5 py-2 text-left text-[13px] leading-snug text-ink-muted transition-colors duration-200 hover:bg-ink/5 hover:text-accent"
                  >
                    {turn.question}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    );
  }
);
HistorySidebar.displayName = "HistorySidebar";
