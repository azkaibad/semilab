/**
 * Plain client-side search over a small, fixed set of documents. No
 * library: a few hundred sections fit easily in memory, and the ranking
 * rules stay readable.
 */

/** Lower-case and strip accents, so "Schrödinger" matches "schrodinger". */
export const normalize = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export const tokenize = (query: string) => normalize(query).split(/[\s,.;:()]+/).filter(Boolean);

export type Searchable = { title: string; keywords: string; text: string };

export type Prepared<T> = { doc: T; title: string; keywords: string; text: string };

export const prepare = <T extends Searchable>(docs: T[]): Prepared<T>[] =>
  docs.map((doc) => ({
    doc,
    title: normalize(doc.title),
    keywords: normalize(doc.keywords),
    text: normalize(doc.text),
  }));

const startsWord = (haystack: string, token: string) =>
  haystack.startsWith(token) || haystack.includes(" " + token) || haystack.includes("-" + token);

/**
 * Every query word must appear somewhere in the document. Matches in the
 * title count most, then English keywords, then body text; a whole-phrase
 * match in the title wins outright.
 */
export function search<T extends Searchable>(prepared: Prepared<T>[], query: string, limit = 40): T[] {
  const tokens = tokenize(query);
  if (!tokens.length) return [];
  const phrase = tokens.join(" ");

  const scored: { doc: T; score: number }[] = [];
  for (const item of prepared) {
    let score = 0;
    let all = true;
    for (const token of tokens) {
      const inTitle = item.title.includes(token);
      const inKeywords = item.keywords.includes(token);
      const inText = item.text.includes(token);
      if (!inTitle && !inKeywords && !inText) {
        all = false;
        break;
      }
      if (inTitle) score += startsWord(item.title, token) ? 12 : 6;
      if (inKeywords) score += startsWord(item.keywords, token) ? 10 : 5;
      if (inText) score += startsWord(item.text, token) ? 2 : 1;
    }
    if (!all) continue;
    if (item.title === phrase || item.keywords.split(",").map((k) => k.trim()).includes(phrase)) score += 60;
    else if (item.title.includes(phrase) || item.keywords.includes(phrase)) score += 25;
    scored.push({ doc: item.doc, score });
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.doc);
}

/** A short excerpt of `text` around the first query word, or its start. */
export function excerpt(text: string, query: string, radius = 90) {
  const tokens = tokenize(query);
  const lower = normalize(text);
  const hit = tokens.map((t) => lower.indexOf(t)).filter((i) => i >= 0).sort((a, b) => a - b)[0] ?? 0;
  const start = Math.max(0, hit - radius);
  const end = Math.min(text.length, hit + radius * 1.6);
  return (start > 0 ? "… " : "") + text.slice(start, end).trim() + (end < text.length ? " …" : "");
}

/** Splits text into plain and highlighted runs for the query words. */
export function highlight(text: string, query: string): { text: string; hit: boolean }[] {
  const tokens = tokenize(query).filter((t) => t.length > 1);
  if (!tokens.length) return [{ text, hit: false }];
  const lower = normalize(text);
  // Normalising keeps string length for the Latin text used here, so offsets line up.
  const marks = new Array<boolean>(text.length).fill(false);
  if (lower.length === text.length) {
    for (const token of tokens) {
      let from = 0;
      for (let i = lower.indexOf(token, from); i >= 0; i = lower.indexOf(token, from)) {
        marks.fill(true, i, i + token.length);
        from = i + token.length;
      }
    }
  }
  const runs: { text: string; hit: boolean }[] = [];
  for (let i = 0; i < text.length; i++) {
    const last = runs[runs.length - 1];
    if (last && last.hit === marks[i]) last.text += text[i];
    else runs.push({ text: text[i], hit: marks[i] });
  }
  return runs;
}
