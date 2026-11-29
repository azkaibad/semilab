import type { Metadata } from "next";
import { ScheduleEditor } from "@/components/dashboard/ScheduleEditor";
import { parts } from "@/lib/curriculum";
import { loadSchedule } from "@/lib/schedule-data";

export const metadata: Metadata = {
  title: "Atur jadwal kuliah",
  robots: { index: false },
};

export default function ScheduleEditorPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-20 pt-8 sm:px-6">
      <ScheduleEditor
        sample={loadSchedule()}
        parts={parts.map((part) => ({
          id: part.id,
          title: part.title,
          chapters: part.chapters.map(({ slug, number, title }) => ({ slug, number, title })),
        }))}
      />
    </div>
  );
}
