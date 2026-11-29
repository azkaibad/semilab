"use client";

import { useState } from "react";
import { Chip, ControlRow, Slider, Stat } from "@/components/three/controls";
import { formatNumber } from "@/lib/format";
import { SCENE } from "@/lib/palette";
import { kanayaOkayamaRange } from "@/lib/physics/characterization";

/** Atomic mass (g/mol), atomic number and density (g/cm³) for the Kanaya–Okayama range. */
const MATERIALS = [
  { label: "Silikon", mass: 28.09, z: 14, density: 2.33 },
  { label: "Emas", mass: 196.97, z: 79, density: 19.3 },
];

const SIGNALS = [
  {
    label: "Elektron sekunder",
    depth: 0.06,
    color: SCENE.cyan,
    text: "Elektron berenergi rendah yang terlepas dari atom sampel. Hanya yang berasal dari beberapa nanometer teratas yang bisa keluar, jadi sinyal ini memberi gambar bentuk permukaan yang paling tajam.",
  },
  {
    label: "Elektron terhambur balik",
    depth: 0.45,
    color: SCENE.green,
    text: "Elektron dari berkas yang terpantul oleh inti atom. Atom berat memantulkan lebih banyak, sehingga daerah dengan unsur berat tampak lebih terang. Sinyal ini menunjukkan beda komposisi.",
  },
  {
    label: "Sinar-X",
    depth: 1,
    color: SCENE.amber,
    text: "Tiap unsur memancarkan sinar-X dengan energi yang khas. Dengan mengukur energinya (EDS), unsur-unsur di dalam sampel bisa dikenali. Sinyal ini berasal dari seluruh volume interaksi, sehingga ketajamannya paling rendah.",
  },
];

const TOP = 44;
const MAX_DRAWN = 128;

function teardrop(depth: number) {
  const width = depth * 0.6;
  return (
    `M180,${TOP} C${180 + width * 0.9},${TOP + depth * 0.25} ${180 + width},${TOP + depth * 0.95} 180,${TOP + depth} ` +
    `C${180 - width},${TOP + depth * 0.95} ${180 - width * 0.9},${TOP + depth * 0.25} 180,${TOP} Z`
  );
}

export function SemInteraction() {
  const [material, setMaterial] = useState(0);
  const [voltage, setVoltage] = useState(10);
  const [signal, setSignal] = useState(0);

  const { mass, z, density } = MATERIALS[material];
  const range = kanayaOkayamaRange(mass, z, density, voltage);
  const largest = kanayaOkayamaRange(mass, z, density, 30);
  // Square-root scale keeps the small volumes at low voltage visible.
  const drawn = 10 + Math.sqrt(range / largest) * (MAX_DRAWN - 10);

  return (
    <figure className="my-8 overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
      <svg
        viewBox="0 0 360 190"
        role="img"
        aria-label={`Volume interaksi berkas elektron ${voltage} kilovolt di dalam ${MATERIALS[material].label}, sedalam ${formatNumber(range, 2)} mikrometer`}
        className="w-full bg-bg"
      >
        <rect x="20" y={TOP} width="320" height="140" fill={SCENE.slate} />
        {SIGNALS.map((item, i) => (
          <path
            key={item.label}
            d={teardrop(Math.max(5, drawn * item.depth))}
            fill={item.color}
            opacity={i === signal ? 0.9 : 0.22}
          />
        )).reverse()}
        <line x1="180" x2="180" y1="6" y2={TOP} stroke={SCENE.white} strokeWidth="2.5" />
        <text x="188" y="18" fontSize="9" fill="var(--ink)">
          berkas elektron {voltage} kV
        </text>
        <text x="28" y={TOP + 14} fontSize="9" fill={SCENE.silver}>
          sampel
        </text>
        <line x1="300" x2="300" y1={TOP} y2={TOP + drawn} stroke={SCENE.silver} strokeWidth="1" />
        <text x="306" y={TOP + drawn / 2 + 3} fontSize="9" fill={SCENE.silver}>
          {formatNumber(range, 2)} µm
        </text>
      </svg>
      <div className="space-y-4 p-4 sm:p-5">
        <ControlRow label="Sampel">
          {MATERIALS.map((item, i) => (
            <Chip key={item.label} active={i === material} onClick={() => setMaterial(i)}>
              {item.label}
            </Chip>
          ))}
        </ControlRow>
        <Slider
          label="Tegangan pemercepat"
          value={voltage}
          min={1}
          max={30}
          step={1}
          onChange={setVoltage}
          display={`${voltage} kV`}
        />
        <ControlRow label="Sinyal">
          {SIGNALS.map((item, i) => (
            <Chip key={item.label} active={i === signal} onClick={() => setSignal(i)}>
              {item.label}
            </Chip>
          ))}
        </ControlRow>
        <dl className="grid grid-cols-2 gap-2">
          <Stat label="Kedalaman jangkauan elektron" value={`${formatNumber(range, 2)} µm`} />
          <Stat
            label="Asal sinyal yang dipilih"
            value={
              <span className="text-sm">
                {signal === 0
                  ? "Beberapa nm teratas"
                  : `Sampai sekitar ${formatNumber(range * SIGNALS[signal].depth, 2)} µm`}
              </span>
            }
          />
        </dl>
        <p className="text-sm text-muted">{SIGNALS[signal].text}</p>
      </div>
      <figcaption className="border-t border-line px-4 py-3 text-sm text-muted sm:px-5">
        Kedalaman dihitung dengan rumus Kanaya-Okayama. Ukuran volume pada
        gambar memakai skala akar agar tetap terlihat pada tegangan rendah, dan
        bentuknya skematis.
      </figcaption>
    </figure>
  );
}
