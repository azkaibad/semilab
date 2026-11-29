/**
 * remark/rehype plugins for chapter MDX, shared by `next.config.ts` and the
 * content tests. Turbopack needs plugins as package names (strings), not
 * functions, so they are listed that way here.
 */
export const remarkPlugins = [
  // YAML frontmatter (objectives, quiz) exported as `frontmatter`.
  "remark-frontmatter",
  "remark-mdx-frontmatter",
  // Tables.
  "remark-gfm",
  // $inline$ and $$display$$ formulas.
  "remark-math",
];

export const rehypePlugins = [
  // Heading ids, so sections can be linked to.
  "rehype-slug",
  // Formulas rendered to HTML at build time.
  "rehype-katex",
];
