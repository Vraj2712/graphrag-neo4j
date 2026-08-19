export type Theme = "light" | "dark";

const THEME_KEY = "graphrag-theme";

/** Saved choice if present, otherwise the OS/browser preference. Mirrors
 * the inline script in index.html that sets the class before first paint —
 * keep the two in sync if this logic ever changes. */
export function getInitialTheme(): Theme {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // localStorage unavailable — fall through to system preference.
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // localStorage unavailable — theme just won't persist across visits.
  }
}
