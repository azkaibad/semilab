import type { MetadataRoute } from "next";
import { chapters } from "@/lib/curriculum";
import { absoluteUrl } from "@/lib/site";

// Prerendered into a static file at build time (required by output: "export").
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/"), changeFrequency: "monthly", priority: 1 },
    ...chapters.map((chapter) => ({
      url: absoluteUrl(`/bab/${chapter.slug}`),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: absoluteUrl("/glosarium"), changeFrequency: "monthly", priority: 0.5 },
    { url: absoluteUrl("/privasi"), changeFrequency: "yearly", priority: 0.1 },
  ];
}
