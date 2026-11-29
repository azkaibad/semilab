import Link from "next/link";
import { HeroLattice } from "@/components/three/lazy";
import { PartIcon } from "@/components/ui/PartIcon";
import { ChapterMarker, ContinueCard, PartProgress, ProgressSummary } from "@/components/ui/ProgressBits";
import { chapters, getChapter, parts, type Chapter, type Part } from "@/lib/curriculum";
import { PART_OXIDE } from "@/lib/part-style";

const duration = (minutes: number) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h ? `${h} jam${m ? ` ${m} menit` : ""}` : `${m} menit`;
};

/** The chapter with the thin-film colour widget, where the part colours are explained. */
const COLOUR_CHAPTER = getChapter("ketebalan-dan-morfologi")!;

/**
 * The course as a strip of oxide colours, one band per part, its width
 * proportional to the number of chapters. Doubles as navigation.
 */
function CourseMap() {
  return (
    <section aria-labelledby="peta" className="pb-4">
      <h2 id="peta" className="sr-only">
        Peta kursus
      </h2>
      <ol className="flex gap-1.5 overflow-hidden">
        {parts.map((part) => (
          <li key={part.id} data-part={part.id} style={{ flexGrow: part.chapters.length }} className="min-w-0 basis-0">
            <a href={`#bagian-${part.id}`} className="group block rounded-md">
              <span className="block h-3 rounded-sm bg-part transition-[height] duration-200 group-hover:h-4 motion-reduce:transition-none" />
              <span className="mt-2 hidden text-sm font-medium group-hover:text-part sm:block">
                {part.id}. {part.title}
              </span>
              <span className="mt-1.5 block text-center text-xs font-semibold text-part sm:hidden">{part.id}</span>
            </a>
          </li>
        ))}
      </ol>
      <p className="mt-3 max-w-3xl text-sm text-muted">
        Warna tiap bagian adalah warna asli lapisan silikon dioksida di atas wafer silikon pada ketebalan tertentu:{" "}
        {parts.map((part, i) => (
          <span key={part.id}>
            {i > 0 && (i === parts.length - 1 ? ", dan " : ", ")}
            {PART_OXIDE[part.id].nm} nm tampak {PART_OXIDE[part.id].colour}
          </span>
        ))}
        . Kamu bisa mencobanya sendiri di{" "}
        <Link href={`/bab/${COLOUR_CHAPTER.slug}`} className="text-accent underline underline-offset-2">
          Bab {COLOUR_CHAPTER.number}
        </Link>
        .
      </p>
    </section>
  );
}

function ChapterRow({ chapter }: { chapter: Chapter }) {
  return (
    <li>
      <Link
        href={`/bab/${chapter.slug}`}
        className="group flex items-center gap-4 px-4 py-3.5 transition-colors hover:bg-part/5 sm:px-5"
      >
        <ChapterMarker slug={chapter.slug} number={chapter.number} />
        <span className="min-w-0 flex-1">
          <span className="block font-semibold group-hover:text-part">{chapter.title}</span>
          <span className="line-clamp-2 text-sm text-muted sm:line-clamp-1">{chapter.summary}</span>
        </span>
        <span className="shrink-0 text-xs tabular-nums text-muted">{chapter.minutes} mnt</span>
        <svg
          aria-hidden
          viewBox="0 0 16 16"
          className="hidden size-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-part motion-reduce:transition-none sm:block"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m6 3 5 5-5 5" />
        </svg>
      </Link>
    </li>
  );
}

function PartSection({ part }: { part: Part }) {
  const minutes = part.chapters.reduce((sum, chapter) => sum + chapter.minutes, 0);
  return (
    <section
      id={`bagian-${part.id}`}
      data-part={part.id}
      aria-labelledby={`judul-bagian-${part.id}`}
      className="mt-14 grid scroll-mt-20 gap-5 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-10"
    >
      <div className="lg:sticky lg:top-20 lg:self-start">
        <div className="flex items-center gap-3 lg:block">
          <PartIcon id={part.id} />
          <h2 id={`judul-bagian-${part.id}`} className="text-2xl font-semibold tracking-tight lg:mt-4">
            <span className="block text-sm font-semibold text-part">Bagian {part.id}</span>
            {part.title}
          </h2>
        </div>
        <p className="mt-2 text-muted">{part.description}</p>
        <p className="mt-2 text-sm text-muted">
          {part.chapters.length} bab, sekitar {duration(minutes)}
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
      <section className="grid items-center gap-8 py-10 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:py-16">
        <div>
          <h1 className="text-[2.6rem] font-semibold leading-[1.04] tracking-[-0.035em] sm:text-5xl xl:text-[3.5rem]">
            Belajar semikonduktor dan thin film dengan melihatnya langsung
          </h1>
          <p className="mt-5 max-w-prose text-lg text-muted">
            {chapters.length} bab berurutan dari atom sampai devais. Setiap konsep punya model 3D yang bisa diputar dan
            diubah, jadi kamu tidak perlu membayangkannya sendiri.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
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
        <figure className="relative aspect-square w-full overflow-hidden rounded-3xl bg-scene md:aspect-[5/4]">
          <HeroLattice />
          <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-linear-to-t from-scene to-transparent px-5 pb-4 pt-10 text-sm text-white/75">
            <span>Kisi kristal silikon, tiap bola satu atom</span>
            <span className="shrink-0 text-white/55">Seret untuk memutar</span>
          </figcaption>
        </figure>
      </section>

      <CourseMap />

      <div className="mt-8 space-y-4">
        <ContinueCard chapters={chapters.map(({ slug, number, title }) => ({ slug, number, title }))} />
        <ProgressSummary slugs={chapters.map((chapter) => chapter.slug)} />
      </div>

      <div id="kurikulum" className="scroll-mt-20 pb-16">
        {parts.map((part) => (
          <PartSection key={part.id} part={part} />
        ))}
      </div>
    </div>
  );
}
