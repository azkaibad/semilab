"use client";

import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  migrate,
  recordQuiz,
  recordReading,
  recordVisit,
  type ProgressData,
} from "./progress-model";

type ProgressState = ProgressData & {
  visit: (slug: string) => void;
  read: (slug: string, fraction: number, section?: { id: string; title: string }) => void;
  quiz: (slug: string, score: number) => void;
};

/** Learning progress, saved in this browser's localStorage. */
export const useProgress = create<ProgressState>()(
  persist(
    (set) => ({
      chapters: {},
      activity: {},
      visit: (slug) => set((state) => recordVisit(state, slug, Date.now())),
      read: (slug, fraction, section) => set((state) => recordReading(state, slug, fraction, section)),
      quiz: (slug, score) => set((state) => recordQuiz(state, slug, score, Date.now())),
    }),
    {
      name: "semilab-progress",
      version: 2,
      migrate: (persisted, version) => migrate(persisted, version),
      partialize: ({ chapters, lastSlug, activity }) => ({ chapters, lastSlug, activity }),
    },
  ),
);

const noop = () => () => {};

/** False during server render and hydration, true afterwards. */
export function useHydrated() {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}

function subscribeReducedMotion(callback: () => void) {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

export function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false,
  );
}
