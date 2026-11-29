/** Chapter fields the dashboard needs, passed down from the server page. */
export type ChapterRef = { slug: string; number: number; title: string; partId: string; minutes: number };

export type PartRef = { id: string; title: string };
