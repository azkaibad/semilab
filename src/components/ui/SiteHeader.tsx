import Link from "next/link";
import { AccountButton } from "./AccountButton";
import { MobileMenu } from "./MobileMenu";
import { SearchShortcut } from "./SearchShortcut";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/85 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold">
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="size-6 text-accent"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <path d="M12 2 21 7v10l-9 5-9-5V7z" />
            <path d="M12 12 3 7m9 5 9-5m-9 5v10" />
            <circle cx="12" cy="12" r="1.8" fill="currentColor" />
          </svg>
          SemiLab
        </Link>
        <nav aria-label="Utama" className="flex items-center gap-0.5 text-sm font-medium sm:gap-1">
          <Link href="/dasbor" className="hidden rounded-lg px-3 py-2 text-muted hover:text-ink sm:block">
            Dasbor
          </Link>
          <Link href="/#kurikulum" className="hidden rounded-lg px-3 py-2 text-muted hover:text-ink sm:block">
            Bab
          </Link>
          <Link href="/glosarium" className="hidden rounded-lg px-3 py-2 text-muted hover:text-ink sm:block">
            Glosarium
          </Link>
          <Link
            href="/cari"
            aria-label="Cari (Ctrl+K)"
            className="flex min-h-10 items-center gap-2 rounded-lg border border-line px-2.5 text-muted hover:border-accent hover:text-ink sm:ml-1 sm:px-3"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
            <span className="hidden sm:inline">Cari</span>
            <kbd className="hidden rounded border border-line px-1.5 font-sans text-xs md:inline">Ctrl K</kbd>
          </Link>
          <ThemeToggle />
          <AccountButton />
          <MobileMenu />
        </nav>
      </div>
      <SearchShortcut />
    </header>
  );
}
