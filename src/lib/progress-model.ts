/**
 * What the course remembers about a learner, and the rules for updating it.
 * Pure functions, so they can be tested without a browser; `progress.ts`
 * wraps them in a store saved to localStorage.
 */

/** Fraction of quiz questions that must be right to finish a chapter. */
export const PASS_SCORE = 0.8;

export type ChapterProgress = {
  /** Last time the chapter was opened, ms since epoch. */
  visitedAt?: number;
  /** Furthest point read, 0 to 1. */
  read: number;
  /** Last section on screen, to resume from. */
  sectionId?: string;
  sectionTitle?: string;
  /** Best quiz score, 0 to 1. */
  quizBest?: number;
  quizAttempts: number;
  /** When the quiz was first passed. */
  completedAt?: number;
  /** Last quiz attempt, for spaced review. */
  lastQuizAt?: number;
};

export type ProgressData = {
  chapters: Record<string, ChapterProgress>;
  /** Chapter opened most recently. */
  lastSlug?: string;
  /** Things done per local calendar day ("YYYY-MM-DD"): chapter opens plus quiz attempts. */
  activity?: Record<string, number>;
};

/** Days after which a finished chapter is offered for review. */
export const REVIEW_AFTER_DAYS = 7;
const DAY_MS = 86_400_000;

/** Local calendar day of a timestamp, "YYYY-MM-DD". */
export function localDay(time: number) {
  const date = new Date(time);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const bump = (data: ProgressData, now: number): ProgressData => {
  const day = localDay(now);
  const activity = data.activity ?? {};
  return { ...data, activity: { ...activity, [day]: (activity[day] ?? 0) + 1 } };
};

export type ChapterStatus = "baru" | "dibaca" | "selesai";

const blank = (): ChapterProgress => ({ read: 0, quizAttempts: 0 });

function update(
  data: ProgressData,
  slug: string,
  change: (chapter: ChapterProgress) => ChapterProgress,
): ProgressData {
  return {
    ...data,
    chapters: { ...data.chapters, [slug]: change(data.chapters[slug] ?? blank()) },
  };
}

export const recordVisit = (data: ProgressData, slug: string, now: number): ProgressData => ({
  ...bump(update(data, slug, (c) => ({ ...c, visitedAt: now })), now),
  lastSlug: slug,
});

/** Stores how far the learner got; `read` only ever grows. */
export function recordReading(
  data: ProgressData,
  slug: string,
  read: number,
  section?: { id: string; title: string },
): ProgressData {
  return update(data, slug, (c) => ({
    ...c,
    read: Math.max(c.read, Math.min(1, Math.max(0, read))),
    ...(section ? { sectionId: section.id, sectionTitle: section.title } : {}),
  }));
}

/** Records one submitted quiz attempt. Passing completes the chapter for good. */
export function recordQuiz(data: ProgressData, slug: string, score: number, now: number): ProgressData {
  const updated = update(data, slug, (c) => ({
    ...c,
    quizAttempts: c.quizAttempts + 1,
    quizBest: Math.max(c.quizBest ?? 0, score),
    completedAt: c.completedAt ?? (score >= PASS_SCORE ? now : undefined),
    lastQuizAt: now,
  }));
  return bump(updated, now);
}

/**
 * Consecutive days with activity, ending today, or yesterday when nothing
 * has happened yet today (so the streak does not reset at midnight).
 */
export function streak(activity: Record<string, number> = {}, now: number): number {
  let day = now;
  if (!activity[localDay(day)]) day -= DAY_MS;
  let count = 0;
  while (activity[localDay(day)]) {
    count++;
    day -= DAY_MS;
  }
  return count;
}

export type ReviewItem = { slug: string; reason: "belum-lulus" | "ulang"; daysAgo: number };

/**
 * Chapters worth another look: quizzes tried but not passed, then finished
 * chapters whose last quiz is more than REVIEW_AFTER_DAYS old (spaced review).
 */
export function reviewList(data: ProgressData, order: string[], now: number): ReviewItem[] {
  const failed: ReviewItem[] = [];
  const due: ReviewItem[] = [];
  for (const slug of order) {
    const chapter = data.chapters[slug];
    if (!chapter || chapter.quizAttempts === 0) continue;
    const last = chapter.lastQuizAt ?? chapter.completedAt ?? 0;
    const daysAgo = Math.floor((now - last) / DAY_MS);
    if (!isComplete(chapter)) failed.push({ slug, reason: "belum-lulus", daysAgo });
    else if (daysAgo >= REVIEW_AFTER_DAYS) due.push({ slug, reason: "ulang", daysAgo });
  }
  return [...failed, ...due.sort((a, b) => b.daysAgo - a.daysAgo)];
}

/** True once the quiz has been passed (timestamps may be 0 for migrated data). */
export const isComplete = (chapter?: ChapterProgress) => chapter?.completedAt !== undefined;

export function chapterStatus(chapter?: ChapterProgress): ChapterStatus {
  if (isComplete(chapter)) return "selesai";
  if (chapter?.visitedAt) return "dibaca";
  return "baru";
}

export type ContinueTarget = {
  slug: string;
  sectionId?: string;
  sectionTitle?: string;
  read: number;
  /** True when pointing at the next chapter rather than an unfinished one. */
  next: boolean;
};

/**
 * Where "Lanjutkan" should go: the last chapter if it is unfinished,
 * otherwise the first unfinished chapter after it. Null for a new learner
 * or once everything is done.
 */
export function continueTarget(data: ProgressData, order: string[]): ContinueTarget | null {
  const last = data.lastSlug;
  if (!last || !order.includes(last)) return null;
  const chapter = data.chapters[last];
  if (chapter && !isComplete(chapter)) {
    return { slug: last, sectionId: chapter.sectionId, sectionTitle: chapter.sectionTitle, read: chapter.read, next: false };
  }
  const start = order.indexOf(last);
  const rest = [...order.slice(start + 1), ...order.slice(0, start)];
  const slug = rest.find((s) => !isComplete(data.chapters[s]));
  if (!slug) return null;
  const target = data.chapters[slug];
  return { slug, sectionId: target?.sectionId, sectionTitle: target?.sectionTitle, read: target?.read ?? 0, next: true };
}

const maxOf = (a?: number, b?: number) => (a === undefined ? b : b === undefined ? a : Math.max(a, b));
const minOf = (a?: number, b?: number) => (a === undefined ? b : b === undefined ? a : Math.min(a, b));

function mergeChapter(a: ChapterProgress | undefined, b: ChapterProgress | undefined): ChapterProgress {
  if (!a) return b!;
  if (!b) return a;
  // Resume from whichever device was used last.
  const latest = (b.visitedAt ?? 0) > (a.visitedAt ?? 0) ? b : a;
  return {
    visitedAt: maxOf(a.visitedAt, b.visitedAt),
    read: Math.max(a.read, b.read),
    sectionId: latest.sectionId ?? a.sectionId ?? b.sectionId,
    sectionTitle: latest.sectionId ? latest.sectionTitle : (a.sectionTitle ?? b.sectionTitle),
    quizBest: maxOf(a.quizBest, b.quizBest),
    quizAttempts: Math.max(a.quizAttempts, b.quizAttempts),
    completedAt: minOf(a.completedAt, b.completedAt),
    lastQuizAt: maxOf(a.lastQuizAt, b.lastQuizAt),
  };
}

/**
 * Combines progress from this browser with progress saved in the account,
 * so that signing in on a second device never loses anything: furthest
 * reading, best score, earliest completion, and per-day activity are kept.
 * Merging is commutative and merging twice changes nothing.
 */
export function mergeProgress(a: ProgressData, b: ProgressData): ProgressData {
  const slugs = new Set([...Object.keys(a.chapters), ...Object.keys(b.chapters)]);
  const chapters: Record<string, ChapterProgress> = {};
  for (const slug of [...slugs].sort()) chapters[slug] = mergeChapter(a.chapters[slug], b.chapters[slug]);

  const days = new Set([...Object.keys(a.activity ?? {}), ...Object.keys(b.activity ?? {})]);
  const activity: Record<string, number> = {};
  for (const day of [...days].sort()) activity[day] = Math.max(a.activity?.[day] ?? 0, b.activity?.[day] ?? 0);

  const lastOf = (data: ProgressData) => (data.lastSlug ? (data.chapters[data.lastSlug]?.visitedAt ?? 0) : -1);
  const lastSlug = lastOf(b) > lastOf(a) ? b.lastSlug : (a.lastSlug ?? b.lastSlug);

  return { chapters, activity, ...(lastSlug ? { lastSlug } : {}) };
}

/**
 * Upgrades data saved by older versions of the site.
 * v0 only kept a list of completed slugs; v1 had no activity log.
 */
export function migrate(persisted: unknown, version: number): ProgressData {
  if (version === 1) return { activity: {}, ...(persisted as ProgressData) };
  if (version === 0) {
    const completed = (persisted as { completed?: string[] } | null)?.completed ?? [];
    return {
      chapters: Object.fromEntries(
        completed.map((slug) => [slug, { ...blank(), read: 1, quizBest: 1, quizAttempts: 1, completedAt: 0 }]),
      ),
      activity: {},
    };
  }
  return persisted as ProgressData;
}
