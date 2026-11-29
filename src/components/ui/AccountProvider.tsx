"use client";

import { useEffect } from "react";
import { startAccount } from "@/lib/account";

/** Mounted once in the root layout: restores the session and keeps progress in sync. */
export function AccountProvider() {
  useEffect(() => {
    startAccount();
  }, []);
  return null;
}
