"use client";

import Link from "next/link";
import { useHydrated, useProgress } from "@/lib/progress";
import { chapterStatus, continueTarget, isComplete, PASS_SCORE } from "@/lib/progress-model";

const percent = (fraction: number) => `${Math.round(fraction * 100)}%`;

/** Status chip on a chapter card: finished, or how far it has been read. */
export function ChapterBadge({ slug }: { slug: string }) {
  const hydrated = useHydrated();
  const chapter = useProgress((state) => state.chapters[slug]);
  if (!hydrated) return null;
  const status = chapterStatus(chapter);
  if (status === "selesai") {
    return (
      <span className="rounded-full bg-ok-soft px-2 py-0.5 text-xs font-semibold text-ok">
        Selesai
      </span>
    );
  }
  if (status === "dibaca") {
    return (
      <span className="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">
        Dibaca {percent(chapter!.read)}
      </span>
    );
  }
  return null;
}

const CTA = { baru: "Mulai belajar", dibaca: "Lanjutkan", selesai: "Baca lagi" } as const;

/** Call to action on a chapter card, matching what the reader has done. */
export function ChapterCardCta({ slug, minutes }: { slug: string; minutes: number }) {
  const hydrated = useHydrated();
  const chapter = useProgress((state) => state.chapters[slug]);
  const status = hydrated ? chapterStatus(chapter) : "baru";
  return (
    <p className="mt-4 text-sm font-medium text-accent">
      {CTA[status]} · {minutes} menit
    </p>
  );
}

/** Thin read-progress line at the bottom of a chapter card. */
export function ChapterCardBar({ slug }: { slug: string }) {
  const hydrated = useHydrated();
  const chapter = useProgress((state) => state.chapters[slug]);
  if (!hydrated || !chapter?.visitedAt) return null;
  const done = isComplete(chapter);
  return (
    <div aria-hidden className="mt-4 h-1 overflow-hidden rounded-full bg-bg">
      <div
        className={`h-full rounded-full ${done ? "bg-ok" : "bg-accent"}`}
        style={{ width: done ? "100%" : percent(chapter.read) }}
      />
    </div>
  );
}

type ChapterRef = { slug: string; number: number; title: string };

/** "Lanjutkan belajar": back to the last section read, or on to the next chapter. */
export function ContinueCard({ chapters }: { chapters: ChapterRef[] }) {
  const hydrated = useHydrated();
  const data = useProgress((state) => state);
  if (!hydrated) return null;

  const target = continueTarget(data, chapters.map((c) => c.slug));
  if (!target) return null;
  const chapter = chapters.find((c) => c.slug === target.slug)!;
  const href = `/bab/${chapter.slug}${target.sectionId ? `#${target.sectionId}` : ""}`;

  return (
    <section
      aria-labelledby="lanjutkan"
      className="mb-4 flex flex-col gap-4 rounded-2xl border border-accent bg-accent-soft p-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h2 id="lanjutkan" className="text-xs font-semibold uppercase tracking-wide text-accent">
          {target.next ? "Bab berikutnya" : "Lanjutkan belajar"}
        </h2>
        <p className="mt-1 text-lg font-semibold">
          Bab {chapter.number}: {chapter.title}
        </p>
        {target.sectionTitle && (
          <p className="text-sm text-muted">
            Terakhir di bagian “{target.sectionTitle}”
            {target.read > 0 && ` · ${percent(target.read)} dibaca`}
          </p>
        )}
      </div>
      <Link
        href={href}
        className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-accent px-5 font-medium text-on-accent hover:opacity-90"
      >
        {target.next && !target.sectionId ? "Mulai bab ini" : "Lanjutkan dari sini"}
      </Link>
    </section>
  );
}

export function ProgressSummary({ slugs }: { slugs: string[] }) {
  const hydrated = useHydrated();
  const chapters = useProgress((state) => state.chapters);
  const statuses = hydrated ? slugs.map((slug) => chapterStatus(chapters[slug])) : [];
  const done = statuses.filter((s) => s === "selesai").length;
  const reading = statuses.filter((s) => s === "dibaca").length;
  const total = slugs.length;

  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-sm font-medium">Progres belajar</p>
        <p className="text-sm tabular-nums text-muted">
          {done} dari {total} bab selesai
          {reading > 0 && ` · ${reading} sedang dibaca`}
        </p>
      </div>
      <div
        className="mt-3 h-2 overflow-hidden rounded-full bg-bg"
        role="progressbar"
        aria-label="Progres belajar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-500"
          style={{ width: `${(done / total) * 100}%` }}
        />
      </div>
      <p className="mt-3 text-xs text-muted">
        Progres tersimpan di browser ini. Sebuah bab selesai kalau minimal{" "}
        {percent(PASS_SCORE)} soal kuisnya dijawab benar.
      </p>
    </div>
  );
}
