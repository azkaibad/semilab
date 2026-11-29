"use client";

import Link from "next/link";
import { useState } from "react";
import { isComplete, PASS_SCORE } from "@/lib/progress-model";
import { useHydrated, useProgress } from "@/lib/progress";

export type QuizQuestion = {
  question: string;
  options: string[];
  /** Index of the correct option, from 0. */
  answer: number;
  explanation: string;
};

/** Deterministic shuffle (mulberry32), so a retry reorders the options. */
function shuffledOrder(length: number, seed: number) {
  const order = Array.from({ length }, (_, i) => i);
  let state = seed * 0x9e3779b9;
  const random = () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

const LETTERS = "ABCDEFGH";

/**
 * Chapter quiz. All questions are answered first and checked together, so
 * the chapter cannot be finished by clicking through options one at a time.
 * After checking, every question shows the right answer and why. Passing
 * (at least PASS_SCORE) marks the chapter as finished.
 */
type ChapterLink = { slug: string; number: number; title: string };

export function Quiz({
  slug,
  number,
  questions,
  next,
}: {
  slug: string;
  /** Chapter number, for the "Bab N selesai" message. */
  number: number;
  questions: QuizQuestion[];
  /** The following chapter, offered once the quiz is passed. */
  next?: ChapterLink;
}) {
  const [attempt, setAttempt] = useState(0);
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const [checked, setChecked] = useState(false);
  const record = useProgress((state) => state.quiz);
  const hydrated = useHydrated();
  const saved = useProgress((state) => state.chapters[slug]);

  // The first attempt keeps the authored order, so server and client agree.
  const orders = questions.map((q, qi) =>
    attempt === 0 ? q.options.map((_, i) => i) : shuffledOrder(q.options.length, attempt * 101 + qi),
  );

  const answered = picked.filter((p) => p !== null).length;
  const correct = picked.filter((p, i) => p === questions[i].answer).length;
  const score = correct / questions.length;
  const needed = Math.ceil(PASS_SCORE * questions.length);
  const passed = score >= PASS_SCORE;

  function check() {
    setChecked(true);
    record(slug, score);
  }

  function retry() {
    setAttempt((a) => a + 1);
    setPicked(questions.map(() => null));
    setChecked(false);
  }

  return (
    <div className="space-y-6">
      {hydrated && isComplete(saved) && !checked && (
        <p className="rounded-xl bg-ok-soft px-4 py-3 text-sm">
          Bab ini sudah selesai. Skor terbaikmu {Math.round((saved.quizBest ?? 0) * questions.length)} dari{" "}
          {questions.length}. Kerjakan lagi kapan saja untuk mengulang.
        </p>
      )}

      {questions.map((q, qi) => {
        const choice = picked[qi];
        const right = choice === q.answer;
        return (
          <fieldset
            key={`${attempt}-${qi}`}
            disabled={checked}
            className="rounded-2xl border border-line bg-surface p-4 sm:p-5"
          >
            <legend className="float-left mb-3 w-full font-medium">
              <span className="mr-2 text-muted">{qi + 1}.</span>
              {q.question}
            </legend>
            <div className="clear-both grid gap-2">
              {orders[qi].map((oi, position) => {
                const selected = choice === oi;
                const isAnswer = oi === q.answer;
                const tone = !checked
                  ? selected
                    ? "border-accent bg-accent-soft"
                    : "border-line hover:border-accent"
                  : isAnswer
                    ? "border-ok bg-ok-soft"
                    : selected
                      ? "border-bad bg-bad-soft"
                      : "border-line opacity-70";
                return (
                  <label
                    key={oi}
                    className={`flex min-h-11 items-center gap-3 rounded-lg border px-3 py-2 transition-colors ${tone} ${
                      checked ? "" : "cursor-pointer"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`${slug}-${attempt}-${qi}`}
                      className="size-4 accent-[var(--accent)]"
                      checked={selected}
                      onChange={() => setPicked((prev) => prev.map((p, i) => (i === qi ? oi : p)))}
                    />
                    <span className="w-4 shrink-0 text-sm font-semibold text-muted">{LETTERS[position]}</span>
                    <span>{q.options[oi]}</span>
                  </label>
                );
              })}
            </div>
            {checked && (
              <div className="mt-3 text-sm" role="status">
                {right ? (
                  <p>
                    <strong className="text-ok">Benar.</strong> {q.explanation}
                  </p>
                ) : (
                  <p>
                    <strong className="text-bad">{choice === null ? "Tidak dijawab." : "Belum tepat."}</strong>{" "}
                    Jawaban yang benar: <strong>{q.options[q.answer]}</strong>. {q.explanation}
                  </p>
                )}
              </div>
            )}
          </fieldset>
        );
      })}

      <div aria-live="polite">
        {checked && passed ? (
          <div className="flex flex-col gap-4 rounded-2xl border border-part/40 bg-part/10 p-5 sm:flex-row sm:items-center">
            <span className="quiz-badge grid size-14 shrink-0 place-items-center rounded-full bg-part text-bg">
              <svg aria-hidden viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path className="quiz-badge-check" d="M5 12.5 10 17.5 19 7" pathLength={1} />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-xl font-semibold">Bab {number} selesai</p>
              <p className="text-sm text-muted">
                {correct} dari {questions.length} jawaban benar. Progresmu sudah disimpan.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {next && (
                <Link
                  href={`/bab/${next.slug}`}
                  className="inline-flex min-h-11 items-center rounded-xl bg-accent px-5 font-medium text-on-accent hover:opacity-90"
                >
                  Lanjut ke Bab {next.number}
                </Link>
              )}
              <button
                type="button"
                onClick={retry}
                className="min-h-11 rounded-xl border border-line bg-surface px-4 font-medium hover:border-accent"
              >
                Kerjakan lagi
              </button>
            </div>
          </div>
        ) : (
          <div
            className={`flex flex-col gap-3 rounded-xl px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between ${
              checked ? "bg-warm-soft" : "bg-surface"
            }`}
          >
            <p className={checked ? "font-medium" : "text-muted"}>
              {!checked
                ? `${answered} dari ${questions.length} soal dijawab. Jawab semua, lalu periksa sekaligus. Bab selesai kalau minimal ${needed} benar.`
                : `${correct} dari ${questions.length} benar, perlu minimal ${needed}. Baca lagi penjelasan di atas, lalu coba sekali lagi. Urutan pilihannya akan diacak.`}
            </p>
            {!checked ? (
              <button
                type="button"
                onClick={check}
                disabled={answered < questions.length}
                className="min-h-11 shrink-0 rounded-xl bg-accent px-5 font-medium text-on-accent hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Periksa jawaban
              </button>
            ) : (
              <button
                type="button"
                onClick={retry}
                className="min-h-11 shrink-0 rounded-xl border border-line bg-surface px-5 font-medium hover:border-accent"
              >
                Coba lagi
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
