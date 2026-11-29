export type Chapter = {
  number: number;
  slug: string;
  title: string;
  summary: string;
  minutes: number;
};

export type Part = {
  id: string;
  title: string;
  description: string;
  chapters: Chapter[];
};

type ChapterInput = Omit<Chapter, "number">;

const partInputs: {
  id: string;
  title: string;
  description: string;
  chapters: ChapterInput[];
}[] = [
  {
    id: "A",
    title: "Fondasi fisika",
    description:
      "Bekal paling dasar: atom, kristal, dan asal-usul pita energi.",
    chapters: [
      {
        slug: "atom-dan-elektron",
        title: "Atom dan elektron",
        summary:
          "Isi sebuah atom, kulit elektron, dan kenapa elektron valensi menentukan segalanya.",
        minutes: 20,
      },
      {
        slug: "ikatan-dan-kristal",
        title: "Ikatan dan kristal",
        summary:
          "Cara atom silikon saling berikatan dan tersusun rapi menjadi kristal.",
        minutes: 30,
      },
      {
        slug: "kuantum-secukupnya",
        title: "Kuantum secukupnya",
        summary:
          "Tiga gagasan kuantum yang benar-benar dipakai di bab-bab berikutnya.",
        minutes: 30,
      },
      {
        slug: "pita-energi",
        title: "Pita energi",
        summary:
          "Dari tingkat energi satu atom menjadi pita energi sebuah kristal.",
        minutes: 30,
      },
    ],
  },
  {
    id: "B",
    title: "Fisika semikonduktor",
    description: "Bagaimana muatan muncul, bergerak, dan dikendalikan.",
    chapters: [
      {
        slug: "pembawa-muatan",
        title: "Pembawa muatan",
        summary: "Elektron dan hole, serta pengaruh suhu terhadap jumlahnya.",
        minutes: 30,
      },
      {
        slug: "doping",
        title: "Doping",
        summary:
          "Menambahkan sedikit atom asing untuk mengatur sifat listrik silikon.",
        minutes: 30,
      },
      {
        slug: "transport-muatan",
        title: "Transport muatan",
        summary: "Dua cara muatan bergerak: didorong medan dan menyebar sendiri.",
        minutes: 35,
      },
      {
        slug: "sambungan-pn",
        title: "Sambungan p-n",
        summary: "Jantung hampir semua devais semikonduktor.",
        minutes: 35,
      },
      {
        slug: "devais-semikonduktor",
        title: "Devais semikonduktor",
        summary: "Dari sambungan p-n menjadi dioda, LED, sel surya, dan MOSFET.",
        minutes: 40,
      },
    ],
  },
  {
    id: "C",
    title: "Teknologi thin film",
    description: "Membuat lapisan setipis beberapa lapis atom.",
    chapters: [
      {
        slug: "pengantar-thin-film",
        title: "Pengantar thin film",
        summary: "Apa itu lapisan tipis, seberapa tipis, dan untuk apa.",
        minutes: 25,
      },
      {
        slug: "teknologi-vakum",
        title: "Teknologi vakum",
        summary: "Kenapa hampir semua proses deposisi butuh ruang hampa.",
        minutes: 40,
      },
      {
        slug: "pertumbuhan-film",
        title: "Pertumbuhan film",
        summary: "Yang terjadi saat atom mendarat di permukaan substrat.",
        minutes: 40,
      },
      {
        slug: "pvd",
        title: "Deposisi fisik (PVD)",
        summary: "Menguapkan atau menembak material padat agar menempel di substrat.",
        minutes: 40,
      },
      {
        slug: "cvd-dan-ald",
        title: "CVD dan ALD",
        summary: "Menumbuhkan lapisan dari reaksi kimia gas di permukaan.",
        minutes: 45,
      },
      {
        slug: "metode-larutan",
        title: "Metode larutan",
        summary: "Cara murah membuat lapisan tipis tanpa ruang vakum.",
        minutes: 35,
      },
    ],
  },
  {
    id: "D",
    title: "Proses fabrikasi",
    description: "Langkah-langkah mengubah wafer polos menjadi devais.",
    chapters: [
      {
        slug: "wafer-dan-cleanroom",
        title: "Wafer dan cleanroom",
        summary: "Dari pasir menjadi wafer, dan ruangan tempat wafer diproses.",
        minutes: 40,
      },
      {
        slug: "oksidasi-dan-doping",
        title: "Oksidasi dan doping",
        summary: "Menumbuhkan oksida dan memasukkan atom dopan ke dalam wafer.",
        minutes: 45,
      },
      {
        slug: "fotolitografi",
        title: "Fotolitografi",
        summary: "Mencetak pola rangkaian ke atas wafer dengan cahaya.",
        minutes: 45,
      },
      {
        slug: "etching",
        title: "Etching",
        summary: "Membuang material secara terkendali mengikuti pola.",
        minutes: 40,
      },
    ],
  },
  {
    id: "E",
    title: "Karakterisasi dan proyek akhir",
    description: "Mengukur hasil kerja, lalu merangkai semuanya.",
    chapters: [
      {
        slug: "ketebalan-dan-morfologi",
        title: "Ketebalan dan morfologi",
        summary: "Mengukur tebal lapisan dan melihat bentuk permukaannya.",
        minutes: 45,
      },
      {
        slug: "struktur-listrik-optik",
        title: "Struktur, listrik, dan optik",
        summary: "Memeriksa susunan kristal serta sifat listrik dan optik lapisan.",
        minutes: 45,
      },
      {
        slug: "proyek-akhir",
        title: "Proyek akhir",
        summary: "Membuat satu devais dari wafer polos sampai jadi.",
        minutes: 40,
      },
    ],
  },
];

let counter = 0;

export const parts: Part[] = partInputs.map((part) => ({
  ...part,
  chapters: part.chapters.map((chapter) => ({
    ...chapter,
    number: ++counter,
  })),
}));

export const chapters: Chapter[] = parts.flatMap((part) => part.chapters);

export function getChapter(slug: string) {
  return chapters.find((chapter) => chapter.slug === slug);
}

export function getPartOf(slug: string) {
  return parts.find((part) => part.chapters.some((c) => c.slug === slug));
}

export function getNeighbors(slug: string) {
  const index = chapters.findIndex((chapter) => chapter.slug === slug);
  return {
    previous: index > 0 ? chapters[index - 1] : undefined,
    next: index < chapters.length - 1 ? chapters[index + 1] : undefined,
  };
}
