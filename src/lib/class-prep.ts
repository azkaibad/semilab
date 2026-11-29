/**
 * "Persiapan kelas": for each upcoming class linked to SemiLab chapters,
 * the one thing worth doing before it starts, based on the learner's
 * progress. Pure functions, safe in the browser and in tests.
 */
import { isComplete, REVIEW_AFTER_DAYS, type ProgressData } from "./progress-model";
import { upcomingSessions, type Schedule, type UpcomingSession } from "./schedule";

/** Reading past this fraction counts as having read the chapter. */
export const READ_ENOUGH = 0.9;
const DAY_MS = 86_400_000;

export type PrepAction =
  /** Not started: read it. */
  | { kind: "baca"; slug: string; minutes: number }
  /** Started: carry on from where reading stopped. */
  | { kind: "lanjut"; slug: string; read: number; minutes: number; sectionId?: string; sectionTitle?: string }
  /** Read, or quiz tried and not passed: take the quiz. */
  | { kind: "kuis"; slug: string; attempts: number; best?: number }
  /** Every linked chapter passed; this one was tested longest ago. */
  | { kind: "ulang"; slug: string; daysAgo: number }
  /** Every linked chapter passed and tested recently: nothing to do. */
  | { kind: "siap" };

export type PrepItem = UpcomingSession & {
  action: PrepAction;
  /** Linked chapters whose quiz is passed, out of `total`. */
  done: number;
  total: number;
};

/** Rounds up to the next 5 minutes, at least 5. */
const roundMinutes = (minutes: number) => Math.max(5, Math.ceil(minutes / 5) * 5);

/**
 * What to do for a class linked to `slugs`, taken in the order the
 * timetable lists them: the first unfinished chapter decides, and once all
 * are passed the stalest one is offered for review.
 */
export function prepAction(
  slugs: string[],
  data: ProgressData,
  minutesOf: (slug: string) => number,
  now: number,
): PrepAction {
  const next = slugs.find((slug) => !isComplete(data.chapters[slug]));
  if (next) {
    const chapter = data.chapters[next];
    const minutes = minutesOf(next);
    if (chapter && chapter.quizAttempts > 0) {
      return { kind: "kuis", slug: next, attempts: chapter.quizAttempts, best: chapter.quizBest };
    }
    if (!chapter || chapter.read === 0) return { kind: "baca", slug: next, minutes };
    if (chapter.read < READ_ENOUGH) {
      return {
        kind: "lanjut",
        slug: next,
        read: chapter.read,
        minutes: roundMinutes(minutes * (1 - chapter.read)),
        sectionId: chapter.sectionId,
        sectionTitle: chapter.sectionTitle,
      };
    }
    return { kind: "kuis", slug: next, attempts: 0 };
  }

  let stalest: { slug: string; daysAgo: number } | null = null;
  for (const slug of slugs) {
    const chapter = data.chapters[slug]!;
    const daysAgo = Math.floor((now - (chapter.lastQuizAt ?? chapter.completedAt ?? 0)) / DAY_MS);
    if (!stalest || daysAgo > stalest.daysAgo) stalest = { slug, daysAgo };
  }
  return stalest && stalest.daysAgo >= REVIEW_AFTER_DAYS ? { kind: "ulang", ...stalest } : { kind: "siap" };
}

/**
 * The next `limit` classes (each course once, earliest meeting first) that
 * are linked to chapters, with what to do before each.
 */
export function classPrep(
  schedule: Schedule,
  data: ProgressData,
  chapters: { slug: string; minutes: number }[],
  now: number,
  limit = 3,
): PrepItem[] {
  const minutesBySlug = new Map(chapters.map((c) => [c.slug, c.minutes]));
  const seen = new Set<string>();
  const items: PrepItem[] = [];
  for (const upcoming of upcomingSessions(schedule, new Date(now))) {
    const { course } = upcoming.session;
    // Unknown slugs (a chapter renamed after the timetable was saved) are skipped.
    const slugs = (course.bab ?? []).filter((slug) => minutesBySlug.has(slug));
    if (slugs.length === 0 || seen.has(course.nama)) continue;
    seen.add(course.nama);
    items.push({
      ...upcoming,
      action: prepAction(slugs, data, (slug) => minutesBySlug.get(slug)!, now),
      done: slugs.filter((slug) => isComplete(data.chapters[slug])).length,
      total: slugs.length,
    });
    if (items.length === limit) break;
  }
  return items;
}
