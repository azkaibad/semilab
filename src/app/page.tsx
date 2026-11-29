import Link from "next/link";
import { HeroLattice } from "@/components/three/lazy";
import { ChapterMarker, ContinueCard, PartProgress, ProgressSummary } from "@/components/ui/ProgressBits";
import { chapters, parts, type Chapter, type Part } from "@/lib/curriculum";

/** Small line drawing for each part of the course. */
const PART_ICON: Record<string, React.ReactNode> = {
  // Atom: nucleus and two orbits
  A: (
    <>
      <circle cx="12" cy="12" r="1.8" fill="currentColor" />
      <ellipse cx="12" cy="12" rx="9" ry="3.6" />
      <ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)" />
      <ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)" />
    </>
  ),
  // Energy bands with a gap, an electron above and a hole below
  B: (
    <>
      <path d="M3 6h18M3 9h18M3 15h18M3 18h18" />
      <circle cx="9" cy="7.5" r="1.2" fill="currentColor" />
      <circle cx="15" cy="16.5" r="1.2" />
    </>
  ),
  // A stack of thin layers on a substrate
  C: (
    <>
      <path d="m12 4 9 4-9 4-9-4z" />
      <path d="m3 12 9 4 9-4M3 16l9 4 9-4" />
    </>
  ),
  // Wafer with dies
  D: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M8 6v12M12 3v18M16 6v12M6 8h12M3 12h18M6 16h12" opacity=".55" />
    </>
  ),
  // Probe tip scanning a surface
  E: (
    <>
      <path d="M3 19c2-3 3 1 5-2s3 1 5-2 3 1 5-2 2 0 3-1" />
      <path d="M12 3v6l-2 3h4l-2-3" />
    </>
  ),
};

const duration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h} jam${m ? ` ${m} menit` : ""}` : `${m} menit`;
};

function ChapterRow({ chapter }: { chapter: Chapter }) {
  return (
    <li>
      <Link
        href={`/bab/${chapter.slug}`}
        className="group flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-bg sm:px-5"
      >
        <ChapterMarker slug={chapter.slug} number={chapter.number} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold group-hover:text-accent">{chapter.title}</span>
          <span className="line-clamp-2 text-sm text-muted sm:line-clamp-1">{chapter.summary}</span>
        </span>
        <span className="shrink-0 text-xs tabular-nums text-muted">{chapter.minutes} mnt</span>
      </Link>
    </li>
  );
}

function PartSection({ part }: { part: Part }) {
  const minutes = part.chapters.reduce((sum, chapter) => sum + chapter.minutes, 0);
  return (
    <section
      aria-labelledby={`bagian-${part.id}`}
      className="mt-12 grid gap-5 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10"
    >
      <div className="lg:sticky lg:top-20 lg:self-start">
        <div className="flex items-center gap-3 lg:block">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
            <svg aria-hidden viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              {PART_ICON[part.id]}
            </svg>
          </span>
          <div className="lg:mt-4">
            <p className="text-sm font-semibold text-accent">Bagian {part.id}</p>
            <h2 id={`bagian-${part.id}`} className="text-2xl font-semibold tracking-tight">
              {part.title}
            </h2>
          </div>
        </div>
        <p className="mt-2 text-muted">{part.description}</p>
        <p className="mt-2 text-sm text-muted">
          {part.chapters.length} bab · sekitar {duration(minutes)}
        </p>
        <PartProgress slugs={part.chapters.map((chapter) => chapter.slug)} />
      </div>
      <ol className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        {part.chapters.map((chapter) => (
          <ChapterRow key={chapter.slug} chapter={chapter} />
        ))}
      </ol>
    </section>
  );
}

export default function HomePage() {
  const first = chapters[0];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      <section className="grid items-center gap-8 py-10 md:grid-cols-2 md:py-16">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-accent">
            Dari atom sampai devais
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
            Belajar semikonduktor dan thin film dengan melihatnya langsung
          </h1>
          <p className="mt-4 max-w-prose text-lg text-muted">
            {chapters.length} bab yang berurutan dari nol. Setiap konsep punya
            model 3D yang bisa diputar dan diubah, jadi kamu tidak perlu
            membayangkannya sendiri.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href={`/bab/${first.slug}`}
              className="inline-flex min-h-11 items-center rounded-xl bg-accent px-5 font-medium text-on-accent hover:opacity-90"
            >
              Mulai dari Bab 1
            </Link>
            <Link
              href="#kurikulum"
              className="inline-flex min-h-11 items-center rounded-xl border border-line px-5 font-medium hover:border-accent"
            >
              Lihat semua bab
            </Link>
          </div>
        </div>
        <div className="aspect-square w-full overflow-hidden rounded-3xl border border-line bg-scene md:aspect-[5/4]">
          <HeroLattice />
        </div>
      </section>

      <ContinueCard
        chapters={chapters.map(({ slug, number, title }) => ({ slug, number, title }))}
      />
      <ProgressSummary slugs={chapters.map((chapter) => chapter.slug)} />

      <div id="kurikulum" className="scroll-mt-20 pb-16">
        {parts.map((part) => (
          <PartSection key={part.id} part={part} />
        ))}
      </div>
    </div>
  );
}
