import type { NextConfig } from "next";
import createMDX from "@next/mdx";
import { rehypePlugins, remarkPlugins } from "./mdx-plugins";

// Set by the GitHub Pages workflow. The site is then built as plain static
// files and served from https://<user>.github.io/<repo>/.
const pagesBasePath = process.env.PAGES_BASE_PATH;

const nextConfig: NextConfig = {
  pageExtensions: ["js", "jsx", "md", "mdx", "ts", "tsx"],
  // The base path is also needed in the browser, for sign-in redirect URLs.
  env: { NEXT_PUBLIC_BASE_PATH: pagesBasePath ?? "" },
  // The site ships as static files. Cache Components is left off so that
  // `next dev` behaves like the export, and so metadata routes (sitemap,
  // robots, Open Graph images) can declare `dynamic = "force-static"`,
  // which the export requires and Cache Components forbids.
  ...(pagesBasePath !== undefined && {
    output: "export",
    basePath: pagesBasePath,
    trailingSlash: true,
  }),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withMDX = createMDX({
  options: { remarkPlugins, rehypePlugins },
});

export default withMDX(nextConfig);
