"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useProgress } from "@/lib/progress";
import { localDay, PASS_SCORE, streak } from "@/lib/progress-model";
import type { ChapterRef, PartRef } from "./types";

const pct = (fraction: number) => Math.round(fraction * 100);

function PartPicker({ parts, value, onChange }: { parts: PartRef[]; value: string; onChange: (id: string) => void }) {
  return (
    <div role="group" aria-label="Pilih bagian" className="flex gap-1">
      {parts.map((part) => (
        <button
          key={part.id}
          type="button"
          data-part={part.id}
          aria-pressed={part.id === value}
          title={part.title}
          onClick={() => onChange(part.id)}
          className={`grid size-8 place-items-center rounded-lg text-xs font-semibold transition-colors ${
            part.id === value ? "bg-part text-bg" : "text-muted hover:bg-bg hover:text-part"
          }`}
        >
          {part.id}
        </button>
      ))}
    </div>
  );
}

/* ---------- quiz performance: one bar per chapter of the chosen part ---------- */

export function QuizPerformance({ chapters, parts }: { chapters: ChapterRef[]; parts: PartRef[] }) {
  const progress = useProgress((state) => state.chapters);
  const [partId, setPartId] = useState(parts[0].id);
  const [hover, setHover] = useState<string | null>(null);

  const inPart = chapters.filter((c) => c.partId === partId);
  const tried = chapters.filter((c) => (progress[c.slug]?.quizAttempts ?? 0) > 0);
  const average = tried.length
    ? tried.reduce((sum, c) => sum + (progress[c.slug]?.quizBest ?? 0), 0) / tried.length
    : null;

  const H = 150;
  const TOP = 22;
  const barWidth = 22;
  const gap = 34;
  const left = 30;
  const width = left + inPart.length * (barWidth + gap);
  const y = (fraction: number) => TOP + (1 - fraction) * H;
  const hovered = inPart.find((c) => c.slug === hover);

  return (
    <section aria-labelledby="performa" data-part={partId} className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="performa" className="whitespace-nowrap text-lg font-semibold">
          Performa kuis
        </h2>
        <PartPicker parts={parts} value={partId} onChange={setPartId} />
      </div>
      <div className="mt-3 flex items-baseline gap-3">
        <p className="text-4xl font-semibold tabular-nums">{average === null ? "–" : pct(average)}</p>
        <p className="text-sm text-muted">
          {average === null
            ? "Belum ada kuis yang dikerjakan."
            : `rata-rata skor terbaik dari ${tried.length} kuis yang sudah dikerjakan`}
        </p>
      </div>
      <p className="mt-1 text-sm text-muted">{parts.find((p) => p.id === partId)?.title}</p>

      <svg
        viewBox={`0 0 ${width} ${TOP + H + 36}`}
        className="mt-3 w-full max-w-md"
        role="img"
        aria-label={`Skor kuis terbaik per bab di bagian ${partId}: ${inPart
          .map((c) => `Bab ${c.number} ${progress[c.slug]?.quizAttempts ? `${pct(progress[c.slug]!.quizBest ?? 0)} persen` : "belum dikerjakan"}`)
          .join(", ")}`}
      >
        {[0, 0.5, 1].map((t) => (
          <g key={t}>
            <line x1={left} x2={width} y1={y(t)} y2={y(t)} stroke="var(--line)" />
            <text x={left - 6} y={y(t) + 3} textAnchor="end" fontSize="9" fill="var(--muted)">
              {pct(t)}
            </text>
          </g>
        ))}
        <line x1={left} x2={width} y1={y(PASS_SCORE)} y2={y(PASS_SCORE)} stroke="var(--muted)" strokeDasharray="4 4" />
        <text x={width} y={y(PASS_SCORE) - 4} textAnchor="end" fontSize="9" fill="var(--muted)">
          batas lulus {pct(PASS_SCORE)}
        </text>
        {inPart.map((chapter, i) => {
          const entry = progress[chapter.slug];
          const triedThis = (entry?.quizAttempts ?? 0) > 0;
          const score = entry?.quizBest ?? 0;
          const x = left + gap / 2 + i * (barWidth + gap);
          const top = y(score);
          const faded = hover !== null && hover !== chapter.slug;
          return (
            <g
              key={chapter.slug}
              onMouseEnter={() => setHover(chapter.slug)}
              onMouseLeave={() => setHover(null)}
              opacity={faded ? 0.45 : 1}
            >
              {/* Hit area bigger than the bar. */}
              <rect x={x - gap / 2} y={0} width={barWidth + gap} height={TOP + H + 36} fill="transparent" />
              {triedThis && score > 0 ? (
                <path
                  d={`M${x},${y(0)} V${top + 4} q0,-4 4,-4 h${barWidth - 8} q4,0 4,4 V${y(0)} Z`}
                  fill="var(--part)"
                />
              ) : (
                <line x1={x} x2={x + barWidth} y1={y(0) - 1} y2={y(0) - 1} stroke="var(--muted)" strokeWidth="2" strokeDasharray="3 3" />
              )}
              <text x={x + barWidth / 2} y={(triedThis ? top : y(0)) - 6} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--ink)">
                {triedThis ? pct(score) : "–"}
              </text>
              <text x={x + barWidth / 2} y={TOP + H + 18} textAnchor="middle" fontSize="10" fill="var(--muted)">
                Bab {chapter.number}
              </text>
            </g>
          );
        })}
      </svg>
      <p className="min-h-5 text-sm text-muted" aria-live="polite">
        {hovered
          ? `Bab ${hovered.number} · ${hovered.title}: ${
              progress[hovered.slug]?.quizAttempts
                ? `skor terbaik ${pct(progress[hovered.slug]!.quizBest ?? 0)}, ${progress[hovered.slug]!.quizAttempts} kali dicoba`
                : "kuis belum dikerjakan"
            }`
          : "Arahkan ke batang untuk melihat detail."}
      </p>
    </section>
  );
}

/* ---------- reading progress: one ring per part ---------- */

function Ring({
  part,
  fraction,
  label,
  sub,
  href,
}: {
  part: string;
  fraction: number;
  label: string;
  sub: string;
  href: string;
}) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <Link href={href} data-part={part} className="group flex flex-col items-center rounded-xl p-2 text-center hover:bg-bg">
      <svg viewBox="0 0 64 64" className="size-20" role="img" aria-label={`${label}: ${pct(fraction)} persen dibaca`}>
        <circle cx="32" cy="32" r={r} fill="none" stroke="var(--line)" strokeWidth="7" />
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke="var(--part)"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={`${c * fraction} ${c}`}
          transform="rotate(-90 32 32)"
          opacity={fraction > 0 ? 1 : 0}
        />
        <text x="32" y="36" textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--ink)">
          {pct(fraction)}%
        </text>
      </svg>
      <span className="mt-1 text-sm font-medium leading-tight group-hover:text-part">{label}</span>
      <span className="text-xs text-muted">{sub}</span>
    </Link>
  );
}

export function ReadingRings({ chapters, parts }: { chapters: ChapterRef[]; parts: PartRef[] }) {
  const progress = useProgress((state) => state.chapters);
  return (
    <section aria-labelledby="dibaca" className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <h2 id="dibaca" className="text-lg font-semibold">
        Sudah dibaca
      </h2>
      <p className="text-sm text-muted">Rata-rata bagian bab yang sudah dilewati, per bagian kursus.</p>
      <div className="mt-3 grid grid-cols-3 gap-1">
        {parts.map((part) => {
          const inPart = chapters.filter((c) => c.partId === part.id);
          const read = inPart.reduce((sum, c) => sum + (progress[c.slug]?.read ?? 0), 0) / inPart.length;
          const done = inPart.filter((c) => progress[c.slug]?.completedAt !== undefined).length;
          return (
            <Ring
              key={part.id}
              part={part.id}
              fraction={read}
              label={`Bagian ${part.id}`}
              sub={`${done}/${inPart.length} bab selesai`}
              href={`/#bagian-${part.id}`}
            />
          );
        })}
      </div>
    </section>
  );
}

/* ---------- activity: calendar heatmap of the last weeks ---------- */

/** About one semester. */
const WEEKS = 26;
const DAY_MS = 86_400_000;
/** Sequential steps: one hue (the accent) mixed into the surface. */
const LEVELS = [0, 30, 55, 80, 100];
const level = (count: number) => (count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4);
const fill = (lvl: number) =>
  lvl === 0 ? "var(--line)" : `color-mix(in oklab, var(--accent) ${LEVELS[lvl]}%, var(--surface))`;

export function ActivityHeatmap({ now }: { now: number }) {
  const activity = useProgress((state) => state.activity ?? {});
  const [hover, setHover] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  // On narrow screens the grid scrolls; start at the most recent weeks.
  useEffect(() => {
    const element = scroller.current;
    if (element) element.scrollLeft = element.scrollWidth;
  }, []);

  // Columns are weeks (Monday first), the last column ends with today.
  const today = new Date(now);
  const weekday = (today.getDay() + 6) % 7; // Monday = 0
  const start = now - (weekday + (WEEKS - 1) * 7) * DAY_MS;
  const cells: { key: string; date: Date; count: number; col: number; row: number; future: boolean }[] = [];
  for (let i = 0; i < WEEKS * 7; i++) {
    const time = start + i * DAY_MS;
    const key = localDay(time);
    cells.push({ key, date: new Date(time), count: activity[key] ?? 0, col: Math.floor(i / 7), row: i % 7, future: time > now });
  }
  const activeDays = cells.filter((c) => c.count > 0).length;
  const current = streak(activity, now);
  const size = 14;
  const step = 18;
  const hovered = cells.find((c) => c.key === hover);
  const format = new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long" });

  return (
    <section aria-labelledby="aktivitas" className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="aktivitas" className="text-lg font-semibold">
            Aktivitas belajar
          </h2>
          <p className="text-sm text-muted">{WEEKS} minggu terakhir. Setiap bab yang dibuka dan kuis yang dikerjakan dihitung.</p>
        </div>
        <dl className="flex gap-5">
          <div>
            <dt className="text-xs text-muted">Hari beruntun</dt>
            <dd className="text-2xl font-semibold tabular-nums">{current}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Hari aktif</dt>
            <dd className="text-2xl font-semibold tabular-nums">{activeDays}</dd>
          </div>
        </dl>
      </div>

      <div ref={scroller} className="mt-4 overflow-x-auto">
        <svg
          width={30 + WEEKS * step}
          height={7 * step}
          viewBox={`0 0 ${30 + WEEKS * step} ${7 * step}`}
          className="block"
          role="img"
          aria-label={`Aktivitas ${WEEKS} minggu terakhir: ${activeDays} hari aktif, ${current} hari beruntun`}
        >
          {["Sen", "Rab", "Jum"].map((label, i) => (
            <text key={label} x="0" y={i * 2 * step + 11} fontSize="11" fill="var(--muted)">
              {label}
            </text>
          ))}
          {cells.map((cell) =>
            cell.future ? null : (
              <rect
                key={cell.key}
                x={30 + cell.col * step}
                y={cell.row * step}
                width={size}
                height={size}
                rx="2.5"
                fill={fill(level(cell.count))}
                stroke={cell.key === hover ? "var(--ink)" : "none"}
                onMouseEnter={() => setHover(cell.key)}
                onMouseLeave={() => setHover(null)}
              />
            ),
          )}
        </svg>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <p aria-live="polite" className="min-h-4">
          {hovered
            ? `${format.format(hovered.date)}: ${hovered.count ? `${hovered.count} aktivitas` : "tidak ada aktivitas"}`
            : ""}
        </p>
        <span className="flex items-center gap-1">
          Sedikit
          {LEVELS.map((_, lvl) => (
            <span key={lvl} className="size-3 rounded-[3px]" style={{ background: fill(lvl) }} />
          ))}
          Banyak
        </span>
      </div>
    </section>
  );
}
