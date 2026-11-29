import type { Metadata } from "next";
import katex from "katex";
import { GlossaryList, type GlossaryItem } from "@/components/ui/GlossaryList";
import { glossary, sectionAliases, type Segment } from "@/lib/content-index";
import { getChapter } from "@/lib/curriculum";

export const metadata: Metadata = {
  title: "Glosarium",
  description:
    "Semua istilah penting di SemiLab, dari daerah deplesi sampai sputter yield, lengkap dengan padanan bahasa Inggris dan tautan ke babnya.",
};

const escape = (text: string) =>
  text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Sentence as HTML, with formulas rendered by KaTeX at build time. */
const sentenceHtml = (segments: Segment[]) =>
  segments
    .map((part) =>
      "math" in part ? katex.renderToString(part.math, { throwOnError: false }) : escape(part.text),
    )
    .join("");

const chapterLabel = (slug: string) => {
  const chapter = getChapter(slug)!;
  return `Bab ${chapter.number} · ${chapter.title}`;
};

export default function GlossaryPage() {
  const items: GlossaryItem[] = [
    ...glossary().map((entry) => ({
      term: entry.term,
      english: entry.english,
      html: sentenceHtml(entry.definition.sentence),
      href: `/bab/${entry.definition.slug}#${entry.definition.sectionId}`,
      source: `${chapterLabel(entry.definition.slug)} · ${entry.definition.sectionTitle}`,
      alsoIn: entry.alsoIn.map((use) => ({
        label: `Bab ${getChapter(use.slug)!.number}`,
        href: `/bab/${use.slug}#${use.sectionId}`,
      })),
    })),
    ...sectionAliases().map((alias) => ({
      term: alias.english,
      english: [],
      html: escape(alias.note ?? ""),
      href: `/bab/${alias.slug}#${alias.sectionId}`,
      source: `${chapterLabel(alias.slug)} · ${alias.sectionTitle}`,
      alsoIn: [],
      isEnglish: true,
    })),
  ].sort((a, b) => a.term.localeCompare(b.term, "id", { sensitivity: "base" }));

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-20 pt-8 sm:px-6">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-accent">Rujukan</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight">Glosarium</h1>
        <p className="mt-3 text-lg text-muted">
          {items.length} istilah dari seluruh bab. Setiap istilah ditampilkan
          bersama kalimat yang pertama kali menjelaskannya, dan bisa diklik untuk
          membuka bagian babnya.
        </p>
      </header>
      <GlossaryList items={items} />
    </div>
  );
}
