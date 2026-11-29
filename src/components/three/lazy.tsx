"use client";

import type { ComponentType } from "react";
import dynamic from "next/dynamic";
import { SceneBoundary, SceneFallback } from "./SceneBoundary";

function Loading({ tall = false }: { tall?: boolean }) {
  return (
    <div
      className={`grid w-full place-items-center rounded-2xl bg-scene text-sm text-white/60 ${
        tall ? "h-full" : "my-8 aspect-square sm:aspect-[16/10]"
      }`}
    >
      Memuat tampilan 3D…
    </div>
  );
}

/**
 * Wraps a lazily loaded scene so that a failed download (offline, a stale
 * deploy) shows a message instead of breaking the whole chapter.
 */
function guarded<P extends object>(Scene: ComponentType<P>, tall = false) {
  function GuardedScene(props: P) {
    return (
      <SceneBoundary
        fallback={
          <div className={tall ? "h-full" : "my-8 overflow-hidden rounded-2xl"}>
            <SceneFallback
              title="Tampilan 3D gagal dimuat"
              reason="Periksa koneksi internet, lalu muat ulang halaman."
              retry
            />
          </div>
        }
      >
        <Scene {...props} />
      </SceneBoundary>
    );
  }
  return GuardedScene;
}

// Each scene is its own chunk and only loads in the browser: three.js needs
// `window`, and chapters without a scene should not pay for it.

export const AtomExplorer = guarded(
  dynamic(() => import("./AtomExplorer"), { ssr: false, loading: () => <Loading /> }),
);

export const CrystalExplorer = guarded(
  dynamic(() => import("./CrystalExplorer"), { ssr: false, loading: () => <Loading /> }),
);

export const OrbitalExplorer = guarded(
  dynamic(() => import("./OrbitalExplorer"), { ssr: false, loading: () => <Loading /> }),
);

export const BandFormation = guarded(
  dynamic(() => import("./BandFormation"), { ssr: false, loading: () => <Loading /> }),
);

export const CarrierExplorer = guarded(
  dynamic(() => import("./CarrierExplorer"), { ssr: false, loading: () => <Loading /> }),
);

export const JunctionExplorer = guarded(
  dynamic(() => import("./JunctionExplorer"), { ssr: false, loading: () => <Loading /> }),
);

export const MosfetExplorer = guarded(
  dynamic(() => import("./MosfetExplorer"), { ssr: false, loading: () => <Loading /> }),
);

export const VacuumExplorer = guarded(
  dynamic(() => import("./VacuumExplorer"), { ssr: false, loading: () => <Loading /> }),
);

export const GrowthExplorer = guarded(
  dynamic(() => import("./GrowthExplorer"), { ssr: false, loading: () => <Loading /> }),
);

export const PvdExplorer = guarded(
  dynamic(() => import("./PvdExplorer"), { ssr: false, loading: () => <Loading /> }),
);

export const CvdExplorer = guarded(
  dynamic(() => import("./CvdExplorer"), { ssr: false, loading: () => <Loading /> }),
);

export const SpinCoater = guarded(
  dynamic(() => import("./SpinCoater"), { ssr: false, loading: () => <Loading /> }),
);

export const CzochralskiExplorer = guarded(
  dynamic(() => import("./CzochralskiExplorer"), { ssr: false, loading: () => <Loading /> }),
);

export const ImplantExplorer = guarded(
  dynamic(() => import("./ImplantExplorer"), { ssr: false, loading: () => <Loading /> }),
);

export const LithoExplorer = guarded(
  dynamic(() => import("./LithoExplorer"), { ssr: false, loading: () => <Loading /> }),
);

export const RieExplorer = guarded(
  dynamic(() => import("./RieExplorer"), { ssr: false, loading: () => <Loading /> }),
);

export const AfmExplorer = guarded(
  dynamic(() => import("./AfmExplorer"), { ssr: false, loading: () => <Loading /> }),
);

export const XrdExplorer = guarded(
  dynamic(() => import("./XrdExplorer"), { ssr: false, loading: () => <Loading /> }),
);

export const ProcessFlowExplorer = guarded(
  dynamic(() => import("./ProcessFlowExplorer"), { ssr: false, loading: () => <Loading /> }),
);

export const HeroLattice = guarded(
  dynamic(() => import("./HeroLattice"), { ssr: false, loading: () => <Loading tall /> }),
  true,
);
