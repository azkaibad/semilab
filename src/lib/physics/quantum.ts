/** Mass of a free electron, kg. */
export const ELECTRON_MASS = 9.109e-31;
/** Planck constant, J·s. */
export const PLANCK = 6.626e-34;
/** One electronvolt, J. */
export const EV = 1.602e-19;

/**
 * Energy of level n for an electron in an infinitely deep box of width L:
 * E_n = n²·h² / (8·m·L²), eV, with L in nm. Ground state ≈ 0,376 eV at 1 nm.
 */
export const boxLevel = (n: number, widthNm: number) =>
  (n * n * PLANCK * PLANCK) / (8 * ELECTRON_MASS * (widthNm * 1e-9) ** 2) / EV;
