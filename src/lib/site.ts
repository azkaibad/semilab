/**
 * Public address of the site, used for absolute links in the sitemap and
 * social previews. The GitHub Pages workflow sets SITE_URL (including the
 * repository path); locally it falls back to the dev server.
 */
export const SITE_URL = (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/** Static export uses trailing slashes (see next.config.ts). */
const TRAILING_SLASH = process.env.PAGES_BASE_PATH !== undefined;

/** Absolute URL of a page, e.g. absoluteUrl("/bab/doping"). */
export const absoluteUrl = (path: string) =>
  SITE_URL + (path === "/" ? "/" : TRAILING_SLASH && !path.endsWith("/") ? `${path}/` : path);
