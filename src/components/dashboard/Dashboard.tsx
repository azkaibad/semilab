"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ContinueCard } from "@/components/ui/ProgressBits";
import { displayName, saveSchedule, useAccount } from "@/lib/account";
import { useHydrated } from "@/lib/progress";
import { clockIn, type Schedule } from "@/lib/schedule";
import { accountsEnabled } from "@/lib/supabase";
import { ActivityHeatmap, QuizPerformance, ReadingRings } from "./Charts";
import { ClassPrep } from "./ClassPrep";
import { ReviewList, TeacherList, TodayHeader } from "./Panels";
import { ScheduleCalendar } from "./ScheduleCalendar";
import type { ChapterRef, PartRef } from "./types";

/** Current time, refreshed every 30 seconds so "now" in the timetable stays true. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function Skeleton() {
  return (
    <div aria-busy="true" className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="space-y-4">
        <div className="h-32 rounded-2xl bg-surface" />
        <div className="h-64 rounded-2xl bg-surface" />
      </div>
      <div className="h-96 rounded-2xl bg-surface" />
    </div>
  );
}

/**
 * The learner's dashboard. Everything on it depends on the clock and on
 * progress saved in this browser, so it renders only after hydration.
 */
/** Where the timetable comes from, and what to show around it. */
type ScheduleSource =
  | { kind: "sample"; schedule: Schedule }
  | { kind: "loading" }
  | { kind: "empty" }
  | { kind: "account"; schedule: Schedule };

function useScheduleSource(sample: Schedule): ScheduleSource {
  const { ready, user, schedule } = useAccount();
  if (!accountsEnabled || (ready && !user)) return { kind: "sample", schedule: sample };
  if (!ready || schedule === undefined) return { kind: "loading" };
  if (schedule === null) return { kind: "empty" };
  return { kind: "account", schedule };
}

function NoSchedule({ sample }: { sample: Schedule }) {
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");
  return (
    <section aria-labelledby="kalender" className="rounded-2xl border border-dashed border-line bg-surface p-5">
      <h2 id="kalender" className="text-lg font-semibold">
        Jadwal kuliah
      </h2>
      <p className="mt-1 text-sm text-muted">
        Akunmu belum punya jadwal. Isi sendiri, atau mulai dari jadwal {sample.kampus} ({sample.program}) lalu ubah
        seperlunya.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link
          href="/dasbor/jadwal"
          className="inline-flex min-h-10 items-center rounded-xl bg-accent px-4 text-sm font-medium text-on-accent hover:opacity-90"
        >
          Isi jadwal
        </Link>
        <button
          type="button"
          disabled={state === "saving"}
          onClick={async () => {
            setState("saving");
            try {
              await saveSchedule(sample);
              setState("idle");
            } catch {
              setState("error");
            }
          }}
          className="min-h-10 rounded-xl border border-line px-4 text-sm font-medium hover:border-accent disabled:opacity-50"
        >
          {state === "saving" ? "Menyimpan…" : "Pakai jadwal contoh"}
        </button>
      </div>
      {state === "error" && <p className="mt-2 text-sm text-bad">Gagal menyimpan. Coba lagi.</p>}
    </section>
  );
}

export function Dashboard({
  schedule: sample,
  chapters,
  parts,
}: {
  schedule: Schedule;
  chapters: ChapterRef[];
  parts: PartRef[];
}) {
  const hydrated = useHydrated();
  const now = useNow();
  const source = useScheduleSource(sample);
  const name = displayName(useAccount((state) => state.user));
  if (!hydrated) return <Skeleton />;

  const schedule = source.kind === "sample" || source.kind === "account" ? source.schedule : null;
  const clock = clockIn(schedule?.zona_waktu ?? sample.zona_waktu, new Date(now));

  const calendar =
    source.kind === "loading" ? (
      <div aria-busy="true" className="h-80 rounded-2xl border border-line bg-surface" />
    ) : source.kind === "empty" ? (
      <NoSchedule sample={sample} />
    ) : (
      <div className="space-y-2">
        <ScheduleCalendar schedule={source.schedule} chapters={chapters} today={clock.day} minutes={clock.minutes} />
        {source.kind === "sample" && accountsEnabled && (
          <p className="px-1 text-xs text-muted">
            Ini jadwal contoh.{" "}
            <Link href="/masuk?lanjut=/dasbor/jadwal/" className="text-accent underline underline-offset-2">
              Masuk
            </Link>{" "}
            untuk menyimpan jadwal kuliahmu sendiri.
          </p>
        )}
        {source.kind === "account" && (
          <p className="px-1 text-xs">
            <Link href="/dasbor/jadwal" className="text-accent underline underline-offset-2">
              Ubah jadwal
            </Link>
          </p>
        )}
      </div>
    );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
      <div className="min-w-0 space-y-4">
        <TodayHeader schedule={schedule} timeZone={sample.zona_waktu} name={name} now={now} minutes={clock.minutes} />
        {schedule && (
          <ClassPrep schedule={schedule} chapters={chapters} now={now} editable={source.kind === "account"} />
        )}
        <ContinueCard chapters={chapters} />
        <div className="lg:hidden">{calendar}</div>
        <div className="grid gap-4 xl:grid-cols-2">
          <QuizPerformance chapters={chapters} parts={parts} />
          <ReadingRings chapters={chapters} parts={parts} />
        </div>
        <ActivityHeatmap now={now} />
        {schedule && <TeacherList schedule={schedule} />}
      </div>
      <aside className="space-y-4 lg:sticky lg:top-20">
        <div className="hidden lg:block">{calendar}</div>
        <ReviewList chapters={chapters} now={now} />
      </aside>
    </div>
  );
}
