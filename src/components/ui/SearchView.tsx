"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { SearchDoc } from "@/lib/content-index";
import { excerpt, highlight, prepare, search } from "@/lib/search";

const SUGGESTIONS = ["daerah deplesi", "band gap", "mean free path", "sputtering", "Deal-Grove", "efek Hall"];

function Highlighted({ text, query }: { text: string; query: string }) {
  return (
    <>
      {highlight(text, query).map((run, i) =>
        run.hit ? (
          <mark key={i} className="rounded-sm bg-warm-soft px-0.5 text-ink">
            {run.text}
          </mark>
        ) : (
          <span key={i}>{run.text}</span>
        ),
      )}
    </>
  );
}

export function SearchView({ docs }: { docs: SearchDoc[] }) {
  const params = useSearchParams();
  const [query, setQuery] = useState(() => params.get("q") ?? "");
  const deferred = useDeferredValue(query);
  const input = useRef<HTMLInputElement>(null);

  const prepared = useMemo(() => prepare(docs), [docs]);
  const results = useMemo(() => search(prepared, deferred), [prepared, deferred]);

  useEffect(() => {
    input.current?.focus();
  }, []);

  // Keep the query in the address bar so a search can be shared or revisited.
  // The native history API updates the URL without a round trip to the server.
  useEffect(() => {
    const id = setTimeout(() => {
      const url = new URL(window.location.href);
      if (deferred.trim()) url.searchParams.set("q", deferred.trim());
      else url.searchParams.delete("q");
      window.history.replaceState(null, "", url);
    }, 400);
    return () => clearTimeout(id);
  }, [deferred]);

  return (
    <div className="mt-6">
      <label className="block">
        <span className="sr-only">Kata kunci</span>
        <input
          ref={input}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Ketik istilah atau konsep…"
          className="min-h-12 w-full rounded-xl border border-line bg-surface px-4 text-lg outline-none focus:border-accent"
        />
      </label>

      {!deferred.trim() ? (
        <div className="mt-6">
          <p className="text-sm text-muted">Coba:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => setQuery(suggestion)}
                className="min-h-9 rounded-lg border border-line bg-surface px-3 text-sm hover:border-accent"
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <p aria-live="polite" className="mt-4 text-sm text-muted">
            {results.length === 0
              ? `Tidak ada hasil untuk “${deferred}”. Periksa ejaan, atau coba kata yang lebih umum.`
              : `${results.length}${results.length === 40 ? "+" : ""} hasil`}
          </p>
          <ol className="mt-3 space-y-3">
            {results.map((doc) => (
              <li key={doc.kind + doc.href + doc.title}>
                <Link
                  href={doc.href}
                  className="block rounded-xl border border-line bg-surface p-4 transition-colors hover:border-accent"
                >
                  <span className="flex flex-wrap items-center gap-2 text-xs text-muted">
                    <span
                      className={`rounded-full px-2 py-0.5 font-semibold ${
                        doc.kind === "term" ? "bg-warm-soft text-warm" : "bg-accent-soft text-accent"
                      }`}
                    >
                      {doc.kind === "term" ? "Istilah" : "Bagian bab"}
                    </span>
                    {doc.context}
                  </span>
                  <span className="mt-1 block font-semibold">
                    <Highlighted text={doc.title} query={deferred} />
                    {doc.keywords && (
                      <span className="ml-2 text-sm font-normal text-muted">
                        (<Highlighted text={doc.keywords} query={deferred} />)
                      </span>
                    )}
                  </span>
                  {doc.text && (
                    <span className="mt-1 block text-sm text-muted">
                      <Highlighted text={excerpt(doc.text, deferred)} query={deferred} />
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
