"use client";

import { useEffect, useState } from "react";

export type Theme = "light" | "dark";
const KEY = "wander:theme";
const COLORS: Record<Theme, string> = { dark: "#1c1c1c", light: "#fbfbfb" };

/**
 * Runs inline in <head> before first paint (see app/layout.tsx), so the page never flashes the
 * wrong theme. Uses the saved choice, else the system preference.
 */
export const themeScript = `(function(){try{var t=localStorage.getItem("${KEY}");if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: light)").matches?"light":"dark";document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme="dark";}})();`;

function apply(t: Theme, animate: boolean) {
  const root = document.documentElement;
  if (animate) {
    root.classList.add("theme-fade");
    window.setTimeout(() => root.classList.remove("theme-fade"), 320);
  }
  root.dataset.theme = t;
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", COLORS[t]));
}

/** Current theme (null until mounted) and a toggle. Follows the system until the user picks. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => {
    setTheme(document.documentElement.dataset.theme === "light" ? "light" : "dark");
    const mq = matchMedia("(prefers-color-scheme: light)");
    const onSystem = () => {
      if (localStorage.getItem(KEY)) return; // the user chose explicitly
      const t: Theme = mq.matches ? "light" : "dark";
      apply(t, true);
      setTheme(t);
    };
    mq.addEventListener("change", onSystem);
    return () => mq.removeEventListener("change", onSystem);
  }, []);
  const toggle = () => {
    const t: Theme = theme === "light" ? "dark" : "light";
    try {
      localStorage.setItem(KEY, t);
    } catch {}
    apply(t, true);
    setTheme(t);
  };
  return { theme, toggle };
}
