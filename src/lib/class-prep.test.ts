import { describe, expect, it } from "vitest";
import { classPrep, prepAction } from "./class-prep";
import { chapters } from "./curriculum";
import type { ChapterProgress, ProgressData } from "./progress-model";
import { upcomingSessions } from "./schedule";
import { loadSchedule } from "./schedule-data";

const schedule = loadSchedule();
/** A moment in Taipei time (UTC+8, no daylight saving). */
const taipei = (iso: string) => new Date(`${iso}+08:00`);
const DAY = 86_400_000;
const NOW = taipei("2026-11-24T18:00:00").getTime(); // Tuesday evening

const minutes = (slug: string) => ({ a: 30, b: 20, c: 40 })[slug as "a" | "b" | "c"];
const progress = (chapters: Record<string, Partial<ChapterProgress>>): ProgressData => ({
  chapters: Object.fromEntries(
    Object.entries(chapters).map(([slug, c]) => [slug, { read: 0, quizAttempts: 0, ...c }]),
  ),
});

describe("prepAction", () => {
  it("asks to read the first chapter nobody has opened", () => {
    expect(prepAction(["a", "b"], progress({}), minutes, NOW)).toEqual({ kind: "baca", slug: "a", minutes: 30 });
  });

  it("follows the timetable's order, skipping chapters already passed", () => {
    const data = progress({ a: { read: 1, quizAttempts: 1, quizBest: 1, completedAt: NOW } });
    expect(prepAction(["a", "b"], data, minutes, NOW)).toMatchObject({ kind: "baca", slug: "b" });
  });

  it("resumes a chapter half read, with the time left rounded up to 5 minutes", () => {
    const data = progress({ c: { visitedAt: NOW, read: 0.55, sectionId: "difusi", sectionTitle: "Difusi" } });
    expect(prepAction(["c"], data, minutes, NOW)).toEqual({
      kind: "lanjut",
      slug: "c",
      read: 0.55,
      minutes: 20, // 40 × 0.45 = 18 → 20
      sectionId: "difusi",
      sectionTitle: "Difusi",
    });
  });

  it("treats a chapter opened but not scrolled as not started", () => {
    const data = progress({ a: { visitedAt: NOW, read: 0 } });
    expect(prepAction(["a"], data, minutes, NOW)).toMatchObject({ kind: "baca" });
  });

  it("moves on to the quiz once the chapter is read", () => {
    const data = progress({ a: { visitedAt: NOW, read: 0.95 } });
    expect(prepAction(["a"], data, minutes, NOW)).toEqual({ kind: "kuis", slug: "a", attempts: 0 });
  });

  it("asks to retry a failed quiz even if the reading was not finished", () => {
    const data = progress({ a: { read: 0.4, quizAttempts: 2, quizBest: 0.6 } });
    expect(prepAction(["a"], data, minutes, NOW)).toEqual({ kind: "kuis", slug: "a", attempts: 2, best: 0.6 });
  });

  it("offers the chapter tested longest ago once every chapter is passed", () => {
    const passed = (daysAgo: number) => ({ read: 1, quizAttempts: 1, quizBest: 1, completedAt: 0, lastQuizAt: NOW - daysAgo * DAY });
    const data = progress({ a: passed(9), b: passed(15), c: passed(3) });
    expect(prepAction(["a", "b", "c"], data, minutes, NOW)).toEqual({ kind: "ulang", slug: "b", daysAgo: 15 });
  });

  it("says the class is covered when everything was passed recently", () => {
    const data = progress({ a: { read: 1, quizAttempts: 1, quizBest: 1, completedAt: NOW - DAY, lastQuizAt: NOW - DAY } });
    expect(prepAction(["a"], data, minutes, NOW)).toEqual({ kind: "siap" });
  });
});

describe("upcomingSessions", () => {
  it("starts with the class in progress and drops classes already over", () => {
    const list = upcomingSessions(schedule, taipei("2026-11-24T14:00:00"));
    expect(list[0]).toMatchObject({ running: true, daysAhead: 0 });
    expect(list[0].session.course.nama).toBe("Semiconductor Manufacturing Technology");
    // Tuesday's Chinese class (10:10–12:00) is over.
    expect(list.some((u) => u.daysAhead === 0 && u.session.course.nama === "Chinese")).toBe(false);
  });

  it("covers a full week", () => {
    const list = upcomingSessions(schedule, taipei("2026-11-24T18:00:00"));
    expect(list.at(-1)).toMatchObject({ daysAhead: 6 }); // next Monday
    expect(list.every((u, i) => i === 0 || u.minutesUntil >= list[i - 1].minutesUntil)).toBe(true);
  });
});

describe("classPrep on the real timetable", () => {
  const items = classPrep(schedule, { chapters: {} }, chapters, NOW);

  it("lists the next three classes that have chapters, skipping the others", () => {
    expect(items.map((i) => [i.session.course.nama, i.daysAhead])).toEqual([
      ["Vacuum and Thin Film Applications", 1],
      ["Semiconductor Component Physics", 2],
      ["Practical Project (Part 1)", 3],
    ]);
  });

  it("points a new learner at the first linked chapter with its reading time", () => {
    const first = chapters.find((c) => c.slug === "pengantar-thin-film")!;
    expect(items[0].action).toEqual({ kind: "baca", slug: "pengantar-thin-film", minutes: first.minutes });
    expect(items[0]).toMatchObject({ done: 0, total: 6 });
  });

  it("lists each course once even when it meets twice in the week", () => {
    const all = classPrep(schedule, { chapters: {} }, chapters, NOW, 99);
    const names = all.map((i) => i.session.course.nama);
    expect(new Set(names).size).toBe(names.length);
  });

  it("ignores chapter slugs that no longer exist", () => {
    const edited = { ...schedule, kelas: [{ ...schedule.kelas[0], bab: ["tidak-ada"] }] };
    expect(classPrep(edited, { chapters: {} }, chapters, NOW)).toEqual([]);
  });
});
