import { useMemo } from "react";
import { CaretDown, FileText } from "@phosphor-icons/react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { getPaperInfo } from "@/papers";
import { cn } from "@/lib/utils";

interface PapersDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  papers: string[];
  loading: boolean;
  highlighted: string[];
}

export function PapersDrawer({ open, onOpenChange, papers, loading, highlighted }: PapersDrawerProps) {
  const groups = useMemo(() => {
    const byType = new Map<string, string[]>();
    for (const filename of papers) {
      const { cancerType } = getPaperInfo(filename);
      const list = byType.get(cancerType) ?? [];
      list.push(filename);
      byType.set(cancerType, list);
    }
    return Array.from(byType.entries());
  }, [papers]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle className="label-caps text-[13px] mb-6">Papers reviewed</DialogTitle>
        <DialogDescription className="sr-only">
          The papers behind this GraphRAG corpus, grouped by cancer type. Click a paper to see its filename.
        </DialogDescription>

        {loading && (
          <div className="space-y-3 animate-pulse" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-3 w-full rounded bg-ink/[0.06]" />
            ))}
          </div>
        )}

        {!loading && papers.length === 0 && (
          <p className="text-[14px] text-ink-muted leading-relaxed">
            No PDFs found in the docs folder yet.
          </p>
        )}

        {!loading && groups.length > 0 && (
          <div className="space-y-7">
            {groups.map(([cancerType, filenames]) => (
              <div key={cancerType}>
                <p className="label-caps text-[11px] text-ink-faint mb-2">{cancerType}</p>
                <div className="divide-y divide-rule">
                  {filenames.map((filename) => {
                    const { title } = getPaperInfo(filename);
                    const isHighlighted = highlighted.includes(filename);
                    return (
                      <Collapsible key={filename}>
                        <CollapsibleTrigger className="group flex w-full items-start gap-2.5 py-3 text-left">
                          <FileText
                            size={15}
                            weight={isHighlighted ? "fill" : "regular"}
                            className={cn(
                              "mt-0.5 shrink-0",
                              isHighlighted ? "text-accent" : "text-ink-faint group-hover:text-accent"
                            )}
                          />
                          <span
                            className={cn(
                              "flex-1 text-[14px] leading-snug",
                              isHighlighted ? "text-ink font-medium" : "text-ink-muted group-hover:text-accent"
                            )}
                          >
                            {title}
                          </span>
                          <CaretDown
                            size={12}
                            weight="bold"
                            className="mt-1 shrink-0 text-ink-faint transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-data-[state=open]:rotate-180"
                          />
                        </CollapsibleTrigger>
                        <CollapsibleContent className="overflow-hidden pb-3 pl-[26px] data-[state=open]:animate-[collapsible-down_0.25s_cubic-bezier(0.32,0.72,0,1)] data-[state=closed]:animate-[collapsible-up_0.25s_cubic-bezier(0.32,0.72,0,1)]">
                          <p className="text-[12px] font-mono text-ink-faint">{filename}</p>
                        </CollapsibleContent>
                      </Collapsible>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
