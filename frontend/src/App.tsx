import { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { TopBar } from "@/components/TopBar";
import { Header } from "@/components/Header";
import { ChatInput, type ChatInputHandle } from "@/components/ChatInput";
import { ExampleChips } from "@/components/ExampleChips";
import { ConversationThread } from "@/components/ConversationThread";
import { PapersDrawer } from "@/components/PapersDrawer";
import { HistorySidebar } from "@/components/HistorySidebar";
import { AboutDrawer } from "@/components/AboutDrawer";
import { BackgroundPaths } from "@/components/BackgroundPaths";
import { askQuestion, fetchPapers } from "@/lib/api";
import { cn } from "@/lib/utils";
import { applyTheme, getInitialTheme, type Theme } from "@/lib/theme";
import type { Turn } from "@/types";

gsap.registerPlugin(useGSAP);

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const STORAGE_KEY = "graphrag-conversation";

function loadTurns(): Turn[] {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Turn[];
    if (!Array.isArray(parsed)) return [];
    // A turn stuck in "loading" means the page was refreshed mid-request —
    // that request is gone, so surface it as interrupted rather than a
    // spinner that will never resolve.
    return parsed.map((t) =>
      t.status === "loading" ? { ...t, status: "error", error: "Interrupted by a page refresh" } : t
    );
  } catch {
    return [];
  }
}

export default function App() {
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>(loadTurns);
  const [papersOpen, setPapersOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(true);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  const [allPapers, setAllPapers] = useState<string[]>([]);
  const [papersLoading, setPapersLoading] = useState(true);

  const rootRef = useRef<HTMLDivElement>(null);
  const topBarRef = useRef<HTMLElement>(null);
  const historySidebarRef = useRef<HTMLElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const chatInputRef = useRef<ChatInputHandle>(null);
  const entryRefs = useRef(new Map<string, HTMLElement>());

  const busy = turns.some((t) => t.status === "loading");
  const latestPapers = turns.length > 0 ? turns[turns.length - 1].papers ?? [] : [];

  useEffect(() => {
    fetchPapers()
      .then(setAllPapers)
      .catch(() => setAllPapers([]))
      .finally(() => setPapersLoading(false));
  }, []);

  // Applies the .dark class + persists the choice. The initial class is
  // already set by an inline script in index.html (before first paint) —
  // this just keeps it in sync as the user toggles.
  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  // Persist the thread on every change, in sessionStorage rather than
  // localStorage: it survives a refresh within this tab (read back by
  // loadTurns above) but clears on its own once the tab/window closes.
  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(turns));
    } catch {
      // sessionStorage unavailable (e.g. private browsing) — conversation
      // just won't persist across a refresh.
    }
  }, [turns]);

  // Entrance: the shell (history sidebar, top bar, composer) settles in on
  // load. Motivated by hierarchy — it frames the app once, on first paint.
  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      const targets = [historySidebarRef.current, topBarRef.current, composerRef.current];
      gsap.set(targets, { opacity: 0, y: 12 });
      gsap.to(targets, {
        opacity: 1,
        y: 0,
        duration: 0.6,
        ease: "power2.out",
        stagger: 0.1,
      });
    },
    { scope: rootRef }
  );

  // Auto-scroll the thread to the latest turn whenever it changes — a new
  // question appended, or an answer landing — while the composer stays put.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [turns]);

  const registerEntryRef = useCallback((id: string, el: HTMLElement | null) => {
    if (el) entryRefs.current.set(id, el);
    else entryRefs.current.delete(id);
  }, []);

  function scrollToTurn(id: string) {
    entryRefs.current.get(id)?.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : "smooth",
      block: "start",
    });
  }

  function toggleTheme() {
    setTheme((t) => (t === "dark" ? "light" : "dark"));
  }

  async function runQuestion(q: string) {
    const trimmed = q.trim();
    if (!trimmed || busy) return;

    const id = crypto.randomUUID();
    setTurns((prev) => [...prev, { id, question: trimmed, status: "loading" }]);

    try {
      const result = await askQuestion(trimmed);
      setTurns((prev) =>
        prev.map((t) =>
          t.id === id
            ? { ...t, status: "done", answer: result.answer, facts: result.graph_facts, papers: result.papers }
            : t
        )
      );
    } catch (e) {
      const message = e instanceof Error ? e.message : "unknown error";
      setTurns((prev) => prev.map((t) => (t.id === id ? { ...t, status: "error", error: message } : t)));
    }
  }

  function handleSend() {
    runQuestion(question);
    setQuestion("");
  }

  function handlePickExample(q: string) {
    setQuestion("");
    runQuestion(q);
    chatInputRef.current?.focus();
  }

  return (
    <div ref={rootRef} className="flex h-[100dvh] overflow-hidden">
      <BackgroundPaths />

      <HistorySidebar
        ref={historySidebarRef}
        open={historyOpen}
        turns={turns}
        onSelect={scrollToTurn}
      />

      <div className="flex flex-1 flex-col overflow-hidden">
        <TopBar
          ref={topBarRef}
          papersOpen={papersOpen}
          onTogglePapers={() => setPapersOpen((v) => !v)}
          historyOpen={historyOpen}
          onToggleHistory={() => setHistoryOpen((v) => !v)}
          aboutOpen={aboutOpen}
          onToggleAbout={() => setAboutOpen((v) => !v)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />

        <div ref={scrollRef} className="flex-1 overflow-y-auto">
          <div
            className={cn(
              "mx-auto max-w-3xl px-6 py-10",
              turns.length === 0 && "flex min-h-full flex-col justify-center"
            )}
          >
            {turns.length === 0 ? (
              <Header />
            ) : (
              <ConversationThread turns={turns} registerRef={registerEntryRef} />
            )}
          </div>
        </div>

        <div ref={composerRef} className="shrink-0 border-t border-rule px-6 py-5 md:px-10">
          <div className="mx-auto max-w-3xl">
            {turns.length === 0 && <ExampleChips onPick={handlePickExample} disabled={busy} />}
            <ChatInput
              ref={chatInputRef}
              value={question}
              onChange={setQuestion}
              onSend={handleSend}
              loading={busy}
            />
          </div>
        </div>
      </div>

      <PapersDrawer
        open={papersOpen}
        onOpenChange={setPapersOpen}
        papers={allPapers}
        loading={papersLoading}
        highlighted={latestPapers}
      />

      <AboutDrawer open={aboutOpen} onOpenChange={setAboutOpen} />
    </div>
  );
}
