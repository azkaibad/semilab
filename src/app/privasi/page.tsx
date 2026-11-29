import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Kebijakan privasi",
  description: "Data apa yang disimpan SemiLab, di mana, untuk apa, dan cara menghapusnya.",
};

// Update this date whenever the text below changes.
const UPDATED = "29 November 2026";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="mt-2 space-y-3 text-muted [&_strong]:text-ink">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <article className="mx-auto w-full max-w-2xl px-4 pb-20 pt-10 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Kebijakan privasi</h1>
      <p className="mt-2 text-sm text-muted">Terakhir diperbarui {UPDATED}</p>
      <p className="mt-4">
        SemiLab adalah modul belajar semikonduktor dan thin film yang gratis dan nonkomersial. Halaman ini menjelaskan
        data apa saja yang disimpan, untuk apa, dan bagaimana kamu bisa menghapusnya.
      </p>

      <Section title="Tanpa akun">
        <p>
          Kamu bisa memakai seluruh materi tanpa masuk. Dalam keadaan ini, progres belajar (bab yang dibuka, posisi
          terakhir membaca, skor kuis, hari aktif) dan pilihan tema terang/gelap hanya disimpan di{" "}
          <strong>penyimpanan lokal browsermu</strong>. Data itu tidak dikirim ke mana pun. Menghapus data situs di
          pengaturan browser akan menghapusnya.
        </p>
      </Section>

      <Section title="Dengan akun">
        <p>Kalau kamu masuk dengan Google atau tautan email, SemiLab menyimpan:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Data akun</strong>: alamat email, dan bila masuk dengan Google juga nama serta foto profil dari akun
            Googlemu. Nama dipakai untuk menyapamu di dasbor.
          </li>
          <li>
            <strong>Progres belajar</strong>, sama seperti di atas, supaya ikut ke perangkat lain.
          </li>
          <li>
            <strong>Jadwal kuliah</strong>, bila kamu mengisinya: nama mata kuliah, hari, jam, dosen, ruang, dan bab
            terkait.
          </li>
        </ul>
        <p>
          SemiLab hanya meminta izin dasar Google (email, nama, foto profil). SemiLab tidak bisa membaca Gmail, Drive,
          kontak, atau data Google lainnya, dan tidak pernah melihat kata sandimu.
        </p>
      </Section>

      <Section title="Di mana data disimpan">
        <p>
          Data akun disimpan di <strong>Supabase</strong>, layanan basis data yang dipakai SemiLab. Setiap baris data
          dikunci ke akunmu dengan Row Level Security, sehingga hanya kamu yang bisa membaca dan mengubahnya.
          Pengunjung yang tidak masuk tidak bisa mengakses data siapa pun.
        </p>
        <p>
          Situsnya sendiri disajikan oleh GitHub Pages, yang dapat mencatat alamat IP pengunjung untuk keperluan
          keamanan sesuai kebijakan GitHub.
        </p>
      </Section>

      <Section title="Yang tidak kami lakukan">
        <ul className="list-disc space-y-1 pl-5">
          <li>Tidak ada iklan, dan tidak ada pelacak atau analitik pihak ketiga.</li>
          <li>Data tidak dijual, disewakan, atau dibagikan kepada siapa pun.</li>
          <li>Data tidak dipakai untuk apa pun selain menjalankan fitur di atas.</li>
        </ul>
      </Section>

      <Section title="Menghapus data">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Jadwal kuliah</strong>: hapus kapan saja di{" "}
            <Link href="/dasbor/jadwal" className="text-accent underline">
              Atur jadwal kuliah
            </Link>
            .
          </li>
          <li>
            <strong>Salinan di perangkat</strong>: tekan Keluar. Progres di browser itu ikut dihapus.
          </li>
          <li>
            <strong>Seluruh akun dan progres</strong>: kirim permintaan lewat{" "}
            <a href="https://github.com/azkaibad/semilab/issues" className="text-accent underline">
              halaman isu GitHub SemiLab
            </a>{" "}
            tanpa menuliskan emailmu di sana; kami akan menghubungimu untuk verifikasi. Akun, progres, dan jadwal
            dihapus permanen.
          </li>
        </ul>
        <p>
          Kamu juga bisa mencabut akses SemiLab ke akun Google kapan saja di{" "}
          <a href="https://myaccount.google.com/connections" className="text-accent underline">
            pengaturan akun Google
          </a>
          .
        </p>
      </Section>

      <Section title="Perubahan">
        <p>Bila kebijakan ini berubah, tanggal di bagian atas halaman ini ikut diperbarui.</p>
      </Section>
    </article>
  );
}
