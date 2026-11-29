"use client";

import { useSyncExternalStore } from "react";
import { syncThemeColor, THEME_KEY } from "@/lib/theme";

type Theme = "system" | "light" | "dark";

const ORDER: Theme[] = ["system", "light", "dark"];
const LABEL: Record<Theme, string> = {
  system: "Tema mengikuti sistem",
  light: "Tema terang",
  dark: "Tema gelap",
};

const listeners = new Set<() => void>();

function read(): Theme {
  const value = document.documentElement.getAttribute("data-theme");
  return value === "light" || value === "dark" ? value : "system";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function apply(theme: Theme) {
  const root = document.documentElement;
  try {
    if (theme === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Private mode: the choice still applies to this page.
  }
  if (theme === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", theme);
  syncThemeColor(theme);
  listeners.forEach((listener) => listener());
}

function Icon({ theme }: { theme: Theme }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const };
  if (theme === "light") {
    return (
      <svg aria-hidden viewBox="0 0 24 24" className="size-5">
        <circle cx="12" cy="12" r="4" {...common} />
        <path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" {...common} />
      </svg>
    );
  }
  if (theme === "dark") {
    return (
      <svg aria-hidden viewBox="0 0 24 24" className="size-5">
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" {...common} />
      </svg>
    );
  }
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-5">
      <rect x="3" y="4" width="18" height="12" rx="2" {...common} />
      <path d="M8 20h8m-4-4v4" {...common} />
    </svg>
  );
}

/** Cycles system → light → dark. */
export function ThemeToggle() {
  // The server cannot know the choice; it renders "system" and the client corrects it.
  const theme = useSyncExternalStore(subscribe, read, () => "system" as Theme);
  const next = ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length];
  return (
    <button
      type="button"
      onClick={() => apply(next)}
      title={`${LABEL[theme]}. Klik untuk: ${LABEL[next].toLowerCase()}.`}
      aria-label={`${LABEL[theme]}. Ganti ke ${LABEL[next].toLowerCase()}.`}
      className="grid size-10 place-items-center rounded-lg text-muted hover:bg-surface hover:text-ink"
    >
      <Icon theme={theme} />
    </button>
  );
}
