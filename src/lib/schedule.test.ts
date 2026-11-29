import { describe, expect, it } from "vitest";
import { chapters } from "./curriculum";
import { classStatus, clockIn, scheduleProblems, sessionsOn, teachers } from "./schedule";
import { loadSchedule } from "./schedule-data";

const schedule = loadSchedule();
/** A moment in Taipei time (UTC+8, no daylight saving). */
const taipei = (iso: string) => new Date(`${iso}+08:00`);

describe("jadwal.yaml", () => {
  it("has no unknown periods or overlapping classes", () => {
    expect(scheduleProblems(schedule)).toEqual([]);
  });

  it("links only to chapters that exist", () => {
    const slugs = new Set(chapters.map((c) => c.slug));
    const missing = schedule.kelas.flatMap((c) => (c.bab ?? []).filter((slug) => !slugs.has(slug)));
    expect(missing).toEqual([]);
  });

  it("matches the official timetable on Monday", () => {
    const monday = sessionsOn(schedule, "senin").map((s) => `${s.startText}-${s.endText} ${s.course.ruang}`);
    expect(monday).toEqual(["09:10-12:00 H339", "13:20-16:10 H343"]);
  });

  it("is free on Saturday", () => {
    expect(sessionsOn(schedule, "sabtu")).toEqual([]);
  });

  it("lists six lecturers", () => {
    expect(teachers(schedule).map((t) => t.name)).toEqual([
      "Ou Xinliang",
      "Lin Shengyi",
      "Wong Sai-yung",
      "Li Desheng",
      "Huang Rongxin",
      "Chen Jianxian",
    ]);
  });
});

describe("clock and class status (Asia/Taipei)", () => {
  it("reads the weekday and time in Taipei regardless of the machine's zone", () => {
    // 2026-11-24 is a Tuesday.
    expect(clockIn("Asia/Taipei", taipei("2026-11-24T13:45:00"))).toEqual({ day: "selasa", minutes: 13 * 60 + 45 });
  });

  it("reports the class in progress", () => {
    const status = classStatus(schedule, taipei("2026-11-24T14:00:00"));
    expect(status).toMatchObject({ kind: "now", minutesLeft: 130 });
    if (status.kind === "now") expect(status.session.course.nama).toBe("Semiconductor Manufacturing Technology");
  });

  it("points at the next class later the same day", () => {
    const status = classStatus(schedule, taipei("2026-11-24T12:30:00"));
    expect(status).toMatchObject({ kind: "next", daysAhead: 0, minutesUntil: 50 });
  });

  it("looks ahead to Monday from Friday evening", () => {
    const status = classStatus(schedule, taipei("2026-11-27T18:00:00"));
    expect(status).toMatchObject({ kind: "next", daysAhead: 3 });
    if (status.kind === "next") expect(status.session.course.nama).toBe("Semiconductor Component Measurement");
  });
});
