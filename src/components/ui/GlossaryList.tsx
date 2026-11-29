"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { normalize, tokenize } from "@/lib/search";

export type GlossaryItem = {
  term: string;
  english: string[];
  /** Defining sentence as HTML (escaped text plus KaTeX markup), built on the server. */
  html: string;
  href: string;
  /** Where the definition is, e.g. "Bab 8 · Sambungan p-n · Medan bawaan …". */
  source: string;
  alsoIn: { label: string; href: string }[];
  /** An English entry that only points at a section. */
  isEnglish?: boolean;
};

const letterOf = (term: string) => {
  const first = normalize(term).charAt(0).toUpperCase();
  return /[A-Z]/.test(first) ? first : "#";
};

export function GlossaryList({ items }: { items: GlossaryItem[] }) {
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);

  const prepared = useMemo(
    () => items.map((item) => ({ item, haystack: normalize([item.term, ...item.english].join(" ")) })),
    [items],
  );
  const tokens = tokenize(deferred);
  const shown = tokens.length
    ? prepared.filter(({ haystack }) => tokens.every((t) => haystack.includes(t))).map(({ item }) => item)
    : items;

  const groups = new Map<string, GlossaryItem[]>();
  for (const item of shown) {
    const letter = letterOf(item.term);
    groups.set(letter, [...(groups.get(letter) ?? []), item]);
  }
  const allLetters = [...new Set(items.map((item) => letterOf(item.term)))];

  return (
    <div className="mt-8">
      <div className="sticky top-14 z-10 -mx-4 bg-bg/90 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <label className="block">
          <span className="sr-only">Saring istilah</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Saring istilah, misalnya deplesi atau band gap"
            className="min-h-11 w-full rounded-xl border border-line bg-surface px-4 text-base outline-none focus:border-accent"
          />
        </label>
        {!tokens.length && (
          <nav aria-label="Lompat ke huruf" className="mt-3 flex flex-wrap gap-1">
            {allLetters.map((letter) => (
              <a
                key={letter}
                href={`#huruf-${letter}`}
                className="grid size-8 place-items-center rounded-md text-sm font-medium text-muted hover:bg-surface hover:text-ink"
              >
                {letter}
              </a>
            ))}
          </nav>
        )}
      </div>

      <p aria-live="polite" className="sr-only">
        {shown.length} istilah ditemukan
      </p>
      {shown.length === 0 && (
        <p className="mt-6 rounded-xl border border-dashed border-line p-6 text-muted">
          Tidak ada istilah yang cocok dengan “{query}”. Coba{" "}
          <Link href={`/cari?q=${encodeURIComponent(query)}`} className="text-accent underline">
            cari di seluruh isi bab
          </Link>
          .
        </p>
      )}

      {[...groups].map(([letter, group]) => (
        <section key={letter} aria-labelledby={`huruf-${letter}`} className="mt-8">
          <h2 id={`huruf-${letter}`} className="scroll-mt-44 border-b border-line pb-2 text-xl font-semibold">
            {letter}
          </h2>
          <dl className="divide-y divide-line">
            {group.map((item) => (
              <div key={item.term + item.href} className="py-4">
                <dt className="flex flex-wrap items-baseline gap-x-2">
                  <Link href={item.href} className="text-lg font-semibold hover:text-accent">
                    {item.term}
                  </Link>
                  {item.isEnglish && <span className="text-sm text-muted">(istilah Inggris)</span>}
                  {item.english.length > 0 && (
                    <span className="text-sm text-muted">
                      Inggris: <em>{item.english.join(", ")}</em>
                    </span>
                  )}
                </dt>
                <dd className="mt-1">
                  {item.html && <p dangerouslySetInnerHTML={{ __html: item.html }} />}
                  <p className="mt-1 text-sm text-muted">
                    <Link href={item.href} className="hover:text-accent">
                      {item.source}
                    </Link>
                    {item.alsoIn.length > 0 && (
                      <>
                        {" · juga di "}
                        {item.alsoIn.map((use, i) => (
                          <span key={use.href}>
                            {i > 0 && ", "}
                            <Link href={use.href} className="hover:text-accent">
                              {use.label}
                            </Link>
                          </span>
                        ))}
                      </>
                    )}
                  </p>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}
