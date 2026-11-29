import { V_T } from "./constants";

/* ---------- Solar cell ---------- */

/** Photocurrent density at full sun (AM1.5, 100 mW/cm²), mA/cm². */
export const J_LIGHT = 40;
/** Dark saturation current density, mA/cm². */
export const J_DARK = 1e-9;
/** Power of full sunlight, mW/cm². */
export const SUN_POWER = 100;

/** Ideal single-diode solar cell: J(V) = J_L − J_0·[exp(V/V_T) − 1], mA/cm². */
export const solarCurrent = (light: number, voltage: number) =>
  light - J_DARK * (Math.exp(voltage / V_T) - 1);

/**
 * Operating figures of the teaching solar cell at `sun` suns.
 * The maximum-power point is found by scanning 0–0,7 V in 1 mV steps.
 */
export function solarCell(sun: number) {
  const light = J_LIGHT * sun;
  const openCircuit = V_T * Math.log(light / J_DARK + 1);

  let bestV = 0;
  let bestPower = 0;
  for (let i = 0; i <= 700; i++) {
    const v = i / 1000;
    const power = v * solarCurrent(light, v);
    if (power > bestPower) {
      bestPower = power;
      bestV = v;
    }
  }

  return {
    /** Short-circuit current density, mA/cm². */
    shortCircuit: light,
    /** Open-circuit voltage, V. */
    openCircuit,
    /** Voltage at maximum power, V. */
    bestV,
    /** Current density at maximum power, mA/cm². */
    bestJ: solarCurrent(light, bestV),
    /** Maximum power density, mW/cm². */
    bestPower,
    fillFactor: bestPower / (openCircuit * light),
    efficiency: bestPower / (SUN_POWER * sun),
  };
}

/* ---------- MOSFET ---------- */

export type MosfetParams = {
  /** Threshold voltage, V. */
  threshold: number;
  /** Transconductance parameter k = μC_ox·W/L, mA/V². */
  k: number;
};

export const TEACHING_MOSFET: MosfetParams = { threshold: 0.7, k: 1 };

/**
 * Long-channel square-law drain current, mA:
 * - cut-off      V_GS ≤ V_th: 0
 * - linear       V_DS < V_ov: k·(V_ov·V_DS − V_DS²/2)
 * - saturation   V_DS ≥ V_ov: (k/2)·V_ov²
 * with V_ov = V_GS − V_th.
 */
export function drainCurrent(
  gate: number,
  drain: number,
  { threshold, k }: MosfetParams = TEACHING_MOSFET,
) {
  const overdrive = gate - threshold;
  if (overdrive <= 0) return 0;
  return drain < overdrive
    ? k * (overdrive * drain - (drain * drain) / 2)
    : (k / 2) * overdrive * overdrive;
}
