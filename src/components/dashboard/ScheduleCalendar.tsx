"use client";

import Link from "next/link";
import { useState } from "react";
import { useProgress } from "@/lib/progress";
import { chapterStatus } from "@/lib/progress-model";
import {
  DAY_LABEL,
  DAYS,
  sessionsOn,
  type CourseKind,
  type Day,
  type Schedule,
  type Session,
} from "@/lib/schedule";
import type { ChapterRef } from "./types";

const KIND_LABEL: Record<CourseKind, string> = { wajib: "Wajib", pilihan: "Pilihan", umum: "Umum" };
const WEEKDAYS = DAYS.slice(0, 6);

/** Related chapters of a class, each showing how far it has been studied. */
function PrepChips({ slugs, chapters }: { slugs: string[]; chapters: ChapterRef[] }) {
  const progress = useProgress((state) => state.chapters);
  return (
    <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Materi persiapan di SemiLab">
      {slugs.map((slug) => {
        const chapter = chapters.find((c) => c.slug === slug);
        if (!chapter) return null;
        const status = chapterStatus(progress[slug]);
        const read = progress[slug]?.read ?? 0;
        return (
          <li key={slug}>
            <Link
              href={`/bab/${slug}`}
              title={`Bab ${chapter.number}: ${chapter.title}`}
              className={`inline-flex min-h-7 items-center gap-1 rounded-md border px-2 text-xs font-medium transition-colors hover:border-accent ${
                status === "selesai" ? "border-ok/40 bg-ok-soft text-ink" : "border-line bg-bg text-muted"
              }`}
            >
              {status === "selesai" ? (
                <svg aria-hidden viewBox="0 0 16 16" className="size-3 text-ok">
                  <path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="currentColor" strokeWidth="2" />
                </svg>
              ) : null}
              Bab {chapter.number}
              {status === "dibaca" && <span className="tabular-nums text-accent">{Math.round(read * 100)}%</span>}
              <span className="sr-only">
                {status === "selesai" ? ", selesai" : status === "dibaca" ? ", sedang dibaca" : ", belum dibuka"}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function SessionCard({ session, now, chapters }: { session: Session; now: boolean; chapters: ChapterRef[] }) {
  const { course } = session;
  return (
    <article
      className={`rounded-xl border p-3.5 ${
        now ? "border-accent bg-accent text-on-accent" : "border-line bg-bg"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="font-semibold leading-snug">{course.nama}</h4>
        {course.jenis && (
          <span
            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              now ? "bg-on-accent/15" : "bg-surface text-muted"
            }`}
          >
            {KIND_LABEL[course.jenis]}
          </span>
        )}
      </div>
      {course.terjemahan && (
        <p className={`text-sm ${now ? "opacity-85" : "text-muted"}`}>{course.terjemahan}</p>
      )}
      <p className={`mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs ${now ? "opacity-90" : "text-muted"}`}>
        <span className="tabular-nums">
          {session.startText}–{session.endText}
        </span>
        <span>Jam ke-{session.periods[0]}–{session.periods[1]}</span>
        {course.ruang && <span>Ruang {course.ruang}</span>}
        {course.dosen && <span>{course.dosen}</span>}
      </p>
      {course.bab && course.bab.length > 0 && !now && <PrepChips slugs={course.bab} chapters={chapters} />}
      {course.bab && course.bab.length > 0 && now && (
        <p className="mt-2 text-xs opacity-90">
          Materi terkait:{" "}
          {course.bab.map((slug, i) => {
            const chapter = chapters.find((c) => c.slug === slug)!;
            return (
              <span key={slug}>
                {i > 0 && ", "}
                <Link href={`/bab/${slug}`} className="underline underline-offset-2">
                  Bab {chapter.number}
                </Link>
              </span>
            );
          })}
        </p>
      )}
    </article>
  );
}

/** Timetable for one day at a time, with the current time marked on today. */
export function ScheduleCalendar({
  schedule,
  chapters,
  today,
  minutes,
}: {
  schedule: Schedule;
  chapters: ChapterRef[];
  today: Day;
  minutes: number;
}) {
  const [day, setDay] = useState<Day>(today === "minggu" ? "senin" : today);
  const sessions = sessionsOn(schedule, day);
  const isToday = day === today;
  const nowIndex = isToday ? sessions.findIndex((s) => minutes < s.end) : -1;
  const lineBefore = isToday ? (nowIndex === -1 ? sessions.length : nowIndex) : -1;

  return (
    <section aria-labelledby="kalender" className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <h2 id="kalender" className="text-lg font-semibold">
        Jadwal kuliah
      </h2>
      <p className="text-xs text-muted">{schedule.judul}</p>

      <div role="tablist" aria-label="Hari" className="mt-3 grid grid-cols-6 gap-1">
        {WEEKDAYS.map((d) => {
          const count = sessionsOn(schedule, d).length;
          const active = d === day;
          return (
            <button
              key={d}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setDay(d)}
              className={`flex min-h-12 flex-col items-center justify-center rounded-lg text-xs font-medium transition-colors ${
                active ? "bg-accent text-on-accent" : "text-muted hover:bg-bg hover:text-ink"
              }`}
            >
              {DAY_LABEL[d].slice(0, 3)}
              <span aria-hidden className="mt-1 flex h-1.5 gap-0.5">
                {Array.from({ length: count }, (_, i) => (
                  <span key={i} className={`size-1.5 rounded-full ${active ? "bg-on-accent" : "bg-accent"}`} />
                ))}
              </span>
              {d === today && <span className="sr-only">(hari ini)</span>}
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-sm font-medium">
        {DAY_LABEL[day]}
        {isToday && " · hari ini"}
        <span className="font-normal text-muted"> · {sessions.length ? `${sessions.length} kelas` : "tidak ada kelas"}</span>
      </p>

      <ol className="mt-3 space-y-3" role="tabpanel">
        {sessions.length === 0 && (
          <li className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">
            Hari bebas kuliah. Waktu yang pas untuk mengejar bab yang tertinggal.
          </li>
        )}
        {sessions.map((session, i) => {
          const running = isToday && session.start <= minutes && minutes < session.end;
          return (
            <li key={session.course.nama + session.start}>
              {i === lineBefore && !running && <NowLine minutes={minutes} />}
              <SessionCard session={session} now={running} chapters={chapters} />
            </li>
          );
        })}
        {lineBefore === sessions.length && sessions.length > 0 && (
          <li>
            <NowLine minutes={minutes} />
          </li>
        )}
      </ol>
      <p className="mt-4 text-xs text-muted">
        {schedule.kampus} · {schedule.program}. Waktu Taiwan.
      </p>
    </section>
  );
}

function NowLine({ minutes }: { minutes: number }) {
  const hh = String(Math.floor(minutes / 60)).padStart(2, "0");
  const mm = String(minutes % 60).padStart(2, "0");
  return (
    <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-accent">
      <span className="size-2 rounded-full bg-accent" />
      <span className="tabular-nums">Sekarang {hh}:{mm}</span>
      <span className="h-px flex-1 border-t border-dashed border-accent" />
    </div>
  );
}
