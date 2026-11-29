import type { MDXContent } from "mdx/types";
import type { QuizQuestion } from "@/components/ui/Quiz";

/**
 * Frontmatter at the top of every `src/content/<slug>.mdx` file.
 * `answer` counts from 1, as a reader would ("pilihan ke-2").
 */
export type ChapterFrontmatter = {
  objectives: string[];
  quiz: {
    question: string;
    options: string[];
    answer: number;
    explanation: string;
  }[];
};

export type ChapterContent = {
  objectives: string[];
  questions: QuizQuestion[];
  Body: MDXContent;
};

/** Converts frontmatter quiz entries to the zero-based form the Quiz component uses. */
export function toQuestions(quiz: ChapterFrontmatter["quiz"]): QuizQuestion[] {
  return quiz.map((item) => ({ ...item, answer: item.answer - 1 }));
}

/**
 * Loads the text of one chapter. Each chapter is its own module, so a
 * chapter page only ships the MDX it shows. Every slug in `lib/curriculum.ts`
 * must have a file (checked by `content.test.ts`).
 */
export async function loadChapter(slug: string): Promise<ChapterContent> {
  const chapter = (await import(`./${slug}.mdx`)) as {
    default: MDXContent;
    frontmatter: ChapterFrontmatter;
  };
  return {
    objectives: chapter.frontmatter.objectives,
    questions: toQuestions(chapter.frontmatter.quiz),
    Body: chapter.default,
  };
}
