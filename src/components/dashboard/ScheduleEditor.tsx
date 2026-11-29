"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { deleteSchedule, saveSchedule, useAccount } from "@/lib/account";
import { useHydrated } from "@/lib/progress";
import { DAY_LABEL, DAYS, scheduleProblems, type Course, type CourseKind, type Day, type Schedule } from "@/lib/schedule";
import { accountsEnabled } from "@/lib/supabase";

type PartOption = { id: string; title: string; chapters: { slug: string; number: number; title: string }[] };

const ZONES = [
  ["Asia/Taipei", "Taiwan (UTC+8)"],
  ["Asia/Jakarta", "WIB (UTC+7)"],
  ["Asia/Makassar", "WITA (UTC+8)"],
  ["Asia/Jayapura", "WIT (UTC+9)"],
  ["Asia/Singapore", "Singapura (UTC+8)"],
  ["Asia/Tokyo", "Jepang (UTC+9)"],
  ["Asia/Seoul", "Korea (UTC+9)"],
] as const;

const WEEKDAYS = DAYS.slice(0, 6);
const input = "min-h-10 w-full rounded-lg border border-line bg-bg px-3 text-sm outline-none focus:border-accent";
const label = "block text-xs font-medium text-muted";

const blankCourse = (): Course => ({ nama: "", jadwal: [{ hari: "senin", jam: [1, 2] }], bab: [] });
const blankSchedule = (zone: string): Schedule => ({
  judul: "",
  kampus: "",
  program: "",
  zona_waktu: zone,
  sesi: { "1": ["08:00", "08:50"], "2": ["09:00", "09:50"], "3": ["10:00", "10:50"], "4": ["11:00", "11:50"] },
  kelas: [],
});

/** Removes empty optional fields so the saved JSON stays tidy. */
function clean(schedule: Schedule): Schedule {
  return {
    ...schedule,
    kelas: schedule.kelas.map((course) => {
      const out: Course = { nama: course.nama.trim(), jadwal: course.jadwal };
      if (course.terjemahan?.trim()) out.terjemahan = course.terjemahan.trim();
      if (course.dosen?.trim()) out.dosen = course.dosen.trim();
      if (course.ruang?.trim()) out.ruang = course.ruang.trim();
      if (course.jenis) out.jenis = course.jenis;
      if (course.bab?.length) out.bab = course.bab;
      return out;
    }),
  };
}

function CourseEditor({
  course,
  periods,
  parts,
  onChange,
  onRemove,
}: {
  course: Course;
  periods: number[];
  parts: PartOption[];
  onChange: (course: Course) => void;
  onRemove: () => void;
}) {
  const set = (patch: Partial<Course>) => onChange({ ...course, ...patch });
  const setSlot = (i: number, patch: Partial<Course["jadwal"][number]>) =>
    set({ jadwal: course.jadwal.map((slot, j) => (j === i ? { ...slot, ...patch } : slot)) });
  const chapters = new Set(course.bab ?? []);
  const toggle = (slug: string) => {
    const next = new Set(chapters);
    if (next.has(slug)) next.delete(slug);
    else next.add(slug);
    set({ bab: [...next] });
  };

  return (
    <fieldset className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <legend className="sr-only">{course.nama || "Mata kuliah baru"}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="sm:col-span-2">
          <span className={label}>Nama mata kuliah</span>
          <input required className={input} value={course.nama} onChange={(e) => set({ nama: e.target.value })} />
        </label>
        <label>
          <span className={label}>Terjemahan (opsional)</span>
          <input className={input} value={course.terjemahan ?? ""} onChange={(e) => set({ terjemahan: e.target.value })} />
        </label>
        <label>
          <span className={label}>Dosen</span>
          <input className={input} value={course.dosen ?? ""} onChange={(e) => set({ dosen: e.target.value })} />
        </label>
        <label>
          <span className={label}>Ruang</span>
          <input className={input} value={course.ruang ?? ""} onChange={(e) => set({ ruang: e.target.value })} />
        </label>
        <label>
          <span className={label}>Jenis</span>
          <select
            className={input}
            value={course.jenis ?? ""}
            onChange={(e) => set({ jenis: (e.target.value || undefined) as CourseKind | undefined })}
          >
            <option value="">Tidak ditulis</option>
            <option value="wajib">Wajib</option>
            <option value="pilihan">Pilihan</option>
            <option value="umum">Umum</option>
          </select>
        </label>
      </div>

      <p className={`${label} mt-4`}>Waktu kuliah</p>
      <ul className="mt-1 space-y-2">
        {course.jadwal.map((slot, i) => (
          <li key={i} className="flex flex-wrap items-center gap-2">
            <select aria-label="Hari" className={`${input} w-auto`} value={slot.hari} onChange={(e) => setSlot(i, { hari: e.target.value as Day })}>
              {WEEKDAYS.map((d) => (
                <option key={d} value={d}>
                  {DAY_LABEL[d]}
                </option>
              ))}
            </select>
            <span className="text-sm text-muted">jam ke</span>
            <select
              aria-label="Jam mulai"
              className={`${input} w-auto`}
              value={slot.jam[0]}
              onChange={(e) => setSlot(i, { jam: [Number(e.target.value), Math.max(Number(e.target.value), slot.jam[1])] })}
            >
              {periods.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <span className="text-sm text-muted">sampai</span>
            <select
              aria-label="Jam selesai"
              className={`${input} w-auto`}
              value={slot.jam[1]}
              onChange={(e) => setSlot(i, { jam: [slot.jam[0], Number(e.target.value)] })}
            >
              {periods.filter((p) => p >= slot.jam[0]).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            {course.jadwal.length > 1 && (
              <button
                type="button"
                onClick={() => set({ jadwal: course.jadwal.filter((_, j) => j !== i) })}
                className="text-sm text-muted underline hover:text-bad"
              >
                hapus
              </button>
            )}
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => set({ jadwal: [...course.jadwal, { hari: "senin", jam: [periods[0], periods[0]] }] })}
        className="mt-2 text-sm font-medium text-accent hover:underline"
      >
        + Tambah hari lain
      </button>

      <details className="mt-4">
        <summary className="cursor-pointer text-sm font-medium">
          Bab SemiLab terkait <span className="text-muted">({chapters.size} dipilih)</span>
        </summary>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {parts.map((part) => (
            <div key={part.id}>
              <p className="text-xs font-semibold text-muted">
                Bagian {part.id}: {part.title}
              </p>
              {part.chapters.map((chapter) => (
                <label key={chapter.slug} className="mt-1 flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="size-4 accent-[var(--accent)]"
                    checked={chapters.has(chapter.slug)}
                    onChange={() => toggle(chapter.slug)}
                  />
                  Bab {chapter.number}: {chapter.title}
                </label>
              ))}
            </div>
          ))}
        </div>
      </details>

      <button type="button" onClick={onRemove} className="mt-4 text-sm text-muted underline hover:text-bad">
        Hapus mata kuliah ini
      </button>
    </fieldset>
  );
}

function Editor({ initial, sample, parts }: { initial: Schedule; sample: Schedule; parts: PartOption[] }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Schedule>(initial);
  const [status, setStatus] = useState<"idle" | "saving" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const periods = Object.keys(draft.sesi).map(Number).sort((a, b) => a - b);
  const problems = [
    ...draft.kelas.filter((c) => !c.nama.trim()).map(() => "Ada mata kuliah tanpa nama."),
    ...scheduleProblems(draft),
  ];

  const setCourse = (i: number, course: Course) => setDraft({ ...draft, kelas: draft.kelas.map((c, j) => (j === i ? course : c)) });
  const setPeriod = (p: number, index: 0 | 1, value: string) => {
    const times = [...draft.sesi[String(p)]] as [string, string];
    times[index] = value;
    setDraft({ ...draft, sesi: { ...draft.sesi, [String(p)]: times } });
  };
  const usedPeriods = new Set(draft.kelas.flatMap((c) => c.jadwal.flatMap((s) => [s.jam[0], s.jam[1]])));
  const lastPeriod = periods[periods.length - 1] ?? 0;

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (problems.length) return;
    setStatus("saving");
    setError(null);
    try {
      await saveSchedule(clean(draft));
      router.push("/dasbor");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="font-semibold">Semester</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className={label}>Judul (misalnya semester dan tahun akademik)</span>
            <input className={input} value={draft.judul} onChange={(e) => setDraft({ ...draft, judul: e.target.value })} />
          </label>
          <label>
            <span className={label}>Kampus</span>
            <input className={input} value={draft.kampus} onChange={(e) => setDraft({ ...draft, kampus: e.target.value })} />
          </label>
          <label>
            <span className={label}>Program atau kelas</span>
            <input className={input} value={draft.program} onChange={(e) => setDraft({ ...draft, program: e.target.value })} />
          </label>
          <label>
            <span className={label}>Zona waktu kampus</span>
            <select className={input} value={draft.zona_waktu} onChange={(e) => setDraft({ ...draft, zona_waktu: e.target.value })}>
              {ZONES.map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <h2 className="font-semibold">Jam pelajaran</h2>
        <p className="text-sm text-muted">Jam mulai dan selesai untuk setiap nomor jam pelajaran.</p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {periods.map((p) => (
            <li key={p} className="flex items-center gap-2 text-sm">
              <span className="w-14 shrink-0 text-muted">Jam {p}</span>
              <input type="time" aria-label={`Jam ${p} mulai`} className={`${input} w-auto`} value={draft.sesi[String(p)][0]} onChange={(e) => setPeriod(p, 0, e.target.value)} />
              –
              <input type="time" aria-label={`Jam ${p} selesai`} className={`${input} w-auto`} value={draft.sesi[String(p)][1]} onChange={(e) => setPeriod(p, 1, e.target.value)} />
            </li>
          ))}
        </ul>
        <div className="mt-3 flex gap-4 text-sm">
          <button
            type="button"
            onClick={() => {
              const [, end] = draft.sesi[String(lastPeriod)] ?? ["07:00", "07:00"];
              setDraft({ ...draft, sesi: { ...draft.sesi, [String(lastPeriod + 1)]: [end, end] } });
            }}
            className="font-medium text-accent hover:underline"
          >
            + Tambah jam
          </button>
          {periods.length > 1 && !usedPeriods.has(lastPeriod) && (
            <button
              type="button"
              onClick={() => {
                const sesi = { ...draft.sesi };
                delete sesi[String(lastPeriod)];
                setDraft({ ...draft, sesi });
              }}
              className="text-muted underline hover:text-bad"
            >
              Hapus jam {lastPeriod}
            </button>
          )}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-semibold">Mata kuliah</h2>
        {draft.kelas.map((course, i) => (
          <CourseEditor
            key={i}
            course={course}
            periods={periods}
            parts={parts}
            onChange={(c) => setCourse(i, c)}
            onRemove={() => setDraft({ ...draft, kelas: draft.kelas.filter((_, j) => j !== i) })}
          />
        ))}
        <button
          type="button"
          onClick={() => setDraft({ ...draft, kelas: [...draft.kelas, { ...blankCourse(), jadwal: [{ hari: "senin", jam: [periods[0], periods[0]] }] }] })}
          className="min-h-11 w-full rounded-2xl border border-dashed border-line text-sm font-medium hover:border-accent"
        >
          + Tambah mata kuliah
        </button>
      </section>

      {problems.length > 0 && (
        <ul role="alert" className="list-disc rounded-xl bg-warm-soft py-3 pl-8 pr-4 text-sm">
          {problems.map((problem) => (
            <li key={problem}>{problem}</li>
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="rounded-xl bg-bad-soft px-4 py-3 text-sm">
          Gagal menyimpan: {error}
        </p>
      )}

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-bg/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <button
          type="submit"
          disabled={problems.length > 0 || status === "saving"}
          className="min-h-11 rounded-xl bg-accent px-5 font-medium text-on-accent hover:opacity-90 disabled:opacity-40"
        >
          {status === "saving" ? "Menyimpan…" : "Simpan jadwal"}
        </button>
        <Link href="/dasbor" className="min-h-11 content-center rounded-xl border border-line px-5 font-medium hover:border-accent">
          Batal
        </Link>
        <span className="flex-1" />
        <button type="button" onClick={() => setDraft(sample)} className="text-sm text-muted underline hover:text-ink">
          Muat jadwal contoh
        </button>
        <button
          type="button"
          onClick={async () => {
            if (!window.confirm("Hapus jadwal dari akunmu? Tindakan ini tidak bisa dibatalkan.")) return;
            await deleteSchedule();
            router.push("/dasbor");
          }}
          className="text-sm text-muted underline hover:text-bad"
        >
          Hapus jadwal
        </button>
      </div>
    </form>
  );
}

/** Edits the signed-in learner's timetable, stored in their account. */
export function ScheduleEditor({ sample, parts }: { sample: Schedule; parts: PartOption[] }) {
  const hydrated = useHydrated();
  const { ready, user, schedule } = useAccount();

  let body: React.ReactNode;
  if (!hydrated || (accountsEnabled && (!ready || (user && schedule === undefined)))) {
    body = <div aria-busy="true" className="h-96 rounded-2xl border border-line bg-surface" />;
  } else if (!accountsEnabled || !user) {
    body = (
      <div className="rounded-2xl border border-line bg-surface p-6">
        <p>Jadwal disimpan di akun, jadi kamu perlu masuk dulu.</p>
        {accountsEnabled && (
          <Link
            href="/masuk?lanjut=/dasbor/jadwal/"
            className="mt-4 inline-flex min-h-11 items-center rounded-xl bg-accent px-5 font-medium text-on-accent hover:opacity-90"
          >
            Masuk
          </Link>
        )}
      </div>
    );
  } else {
    body = <Editor initial={schedule ?? blankSchedule(sample.zona_waktu)} sample={sample} parts={parts} />;
  }

  return (
    <>
      <p className="text-sm">
        <Link href="/dasbor" className="text-muted hover:text-ink">
          Dasbor
        </Link>
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">Atur jadwal kuliah</h1>
      <p className="mb-6 mt-2 text-muted">
        Jadwal ini hanya terlihat olehmu. Hubungkan setiap mata kuliah dengan bab SemiLab yang relevan agar dasbor
        bisa menyarankan materi persiapan sebelum kelas.
      </p>
      {body}
    </>
  );
}
