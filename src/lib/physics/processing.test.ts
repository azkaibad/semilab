import { describe, expect, it } from "vitest";
import { K_B_JOULE } from "./constants";
import {
  cleanroomLimit,
  cvdGrowthRate,
  cvdReactionRate,
  CVD_TRANSPORT_LIMIT,
  dealGroveConstants,
  depthOfFocus,
  dipCoatThickness,
  DOPANTS,
  gasDensity,
  implantProfile,
  meanFreePath,
  monolayerTime,
  oxideThickness,
  rayleighResolution,
  spinCoatThickness,
} from "./processing";

function expectWithin(actual: number, expected: number, fraction: number) {
  expect(Math.abs(actual - expected) / Math.abs(expected)).toBeLessThanOrEqual(fraction);
}

describe("Deal–Grove oxidation of (100) silicon", () => {
  it("solves x² + A·x = B·t", () => {
    for (const wet of [false, true]) {
      const { parabolic, a } = dealGroveConstants(wet, 1050);
      const x = oxideThickness(wet, 1050, 2).thickness;
      expect(x * x + a * x).toBeCloseTo(parabolic * 2, 10);
    }
  });

  it("is linear, x ≈ (B/A)·t, for short times", () => {
    const { linear } = dealGroveConstants(false, 1000);
    const t = 1e-4;
    expectWithin(oxideThickness(false, 1000, t).thickness, linear * t, 1e-3);
  });

  it("is parabolic, x ≈ √(B·t), for long times", () => {
    const { parabolic } = dealGroveConstants(true, 1100);
    const t = 1e4;
    expectWithin(oxideThickness(true, 1100, t).thickness, Math.sqrt(parabolic * t), 0.01);
  });

  it("wet oxidation is much faster than dry", () => {
    expect(oxideThickness(true, 1000, 1).thickness).toBeGreaterThan(
      5 * oxideThickness(false, 1000, 1).thickness,
    );
  });

  // Textbook constant sets (Jaeger, Plummer) give 0,3–0,4 µm here.
  it("wet, 1000 °C, 1 h gives a few tenths of a micrometre", () => {
    const x = oxideThickness(true, 1000, 1).thickness;
    expect(x).toBeGreaterThan(0.25);
    expect(x).toBeLessThan(0.45);
  });

  it("grows faster at higher temperature", () => {
    expect(oxideThickness(false, 1100, 1).thickness).toBeGreaterThan(
      oxideThickness(false, 1000, 1).thickness,
    );
  });
});

describe("ion implantation", () => {
  const [boron, phosphorus, arsenic] = DOPANTS;

  it("lighter ions go deeper at the same energy", () => {
    expect(boron.range).toBeGreaterThan(phosphorus.range);
    expect(phosphorus.range).toBeGreaterThan(arsenic.range);
  });

  it("the Gaussian profile integrates back to the dose", () => {
    const profile = implantProfile(phosphorus, 100, 1e14, 1e15);
    const step = 1e-4; // µm
    let total = 0;
    for (let depth = 0; depth < 2; depth += step) total += profile.at(depth) * step * 1e-4;
    expectWithin(total, 1e14, 0.01);
  });

  it("the junction lies where the profile meets the background doping", () => {
    const profile = implantProfile(boron, 50, 1e15, 1e15);
    expectWithin(profile.at(profile.junction), 1e15, 1e-6);
  });

  it("annealing broadens and lowers the peak while keeping the dose", () => {
    const sharp = implantProfile(arsenic, 80, 1e15, 1e15);
    const annealed = implantProfile(arsenic, 80, 1e15, 1e15, 0.05);
    expect(annealed.sigma).toBeGreaterThan(sharp.sigma);
    expect(annealed.peak).toBeLessThan(sharp.peak);
    expectWithin(annealed.peak * annealed.sigma, sharp.peak * sharp.sigma, 1e-12);
  });
});

describe("CVD growth rate", () => {
  it("is reaction-limited and Arrhenius at low temperature", () => {
    expectWithin(cvdGrowthRate(450), cvdReactionRate(450), 0.01);
  });

  it("approaches the transport limit at high temperature", () => {
    expectWithin(cvdGrowthRate(1000), CVD_TRANSPORT_LIMIT, 0.05);
  });

  it("never exceeds either limit", () => {
    for (let c = 400; c <= 1000; c += 25) {
      expect(cvdGrowthRate(c)).toBeLessThan(Math.min(cvdReactionRate(c), CVD_TRANSPORT_LIMIT));
    }
  });
});

describe("solution coating", () => {
  it("spin coating: four times the speed halves the thickness", () => {
    expect(spinCoatThickness(63000, 4000) / spinCoatThickness(63000, 1000)).toBeCloseTo(0.5, 10);
  });

  it("dip coating: eight times the withdrawal speed quadruples the thickness", () => {
    expect(dipCoatThickness(80) / dipCoatThickness(10)).toBeCloseTo(4, 10);
  });
});

describe("lithography (Rayleigh)", () => {
  it("ArF immersion, NA 1,35, k₁ 0,25 resolves ~36 nm", () => {
    expect(rayleighResolution(0.25, 193, 1.35)).toBeCloseTo(35.7, 1);
  });

  it("depth of focus shrinks with NA²", () => {
    expect(depthOfFocus(193, 1.0) / depthOfFocus(193, 0.5)).toBeCloseTo(0.25, 10);
  });
});

describe("vacuum", () => {
  it("mean free path matches kinetic theory λ = kT/(√2·π·d²·p) for air (d ≈ 3,7 Å)", () => {
    const d = 3.7e-10;
    const pascal = 100; // 1 mbar
    const kinetic = (K_B_JOULE * 300) / (Math.SQRT2 * Math.PI * d * d * pascal); // m
    expectWithin(meanFreePath(1) / 100, kinetic, 0.05);
  });

  it("is about 66 m at 10⁻⁶ mbar, larger than any chamber", () => {
    expectWithin(meanFreePath(1e-6) / 100, 66, 1e-9);
  });

  it("gas density at 1 atm and 300 K is about 2,45 × 10¹⁹ cm⁻³", () => {
    expectWithin(gasDensity(1013.25), 2.45e19, 0.01);
  });

  it("monolayer time matches the impingement flux p/√(2πmkT) on 10¹⁵ sites/cm²", () => {
    const pascal = 1e-4;
    const mass = 28.97 * 1.6605e-27;
    const flux = pascal / Math.sqrt(2 * Math.PI * mass * K_B_JOULE * 300) / 1e4; // cm⁻² s⁻¹
    expectWithin(monolayerTime(pascal / 100), 1e15 / flux, 0.1);
  });
});

describe("cleanroom classes (ISO 14644-1, Table 1)", () => {
  it.each([
    [5, 3520],
    [6, 35200],
    [7, 352000],
    [8, 3520000],
  ])("ISO %d allows %d particles ≥ 0,5 µm per m³", (isoClass, expected) => {
    expectWithin(cleanroomLimit(isoClass), expected, 0.005);
  });

  it("ISO 1 allows 10 particles ≥ 0,1 µm per m³", () => {
    expect(cleanroomLimit(1, 0.1)).toBeCloseTo(10, 10);
  });
});
