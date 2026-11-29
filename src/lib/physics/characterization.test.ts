import { describe, expect, it } from "vitest";
import {
  braggSpacing,
  braggTwoTheta,
  cubicSpacing,
  filmReflectance,
  filmTransmittance,
  FOUR_POINT_FACTOR,
  fourPointVoltage,
  hallVoltage,
  kanayaOkayamaRange,
  N_SILICON,
  photonEnergy,
  photonWavelength,
  scherrerSize,
  scherrerWidth,
  sheetResistance,
  TRANSPARENT_TRANSMITTANCE,
} from "./characterization";

function expectWithin(actual: number, expected: number, fraction: number) {
  expect(Math.abs(actual - expected) / Math.abs(expected)).toBeLessThanOrEqual(fraction);
}

describe("four-point probe", () => {
  it("uses the π/ln 2 ≈ 4,532 geometric factor", () => {
    expect(FOUR_POINT_FACTOR).toBeCloseTo(4.532, 3);
  });

  it("R_s = ρ/t: 100 nm of ITO (2 × 10⁻⁴ Ω·cm) is 20 Ω/□", () => {
    expect(sheetResistance(2e-4, 100)).toBeCloseTo(20, 10);
  });

  it("reads back the sheet resistance from V/I", () => {
    const voltage = fourPointVoltage(20, 1);
    expect((FOUR_POINT_FACTOR * voltage) / 1e-3).toBeCloseTo(20, 10);
  });
});

describe("Hall effect", () => {
  it("V_H = IB/(qnt) with the sign of the carrier", () => {
    const electrons = hallVoltage(1, 0.5, 1e15, 500e-6, false);
    const holes = hallVoltage(1, 0.5, 1e15, 500e-6, true);
    expect(holes).toBeCloseTo((1e-3 * 0.5) / (1.602e-19 * 1e21 * 500e-6), 12);
    expect(electrons).toBeCloseTo(-holes, 15);
  });

  it("halves when the carrier density doubles", () => {
    expect(hallVoltage(1, 0.5, 2e15, 500e-6, true) / hallVoltage(1, 0.5, 1e15, 500e-6, true)).toBeCloseTo(0.5, 10);
  });
});

describe("X-ray diffraction with Cu Kα (1,5406 Å)", () => {
  // Powder diffraction reference pattern for silicon, a = 5,431 Å.
  it.each([
    ["111", 3, 28.44],
    ["220", 8, 47.3],
    ["311", 11, 56.12],
    ["400", 16, 69.13],
  ])("Si (%s) appears at 2θ ≈ %d°", (_, sum, twoTheta) => {
    expect(braggTwoTheta(cubicSpacing(5.431, sum))).toBeCloseTo(twoTheta, 1);
  });

  it("Al (111) at 38,47° and Au (111) at 38,18°", () => {
    expect(braggTwoTheta(cubicSpacing(4.0495, 3))).toBeCloseTo(38.47, 1);
    expect(braggTwoTheta(cubicSpacing(4.0782, 3))).toBeCloseTo(38.18, 1);
  });

  it("braggSpacing inverts braggTwoTheta", () => {
    expect(braggSpacing(braggTwoTheta(3.1356))).toBeCloseTo(3.1356, 10);
  });

  it("Scherrer: smaller crystallites give broader peaks, and size is recoverable", () => {
    expect(scherrerWidth(10, 28.44)).toBeGreaterThan(scherrerWidth(50, 28.44));
    expect(scherrerSize(scherrerWidth(20, 47.3), 47.3)).toBeCloseTo(20, 8);
  });
});

describe("SEM interaction volume (Kanaya–Okayama)", () => {
  const silicon = (keV: number) => kanayaOkayamaRange(28.09, 14, 2.33, keV);
  const gold = (keV: number) => kanayaOkayamaRange(196.97, 79, 19.3, keV);

  it("reproduces the material factors used in the SEM widget", () => {
    expect(silicon(1)).toBeCloseTo(0.0318, 3);
    expect(gold(1)).toBeCloseTo(0.00577, 4);
  });

  it("Si at 20 keV: about 4,7 µm", () => {
    expectWithin(silicon(20), 4.7, 0.03);
  });

  it("heavy, dense materials stop the beam sooner", () => {
    expect(gold(20)).toBeLessThan(silicon(20) / 4);
  });
});

describe("optics", () => {
  it("E (eV) ≈ 1240 / λ (nm): silicon's gap corresponds to ~1107 nm", () => {
    expect(photonWavelength(1.12)).toBeCloseTo(1107, 0);
    expect(photonEnergy(photonWavelength(2.5))).toBeCloseTo(2.5, 12);
  });

  it("bare silicon reflects ((n − 1)/(n + 1))² ≈ 35 %", () => {
    const bare = ((N_SILICON - 1) / (N_SILICON + 1)) ** 2;
    expect(filmReflectance(0, 550)).toBeCloseTo(bare, 10);
    expect(bare).toBeCloseTo(0.35, 2);
  });

  it("a half-wave oxide layer is optically absent", () => {
    const halfWave = 550 / (2 * 1.46);
    expect(filmReflectance(halfWave, 550)).toBeCloseTo(filmReflectance(0, 550), 10);
  });

  it("a quarter-wave oxide layer reduces reflection (anti-reflection)", () => {
    expect(filmReflectance(550 / (4 * 1.46), 550)).toBeLessThan(filmReflectance(0, 550));
  });

  it("a film is transparent below its gap and absorbs above it", () => {
    const gap = 2.42; // CdS, edge at ~512 nm
    expect(filmTransmittance(gap, 300, 600)).toBe(TRANSPARENT_TRANSMITTANCE);
    expect(filmTransmittance(gap, 300, 400)).toBeLessThan(0.1);
  });

  it("thicker films absorb more", () => {
    expect(filmTransmittance(1.42, 600, 700)).toBeLessThan(filmTransmittance(1.42, 100, 700));
  });
});
