"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { displayName, signInWithEmail, signInWithGoogle, signOut, useAccount } from "@/lib/account";
import { accountsEnabled } from "@/lib/supabase";

/** Only same-site paths are allowed as the post-login destination. */
const safeNext = (value: string | null) => (value && /^\/(?!\/)/.test(value) ? value : "/dasbor/");

export function SignIn() {
  const params = useSearchParams();
  const router = useRouter();
  const next = safeNext(params.get("lanjut"));
  const { ready, user } = useAccount();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  // Supabase sends errors back in the URL (for example an expired link).
  const urlError = params.get("error_description");

  // Coming back from Google or the email link: go on to where the learner was headed.
  useEffect(() => {
    if (ready && user && (params.has("code") || params.has("lanjut"))) router.replace(next);
  }, [ready, user, params, next, router]);

  if (!accountsEnabled) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-6">
        <h1 className="text-2xl font-semibold">Akun belum aktif</h1>
        <p className="mt-2 text-muted">
          Fitur akun belum dikonfigurasi di situs ini. Progres belajarmu tetap tersimpan di browser ini.
        </p>
      </div>
    );
  }

  if (ready && user) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-6">
        <h1 className="text-2xl font-semibold">Halo, {displayName(user)}!</h1>
        <p className="mt-2 text-muted">Kamu masuk sebagai {user.email}. Progres dan jadwalmu tersimpan di akun.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/dasbor"
            className="inline-flex min-h-11 items-center rounded-xl bg-accent px-5 font-medium text-on-accent hover:opacity-90"
          >
            Buka dasbor
          </Link>
          <button
            type="button"
            onClick={() => void signOut()}
            className="min-h-11 rounded-xl border border-line px-5 font-medium hover:border-accent"
          >
            Keluar
          </button>
        </div>
      </div>
    );
  }

  async function sendLink(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setState("sending");
    try {
      await signInWithEmail(email.trim(), next);
      setState("sent");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setState("idle");
    }
  }

  async function google() {
    setError(null);
    try {
      await signInWithGoogle(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <div className="rounded-2xl border border-line bg-surface p-6">
      <h1 className="text-2xl font-semibold">Masuk ke SemiLab</h1>
      <p className="mt-2 text-muted">
        Dengan akun, progres belajar dan jadwal kuliahmu tersimpan dan ikut ke perangkat lain. Tanpa akun pun
        semua materi tetap bisa dipakai.
      </p>

      {(error || urlError) && (
        <p role="alert" className="mt-4 rounded-xl bg-bad-soft px-4 py-3 text-sm">
          {error ?? urlError}
        </p>
      )}

      <button
        type="button"
        onClick={() => void google()}
        className="mt-6 flex min-h-11 w-full items-center justify-center gap-3 rounded-xl border border-line bg-bg px-5 font-medium hover:border-accent"
      >
        <svg aria-hidden viewBox="0 0 24 24" className="size-5">
          <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8Z" />
          <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.8c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.9A11 11 0 0 0 12 23Z" />
          <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7H2.1a11 11 0 0 0 0 10l3.7-2.9Z" />
          <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7l3.7 2.9C6.7 7.3 9.1 5.4 12 5.4Z" />
        </svg>
        Masuk dengan Google
      </button>

      <div className="my-6 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-line" />
        atau dengan email
        <span className="h-px flex-1 bg-line" />
      </div>

      {state === "sent" ? (
        <div role="status" className="rounded-xl bg-ok-soft px-4 py-3 text-sm">
          <p className="font-medium">Tautan masuk sudah dikirim ke {email}.</p>
          <p className="mt-1">
            Buka emailnya <strong>di browser ini</strong>, lalu klik tautannya. Periksa folder spam kalau belum
            masuk dalam beberapa menit.
          </p>
        </div>
      ) : (
        <form onSubmit={sendLink} className="space-y-3">
          <label className="block">
            <span className="text-sm font-medium">Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              spellCheck={false}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nama@contoh.com"
              className="mt-1 min-h-11 w-full rounded-xl border border-line bg-bg px-4 outline-none focus:border-accent"
            />
          </label>
          <button
            type="submit"
            disabled={state === "sending"}
            className="min-h-11 w-full rounded-xl bg-accent px-5 font-medium text-on-accent hover:opacity-90 disabled:opacity-50"
          >
            {state === "sending" ? "Mengirim…" : "Kirim tautan masuk"}
          </button>
        </form>
      )}
      <p className="mt-6 text-xs text-muted">
        Yang disimpan hanya email, nama dari akun Google (kalau dipakai), progres belajar, dan jadwal yang kamu
        isi sendiri.
      </p>
    </div>
  );
}
