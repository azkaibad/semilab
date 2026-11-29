"use client";

import Link from "next/link";
import { classPrep, type PrepItem } from "@/lib/class-prep";
import { useProgress } from "@/lib/progress";
import { PASS_SCORE } from "@/lib/progress-model";
import { DAY_LABEL, type Schedule } from "@/lib/schedule";
import type { ChapterRef } from "./types";

const percent = (fraction: number) => `${Math.round(fraction * 100)}%`;

function when(item: PrepItem) {
  const { session, running, daysAhead } = item;
  if (running) return { day: "Sekarang", time: `s.d. ${session.endText}` };
  const day = daysAhead === 0 ? "Hari ini" : daysAhead === 1 ? "Besok" : DAY_LABEL[session.day];
  return { day, time: session.startText };
}

type Step = { title: string; detail: string; href?: string; cta?: string };

function describe(item: PrepItem, chapterOf: (slug: string) => ChapterRef): Step {
  const { action } = item;
  if (action.kind === "siap") {
    return { title: "Siap untuk kelas ini", detail: "Semua bab terkait sudah lulus dan baru saja diuji." };
  }
  const chapter = chapterOf(action.slug);
  const name = `Bab ${chapter.number}: ${chapter.title}`;
  const base = `/bab/${chapter.slug}`;
  switch (action.kind) {
    case "baca":
      return { title: `Baca ${name}`, detail: `Belum dibuka · ±${action.minutes} menit`, href: base, cta: "Mulai baca" };
    case "lanjut":
      return {
        title: `Lanjutkan ${name}`,
        detail: [
          `${percent(action.read)} dibaca`,
          action.sectionTitle && `terakhir di “${action.sectionTitle}”`,
          `sisa ±${action.minutes} menit`,
        ]
          .filter(Boolean)
          .join(" · "),
        href: action.sectionId ? `${base}#${action.sectionId}` : base,
        cta: "Lanjutkan",
      };
    case "kuis":
      return action.attempts === 0
        ? {
            title: `Kerjakan kuis ${name}`,
            detail: "Babnya sudah dibaca. Kuis memastikan materinya benar-benar dipahami.",
            href: `${base}#kuis`,
            cta: "Kerjakan kuis",
          }
        : {
            title: `Coba lagi kuis ${name}`,
            detail: `Skor terbaik ${percent(action.best ?? 0)} · lulus mulai ${percent(PASS_SCORE)}`,
            href: `${base}#kuis`,
            cta: "Coba lagi",
          };
    case "ulang":
      return {
        title: `Ulang ${name}`,
        detail: `Semua bab terkait sudah lulus · kuis ini terakhir dikerjakan ${action.daysAgo} hari lalu`,
        href: `${base}#kuis`,
        cta: "Ulang kuis",
      };
  }
}

/** One small bar per linked chapter, filled once its quiz is passed. */
function CourseProgress({ done, total }: { done: number; total: number }) {
  return (
    <span className="mt-2 flex items-center gap-2 text-xs text-muted">
      <span aria-hidden className="flex gap-0.5">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`h-1.5 w-4 rounded-full ${i < done ? "bg-ok" : "bg-line"}`} />
        ))}
      </span>
      <span className="tabular-nums">
        {done} dari {total} bab terkait lulus
      </span>
    </span>
  );
}

/**
 * "Persiapan kelas": for the next classes linked to chapters, the one thing
 * to do before each: read, carry on, take the quiz, or review.
 */
export function ClassPrep({
  schedule,
  chapters,
  now,
  editable,
}: {
  schedule: Schedule;
  chapters: ChapterRef[];
  now: number;
  /** The timetable belongs to the learner, so they can link chapters to it. */
  editable: boolean;
}) {
  const data = useProgress((state) => state);
  const items = classPrep(schedule, data, chapters, now);
  const chapterOf = (slug: string) => chapters.find((c) => c.slug === slug)!;

  if (items.length === 0) {
    if (!editable) return null;
    return (
      <section aria-labelledby="persiapan" className="rounded-2xl border border-dashed border-line bg-surface p-4 sm:p-5">
        <h2 id="persiapan" className="text-lg font-semibold">
          Persiapan kelas
        </h2>
        <p className="mt-1 text-sm text-muted">
          Belum ada mata kuliah yang terhubung ke bab SemiLab.{" "}
          <Link href="/dasbor/jadwal" className="text-accent underline underline-offset-2">
            Pilih bab terkait di jadwalmu
          </Link>{" "}
          agar saran persiapan muncul di sini.
        </p>
      </section>
    );
  }

  return (
    <section aria-labelledby="persiapan" className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <h2 id="persiapan" className="text-lg font-semibold">
        Persiapan kelas
      </h2>
      <p className="text-sm text-muted">Satu langkah sebelum setiap kelas berikutnya, dari bab yang terkait.</p>
      <ol className="mt-3 space-y-2">
        {items.map((item) => {
          const time = when(item);
          const step = describe(item, chapterOf);
          const { course } = item.session;
          return (
            <li
              key={course.nama}
              className={`flex flex-col gap-3 rounded-xl border p-3 sm:flex-row sm:items-center ${
                item.running ? "border-accent bg-accent-soft" : "border-line bg-bg"
              }`}
            >
              <div className="flex shrink-0 items-baseline gap-2 sm:w-20 sm:flex-col sm:gap-0">
                <span className={`text-sm font-semibold ${item.running ? "text-accent" : ""}`}>{time.day}</span>
                <span className="text-xs tabular-nums text-muted">{time.time}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs text-muted">
                  {course.nama}
                  {course.ruang && ` · ${course.ruang}`}
                </p>
                <p className="font-medium leading-snug">{step.title}</p>
                <p className="text-sm text-muted">{step.detail}</p>
                <CourseProgress done={item.done} total={item.total} />
              </div>
              {step.href && (
                <Link
                  href={step.href}
                  className="inline-flex min-h-10 shrink-0 items-center justify-center self-start rounded-xl border border-accent/40 px-4 text-sm font-medium text-accent hover:bg-accent-soft sm:self-auto"
                >
                  {step.cta}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
