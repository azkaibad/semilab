import { describe, expect, it } from "vitest";
import {
  chapterStatus,
  localDay,
  mergeProgress,
  reviewList,
  streak,
  continueTarget,
  migrate,
  PASS_SCORE,
  recordQuiz,
  recordReading,
  recordVisit,
  type ProgressData,
} from "./progress-model";

const empty: ProgressData = { chapters: {} };
const order = ["a", "b", "c"];

describe("progress model", () => {
  it("a new chapter is 'baru', an opened one 'dibaca'", () => {
    expect(chapterStatus(undefined)).toBe("baru");
    expect(chapterStatus(recordVisit(empty, "a", 1).chapters.a)).toBe("dibaca");
  });

  it("reading progress only grows and is clamped to 0..1", () => {
    let data = recordReading(empty, "a", 0.6, { id: "s2", title: "Dua" });
    data = recordReading(data, "a", 0.3, { id: "s1", title: "Satu" });
    expect(data.chapters.a.read).toBe(0.6);
    expect(data.chapters.a.sectionId).toBe("s1"); // the current section still updates
    expect(recordReading(empty, "a", 7).chapters.a.read).toBe(1);
  });

  it(`passing needs at least ${PASS_SCORE * 100} %`, () => {
    const failed = recordQuiz(empty, "a", 0.6, 10);
    expect(chapterStatus(failed.chapters.a)).not.toBe("selesai");
    const passed = recordQuiz(failed, "a", 0.8, 20);
    expect(passed.chapters.a).toMatchObject({ quizAttempts: 2, quizBest: 0.8, completedAt: 20 });
  });

  it("a later, worse attempt does not undo completion or the best score", () => {
    let data = recordQuiz(empty, "a", 1, 10);
    data = recordQuiz(data, "a", 0.2, 20);
    expect(data.chapters.a).toMatchObject({ quizBest: 1, completedAt: 10, quizAttempts: 2 });
  });

  describe("continue target", () => {
    it("is null for a new learner", () => {
      expect(continueTarget(empty, order)).toBeNull();
    });

    it("resumes an unfinished chapter at its last section", () => {
      let data = recordVisit(empty, "b", 1);
      data = recordReading(data, "b", 0.4, { id: "x", title: "X" });
      expect(continueTarget(data, order)).toEqual({ slug: "b", sectionId: "x", sectionTitle: "X", read: 0.4, next: false });
    });

    it("moves to the next unfinished chapter once the last one is done", () => {
      let data = recordQuiz(recordVisit(empty, "a", 1), "a", 1, 2);
      data = recordQuiz(data, "b", 1, 3);
      expect(continueTarget(data, order)).toMatchObject({ slug: "c", next: true });
    });

    it("wraps around to earlier unfinished chapters, and ends when all are done", () => {
      let data = recordQuiz(recordVisit(empty, "c", 1), "c", 1, 2);
      expect(continueTarget(data, order)).toMatchObject({ slug: "a", next: true });
      data = recordQuiz(recordQuiz(data, "a", 1, 3), "b", 1, 4);
      expect(continueTarget(data, order)).toBeNull();
    });
  });

  it("migrates v0 data (a list of completed slugs)", () => {
    const data = migrate({ completed: ["a", "c"] }, 0);
    expect(chapterStatus(data.chapters.a)).toBe("selesai");
    expect(chapterStatus(data.chapters.b)).toBe("baru");
    expect(chapterStatus(data.chapters.c)).toBe("selesai");
  });

  describe("activity, streak, and review", () => {
    const day = (d: number, hour = 12) => new Date(2026, 10, d, hour).getTime(); // November 2026, local time

    it("counts chapter opens and quiz attempts per local day", () => {
      let data = recordVisit(empty, "a", day(20, 9));
      data = recordVisit(data, "b", day(20, 22));
      data = recordQuiz(data, "a", 1, day(21));
      expect(data.activity).toEqual({ [localDay(day(20))]: 2, [localDay(day(21))]: 1 });
    });

    it("streak counts back from today, or from yesterday before today's first activity", () => {
      const activity = { [localDay(day(20))]: 1, [localDay(day(21))]: 3, [localDay(day(22))]: 1 };
      expect(streak(activity, day(22))).toBe(3);
      expect(streak(activity, day(23))).toBe(3);
      expect(streak(activity, day(24))).toBe(0);
      expect(streak({}, day(22))).toBe(0);
    });

    it("lists failed quizzes first, then finished chapters due for review", () => {
      let data = recordQuiz(empty, "a", 1, day(1));
      data = recordQuiz(data, "b", 0.4, day(20));
      data = recordQuiz(data, "c", 1, day(19));
      expect(reviewList(data, order, day(22))).toEqual([
        { slug: "b", reason: "belum-lulus", daysAgo: 2 },
        { slug: "a", reason: "ulang", daysAgo: 21 },
      ]);
    });

    it("a fresh retake postpones the review", () => {
      let data = recordQuiz(empty, "a", 1, day(1));
      data = recordQuiz(data, "a", 1, day(21));
      expect(reviewList(data, order, day(22))).toEqual([]);
    });
  });

  it("migrates v1 data by adding an empty activity log", () => {
    const v1 = { chapters: { a: { read: 0.5, quizAttempts: 0 } }, lastSlug: "a" };
    expect(migrate(v1, 1)).toEqual({ ...v1, activity: {} });
  });

  describe("merging two devices", () => {
    const laptop: ProgressData = {
      lastSlug: "a",
      activity: { "2026-11-20": 2, "2026-11-21": 1 },
      chapters: {
        a: { visitedAt: 100, read: 0.9, sectionId: "x", sectionTitle: "X", quizBest: 0.6, quizAttempts: 2, lastQuizAt: 90 },
        b: { visitedAt: 50, read: 1, quizBest: 1, quizAttempts: 1, completedAt: 40, lastQuizAt: 40 },
      },
    };
    const phone: ProgressData = {
      lastSlug: "c",
      activity: { "2026-11-21": 3, "2026-11-22": 1 },
      chapters: {
        a: { visitedAt: 80, read: 0.4, sectionId: "y", sectionTitle: "Y", quizBest: 1, quizAttempts: 1, completedAt: 85, lastQuizAt: 85 },
        c: { visitedAt: 120, read: 0.2, quizAttempts: 0 },
      },
    };

    it("keeps the furthest reading, best score, and earliest completion", () => {
      const merged = mergeProgress(laptop, phone);
      expect(merged.chapters.a).toMatchObject({ read: 0.9, quizBest: 1, quizAttempts: 2, completedAt: 85, lastQuizAt: 90 });
      expect(merged.chapters.a.sectionId).toBe("x"); // laptop visited it last
      expect(merged.chapters.b).toEqual(laptop.chapters.b);
      expect(merged.chapters.c).toEqual(phone.chapters.c);
    });

    it("keeps activity from both devices and resumes the most recent chapter", () => {
      const merged = mergeProgress(laptop, phone);
      expect(merged.activity).toEqual({ "2026-11-20": 2, "2026-11-21": 3, "2026-11-22": 1 });
      expect(merged.lastSlug).toBe("c");
    });

    it("is order-independent and idempotent", () => {
      const merged = mergeProgress(laptop, phone);
      expect(mergeProgress(phone, laptop)).toEqual(merged);
      expect(mergeProgress(merged, phone)).toEqual(merged);
      expect(mergeProgress(merged, merged)).toEqual(merged);
    });

    it("merging with an empty account changes nothing", () => {
      expect(mergeProgress(laptop, { chapters: {}, activity: {} })).toEqual(mergeProgress(laptop, laptop));
    });
  });
});
