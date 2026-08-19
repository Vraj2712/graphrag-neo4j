import { forwardRef } from "react";
import { BookOpen, Info, Moon, SidebarSimple, Sun } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import type { Theme } from "@/lib/theme";

interface TopBarProps {
  papersOpen: boolean;
  onTogglePapers: () => void;
  historyOpen: boolean;
  onToggleHistory: () => void;
  aboutOpen: boolean;
  onToggleAbout: () => void;
  theme: Theme;
  onToggleTheme: () => void;
}

export const TopBar = forwardRef<HTMLElement, TopBarProps>(
  (
    {
      papersOpen,
      onTogglePapers,
      historyOpen,
      onToggleHistory,
      aboutOpen,
      onToggleAbout,
      theme,
      onToggleTheme,
    },
    ref
  ) => {
    return (
      <header
        ref={ref}
        className="flex shrink-0 items-center justify-between border-b border-rule px-6 py-4 md:px-10"
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleHistory}
            aria-pressed={historyOpen}
            aria-label="Toggle conversation history"
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted transition-colors duration-200 hover:bg-ink/5 hover:text-accent"
          >
            <SidebarSimple size={17} weight="bold" />
          </button>

          <div>
            <p className="font-display text-lg font-bold leading-none text-ink">GraphRAG</p>
            <p className="label-caps text-[10px] mt-1">Multi-Cancer Prediction Research</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            className="flex h-8 w-8 items-center justify-center rounded-full text-ink-muted transition-colors duration-200 hover:bg-ink/5 hover:text-accent"
          >
            {theme === "dark" ? <Sun size={17} weight="bold" /> : <Moon size={17} weight="bold" />}
          </button>

          <Button
            type="button"
            variant="outline"
            size="chip"
            onClick={onToggleAbout}
            aria-pressed={aboutOpen}
            className="gap-1.5 font-normal"
          >
            <Info size={14} weight="bold" />
            About
          </Button>

          <Button
            type="button"
            variant="outline"
            size="chip"
            onClick={onTogglePapers}
            aria-pressed={papersOpen}
            className="gap-1.5 font-normal"
          >
            <BookOpen size={14} weight="bold" />
            Papers reviewed
          </Button>
        </div>
      </header>
    );
  }
);
TopBar.displayName = "TopBar";
