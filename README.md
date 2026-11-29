# SemiLab

Kursus interaktif semikonduktor dan teknologi thin film dalam bahasa Indonesia,
dari atom sampai devais. Ada 22 bab dalam 5 bagian. Setiap bab punya model 3D
yang bisa diputar, kalkulator interaktif, rangkuman, dan kuis. Ada juga
glosarium, pencarian (Ctrl+K), daftar isi per bab, progres baca yang bisa
dilanjutkan, tema terang/gelap, dan dasbor (`/dasbor`) berisi jadwal kuliah,
performa kuis, aktivitas belajar, dan bab yang perlu diulang.

| Bagian | Isi |
|---|---|
| A. Fondasi fisika | Atom, ikatan dan kristal, kuantum, pita energi |
| B. Fisika semikonduktor | Pembawa muatan, doping, transport, sambungan p-n, devais |
| C. Teknologi thin film | Vakum, pertumbuhan film, PVD, CVD dan ALD, metode larutan |
| D. Proses fabrikasi | Wafer dan cleanroom, oksidasi, fotolitografi, etching |
| E. Karakterisasi | Ketebalan dan morfologi, struktur/listrik/optik, proyek akhir |

## Menjalankan

Butuh Node.js 22 atau lebih baru.

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # uji rumus fisika dan isi semua bab
npm run lint
npm run build
```

## Menulis dan mengedit bab

Teks setiap bab ada di `src/content/<slug>.mdx`. Formatnya Markdown biasa,
jadi bisa diedit tanpa menulis kode React.

### Kerangka file bab

```mdx
---
objectives:
  - Menjelaskan terbentuknya daerah deplesi
  - Membaca kurva arus terhadap tegangan sebuah dioda
quiz:
  - question: Apa isi daerah deplesi?
    options:
      - Elektron bebas dan hole dalam jumlah besar
      - Ion dopan yang diam, hampir tanpa pembawa muatan bebas
      - Ruang hampa
    answer: 2          # nomor pilihan yang benar, dihitung dari 1
    explanation: Pembawa bebasnya sudah pergi dan berekombinasi.
---

## Judul bagian

Paragraf biasa. **Istilah penting** dicetak tebal, *istilah asing* miring.

Rumus di dalam kalimat: $E_g = 1{,}12\ \text{eV}$.

Rumus tersendiri:

$$
V_{bi} = \frac{kT}{q} \ln\!\left(\frac{N_A N_D}{n_i^2}\right)
$$
```

Bagian **Kuis** dibuat otomatis dari `quiz` di frontmatter, jadi tidak perlu
ditulis di badan teks.

### Blok yang tersedia

Semua blok di bawah bisa langsung dipakai di file `.mdx` tanpa `import`.

```mdx
<Callout kind="analogi">

Isi analogi. Jenis lain: `penting` dan `catatan`.

</Callout>

<Summary>

- Poin rangkuman pertama
- Poin rangkuman kedua

</Summary>
```

Tabel memakai sintaks Markdown (`| kolom | kolom |`).

Model 3D dan widget interaktif ditulis sebagai satu tag, misalnya
`<JunctionExplorer />`, `<OxidationCalculator />`, atau
`<StepCoverage methods={["sputtering", "ald"]} />`. Daftar lengkapnya ada di
`src/mdx-components.tsx`.

### Memeriksa hasil edit

Jalankan `npm test` setelah mengedit. Test akan gagal, dengan nama bab dan
nomor barisnya, kalau:

- ada rumus LaTeX yang tidak valid;
- ada nama komponen yang salah ketik;
- ada `answer` kuis yang melebihi jumlah pilihan, atau pilihan yang kembar;
- ada bab di kurikulum yang belum punya file, atau sebaliknya;
- ada entri `istilah-inggris.yaml` yang menunjuk istilah atau bagian yang tidak ada.

### Glosarium dan istilah Inggris

Glosarium (`/glosarium`) dibuat otomatis: setiap frasa yang dicetak
**tebal** di bab menjadi entri, bersama kalimat tempat istilah itu pertama kali
muncul. Jadi cara menambah istilah ke glosarium adalah menebalkannya di kalimat
yang menjelaskannya.

Kursus ini memakai istilah Indonesia. Padanan bahasa Inggrisnya (misalnya
*mean free path* untuk jalan bebas rata-rata) dicatat di
`src/content/istilah-inggris.yaml`, supaya muncul di glosarium dan bisa dicari.
Kalau suatu konsep tidak punya istilah tebal, entrinya bisa menunjuk langsung
ke sebuah bagian bab (`bagian: slug-bab#id-bagian`). Id bagian dibuat dari
judul bagian, misalnya `## Jalan bebas rata-rata` menjadi
`jalan-bebas-rata-rata`.

### Jadwal kuliah di dasbor

Jadwal di `/dasbor` dibaca dari `src/content/jadwal.yaml`. Setiap mata kuliah
punya hari, nomor jam pelajaran, ruang, dosen, dan daftar `bab` SemiLab yang
berhubungan, yang ditampilkan sebagai materi persiapan. Waktu dihitung dalam
zona `Asia/Taipei`. `npm test` memeriksa bahwa tidak ada kelas yang
bertabrakan dan setiap slug bab ada. Catatan: isi file ini ikut terbit kalau
situsnya di-deploy ke publik.

### Menambah bab baru

1. Tambahkan entri bab di `src/lib/curriculum.ts` (slug, judul, ringkasan, menit).
2. Buat `src/content/<slug>.mdx` dengan kerangka di atas.
3. Jalankan `npm test`.

## Model fisika

Semua rumus yang dipakai kalkulator dan model 3D ada di `src/lib/physics/`,
terpisah dari kode tampilan:

| File | Isi |
|---|---|
| `constants.ts` | Konstanta fisika dan kT |
| `carriers.ts` | n_i(T), fungsi Fermi–Dirac, hukum aksi massa |
| `transport.ts` | Mobilitas (Caughey–Thomas), resistivitas, drift, Einstein |
| `junction.ts` | Potensial bawaan, lebar deplesi, persamaan dioda |
| `devices.ts` | Sel surya (V_oc, FF, efisiensi), MOSFET hukum kuadrat |
| `processing.ts` | Deal–Grove, implantasi, CVD, coating, Rayleigh, vakum, ISO 14644-1 |
| `characterization.ts` | Four-point probe, Hall, Bragg dan Scherrer, Kanaya–Okayama, optik film tipis |
| `quantum.ts` | Partikel dalam kotak |

Setiap file `*.test.ts` di folder yang sama membandingkan model dengan nilai
acuan. Contohnya: kurva resistivitas Irvin, tabel kelas ISO 14644-1, puncak
XRD silikon dengan Cu Kα, teori kinetik gas, dan rumus fill factor Green.
Untuk memeriksa sebuah rumus atau konstanta, baca file model dan test-nya saja.
Tidak perlu membuka kode tampilan.

## Struktur proyek

```
src/
  app/                 halaman: beranda, /bab/[slug], /glosarium, /cari,
                       sitemap, robots, gambar pratinjau (og.png)
  content/             teks bab (.mdx), istilah-inggris.yaml, pemuat bab
  components/three/    model 3D (react-three-fiber), dimuat saat dibutuhkan
  components/widgets/  kalkulator dan diagram interaktif (SVG)
  components/ui/       blok tulisan, kuis, progres, daftar isi, glosarium,
                       pencarian, tombol tema
  lib/physics/         model fisika dan test-nya
  lib/curriculum.ts    daftar bagian dan bab
  lib/content-index.ts indeks bab saat build: daftar isi, glosarium, data pencarian
  lib/progress-model.ts aturan progres (selesai, terakhir dibaca, lanjutkan)
  lib/search.ts        pencarian teks (tanpa pustaka tambahan)
  lib/palette.ts       warna adegan 3D (elektron, hole, donor, akseptor, …)
  lib/format.tsx       format angka gaya Indonesia (1.234,5)
  mdx-components.tsx   komponen yang bisa dipakai di MDX
mdx-plugins.ts         plugin Markdown (frontmatter, tabel, rumus)
```

## Catatan teknis

- **Next.js 16** dengan App Router dan Turbopack. Versi ini punya perubahan
  besar; lihat `AGENTS.md` dan panduan di `node_modules/next/dist/docs/`.
- **Situs statis.** Semua halaman dibuat saat build, termasuk glosarium,
  data pencarian, sitemap, dan gambar pratinjau. Cache Components sengaja
  tidak dipakai: route metadata (`sitemap.ts`, `robots.ts`, `og.png`) butuh
  `dynamic = "force-static"` untuk export, dan opsi itu dilarang oleh Cache
  Components.
- **Adegan 3D** berhenti me-render saat di luar layar. Kalau WebGL tidak
  tersedia, atau adegan gagal dimuat, kotaknya diganti pesan dan bab tetap
  bisa dibaca.
- **Warna:** token tema (terang/gelap) ada di `src/app/globals.css`. Warna
  adegan 3D ada di `src/lib/palette.ts`. Elektron, hole, donor, dan akseptor
  memakai warna yang sama di semua bab.
- **Progres belajar** disimpan di `localStorage` browser: persen yang sudah
  dibaca, bagian terakhir, dan skor kuis terbaik per bab. Beranda menawarkan
  "Lanjutkan dari sini" ke bagian terakhir yang dibaca.
- **Kuis** dijawab semua dulu, lalu diperiksa sekaligus. Setelah diperiksa,
  setiap soal menampilkan jawaban benar dan penjelasannya. Bab selesai kalau
  minimal 80% benar (`PASS_SCORE` di `src/lib/progress-model.ts`). Saat
  mencoba lagi, urutan pilihan diacak.
- **Tema** mengikuti sistem, atau dipilih lewat tombol di header. Pilihan
  disimpan di `localStorage` dan diterapkan sebelum halaman tampil, jadi tidak
  ada kedipan.

## Akun (Supabase)

Akun bersifat opsional. Tanpa konfigurasi, situs berjalan seperti biasa dan
progres hanya tersimpan di browser. Dengan akun, progres dan jadwal kuliah
tersimpan di Supabase dan ikut ke perangkat lain. Situsnya tetap statis di
GitHub Pages; browser berbicara langsung dengan Supabase.

Menyiapkan (sekali saja):

1. **Database.** Di dashboard Supabase buka *SQL Editor*, tempel isi
   `supabase/migrations/20261124000000_accounts.sql`, lalu *Run*. Ini membuat
   tabel `progress` dan `schedules` beserta Row Level Security.
2. **Kunci.** Di *Project Settings → API Keys* salin *Project URL* dan
   *Publishable key*. Untuk lokal, tulis di `.env.local` (contoh di
   `.env.example`). Untuk GitHub Pages, simpan sebagai repository secrets
   `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
   Jangan pernah memakai *secret key* / `service_role` di situs ini.
3. **Cek keamanan.** Jalankan `npm run check:rls`. Semua baris harus OK:
   pengunjung yang belum masuk tidak boleh bisa membaca atau menulis apa pun.
4. **Alamat redirect.** Di *Authentication → URL Configuration*, isi
   *Site URL* dengan alamat GitHub Pages (`https://user.github.io/repo/`) dan
   tambahkan ke *Redirect URLs*: `https://user.github.io/repo/masuk/` dan
   `http://localhost:3000/masuk`.
5. **Login Google.** Buat OAuth Client ID (jenis *Web application*) di Google
   Cloud Console, dengan *Authorized redirect URI*
   `https://<project-ref>.supabase.co/auth/v1/callback`. Masukkan Client ID dan
   Client Secret di *Authentication → Sign In / Providers → Google*.
6. **Magic link email** aktif bawaan. Server email bawaan Supabase dibatasi
   beberapa email per jam; untuk banyak pengguna, pasang SMTP sendiri di
   *Authentication → Emails*.

Catatan: login memakai alur PKCE, jadi tautan magic link harus dibuka di
browser yang sama dengan tempat memintanya. Saat keluar, salinan progres di
browser dihapus (data di akun tetap aman), supaya pengguna berikutnya di
komputer bersama tidak melihatnya.

## Deploy

Setiap push ke `main` menjalankan lint, test, dan build, lalu menerbitkan
situs statis ke GitHub Pages (`.github/workflows/pages.yml`). Untuk mencoba
build statis secara lokal:

```bash
PAGES_BASE_PATH=/nama-repo SITE_URL=https://user.github.io/nama-repo npm run build   # hasil di out/
```

`SITE_URL` dipakai untuk alamat absolut di sitemap dan gambar pratinjau
media sosial. Di GitHub Actions, nilainya diambil otomatis dari
`actions/configure-pages`.
