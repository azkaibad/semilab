import type { Metadata } from "next";
import { Suspense } from "react";
import { SearchView } from "@/components/ui/SearchView";
import { searchDocs } from "@/lib/content-index";

export const metadata: Metadata = {
  title: "Cari",
  description: "Cari istilah, bagian bab, atau konsep di seluruh materi SemiLab.",
};

export default function SearchPage() {
  // The whole course text, prepared at build time. Only this page ships it.
  const docs = searchDocs();
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-20 pt-8 sm:px-6">
      <h1 className="text-4xl font-semibold tracking-tight">Cari</h1>
      <p className="mt-3 text-muted">
        Cari di semua bab dan glosarium. Istilah bahasa Inggris seperti{" "}
        <em>band gap</em> atau <em>mean free path</em> juga dikenali.
      </p>
      {/* The query lives in the URL (?q=), which is only known in the browser. */}
      <Suspense fallback={<div className="mt-6 h-11 rounded-xl border border-line bg-surface" />}>
        <SearchView docs={docs} />
      </Suspense>
    </div>
  );
}
