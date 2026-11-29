/**
 * Reads every chapter's MDX at build time and extracts what the navigation
 * features need: the section headings (table of contents, search) and the
 * bold terms with the sentence that introduces them (glossary).
 *
 * Server only. Uses synchronous file reads so that pages built from it are
 * still prerendered (see the Cache Components docs on sync vs async I/O).
 */
import fs from "node:fs";
import path from "node:path";
import GithubSlugger from "github-slugger";
import type { Nodes, Parent, PhrasingContent, Root, RootContent } from "mdast";
import { toString } from "mdast-util-to-string";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visitParents } from "unist-util-visit-parents";
import { parse as parseYaml } from "yaml";
import { chapters, type Chapter } from "./curriculum";

/** A run of text or an inline formula (TeX), so excerpts can render math. */
export type Segment = { text: string } | { math: string };

export type Section = {
  /** Same id rehype-slug gives the rendered heading. */
  id: string;
  title: string;
  /** Plain text of the section, for search. */
  text: string;
};

export type TermUse = {
  term: string;
  slug: string;
  sectionId: string;
  sectionTitle: string;
  /** The sentence the term appears in. */
  sentence: Segment[];
};

export type ChapterIndex = {
  chapter: Chapter;
  sections: Section[];
  terms: TermUse[];
};

export type GlossaryEntry = {
  term: string;
  /** English names for the term, from `src/content/istilah-inggris.yaml`. */
  english: string[];
  /** First use in course order: usually where the term is defined. */
  definition: TermUse;
  /** Other chapters that use the term in bold. */
  alsoIn: TermUse[];
};

/** An English term with no bold Indonesian counterpart: points at a section instead. */
export type SectionAlias = {
  english: string;
  note?: string;
  slug: string;
  sectionId: string;
  sectionTitle: string;
};

type AliasInput = { inggris: string; istilah?: string; bagian?: string; catatan?: string };

const CONTENT_DIR = path.join(process.cwd(), "src", "content");

const parser = unified()
  .use(remarkParse)
  .use(remarkMdx)
  .use(remarkFrontmatter)
  .use(remarkGfm)
  .use(remarkMath);

/* ---------- text helpers ---------- */

const PLACEHOLDER = /\u0001(\d+)\u0002/g;

/** Inline content as plain text, with formulas replaced by numbered placeholders. */
function flatten(nodes: Nodes[], maths: string[]): string {
  let out = "";
  for (const node of nodes) {
    if (node.type === "inlineMath") {
      maths.push(node.value);
      out += `\u0001${maths.length - 1}\u0002`;
    } else if (node.type === "text" || node.type === "inlineCode") {
      out += node.value;
    } else if (node.type === "break") {
      out += " ";
    } else if ("children" in node) {
      out += flatten(node.children as Nodes[], maths);
    }
  }
  return out;
}

function toSegments(text: string, maths: string[]): Segment[] {
  const segments: Segment[] = [];
  let last = 0;
  for (const match of text.matchAll(PLACEHOLDER)) {
    if (match.index > last) segments.push({ text: text.slice(last, match.index) });
    segments.push({ math: maths[Number(match[1])] });
    last = match.index + match[0].length;
  }
  if (last < text.length) segments.push({ text: text.slice(last) });
  return segments;
}

/** Splits a paragraph into sentences: after . ! ? followed by an upper-case start. */
const splitSentences = (text: string) =>
  text.split(/(?<=[.!?])\s+(?=[A-Z0-9\u0001(“"])/);

/** Plain text of a block for search: formulas kept as their TeX source without commands. */
function searchText(node: Nodes): string {
  if (node.type === "math") return "";
  if (node.type === "inlineMath") return " " + node.value.replace(/\\[a-zA-Z]+/g, " ").replace(/[{}^_]/g, " ") + " ";
  if (node.type === "text" || node.type === "inlineCode") return node.value;
  if ("children" in node) {
    const parts = (node.children as Nodes[]).map(searchText);
    const block = ["paragraph", "listItem", "tableRow", "tableCell", "heading"].includes(node.type);
    return parts.join(block ? " " : "") + (block ? " " : "");
  }
  return "";
}

/** A bold phrase counts as a glossary term unless it is a whole-sentence label. */
export function normalizeTerm(raw: string) {
  const clean = raw.replace(/\s+/g, " ").trim();
  const term = clean.replace(/[.:,;]+$/, "").trim();
  const words = term.split(" ").length;
  if (!/\p{L}/u.test(term)) return null;
  // "**Cara atom berikatan.**" opens a list item; it is a label, not a term.
  if (words >= 3 && /[.:]$/.test(clean)) return null;
  if (words > 5 || term.length > 48) return null;
  if (/^Bagian [A-Z]$/.test(term)) return null;
  return term;
}

/* ---------- per chapter ---------- */

function indexChapter(chapter: Chapter): ChapterIndex {
  const source = fs.readFileSync(path.join(CONTENT_DIR, `${chapter.slug}.mdx`), "utf8");
  const tree = parser.parse(source) as Root;
  const slugger = new GithubSlugger();

  const sections: Section[] = [];
  const terms: TermUse[] = [];
  let current: Section | null = null;

  const blocks: RootContent[] = tree.children;
  for (const block of blocks) {
    if (block.type === "heading") {
      const title = toString(block);
      current = { id: slugger.slug(title), title, text: "" };
      sections.push(current);
      continue;
    }
    if (!current) continue;
    current.text += searchText(block) + " ";

    const section = current;
    visitParents(block, "strong", (strong, ancestors) => {
      const term = normalizeTerm(toString(strong));
      if (!term) return;
      // The nearest paragraph (or table cell) holds the sentence.
      const holder = [...ancestors].reverse().find((a) => a.type === "paragraph" || a.type === "tableCell") as
        | Parent
        | undefined;
      if (!holder) return;
      const maths: string[] = [];
      const text = flatten(holder.children as PhrasingContent[], maths).replace(/\s+/g, " ").trim();
      const needle = term.toLowerCase();
      const sentence = splitSentences(text).find((s) => s.toLowerCase().includes(needle)) ?? text;
      terms.push({
        term,
        slug: chapter.slug,
        sectionId: section.id,
        sectionTitle: section.title,
        sentence: toSegments(sentence, maths),
      });
    });
  }

  for (const section of sections) section.text = section.text.replace(/\s+/g, " ").trim();
  return { chapter, sections, terms };
}

/* ---------- whole course (memoised: files only change between builds) ---------- */

let cache: ChapterIndex[] | null = null;

export function courseIndex(): ChapterIndex[] {
  if (!cache || process.env.NODE_ENV === "development") cache = chapters.map(indexChapter);
  return cache;
}

export function chapterSections(slug: string): Section[] {
  return courseIndex().find((entry) => entry.chapter.slug === slug)?.sections ?? [];
}

const termKey = (term: string) => term.toLocaleLowerCase("id");

/** Raw entries of `src/content/istilah-inggris.yaml`. */
export function aliasInputs(): AliasInput[] {
  const file = path.join(CONTENT_DIR, "istilah-inggris.yaml");
  return parseYaml(fs.readFileSync(file, "utf8")) ?? [];
}

/** Every bold term, merged across chapters, sorted alphabetically in Indonesian. */
export function glossary(): GlossaryEntry[] {
  const byKey = new Map<string, GlossaryEntry>();
  for (const { terms } of courseIndex()) {
    for (const use of terms) {
      const key = termKey(use.term);
      const entry = byKey.get(key);
      if (!entry) byKey.set(key, { term: use.term, english: [], definition: use, alsoIn: [] });
      else if (entry.definition.slug !== use.slug && !entry.alsoIn.some((u) => u.slug === use.slug)) {
        entry.alsoIn.push(use);
      }
    }
  }
  for (const alias of aliasInputs()) {
    if (alias.istilah) byKey.get(termKey(alias.istilah))?.english.push(alias.inggris);
  }
  return [...byKey.values()].sort((a, b) => a.term.localeCompare(b.term, "id", { sensitivity: "base" }));
}

/** English terms that point at a section rather than a bold term. */
export function sectionAliases(): SectionAlias[] {
  const out: SectionAlias[] = [];
  for (const alias of aliasInputs()) {
    if (!alias.bagian) continue;
    const [slug, sectionId] = alias.bagian.split("#");
    const section = chapterSections(slug).find((s) => s.id === sectionId);
    if (!section) continue;
    out.push({ english: alias.inggris, note: alias.catatan, slug, sectionId, sectionTitle: section.title });
  }
  return out;
}

/* ---------- search ---------- */

export type SearchDoc = {
  /** "section" for chapter text, "term" for glossary terms. */
  kind: "section" | "term";
  href: string;
  title: string;
  /** Chapter label, e.g. "Bab 8 · Sambungan p-n". */
  context: string;
  /** Extra words that should match strongly (English names). */
  keywords: string;
  text: string;
};

/** Everything the search page can find, built from the chapter files. */
export function searchDocs(): SearchDoc[] {
  const docs: SearchDoc[] = [];
  const label = (chapter: Chapter) => `Bab ${chapter.number} · ${chapter.title}`;

  for (const { chapter, sections } of courseIndex()) {
    docs.push({
      kind: "section",
      href: `/bab/${chapter.slug}`,
      title: chapter.title,
      context: `Bab ${chapter.number}`,
      keywords: "",
      text: chapter.summary,
    });
    for (const section of sections) {
      docs.push({
        kind: "section",
        href: `/bab/${chapter.slug}#${section.id}`,
        title: section.title,
        context: label(chapter),
        keywords: "",
        text: section.text,
      });
    }
  }

  const chapterOf = (slug: string) => courseIndex().find((c) => c.chapter.slug === slug)!.chapter;
  for (const entry of glossary()) {
    const use = entry.definition;
    docs.push({
      kind: "term",
      href: `/bab/${use.slug}#${use.sectionId}`,
      title: entry.term,
      context: label(chapterOf(use.slug)),
      keywords: entry.english.join(", "),
      text: use.sentence.map((part) => ("text" in part ? part.text : part.math)).join(""),
    });
  }
  for (const alias of sectionAliases()) {
    docs.push({
      kind: "term",
      href: `/bab/${alias.slug}#${alias.sectionId}`,
      title: alias.english,
      context: `${label(chapterOf(alias.slug))} · ${alias.sectionTitle}`,
      keywords: alias.english,
      text: alias.note ?? "",
    });
  }
  return docs;
}
