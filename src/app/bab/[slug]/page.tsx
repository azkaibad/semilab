import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ChapterTracker,
  ReadingBar,
  TocDisclosure,
  TocSidebar,
  type TocItem,
} from "@/components/ui/ChapterNav";
import { PartIcon } from "@/components/ui/PartIcon";
import { Quiz } from "@/components/ui/Quiz";
import { loadChapter } from "@/content";
import { chapterSections } from "@/lib/content-index";
import { ogMetadata } from "@/lib/og";
import {
  chapters,
  getChapter,
  getNeighbors,
  getPartOf,
} from "@/lib/curriculum";

export function generateStaticParams() {
  return chapters.map((chapter) => ({ slug: chapter.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/bab/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const chapter = getChapter(slug);
  if (!chapter) return {};
  const title = `Bab ${chapter.number}: ${chapter.title}`;
  const og = ogMetadata(`/bab/${slug}/og.png`, title);
  return {
    title,
    description: chapter.summary,
    openGraph: { ...og.openGraph, type: "article", title, description: chapter.summary },
    twitter: { ...og.twitter, title, description: chapter.summary },
  };
}

export default async function ChapterPage({
  params,
}: PageProps<"/bab/[slug]">) {
  const { slug } = await params;
  const chapter = getChapter(slug);
  if (!chapter) notFound();
  const { objectives, questions, Body } = await loadChapter(slug);

  const part = getPartOf(slug);
  const { previous, next } = getNeighbors(slug);
  const toc: TocItem[] = [
    ...chapterSections(slug).map(({ id, title }) => ({ id, title })),
    { id: "kuis", title: "Kuis" },
  ];

  return (
    <div data-part={part?.id} className="mx-auto w-full max-w-3xl px-4 pb-20 pt-8 sm:px-6 xl:grid xl:max-w-6xl xl:grid-cols-[minmax(0,48rem)_13rem] xl:justify-center xl:gap-14">
      <ChapterTracker slug={slug} items={toc} />
      <ReadingBar />
      <article id="isi-bab" className="min-w-0">
        <p className="text-sm text-muted">
          <Link href="/#kurikulum" className="hover:text-ink">
            Daftar bab
          </Link>
          {part && (
            <>
              {" / "}
              <Link href={`/#bagian-${part.id}`} className="hover:text-ink">
                Bagian {part.id}: {part.title}
              </Link>
            </>
          )}
        </p>

        <header className="mt-6">
          <div className="flex items-center gap-3">
            {part && <PartIcon id={part.id} size="sm" />}
            <p className="text-sm font-semibold text-part">
              Bab {chapter.number} dari {chapters.length}, sekitar {chapter.minutes} menit
            </p>
          </div>
          <h1 className="mt-3 text-4xl font-semibold tracking-[-0.03em] sm:text-5xl">
            {chapter.title}
          </h1>
          <p className="mt-3 text-lg text-muted">{chapter.summary}</p>
        </header>

        <TocDisclosure items={toc} />

        <div className="mt-4 rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-semibold">
            Setelah bab ini kamu bisa
          </h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            {objectives.map((objective) => (
              <li key={objective}>{objective}</li>
            ))}
          </ul>
        </div>
        <div className="prose-bab">
          <Body />
        </div>

        <section className="mt-14">
          <h2
            id="kuis"
            className="scroll-mt-24 text-2xl font-semibold tracking-tight"
          >
            Kuis
          </h2>
          <div className="mt-4">
            <Quiz
              slug={slug}
              number={chapter.number}
              questions={questions}
              next={next && { slug: next.slug, number: next.number, title: next.title }}
            />
          </div>
        </section>

        <nav
          aria-label="Navigasi bab"
          className="mt-16 grid gap-3 border-t border-line pt-6 sm:grid-cols-2"
        >
          {previous ? (
            <Link
              href={`/bab/${previous.slug}`}
              className="rounded-xl border border-line p-4 hover:border-accent"
            >
              <span className="text-xs text-muted">Sebelumnya</span>
              <span className="block font-medium">
                Bab {previous.number}: {previous.title}
              </span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              href={`/bab/${next.slug}`}
              className="rounded-xl border border-line p-4 hover:border-accent sm:text-right"
            >
              <span className="text-xs text-muted">Berikutnya</span>
              <span className="block font-medium">
                Bab {next.number}: {next.title}
              </span>
            </Link>
          )}
        </nav>
      </article>
      <aside className="hidden xl:block">
        <TocSidebar items={toc} />
      </aside>
    </div>
  );
}
