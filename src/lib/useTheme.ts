"use client";

// Theme hook — light/dark toggle.
// Source of truth: localStorage["ticketbox_theme"] ("light" | "dark");
// default = OS preference (prefers-color-scheme). The .dark class on <html>
// drives Tailwind's dark: variant (see globals.css @custom-variant).
// The inline script in layout.tsx applies the class before first paint to
// avoid a flash; this hook keeps React state in sync afterwards.

import { useCallback, useEffect, useState } from "react";

export type Theme = "light" | "dark";

const THEME_KEY = "ticketbox_theme";

function systemTheme(): Theme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function storedTheme(): Theme | null {
  if (typeof window === "undefined") return null;
  try {
    const v = window.localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

export function useTheme() {
  // Start with the stored/system theme; SSR-safe because the inline script
  // already set the class, and the effect below only syncs state.
  const [theme, setTheme] = useState<Theme>("light");

  useEffect(() => {
    // Theme is read from localStorage/matchMedia after mount — impossible during SSR
    // (the inline script in layout.tsx already paints the correct mode pre-first-paint).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(storedTheme() ?? systemTheme());
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: Theme = prev === "dark" ? "light" : "dark";
      try {
        window.localStorage.setItem(THEME_KEY, next);
      } catch {
        /* private mode etc. — theme still applies for this session */
      }
      return next;
    });
  }, []);

  return { theme, toggleTheme };
}
