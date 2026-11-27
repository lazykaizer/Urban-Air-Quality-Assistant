import { useEffect, useState } from "react";

/** Active UI theme mode persisted in `localStorage`. */
export type ThemeMode = "dark" | "light";

const STORAGE_KEY = "uaqa-theme";

function readInitialTheme(): ThemeMode {
  if (typeof window === "undefined") return "dark";
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Ignore storage access errors in restricted browsing contexts.
  }
  return "dark";
}

/** Manages dark/light theme attribute on `<html>` with `localStorage` persistence. */
export function useTheme(): {
  readonly theme: ThemeMode;
  readonly toggleTheme: () => void;
} {
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Ignore storage write failures.
    }
  }, [theme]);

  const toggleTheme = (): void => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };

  return { theme, toggleTheme };
}
