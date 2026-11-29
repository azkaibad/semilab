import { describe, expect, it } from "vitest";
import { thermalEnergy, V_T } from "./constants";
import { dopedSilicon, fermi, intrinsicDensity, MATERIALS, SILICON } from "./carriers";
import { diffusivity, driftVelocity, mobility, resistivity, V_SAT } from "./transport";
import { builtInPotential, depletionWidth, diodeCurrent, junction } from "./junction";
import { drainCurrent, solarCell, J_LIGHT } from "./devices";
import { boxLevel } from "./quantum";

/** Asserts `actual` is within `fraction` (e.g. 0,1 = 10 %) of `expected`. */
function expectWithin(actual: number, expected: number, fraction: number) {
  expect(Math.abs(actual - expected) / Math.abs(expected)).toBeLessThanOrEqual(fraction);
}

describe("constants", () => {
  it("kT at 300 K is 25,85 meV", () => {
    expect(thermalEnergy(300)).toBeCloseTo(0.02585, 5);
    expect(V_T).toBeCloseTo(0.02585, 5);
  });
});

describe("intrinsic carriers", () => {
  it("returns the tabulated n_i at 300 K", () => {
    for (const material of MATERIALS) {
      expectWithin(intrinsicDensity(material, 300), material.ni300, 1e-9);
    }
  });

  it("orders n_i by band gap: Ge > Si > GaAs", () => {
    const [si, ge, gaas] = MATERIALS.map((m) => intrinsicDensity(m, 300));
    expect(ge).toBeGreaterThan(si);
    expect(si).toBeGreaterThan(gaas);
  });

  it("rises steeply with temperature (Si: about 10² per 100 K near room temperature)", () => {
    const ratio = intrinsicDensity(SILICON, 400) / intrinsicDensity(SILICON, 300);
    expect(ratio).toBeGreaterThan(100);
    expect(ratio).toBeLessThan(1000);
  });

  it("is zero at absolute zero", () => {
    expect(intrinsicDensity(SILICON, 0)).toBe(0);
  });
});

describe("Fermi–Dirac function", () => {
  it("is exactly ½ at the Fermi level", () => {
    expect(fermi(0.5, 0.5, 300)).toBeCloseTo(0.5, 12);
  });

  it("falls to about 4,7 % at 3kT above E_F", () => {
    expect(fermi(3 * V_T, 0, 300)).toBeCloseTo(1 / (1 + Math.exp(3)), 10);
  });

  it("becomes a step at 0 K", () => {
    expect(fermi(-0.1, 0, 0)).toBe(1);
    expect(fermi(0.1, 0, 0)).toBe(0);
  });
});

describe("doped silicon (mass-action law)", () => {
  it("N = 10¹⁶ cm⁻³ gives 10⁴ cm⁻³ minority carriers", () => {
    const { majority, minority } = dopedSilicon(1e16);
    expect(majority).toBe(1e16);
    expectWithin(minority, 1e4, 1e-9);
    expectWithin(majority * minority, SILICON.ni300 ** 2, 1e-9);
  });

  it("moves E_F by kT·ln(N/n_i) ≈ 0,357 eV from mid-gap at 10¹⁶ cm⁻³", () => {
    expect(dopedSilicon(1e16).fermiShift).toBeCloseTo(0.357, 3);
  });

  it("at 10¹⁶ cm⁻³ there is one dopant per 5 × 10⁶ silicon atoms", () => {
    expectWithin(dopedSilicon(1e16).atomsPerDopant, 5e6, 1e-9);
  });
});

describe("mobility and resistivity in silicon at 300 K", () => {
  it("approaches lattice-limited values in lightly doped silicon (μn ≈ 1400, μp ≈ 470)", () => {
    expectWithin(mobility("n", 1e13), 1400, 0.03);
    expectWithin(mobility("p", 1e13), 470, 0.03);
  });

  it("falls monotonically with doping", () => {
    for (const type of ["n", "p"] as const) {
      let previous = Infinity;
      for (let e = 13; e <= 20; e += 0.5) {
        const mu = mobility(type, 10 ** e);
        expect(mu).toBeLessThan(previous);
        previous = mu;
      }
    }
  });

  // Commonly quoted points on Irvin's resistivity–doping curves (Sze, Fig. "Resistivity
  // versus impurity concentration for Si at 300 K"), read to about ±15 %.
  it.each([
    ["n", 1e15, 4.6],
    ["n", 1e16, 0.5],
    ["p", 1e15, 13.5],
    ["p", 1e16, 1.4],
  ] as const)("ρ(%s, %d cm⁻³) ≈ %d Ω·cm (Irvin curve)", (type, doping, expected) => {
    expectWithin(resistivity(type, doping), expected, 0.15);
  });

  it("follows the Einstein relation D = μ·kT/q (μ = 1350 → D ≈ 34,9 cm²/s)", () => {
    expect(diffusivity(1350)).toBeCloseTo(34.9, 1);
  });

  it("drift velocity is μE at low field and saturates near 10⁷ cm/s", () => {
    expectWithin(driftVelocity(1400, 10), 1400 * 10, 0.01);
    expectWithin(driftVelocity(1400, 1e6), V_SAT, 0.01);
    expect(driftVelocity(1400, 1e7)).toBeLessThan(V_SAT);
  });
});

describe("abrupt p-n junction in silicon", () => {
  // Same numbers as the worked example in chapter 8 (sambungan-pn).
  it("N_A = N_D = 10¹⁶ cm⁻³: V_bi ≈ 0,71 V", () => {
    expect(builtInPotential(1e16, 1e16)).toBeCloseTo(0.714, 3);
  });

  it("N_A = N_D = 10¹⁶ cm⁻³: W ≈ 0,43 µm at zero bias", () => {
    expect(junction(1e16, 0).width).toBeCloseTo(0.43, 2);
  });

  it("peak field equals 2·V_bi / W for the triangular field profile", () => {
    const j = junction(1e16, 0);
    expect(j.peakField).toBeCloseTo((2 * j.barrier) / (j.width * 1e-4), 6);
  });

  it("W grows as √(V_bi − V) under reverse bias", () => {
    const vbi = builtInPotential(1e16, 1e16);
    const ratio = depletionWidth(1e16, 1e16, vbi + 3) / depletionWidth(1e16, 1e16, vbi);
    expect(ratio).toBeCloseTo(Math.sqrt((vbi + 3) / vbi), 10);
  });

  it("heavier doping gives a narrower depletion region", () => {
    expect(junction(1e18, 0).width).toBeLessThan(junction(1e16, 0).width);
  });

  it("forward current rises tenfold every V_T·ln 10 ≈ 59,5 mV", () => {
    const step = V_T * Math.LN10;
    expect(step).toBeCloseTo(0.0595, 4);
    expect(diodeCurrent(1e-12, 0.5 + step) / diodeCurrent(1e-12, 0.5)).toBeCloseTo(10, 3);
  });

  it("reverse current saturates at −I_s", () => {
    expect(diodeCurrent(1e-12, -1)).toBeCloseTo(-1e-12, 20);
  });
});

describe("solar cell", () => {
  const cell = solarCell(1);

  it("V_oc = V_T·ln(J_L/J_0 + 1) ≈ 0,63 V", () => {
    expect(cell.openCircuit).toBeCloseTo(0.631, 3);
  });

  it("fill factor matches Green's empirical formula FF = (v − ln(v + 0,72)) / (v + 1)", () => {
    const v = cell.openCircuit / V_T;
    const green = (v - Math.log(v + 0.72)) / (v + 1);
    expect(cell.fillFactor).toBeCloseTo(green, 2);
  });

  it("efficiency is P_max / P_in and stays physical", () => {
    expect(cell.efficiency).toBeCloseTo(cell.bestPower / 100, 10);
    expect(cell.efficiency).toBeGreaterThan(0.15);
    expect(cell.efficiency).toBeLessThan(0.33); // Shockley–Queisser limit for silicon
  });

  it("short-circuit current scales with light intensity", () => {
    expect(solarCell(0.5).shortCircuit).toBe(J_LIGHT * 0.5);
  });
});

describe("MOSFET square law", () => {
  it("conducts nothing below threshold", () => {
    expect(drainCurrent(0.5, 2)).toBe(0);
  });

  it("is continuous at the edge of saturation", () => {
    const overdrive = 2 - 0.7;
    expect(drainCurrent(2, overdrive - 1e-9)).toBeCloseTo(drainCurrent(2, overdrive), 6);
  });

  it("saturation current is (k/2)·(V_GS − V_th)² and independent of V_DS", () => {
    expect(drainCurrent(2, 2)).toBeCloseTo(0.5 * 1.3 ** 2, 10);
    expect(drainCurrent(2, 3)).toBe(drainCurrent(2, 2));
  });
});

describe("particle in a box", () => {
  it("ground state of a 1 nm box is 0,376 eV", () => {
    expect(boxLevel(1, 1)).toBeCloseTo(0.376, 3);
  });

  it("scales as n² and 1/L²", () => {
    expect(boxLevel(3, 1) / boxLevel(1, 1)).toBeCloseTo(9, 10);
    expect(boxLevel(1, 2) / boxLevel(1, 1)).toBeCloseTo(0.25, 10);
  });
});
