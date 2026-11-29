import { chapters, getChapter, getPartOf } from "@/lib/curriculum";
import { ogImage } from "@/lib/og";

// Prerendered into a static file per chapter (required by output: "export").
export const dynamic = "force-static";

export function generateStaticParams() {
  return chapters.map((chapter) => ({ slug: chapter.slug }));
}

export async function GET(_request: Request, { params }: RouteContext<"/bab/[slug]/og.png">) {
  const { slug } = await params;
  const chapter = getChapter(slug);
  const part = getPartOf(slug);
  if (!chapter || !part) return new Response("Not found", { status: 404 });
  return ogImage({
    eyebrow: `BAB ${chapter.number} · ${part.title.toUpperCase()}`,
    title: chapter.title,
    subtitle: chapter.summary,
  });
}
