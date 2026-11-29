import { EPS_0, Q, V_T } from "./constants";
import { SILICON } from "./carriers";

/** Relative permittivity of silicon. */
export const EPS_R_SI = 11.7;

/** Permittivity of silicon, F/cm. */
export const EPS_SI = EPS_R_SI * EPS_0;

export type Junction = {
  /** Built-in potential, V. */
  builtIn: number;
  /** Barrier the carriers see at this bias, V. */
  barrier: number;
  /** Depletion width, µm. */
  width: number;
  /** Peak electric field, V/cm. */
  peakField: number;
  /** Diode current, A. */
  current: number;
};

/** Built-in potential V_bi = (kT/q)·ln(N_A·N_D / n_i²), V. */
export function builtInPotential(acceptors: number, donors: number) {
  const ni = SILICON.ni300;
  return V_T * Math.log((acceptors * donors) / (ni * ni));
}

/**
 * Depletion width W = √[(2ε/q)(1/N_A + 1/N_D)(V_bi − V)] of an abrupt junction, cm.
 * `barrier` is V_bi − V in volts.
 */
export function depletionWidth(acceptors: number, donors: number, barrier: number) {
  return Math.sqrt(((2 * EPS_SI) / Q) * (1 / acceptors + 1 / donors) * barrier);
}

/**
 * Saturation current of the teaching diode, A. A rough scaling chosen so the
 * I–V curve looks right on screen (I_s ∝ 1/N), not a device calculation.
 */
export const saturationCurrent = (doping: number) => 1e-12 * (1e16 / doping);

/** Shockley diode equation I = I_s·[exp(V/V_T) − 1], A. */
export const diodeCurrent = (saturation: number, bias: number) =>
  saturation * (Math.exp(bias / V_T) - 1);

/**
 * Abrupt, symmetric silicon p-n junction (N_A = N_D = doping) at 300 K.
 * Bias is positive when the p side is connected to the positive terminal.
 * The barrier is floored at 20 mV so the formulas stay finite at large
 * forward bias, where the depletion approximation no longer holds anyway.
 */
export function junction(doping: number, bias: number): Junction {
  const builtIn = builtInPotential(doping, doping);
  const barrier = Math.max(0.02, builtIn - bias);
  const widthCm = depletionWidth(doping, doping, barrier);
  return {
    builtIn,
    barrier,
    width: widthCm * 1e4,
    // Triangular field profile: area under E equals the barrier.
    peakField: (2 * barrier) / widthCm,
    current: diodeCurrent(saturationCurrent(doping), bias),
  };
}
