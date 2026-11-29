/**
 * Measurement models: four-point probe, Hall effect, X-ray diffraction,
 * SEM interaction volume, and optical spectra of thin films.
 */
import { HC_EV_NM, Q } from "./constants";

/* ---------- Four-point probe ---------- */

/** π / ln 2: geometric factor of a collinear probe on an infinite thin sheet. */
export const FOUR_POINT_FACTOR = Math.PI / Math.LN2;

/** Sheet resistance R_s = ρ / t, Ω/□, for ρ in Ω·cm and t in nm. */
export const sheetResistance = (resistivity: number, thicknessNm: number) =>
  resistivity / (thicknessNm * 1e-7);

/** Voltage between the inner probes V = R_s·I / (π/ln 2), V, for a current in mA. */
export const fourPointVoltage = (sheet: number, currentMa: number) =>
  (sheet * currentMa * 1e-3) / FOUR_POINT_FACTOR;

/* ---------- Hall effect ---------- */

/**
 * Hall voltage V_H = I·B / (q·n·t), V. Current in mA, field in tesla,
 * carrier density in cm⁻³, thickness in m. Positive for holes, negative
 * for electrons.
 */
export function hallVoltage(
  currentMa: number,
  tesla: number,
  density: number,
  thicknessM: number,
  holes: boolean,
) {
  const magnitude = (currentMa * 1e-3 * tesla) / (Q * density * 1e6 * thicknessM);
  return holes ? magnitude : -magnitude;
}

/* ---------- X-ray diffraction ---------- */

/** Wavelength of copper K-alpha₁ X-rays, Å. */
export const CU_K_ALPHA = 1.5406;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;

/** Interplanar spacing of a cubic crystal d = a / √(h² + k² + l²), same unit as a. */
export const cubicSpacing = (a: number, hklSquaredSum: number) =>
  a / Math.sqrt(hklSquaredSum);

/** Bragg angle 2θ in degrees from λ = 2d·sin θ. */
export const braggTwoTheta = (spacing: number, wavelength = CU_K_ALPHA) =>
  2 * toDegrees(Math.asin(wavelength / (2 * spacing)));

/** Spacing in Å probed at a detector angle 2θ in degrees. */
export const braggSpacing = (twoTheta: number, wavelength = CU_K_ALPHA) =>
  wavelength / (2 * Math.sin(toRadians(twoTheta / 2)));

/**
 * Scherrer peak width (FWHM) in degrees 2θ, β = K·λ / (L·cos θ), for a
 * crystallite size in nm and K = 0,9.
 */
export const scherrerWidth = (sizeNm: number, twoTheta: number, wavelength = CU_K_ALPHA) =>
  toDegrees((0.9 * wavelength) / (sizeNm * 10 * Math.cos(toRadians(twoTheta / 2))));

/** Crystallite size in nm from a measured width β in degrees (Scherrer, inverse). */
export const scherrerSize = (widthDegrees: number, twoTheta: number, wavelength = CU_K_ALPHA) =>
  (0.9 * wavelength) / (toRadians(widthDegrees) * Math.cos(toRadians(twoTheta / 2))) / 10;

/* ---------- SEM ---------- */

/**
 * Kanaya–Okayama electron range R = 0,0276·A·E^1,67 / (Z^0,889·ρ), µm,
 * with A in g/mol, E in keV, ρ in g/cm³.
 */
export const kanayaOkayamaRange = (
  atomicMass: number,
  atomicNumber: number,
  density: number,
  keV: number,
) => (0.0276 * atomicMass * keV ** 1.67) / (atomicNumber ** 0.889 * density);

/* ---------- Optics ---------- */

/** Photon energy in eV for a wavelength in nm (E = hc/λ). */
export const photonEnergy = (nm: number) => HC_EV_NM / nm;

/** Wavelength in nm of a photon with an energy in eV. */
export const photonWavelength = (eV: number) => HC_EV_NM / eV;

export const N_OXIDE = 1.46;
/** Refractive index of silicon in the visible, held constant for simplicity. */
export const N_SILICON = 3.9;

/**
 * Normal-incidence reflectance of a transparent film (index n₁, thickness d)
 * on a substrate (n₂), from the two-interface Airy formula:
 * R = (r₁² + r₂² + 2r₁r₂cos δ) / (1 + r₁²r₂² + 2r₁r₂cos δ), δ = 4π·n₁·d/λ.
 */
export function filmReflectance(
  thicknessNm: number,
  nm: number,
  film = N_OXIDE,
  substrate = N_SILICON,
) {
  const top = (1 - film) / (1 + film);
  const bottom = (film - substrate) / (film + substrate);
  const cos = Math.cos((4 * Math.PI * film * thicknessNm) / nm);
  return (
    (top * top + bottom * bottom + 2 * top * bottom * cos) /
    (1 + top * top * bottom * bottom + 2 * top * bottom * cos)
  );
}

/** Transmittance below the gap, set by reflection losses at the surfaces. */
export const TRANSPARENT_TRANSMITTANCE = 0.88;

/**
 * Absorption prefactor for a direct-gap film, cm⁻¹. With
 * α(E) = prefactor·√(E − E_g)/E this gives α ≈ 10⁵ cm⁻¹ about 1 eV above the
 * gap, typical for strong direct-gap absorbers such as CdS and perovskites.
 */
export const DIRECT_GAP_ABSORPTION = 5e5;

/** Absorption coefficient of a direct-gap film, cm⁻¹. */
export function directGapAbsorption(gap: number, nm: number) {
  const energy = photonEnergy(nm);
  if (energy <= gap) return 0;
  return (DIRECT_GAP_ABSORPTION * Math.sqrt(energy - gap)) / energy;
}

/** Fraction of light transmitted through a direct-gap film (Beer–Lambert). */
export const filmTransmittance = (gap: number, thicknessNm: number, nm: number) =>
  TRANSPARENT_TRANSMITTANCE * Math.exp(-directGapAbsorption(gap, nm) * thicknessNm * 1e-7);
