"use client";

import Link from "next/link";
import { useAccount } from "@/lib/account";
import { useHydrated, useProgress } from "@/lib/progress";
import { chapterStatus, continueTarget, PASS_SCORE } from "@/lib/progress-model";

const percent = (fraction: number) => `${Math.round(fraction * 100)}%`;

const STATUS_TEXT = { baru: "belum dibuka", dibaca: "sedang dibaca", selesai: "selesai" } as const;

/**
 * Round marker in front of a chapter row: its number while new, a ring
 * filling up while it is read, a check once the quiz is passed.
 */
export function ChapterMarker({ slug, number }: { slug: string; number: number }) {
  const hydrated = useHydrated();
  const chapter = useProgress((state) => state.chapters[slug]);
  const status = hydrated ? chapterStatus(chapter) : "baru";
  const read = chapter?.read ?? 0;
  const label = status === "dibaca" ? `, ${percent(read)} dibaca` : `, ${STATUS_TEXT[status]}`;

  if (status === "selesai") {
    return (
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ok text-on-accent">
        <svg aria-hidden viewBox="0 0 16 16" className="size-4">
          <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="sr-only">{label}</span>
      </span>
    );
  }
  // Circumference of r = 16 in a 36 × 36 box.
  const length = 2 * Math.PI * 16;
  return (
    <span className="relative grid size-9 shrink-0 place-items-center">
      <svg aria-hidden viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
        <circle cx="18" cy="18" r="16" fill="none" strokeWidth="2.5" className="stroke-line" />
        {status === "dibaca" && (
          <circle
            cx="18"
            cy="18"
            r="16"
            fill="none"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={`${Math.max(read, 0.04) * length} ${length}`}
            className="stroke-accent"
          />
        )}
      </svg>
      <span className={`text-sm font-semibold tabular-nums ${status === "dibaca" ? "text-accent" : "text-muted"}`}>
        {number}
      </span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

/** "2 dari 4 bab selesai" for one part, shown once anything in it is started. */
export function PartProgress({ slugs }: { slugs: string[] }) {
  const hydrated = useHydrated();
  const chapters = useProgress((state) => state.chapters);
  if (!hydrated) return null;
  const statuses = slugs.map((slug) => chapterStatus(chapters[slug]));
  if (statuses.every((s) => s === "baru")) return null;
  const done = statuses.filter((s) => s === "selesai").length;
  return (
    <div className="mt-4">
      <p className="text-sm tabular-nums text-muted">
        {done} dari {slugs.length} bab selesai
      </p>
      <div aria-hidden className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-ok" style={{ width: `${(done / slugs.length) * 100}%` }} />
      </div>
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

/** Course-wide progress. Hidden until something has been started, so a first visit is not greeted by a zero. */
export function ProgressSummary({ slugs }: { slugs: string[] }) {
  const hydrated = useHydrated();
  const chapters = useProgress((state) => state.chapters);
  const signedIn = useAccount((state) => state.user !== null);
  if (!hydrated) return null;
  const statuses = slugs.map((slug) => chapterStatus(chapters[slug]));
  const done = statuses.filter((s) => s === "selesai").length;
  const reading = statuses.filter((s) => s === "dibaca").length;
  if (done + reading === 0) return null;
  const total = slugs.length;

  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="shrink-0 text-sm font-medium">Progres belajar</p>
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
          className="h-full rounded-full bg-accent transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${(done / total) * 100}%` }}
        />
      </div>
      <p className="mt-3 text-xs text-muted">
        Progres tersimpan {signedIn ? "di akunmu" : "di browser ini"}. Sebuah bab selesai kalau minimal{" "}
        {percent(PASS_SCORE)} soal kuisnya dijawab benar.
      </p>
    </div>
  );
}
