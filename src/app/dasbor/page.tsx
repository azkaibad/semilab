import type { Metadata } from "next";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { chapters, parts } from "@/lib/curriculum";
import { loadSchedule } from "@/lib/schedule-data";

export const metadata: Metadata = {
  title: "Dasbor",
  description: "Jadwal kuliah, progres belajar, performa kuis, dan bab yang perlu diulang.",
};

export default function DashboardPage() {
  const schedule = loadSchedule();
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-20 pt-6 sm:px-6">
      <Dashboard
        schedule={schedule}
        chapters={chapters.map(({ slug, number, title, minutes }) => ({
          slug,
          number,
          title,
          minutes,
          partId: parts.find((part) => part.chapters.some((c) => c.slug === slug))!.id,
        }))}
        parts={parts.map(({ id, title }) => ({ id, title }))}
      />
    </div>
  );
}
