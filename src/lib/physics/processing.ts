/**
 * Fabrication-process models: oxidation, implantation, CVD, coating,
 * lithography, vacuum and cleanroom air.
 */
import { celsiusToKelvin, K_B, K_B_JOULE, thermalEnergy } from "./constants";

/* ---------- Thermal oxidation (Deal–Grove) ---------- */

/** Ratio of the linear rate constant on (111) to that on (100) silicon. */
export const ORIENTATION_FACTOR_111_TO_100 = 1.68;

/**
 * Deal–Grove rate constants at a furnace temperature, for (100) silicon.
 * Arrhenius constants as tabulated in Jaeger, *Introduction to
 * Microelectronic Fabrication* (for (111) silicon; B/A is divided by 1,68
 * to get (100)):
 *
 * |      | B (µm²/h)            | B/A (µm/h)             |
 * |------|----------------------|------------------------|
 * | dry  | 772 · exp(−1,23/kT)  | 3,71e6 · exp(−2,00/kT) |
 * | wet  | 386 · exp(−0,78/kT)  | 9,70e7 · exp(−2,05/kT) |
 */
export function dealGroveConstants(wet: boolean, celsius: number) {
  const kT = thermalEnergy(celsiusToKelvin(celsius));
  const parabolic = wet ? 386 * Math.exp(-0.78 / kT) : 772 * Math.exp(-1.23 / kT);
  const linear =
    (wet ? 9.7e7 * Math.exp(-2.05 / kT) : 3.71e6 * Math.exp(-2.0 / kT)) /
    ORIENTATION_FACTOR_111_TO_100;
  return { parabolic, linear, a: parabolic / linear };
}

/**
 * Oxide thickness from x² + A·x = B·t on bare (100) silicon, µm.
 * The initial-oxide offset τ is taken as zero, so very thin dry oxides
 * (below about 25 nm) come out too thin.
 *
 * `crossover` (= A/2) is the thickness where growth changes from
 * reaction-limited (x ≈ (B/A)·t) to diffusion-limited (x ≈ √(B·t)).
 */
export function oxideThickness(wet: boolean, celsius: number, hours: number) {
  const { parabolic, a } = dealGroveConstants(wet, celsius);
  return {
    thickness: (a / 2) * (Math.sqrt(1 + (4 * parabolic * hours) / (a * a)) - 1),
    crossover: a / 2,
  };
}

/**
 * Fraction of the final oxide thickness that lies below the original silicon
 * surface: the ratio of silicon atoms per cm³ in SiO₂ (≈2.2 × 10²²) to that
 * in silicon (5 × 10²²). Jaeger, Plummer and Sze all give 0.44.
 */
export const SILICON_CONSUMED_FRACTION = 0.44;

/* ---------- Ion implantation ---------- */

export type Dopant = {
  name: string;
  /** Projected range per keV, µm/keV. */
  range: number;
  /** Straggle coefficient: ΔR_p = straggle · √E, µm with E in keV. */
  straggle: number;
};

/** Rough linear fits to LSS range tables for silicon, adequate from ~10 to ~200 keV. */
export const DOPANTS: Dopant[] = [
  { name: "Boron", range: 0.0031, straggle: 0.007 },
  { name: "Fosfor", range: 0.00123, straggle: 0.0046 },
  { name: "Arsen", range: 0.00058, straggle: 0.0021 },
];

/** Gaussian implant profile with optional extra spread from annealing (µm). */
export function implantProfile(
  dopant: Dopant,
  energy: number,
  dose: number,
  background: number,
  annealSpread = 0,
) {
  const range = dopant.range * energy;
  // Annealing adds diffusion: variances add.
  const sigma = Math.hypot(dopant.straggle * Math.sqrt(energy), annealSpread);
  /** Peak concentration N_p = Φ / (√(2π)·ΔR_p), cm⁻³. */
  const peak = dose / (Math.sqrt(2 * Math.PI) * sigma * 1e-4);
  const junction =
    peak > background ? range + sigma * Math.sqrt(2 * Math.log(peak / background)) : 0;
  return {
    /** Projected range R_p, µm. */
    range,
    /** Straggle ΔR_p, µm. */
    sigma,
    peak,
    /** Depth where the implant falls to the background doping, µm; 0 if it never exceeds it. */
    junction,
    /** Concentration at a depth in µm, cm⁻³. */
    at: (depth: number) => peak * Math.exp(-((depth - range) ** 2) / (2 * sigma * sigma)),
  };
}

/* ---------- CVD ---------- */

/** Activation energy of the surface reaction, eV (polysilicon from silane). */
export const CVD_ACTIVATION = 1.7;
const CVD_PREFACTOR = 3.9e10;
/** Growth rate when gas supply is the bottleneck, nm/min. */
export const CVD_TRANSPORT_LIMIT = 200;

/** Surface-reaction-limited rate, nm/min (Arrhenius). */
export const cvdReactionRate = (celsius: number) =>
  CVD_PREFACTOR * Math.exp(-CVD_ACTIVATION / (K_B * celsiusToKelvin(celsius)));

/**
 * Overall growth rate, nm/min: reaction and mass transport act in series,
 * so 1/rate = 1/reaction + 1/transport (Grove model).
 */
export const cvdGrowthRate = (celsius: number) =>
  1 / (1 / cvdReactionRate(celsius) + 1 / CVD_TRANSPORT_LIMIT);

/* ---------- Solution coating ---------- */

/** Spin coating: final thickness ∝ 1/√ω. `factor` sets the liquid, result in nm. */
export const spinCoatThickness = (factor: number, rpm: number) => factor / Math.sqrt(rpm);

/** Dip coating: wet thickness ∝ U^(2/3) (Landau–Levich). Speed in mm/min, result in nm. */
export const dipCoatThickness = (speed: number) => 20 * speed ** (2 / 3);

/* ---------- Lithography ---------- */

/** Rayleigh resolution R = k₁·λ/NA, same unit as λ. */
export const rayleighResolution = (k1: number, wavelength: number, na: number) =>
  (k1 * wavelength) / na;

/** Depth of focus DOF = k₂·λ/NA² with k₂ = 0,5, same unit as λ. */
export const depthOfFocus = (wavelength: number, na: number, k2 = 0.5) =>
  (k2 * wavelength) / (na * na);

/* ---------- Vacuum ---------- */

/**
 * Mean free path of air molecules at room temperature, cm, for a pressure in
 * mbar. Kinetic theory gives λ = kT / (√2·π·d²·p); for air this is the
 * familiar rule λ·p ≈ 6,6 × 10⁻³ cm·mbar.
 */
export const meanFreePath = (mbar: number) => 6.6e-3 / mbar;

/** Number density of gas molecules n = p / kT at 300 K, cm⁻³. */
export const gasDensity = (mbar: number) => (mbar * 100) / (K_B_JOULE * 300) / 1e6;

/**
 * Time for a clean surface to be covered by one monolayer of gas, s, assuming
 * every molecule that lands sticks: about 2–3 s at 10⁻⁶ Torr.
 */
export const monolayerTime = (mbar: number) => 3.5e-6 / mbar;

/** 1 mbar in Torr. */
export const MBAR_TO_TORR = 0.75;

/* ---------- Cleanroom ---------- */

/**
 * ISO 14644-1 class limit C_n = 10^N · (0,1 / D)^2,08 particles per m³
 * of size D µm and larger. Defaults to D = 0,5 µm.
 */
export const cleanroomLimit = (isoClass: number, size = 0.5) =>
  10 ** isoClass * (0.1 / size) ** 2.08;
