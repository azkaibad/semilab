import type { MDXComponents } from "mdx/types";
import type { ComponentProps } from "react";
import {
  AtomExplorer,
  CrystalExplorer,
  OrbitalExplorer,
  BandFormation,
  CarrierExplorer,
  JunctionExplorer,
  MosfetExplorer,
  VacuumExplorer,
  GrowthExplorer,
  PvdExplorer,
  CvdExplorer,
  SpinCoater,
  CzochralskiExplorer,
  ImplantExplorer,
  LithoExplorer,
  RieExplorer,
  AfmExplorer,
  XrdExplorer,
  ProcessFlowExplorer,
} from "@/components/three/lazy";
import { DirectIndirect } from "@/components/ui/DirectIndirect";
import { OrderIllustration } from "@/components/ui/OrderIllustration";
import { Callout, Formula, Summary, Term } from "@/components/ui/parts";
import { AldCycle } from "@/components/widgets/AldCycle";
import { BandCompare } from "@/components/widgets/BandCompare";
import { CleanroomClass } from "@/components/widgets/CleanroomClass";
import { DiffusionSim } from "@/components/widgets/DiffusionSim";
import { DipCoating } from "@/components/widgets/DipCoating";
import { DopingCalculator } from "@/components/widgets/DopingCalculator";
import { EtchProfile } from "@/components/widgets/EtchProfile";
import { FermiWidget } from "@/components/widgets/FermiWidget";
import { FourPointProbe } from "@/components/widgets/FourPointProbe";
import { HallEffect } from "@/components/widgets/HallEffect";
import { LayerStack } from "@/components/widgets/LayerStack";
import { LedColor } from "@/components/widgets/LedColor";
import { LevelFiller } from "@/components/widgets/LevelFiller";
import { OxidationCalculator } from "@/components/widgets/OxidationCalculator";
import { ResolutionCalculator } from "@/components/widgets/ResolutionCalculator";
import { ScaleRuler } from "@/components/widgets/ScaleRuler";
import { SemInteraction } from "@/components/widgets/SemInteraction";
import { SolarCellCurve } from "@/components/widgets/SolarCellCurve";
import { StandingWave } from "@/components/widgets/StandingWave";
import { StepCoverage } from "@/components/widgets/StepCoverage";
import { StressBend } from "@/components/widgets/StressBend";
import { ThinFilmColor } from "@/components/widgets/ThinFilmColor";
import { TransportCalculator } from "@/components/widgets/TransportCalculator";
import { UvVisSpectrum } from "@/components/widgets/UvVisSpectrum";

/**
 * Everything a chapter `.mdx` file can use without importing it: the 3D
 * scenes, the interactive diagrams, and the writing blocks (Callout,
 * Summary). Markdown elements are mapped to the course's styles here too.
 */
const components = {
  // Markdown elements
  h2: ({ className, ...props }: ComponentProps<"h2">) => (
    <h2
      className={`mt-14 mb-4 scroll-mt-24 text-2xl font-semibold tracking-tight ${className ?? ""}`}
      {...props}
    />
  ),
  strong: ({ children }: ComponentProps<"strong">) => <Term>{children}</Term>,
  table: (props: ComponentProps<"table">) => (
    <div className="overflow-x-auto">
      <table {...props} />
    </div>
  ),

  // Writing blocks
  Callout,
  Formula,
  Summary,
  Term,

  // Static illustrations
  DirectIndirect,
  OrderIllustration,

  // Interactive diagrams
  AldCycle,
  BandCompare,
  CleanroomClass,
  DiffusionSim,
  DipCoating,
  DopingCalculator,
  EtchProfile,
  FermiWidget,
  FourPointProbe,
  HallEffect,
  LayerStack,
  LedColor,
  LevelFiller,
  OxidationCalculator,
  ResolutionCalculator,
  ScaleRuler,
  SemInteraction,
  SolarCellCurve,
  StandingWave,
  StepCoverage,
  StressBend,
  ThinFilmColor,
  TransportCalculator,
  UvVisSpectrum,

  // 3D scenes (loaded lazily in the browser)
  AtomExplorer,
  CrystalExplorer,
  OrbitalExplorer,
  BandFormation,
  CarrierExplorer,
  JunctionExplorer,
  MosfetExplorer,
  VacuumExplorer,
  GrowthExplorer,
  PvdExplorer,
  CvdExplorer,
  SpinCoater,
  CzochralskiExplorer,
  ImplantExplorer,
  LithoExplorer,
  RieExplorer,
  AfmExplorer,
  XrdExplorer,
  ProcessFlowExplorer,
} satisfies MDXComponents;

export function useMDXComponents(): MDXComponents {
  return components;
}
