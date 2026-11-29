import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google";
import "katex/dist/katex.min.css";
import "./globals.css";
import Link from "next/link";
import { AccountProvider } from "@/components/ui/AccountProvider";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { OG_SIZE } from "@/lib/og";
import { SITE_URL } from "@/lib/site";
import { THEME_SCRIPT } from "@/lib/theme";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Headings: a grotesk with technical, slightly quirky letterforms, clearly
// different from the Geist body text.
const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "SemiLab: belajar semikonduktor dan thin film dengan 3D",
    template: "%s · SemiLab",
  },
  description:
    "Modul belajar semikonduktor, teknologi thin film, dan fisika dari nol, lengkap dengan model 3D interaktif.",
  openGraph: {
    type: "website",
    siteName: "SemiLab",
    locale: "id_ID",
    images: [{ url: "/og.png", ...OG_SIZE, alt: "SemiLab" }],
  },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
};

export const viewport: Viewport = {
  // Matches --bg; ThemeToggle and THEME_SCRIPT override it for a manual choice.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f6fa" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0d14" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable} h-full antialiased`}
      // The theme script below may add data-theme before React hydrates.
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col">
        <a
          href="#konten"
          className="sr-only z-50 rounded-lg bg-accent font-medium text-on-accent focus:not-sr-only focus:fixed focus:left-4 focus:top-2 focus:px-4 focus:py-2"
        >
          Lewati ke konten
        </a>
        <SiteHeader />
        <main id="konten" className="flex-1">{children}</main>
        <footer className="border-t border-line py-6 text-center text-sm text-muted">
          <nav aria-label="Tautan bawah" className="mb-2 flex flex-wrap justify-center gap-x-5 gap-y-1">
            <Link href="/#kurikulum" className="hover:text-ink">Daftar bab</Link>
            <Link href="/dasbor" className="hover:text-ink">Dasbor</Link>
            <Link href="/glosarium" className="hover:text-ink">Glosarium</Link>
            <Link href="/cari" className="hover:text-ink">Cari</Link>
            <Link href="/privasi" className="hover:text-ink">Privasi</Link>
          </nav>
          SemiLab · modul belajar semikonduktor dan thin film
        </footer>
        <AccountProvider />
      </body>
    </html>
  );
}
