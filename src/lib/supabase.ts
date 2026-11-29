"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Browser client for Supabase (accounts and sync). Configured by two public
 * build-time variables; when they are missing the site works exactly as
 * before, without accounts.
 *
 * The publishable key is meant to be public. What protects learners' data is
 * Row Level Security in supabase/migrations/*.sql.
 */
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** Site base path ("" locally, "/<repo>" on GitHub Pages). */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const accountsEnabled = Boolean(URL && KEY);

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient | null {
  if (!accountsEnabled || typeof window === "undefined") return null;
  client ??= createClient(URL!, KEY!, {
    auth: {
      // PKCE: the redirect carries a one-time code instead of tokens.
      flowType: "pkce",
      detectSessionInUrl: true,
      persistSession: true,
      autoRefreshToken: true,
    },
  });
  return client;
}

/** Absolute URL of a page on this site, for auth redirects. */
export const siteUrl = (path: string) => `${window.location.origin}${BASE_PATH}${path}`;
