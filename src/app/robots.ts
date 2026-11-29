import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Prerendered into a static file at build time (required by output: "export").
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
