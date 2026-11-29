"use client";

import type { User } from "@supabase/supabase-js";
import { create } from "zustand";
import { useProgress } from "./progress";
import { mergeProgress, type ProgressData } from "./progress-model";
import type { Schedule } from "./schedule";
import { siteUrl, supabase } from "./supabase";

type SyncState = "idle" | "syncing" | "saved" | "error";

type AccountState = {
  /** False until the saved session has been checked. */
  ready: boolean;
  user: User | null;
  sync: SyncState;
  /** The signed-in learner's timetable; undefined while loading, null if none saved. */
  schedule: Schedule | null | undefined;
};

export const useAccount = create<AccountState>(() => ({
  ready: false,
  user: null,
  sync: "idle",
  schedule: undefined,
}));

/** Name to greet the learner with: Google name, else the part of the email before "@". */
export function displayName(user: User | null) {
  if (!user) return null;
  const meta = user.user_metadata as { full_name?: string; name?: string } | undefined;
  return (meta?.full_name || meta?.name || user.email?.split("@")[0] || "").split(" ")[0] || null;
}

/* ---------- sign in / out ---------- */

export async function signInWithGoogle(next = "/dasbor/") {
  const client = supabase();
  if (!client) throw new Error("Akun belum dikonfigurasi");
  const { error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: siteUrl(`/masuk/?lanjut=${encodeURIComponent(next)}`) },
  });
  if (error) throw error;
}

export async function signInWithEmail(email: string, next = "/dasbor/") {
  const client = supabase();
  if (!client) throw new Error("Akun belum dikonfigurasi");
  const { error } = await client.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: siteUrl(`/masuk/?lanjut=${encodeURIComponent(next)}`) },
  });
  if (error) throw error;
}

/**
 * Signs out and clears this browser's copy of the progress, which is safe
 * because it is stored in the account. This keeps the next person using a
 * shared computer from seeing it.
 */
export async function signOut() {
  await supabase()?.auth.signOut();
  useProgress.setState({ chapters: {}, activity: {}, lastSlug: undefined });
  useAccount.setState({ schedule: undefined, sync: "idle" });
}

/* ---------- progress sync ---------- */

const snapshot = (): ProgressData => {
  const { chapters, activity, lastSlug } = useProgress.getState();
  return { chapters, activity, ...(lastSlug ? { lastSlug } : {}) };
};

async function pushProgress(userId: string) {
  const client = supabase();
  if (!client) return;
  useAccount.setState({ sync: "syncing" });
  const { error } = await client.from("progress").upsert({ user_id: userId, data: snapshot() });
  useAccount.setState({ sync: error ? "error" : "saved" });
  if (error) console.error("Sinkronisasi progres gagal", error);
}

/** On sign-in: merge account progress with this browser's, then save the result to both. */
async function pullAndMerge(userId: string) {
  const client = supabase();
  if (!client) return;
  useAccount.setState({ sync: "syncing" });
  const { data, error } = await client.from("progress").select("data").eq("user_id", userId).maybeSingle();
  if (error) {
    useAccount.setState({ sync: "error" });
    console.error("Memuat progres gagal", error);
    return;
  }
  const remote = (data?.data ?? { chapters: {} }) as ProgressData;
  const merged = mergeProgress(snapshot(), { chapters: remote.chapters ?? {}, activity: remote.activity ?? {}, lastSlug: remote.lastSlug });
  useProgress.setState(merged);
  await pushProgress(userId);
}

/* ---------- timetable ---------- */

async function loadSchedule(userId: string) {
  const client = supabase();
  if (!client) return;
  const { data, error } = await client.from("schedules").select("data").eq("user_id", userId).maybeSingle();
  if (error) console.error("Memuat jadwal gagal", error);
  useAccount.setState({ schedule: error ? null : ((data?.data as Schedule | undefined) ?? null) });
}

export async function saveSchedule(schedule: Schedule) {
  const client = supabase();
  const user = useAccount.getState().user;
  if (!client || !user) throw new Error("Belum masuk");
  const { error } = await client.from("schedules").upsert({ user_id: user.id, data: schedule });
  if (error) throw error;
  useAccount.setState({ schedule });
}

export async function deleteSchedule() {
  const client = supabase();
  const user = useAccount.getState().user;
  if (!client || !user) return;
  const { error } = await client.from("schedules").delete().eq("user_id", user.id);
  if (error) throw error;
  useAccount.setState({ schedule: null });
}

/* ---------- lifecycle ---------- */

let started = false;

/**
 * Starts listening to the session and keeps progress in sync while signed
 * in: a full merge on sign-in, then a debounced upload after each change.
 * Safe to call more than once.
 */
export function startAccount() {
  const client = supabase();
  if (started) return;
  started = true;
  if (!client) {
    useAccount.setState({ ready: true });
    return;
  }

  // When the return address is not on the allow list, Supabase sends a failed
  // sign-in to the Site URL instead of /masuk/. Forward the error there so the
  // learner sees what went wrong.
  const failure = new URLSearchParams(window.location.search).get("error_description");
  if (failure && !window.location.pathname.endsWith("/masuk/")) {
    window.location.replace(siteUrl(`/masuk/?error_description=${encodeURIComponent(failure)}`));
    return;
  }

  let currentId: string | null = null;
  client.auth.onAuthStateChange((_event, session) => {
    const user = session?.user ?? null;
    useAccount.setState({ user, ready: true });
    if (user && user.id !== currentId) {
      currentId = user.id;
      // Run outside the auth callback, as the Supabase docs advise.
      setTimeout(() => {
        void pullAndMerge(user.id);
        void loadSchedule(user.id);
      }, 0);
    }
    if (!user) currentId = null;
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  useProgress.subscribe(() => {
    const user = useAccount.getState().user;
    if (!user) return;
    clearTimeout(timer);
    timer = setTimeout(() => void pushProgress(user.id), 2000);
  });
}
