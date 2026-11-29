import Link from "next/link";
import { HeroLattice } from "@/components/three/lazy";
import {
  ChapterBadge,
  ChapterCardBar,
  ChapterCardCta,
  ContinueCard,
  ProgressSummary,
} from "@/components/ui/ProgressBits";
import { chapters, parts, type Chapter } from "@/lib/curriculum";

function ChapterCard({ chapter }: { chapter: Chapter }) {
  return (
    <li>
      <Link
        href={`/bab/${chapter.slug}`}
        className="block h-full rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-accent"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-muted">
            Bab {chapter.number}
          </span>
          <ChapterBadge slug={chapter.slug} />
        </div>
        <h3 className="mt-2 text-lg font-semibold">{chapter.title}</h3>
        <p className="mt-1 text-sm text-muted">{chapter.summary}</p>
        <ChapterCardCta slug={chapter.slug} minutes={chapter.minutes} />
        <ChapterCardBar slug={chapter.slug} />
      </Link>
    </li>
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
          <section key={part.id} className="mt-12">
            <p className="text-sm font-semibold text-accent">Bagian {part.id}</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight">
              {part.title}
            </h2>
            <p className="mt-1 text-muted">{part.description}</p>
            <ul className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {part.chapters.map((chapter) => (
                <ChapterCard key={chapter.slug} chapter={chapter} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
