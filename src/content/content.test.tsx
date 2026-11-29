/**
 * Checks every chapter file. Run `npm test` after editing a chapter: a typo in
 * a formula, a misspelled component name, or a quiz answer that points at a
 * missing option fails here, with the chapter named, before it reaches the site.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { compile, evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import type { EvaluateOptions } from "@mdx-js/mdx";
import { describe, expect, it, vi } from "vitest";
import { parse } from "yaml";
import { aliasInputs, chapterSections, glossary } from "@/lib/content-index";
import { chapters } from "@/lib/curriculum";
import { useMDXComponents } from "@/mdx-components";
import { rehypePlugins, remarkPlugins } from "../../mdx-plugins";
import type { ChapterFrontmatter } from "./index";

// 3D scenes need WebGL and a browser; stand-ins are enough to check the text.
vi.mock("@/components/three/lazy", async (importOriginal) => {
  const real = await importOriginal<Record<string, unknown>>();
  return Object.fromEntries(
    Object.keys(real).map((name) => [name, () => <div data-scene={name} />]),
  );
});

const dir = path.dirname(fileURLToPath(import.meta.url));
const files = fs.readdirSync(dir).filter((file) => file.endsWith(".mdx"));

const load = async (names: string[]): Promise<NonNullable<EvaluateOptions["remarkPlugins"]>> =>
  Promise.all(names.map(async (name) => (await import(name)).default));

function frontmatterOf(source: string): ChapterFrontmatter {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) throw new Error("missing frontmatter");
  return parse(match[1]);
}

describe("curriculum and chapter files", () => {
  it("every chapter in lib/curriculum.ts has an .mdx file", () => {
    const missing = chapters.filter((c) => !files.includes(`${c.slug}.mdx`)).map((c) => c.slug);
    expect(missing).toEqual([]);
  });

  it("every entry in istilah-inggris.yaml points at a real term or section", () => {
    const terms = new Set(glossary().map((entry) => entry.term.toLocaleLowerCase("id")));
    const broken = aliasInputs().filter((alias) => {
      if (alias.istilah) return !terms.has(alias.istilah.toLocaleLowerCase("id"));
      if (alias.bagian) {
        const [slug, id] = alias.bagian.split("#");
        return !chapterSections(slug).some((section) => section.id === id);
      }
      return true;
    });
    expect(broken.map((alias) => alias.inggris)).toEqual([]);
  });

  it("every .mdx file belongs to a chapter in lib/curriculum.ts", () => {
    const slugs = new Set(chapters.map((c) => c.slug));
    expect(files.filter((file) => !slugs.has(file.replace(/\.mdx$/, "")))).toEqual([]);
  });
});

describe.each(files)("%s", (file) => {
  const source = fs.readFileSync(path.join(dir, file), "utf8");

  it("has valid objectives and quiz in its frontmatter", () => {
    const { objectives, quiz } = frontmatterOf(source);

    expect(objectives.length).toBeGreaterThan(0);
    for (const objective of objectives) expect(objective.trim()).not.toBe("");

    expect(quiz.length).toBeGreaterThanOrEqual(3);
    quiz.forEach((item, i) => {
      const where = `soal ${i + 1}`;
      expect(item.question?.trim(), where).toBeTruthy();
      expect(item.explanation?.trim(), where).toBeTruthy();
      expect(item.options.length, where).toBeGreaterThanOrEqual(2);
      expect(new Set(item.options).size, `${where}: pilihan kembar`).toBe(item.options.length);
      expect(Number.isInteger(item.answer), `${where}: answer harus bilangan bulat`).toBe(true);
      expect(item.answer, `${where}: answer dihitung dari 1`).toBeGreaterThanOrEqual(1);
      expect(item.answer, `${where}: answer melebihi jumlah pilihan`).toBeLessThanOrEqual(item.options.length);
    });
  });

  it("renders, with every formula valid and every component known", async () => {
    const plugins = {
      remarkPlugins: await load(remarkPlugins),
      rehypePlugins: await load(rehypePlugins),
    };

    // KaTeX reports a formula it cannot parse as a message, with the line number.
    const { messages } = await compile(source, plugins);
    const problems = messages.map((m) => `baris ${m.line}: ${m.reason} (${m.source})`);
    expect(problems, "rumus LaTeX tidak valid").toEqual([]);

    // Throws "Expected component `X` to be defined" for an unknown component.
    const { default: Body } = await evaluate(source, { ...runtime, useMDXComponents, ...plugins });
    const html = renderToStaticMarkup(<Body />);

    // The table of contents links to the ids the rendered headings really get.
    const rendered = [...html.matchAll(/<h2[^>]* id="([^"]+)"/g)].map((m) => m[1]);
    const toc = chapterSections(file.replace(/\.mdx$/, "")).map((section) => section.id);
    expect(toc.length).toBeGreaterThan(0);
    expect(toc).toEqual(rendered);
  });
});
