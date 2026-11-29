"use client";

import { useEffect } from "react";
import { create } from "zustand";
import { useProgress } from "@/lib/progress";

export type TocItem = { id: string; title: string };

/** Where the reader is in the open chapter. Not saved; the progress store keeps the summary. */
const useReading = create<{ active: string | null; fraction: number }>(() => ({
  active: null,
  fraction: 0,
}));

/** Distance from the top of the viewport at which a heading counts as "current". */
const ACTIVE_OFFSET = 120;

/**
 * Follows scrolling in a chapter: which section is on screen and how far
 * the reader has got. Saves both to the progress store so the home page can
 * offer "Lanjutkan dari sini".
 */
export function ChapterTracker({ slug, items }: { slug: string; items: TocItem[] }) {
  const visit = useProgress((state) => state.visit);
  const read = useProgress((state) => state.read);

  useEffect(() => {
    visit(slug);
    const article = document.getElementById("isi-bab");
    if (!article) return;

    let frame = 0;
    let lastSaved = { id: "", fraction: -1 };

    const measure = () => {
      frame = 0;
      const rect = article.getBoundingClientRect();
      const fraction = Math.min(1, Math.max(0, (window.innerHeight - rect.top) / rect.height));

      let active: TocItem | null = null;
      for (const item of items) {
        const heading = document.getElementById(item.id);
        if (heading && heading.getBoundingClientRect().top <= ACTIVE_OFFSET) active = item;
      }
      useReading.setState({ active: active?.id ?? null, fraction });

      // Save only meaningful changes, not every scroll event.
      const id = active?.id ?? "";
      if (id !== lastSaved.id || fraction - lastSaved.fraction >= 0.02) {
        lastSaved = { id, fraction };
        read(slug, fraction, active ?? undefined);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [slug, items, visit, read]);

  return null;
}

/** Thin bar under the site header showing how much of the chapter is read. */
export function ReadingBar() {
  const fraction = useReading((state) => state.fraction);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-14 z-20 h-0.5">
      <div
        className="h-full origin-left bg-accent transition-transform duration-150 ease-out motion-reduce:transition-none"
        style={{ transform: `scaleX(${fraction})` }}
      />
    </div>
  );
}

function TocList({ items }: { items: TocItem[] }) {
  const active = useReading((state) => state.active);
  return (
    <ol className="space-y-0.5 border-l border-line text-sm">
      {items.map((item) => {
        const current = item.id === active;
        return (
          <li key={item.id}>
            <a
              href={`#${item.id}`}
              aria-current={current ? "location" : undefined}
              className={`-ml-px block border-l-2 py-1.5 pl-3 pr-2 leading-snug transition-colors ${
                current
                  ? "border-accent font-medium text-ink"
                  : "border-transparent text-muted hover:border-line hover:text-ink"
              }`}
            >
              {item.title}
            </a>
          </li>
        );
      })}
    </ol>
  );
}

/** Sticky contents list beside the chapter on wide screens. */
export function TocSidebar({ items }: { items: TocItem[] }) {
  return (
    <nav aria-label="Daftar isi bab" className="sticky top-24 max-h-[calc(100vh-7rem)] overflow-y-auto pb-6">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">Di bab ini</p>
      <TocList items={items} />
    </nav>
  );
}

/** Collapsible contents list at the top of the chapter on narrow screens. */
export function TocDisclosure({ items }: { items: TocItem[] }) {
  return (
    <details className="group mt-4 rounded-2xl border border-line bg-surface xl:hidden">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-5 text-sm font-medium [&::-webkit-details-marker]:hidden">
        Daftar isi · {items.length} bagian
        <svg aria-hidden viewBox="0 0 20 20" className="size-4 text-muted transition-transform group-open:rotate-180">
          <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </summary>
      <nav aria-label="Daftar isi bab" className="px-5 pb-4">
        <TocList items={items} />
      </nav>
    </details>
  );
}
