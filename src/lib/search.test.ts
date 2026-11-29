import { describe, expect, it } from "vitest";
import { excerpt, highlight, normalize, prepare, search } from "./search";

const docs = prepare([
  { id: 1, title: "Daerah deplesi", keywords: "depletion region", text: "Lapisan tanpa pembawa bebas." },
  { id: 2, title: "Bias maju dan bias mundur", keywords: "", text: "Daerah deplesi menyempit saat bias maju." },
  { id: 3, title: "Jalan bebas rata-rata", keywords: "mean free path", text: "Jarak antara dua tabrakan." },
  { id: 4, title: "Sputtering", keywords: "", text: "Atom target terlepas oleh ion argon." },
]);
const ids = (query: string) => search(docs, query).map((d) => d.id);

describe("search", () => {
  it("ignores case and accents", () => {
    expect(normalize("Schrödinger ÉTCH")).toBe("schrodinger etch");
  });

  it("ranks a title match above a body match", () => {
    expect(ids("deplesi")).toEqual([1, 2]);
  });

  it("finds Indonesian sections by their English name", () => {
    expect(ids("mean free path")).toEqual([3]);
  });

  it("needs every word to match", () => {
    expect(ids("deplesi argon")).toEqual([]);
  });

  it("returns nothing for an empty query", () => {
    expect(ids("   ")).toEqual([]);
  });

  it("excerpts around the first hit and highlights it", () => {
    const text = "a ".repeat(200) + "kata kunci di sini " + "b ".repeat(200);
    const short = excerpt(text, "kunci");
    expect(short).toContain("kunci");
    expect(short.length).toBeLessThan(text.length);
    expect(highlight("Daerah Deplesi", "deplesi")).toEqual([
      { text: "Daerah ", hit: false },
      { text: "Deplesi", hit: true },
    ]);
  });
});
