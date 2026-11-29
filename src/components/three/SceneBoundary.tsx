"use client";

import { Component, type ReactNode } from "react";

/** Shown in place of a 3D scene that cannot run. Fills its container. */
export function SceneFallback({
  title = "Tampilan 3D tidak bisa ditampilkan",
  reason = "Perangkat atau browser ini tidak mendukung WebGL, atau dukungannya sedang dimatikan.",
  retry = false,
}: {
  title?: string;
  reason?: string;
  retry?: boolean;
}) {
  return (
    <div
      role="note"
      className="grid h-full min-h-48 w-full place-items-center bg-scene p-6 text-center text-sm text-white/75"
    >
      <div className="max-w-sm">
        <p className="font-semibold text-white">{title}</p>
        <p className="mt-1">{reason}</p>
        <p className="mt-1">Teks, grafik, dan kontrol lain di bab ini tetap bisa dipakai.</p>
        {retry && (
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-3 min-h-9 rounded-lg border border-white/30 px-3 font-medium text-white hover:border-white"
          >
            Muat ulang halaman
          </button>
        )}
      </div>
    </div>
  );
}

type Props = { children: ReactNode; fallback: ReactNode };

/**
 * Keeps a failing scene from taking the whole chapter down: a lost WebGL
 * context, a driver crash, or a scene chunk that failed to download.
 */
export class SceneBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error("3D scene failed", error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
