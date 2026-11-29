"use client";

import Link from "next/link";
import { useProgress } from "@/lib/progress";
import { REVIEW_AFTER_DAYS, reviewList } from "@/lib/progress-model";
import { classStatus, DAY_LABEL, teachers, type Schedule } from "@/lib/schedule";
import type { ChapterRef } from "./types";

const greeting = (minutes: number) =>
  minutes < 11 * 60 ? "Selamat pagi" : minutes < 15 * 60 ? "Selamat siang" : minutes < 18 * 60 ? "Selamat sore" : "Selamat malam";

const duration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h} jam${m ? ` ${m} menit` : ""}` : `${m} menit`;
};

/** Greeting, today's date, and the class running now or coming next. */
export function TodayHeader({
  schedule,
  timeZone,
  name,
  now,
  minutes,
}: {
  /** Null while the account's timetable is loading or when it has none. */
  schedule: Schedule | null;
  timeZone: string;
  name: string | null;
  now: number;
  minutes: number;
}) {
  const status = schedule ? classStatus(schedule, new Date(now)) : null;
  const date = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: schedule?.zona_waktu ?? timeZone,
  }).format(now);

  let line: React.ReactNode = status ? "Tidak ada kelas di jadwal minggu ini." : "Selamat belajar.";
  if (status?.kind === "now") {
    const { course } = status.session;
    line = (
      <>
        Sedang berlangsung: <strong className="text-ink">{course.nama}</strong>
        {course.ruang && ` di ${course.ruang}`}, selesai {status.session.endText} (sisa {duration(status.minutesLeft)}).
      </>
    );
  } else if (status?.kind === "next") {
    const { course, day, startText } = status.session;
    const when =
      status.daysAhead === 0
        ? `hari ini pukul ${startText}, ${duration(status.minutesUntil)} lagi`
        : status.daysAhead === 1
          ? `besok pukul ${startText}`
          : `${DAY_LABEL[day]} pukul ${startText}`;
    line = (
      <>
        Kelas berikutnya: <strong className="text-ink">{course.nama}</strong>, {when}
        {course.ruang && ` di ${course.ruang}`}.
      </>
    );
  }

  return (
    <header className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <p className="text-sm text-muted">{date}</p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight">
        {greeting(minutes)}
        {name ? `, ${name}` : ""}!
      </h1>
      <p className="mt-2 text-muted">{line}</p>
    </header>
  );
}

/** Chapters worth revisiting: failed quizzes and finished chapters due for review. */
export function ReviewList({ chapters, now }: { chapters: ChapterRef[]; now: number }) {
  const data = useProgress((state) => state);
  const items = reviewList(data, chapters.map((c) => c.slug), now).slice(0, 5);
  return (
    <section aria-labelledby="ulang" className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <h2 id="ulang" className="text-lg font-semibold">
        Perlu diulang
      </h2>
      <p className="text-sm text-muted">
        Kuis yang belum lulus, dan bab yang terakhir diuji lebih dari {REVIEW_AFTER_DAYS} hari lalu. Mengulang
        dengan jeda membuat materi lebih awet diingat.
      </p>
      {items.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed border-line p-4 text-sm text-muted">
          Belum ada yang perlu diulang. Bab yang kuisnya sudah dikerjakan akan muncul di sini pada waktunya.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {items.map((item) => {
            const chapter = chapters.find((c) => c.slug === item.slug)!;
            const best = Math.round((data.chapters[item.slug]?.quizBest ?? 0) * 100);
            return (
              <li key={item.slug}>
                <Link
                  href={`/bab/${item.slug}#kuis`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-bg p-3 hover:border-accent"
                >
                  <span>
                    <span className="block text-sm font-medium">
                      Bab {chapter.number}: {chapter.title}
                    </span>
                    <span className="text-xs text-muted">
                      {item.reason === "belum-lulus"
                        ? `Kuis belum lulus · skor terbaik ${best}`
                        : `Terakhir diuji ${item.daysAgo} hari lalu`}
                    </span>
                  </span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
                      item.reason === "belum-lulus" ? "bg-warm-soft text-warm" : "bg-accent-soft text-accent"
                    }`}
                  >
                    {item.reason === "belum-lulus" ? "Coba lagi" : "Ulang"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

const initials = (name: string) =>
  name
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

/** Lecturers from the timetable, with what and where they teach. */
export function TeacherList({ schedule }: { schedule: Schedule }) {
  const list = teachers(schedule);
  return (
    <section aria-labelledby="dosen" className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <h2 id="dosen" className="text-lg font-semibold">
        Dosen
      </h2>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {list.map((teacher) => (
          <li key={teacher.name} className="flex items-start gap-3 rounded-xl border border-line bg-bg p-3">
            <span
              aria-hidden
              className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-semibold text-accent"
            >
              {initials(teacher.name)}
            </span>
            <span className="min-w-0">
              <span className="block font-medium">{teacher.name}</span>
              {teacher.courses.map((course) => (
                <span key={course.nama} className="block text-xs text-muted">
                  {course.nama}
                  {course.jadwal.length > 0 && ` · ${course.jadwal.map((slot) => DAY_LABEL[slot.hari]).join(", ")}`}
                </span>
              ))}
              {teacher.rooms.length > 0 && (
                <span className="block text-xs text-muted">Ruang {teacher.rooms.join(", ")}</span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
