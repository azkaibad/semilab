import { chapters } from "@/lib/curriculum";
import { ogImage } from "@/lib/og";

// Prerendered into a static file at build time (required by output: "export").
// A route named og.png (rather than opengraph-image) keeps the .png extension
// in the exported file, so static hosts serve it as an image.
export const dynamic = "force-static";

export function GET() {
  return ogImage({
    eyebrow: `${chapters.length} BAB · DARI ATOM SAMPAI DEVAIS`,
    title: "Semikonduktor dan thin film, dilihat langsung",
    subtitle: "Model 3D yang bisa diputar, kalkulator interaktif, dan kuis di setiap bab.",
  });
}
