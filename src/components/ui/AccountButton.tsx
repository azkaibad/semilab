"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { displayName, signOut, useAccount } from "@/lib/account";
import { accountsEnabled } from "@/lib/supabase";

const SYNC_TEXT = { idle: "", syncing: "Menyimpan…", saved: "Tersimpan di akun", error: "Gagal menyimpan" } as const;

/** "Masuk" link, or the learner's initial with a small menu once signed in. */
export function AccountButton() {
  const { ready, user, sync } = useAccount();
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!menu.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [open]);

  if (!accountsEnabled || !ready) return null;

  if (!user) {
    return (
      <Link href="/masuk" className="rounded-lg px-2 py-2 text-muted hover:text-ink sm:px-3">
        Masuk
      </Link>
    );
  }

  const name = displayName(user) ?? "Akun";
  return (
    <div ref={menu} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Akun ${name}`}
        onClick={() => setOpen((value) => !value)}
        className="grid size-9 place-items-center rounded-full bg-accent text-sm font-semibold text-on-accent"
      >
        {name.charAt(0).toUpperCase()}
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-11 w-64 rounded-xl border border-line bg-surface p-2 shadow-lg">
          <div className="px-3 py-2">
            <p className="font-medium">{name}</p>
            <p className="truncate text-xs text-muted">{user.email}</p>
            {SYNC_TEXT[sync] && (
              <p className={`mt-1 text-xs ${sync === "error" ? "text-bad" : "text-muted"}`}>{SYNC_TEXT[sync]}</p>
            )}
          </div>
          <Link role="menuitem" href="/dasbor" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-bg">
            Dasbor
          </Link>
          <Link role="menuitem" href="/dasbor/jadwal" onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm hover:bg-bg">
            Atur jadwal kuliah
          </Link>
          <button
            role="menuitem"
            type="button"
            onClick={() => {
              setOpen(false);
              void signOut();
            }}
            className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-bg"
          >
            Keluar
          </button>
        </div>
      )}
    </div>
  );
}
