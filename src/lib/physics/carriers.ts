import { K_B, ROOM_TEMPERATURE, thermalEnergy } from "./constants";

export type SemiMaterial = {
  name: string;
  /** Band gap in eV near room temperature. */
  gap: number;
  /** Intrinsic carrier concentration at 300 K, per cm³. */
  ni300: number;
  /** Atoms per cm³. */
  atoms: number;
};

/**
 * Room-temperature data, rounded to teaching values. n_i for silicon is the
 * customary round 1,0 × 10¹⁰ cm⁻³; more precise modern values are near
 * 9,65 × 10⁹ cm⁻³.
 */
export const MATERIALS: SemiMaterial[] = [
  { name: "Silikon", gap: 1.12, ni300: 1.0e10, atoms: 5.0e22 },
  { name: "Germanium", gap: 0.66, ni300: 2.0e13, atoms: 4.4e22 },
  { name: "GaAs", gap: 1.42, ni300: 2.1e6, atoms: 4.4e22 },
];

export const SILICON = MATERIALS[0];

/** Ionisation energy of phosphorus (donor) and boron (acceptor) in silicon, eV. */
export const SHALLOW_DOPANT_LEVEL = 0.045;

/**
 * Intrinsic carrier concentration n_i(T) per cm³, scaled from its 300 K value:
 * n_i ∝ T^(3/2) · exp(−E_g / 2kT). The small change of E_g with temperature
 * is ignored.
 */
export function intrinsicDensity(material: SemiMaterial, temperature: number) {
  if (temperature <= 0) return 0;
  return (
    material.ni300 *
    (temperature / ROOM_TEMPERATURE) ** 1.5 *
    Math.exp((-material.gap / (2 * K_B)) * (1 / temperature - 1 / ROOM_TEMPERATURE))
  );
}

/** Fermi–Dirac occupation probability. Energies in eV, temperature in K. */
export function fermi(energy: number, fermiLevel: number, temperature: number) {
  if (temperature <= 0) return energy < fermiLevel ? 1 : 0;
  return 1 / (1 + Math.exp((energy - fermiLevel) / thermalEnergy(temperature)));
}

/**
 * Carriers in uniformly doped silicon at 300 K, assuming every dopant is
 * ionised and the material is non-degenerate (N well below ~10¹⁹ cm⁻³).
 *
 * - majority = N
 * - minority = n_i² / N (mass-action law)
 * - Fermi level sits kT·ln(N / n_i) away from the intrinsic level, which is
 *   taken to be mid-gap.
 */
export function dopedSilicon(doping: number) {
  const ni = SILICON.ni300;
  return {
    majority: doping,
    minority: (ni * ni) / doping,
    /** Distance of E_F from mid-gap, eV: above for n-type, below for p-type. */
    fermiShift: thermalEnergy(ROOM_TEMPERATURE) * Math.log(doping / ni),
    /** Silicon atoms per dopant atom. */
    atomsPerDopant: SILICON.atoms / doping,
  };
}
