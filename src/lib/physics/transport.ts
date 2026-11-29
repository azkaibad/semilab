import { Q, V_T } from "./constants";

export type CarrierType = "n" | "p";

/** Saturation velocity of carriers in silicon, cm/s. */
export const V_SAT = 1.0e7;

/**
 * Low-field mobility in silicon at 300 K versus total doping, cm²/V·s.
 *
 * Empirical Caughey–Thomas form μ = μ_min + (μ_max − μ_min) / (1 + (N/N_ref)^α).
 * Parameter set used here (check against your preferred reference; the tests
 * compare the result with Irvin's resistivity–doping curves):
 *
 * | carrier  | μ_min | μ_max  | N_ref      | α     |
 * |----------|-------|--------|------------|-------|
 * | electron | 68,5  | 1414   | 9,20e16    | 0,711 |
 * | hole     | 44,9  | 470,5  | 2,23e17    | 0,719 |
 */
export function mobility(type: CarrierType, doping: number) {
  return type === "n"
    ? 68.5 + (1414 - 68.5) / (1 + (doping / 9.2e16) ** 0.711)
    : 44.9 + (470.5 - 44.9) / (1 + (doping / 2.23e17) ** 0.719);
}

/** Resistivity ρ = 1 / (q·N·μ) of uniformly doped silicon, Ω·cm. */
export function resistivity(type: CarrierType, doping: number) {
  return 1 / (Q * doping * mobility(type, doping));
}

/**
 * Drift velocity at a field in V/cm, cm/s. Linear (μE) at low fields and
 * levelling off at V_SAT: v = μE / (1 + μE / v_sat).
 */
export function driftVelocity(mobilityValue: number, field: number) {
  const linear = mobilityValue * field;
  return linear / (1 + linear / V_SAT);
}

/** Einstein relation D = μ·kT/q at 300 K, cm²/s. */
export const diffusivity = (mobilityValue: number) => mobilityValue * V_T;
