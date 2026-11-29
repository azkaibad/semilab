"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { glow } from "./glow";
import { TextSprite } from "./TextSprite";

/**
 * A generic horizontal LPCVD furnace, the classic tube furnace of university
 * and pilot lines: a heater cabinet with ceramic-fibre insulation and
 * resistive coils around a quartz tube, a stainless load door with gas lines
 * and mass-flow controllers on the left, an exhaust flange with a pressure
 * gauge and the pump line on the right, a quartz boat of standing wafers,
 * all on a base cabinet. No particular vendor's tool is copied.
 *
 * The tube lies along x (|x| < TUBE_HALF, radius TUBE_RADIUS), matching the
 * gas flow in CvdExplorer. Cutaway mode opens the front of the cabinet and
 * insulation so the coils, tube and boat are visible.
 */

export const TUBE_HALF = 2.6;
export const TUBE_RADIUS = 0.9;
export const WAFERS = 9;

const HEATER_HALF = 1.95;
const INSULATION_R = 1.3;
const CABINET = { w: HEATER_HALF * 2 + 0.2, h: 2.9, d: 2.9 };
const FLANGE_X = TUBE_HALF + 0.55;
/** Open sector facing the camera (+z) in cutaway mode; cylinders lie along x here. */
const CUT = Math.PI / 2.6;

const STEEL = { color: "#c7ccd4", metalness: 0.85, roughness: 0.38 } as const;
const STEEL_DARK = { color: "#737b89", metalness: 0.7, roughness: 0.45 } as const;
const PANEL = { color: "#e9ecf1", metalness: 0.15, roughness: 0.55 } as const;
const BLACK = { color: "#22262e", metalness: 0.3, roughness: 0.6 } as const;

/**
 * thetaStart/thetaLength for a cylinder laid along x, with the front sector
 * removed in cutaway mode. three.js puts θ = 0 at +z; turning the cylinder
 * onto x about the z axis leaves z alone, so θ = 0 still faces the camera.
 */
function sector(cutaway: boolean): [number, number] {
  return cutaway ? [CUT, Math.PI * 2 - CUT * 2] : [0, Math.PI * 2];
}

function Pipe({ from, to, radius = 0.05, material = STEEL }: { from: [number, number, number]; to: [number, number, number]; radius?: number; material?: typeof STEEL | typeof STEEL_DARK }) {
  const { position, quaternion, length } = useMemo(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const direction = b.clone().sub(a);
    return {
      position: a.clone().add(b).multiplyScalar(0.5),
      quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize()),
      length: direction.length(),
    };
  }, [from, to]);
  return (
    <mesh position={position} quaternion={quaternion}>
      <cylinderGeometry args={[radius, radius, length, 14]} />
      <meshStandardMaterial {...material} />
    </mesh>
  );
}

/** Quartz boat: two long rails and end plates holding the wafers upright. */
function Boat() {
  const quartz = { color: "#e8f2ff", transparent: true, opacity: 0.55, roughness: 0.08, metalness: 0 } as const;
  return (
    <group position={[0.0, -0.62, 0]}>
      {[-0.32, 0.32].map((z) => (
        <mesh key={z} position={[0, 0, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.035, 0.035, 3.4, 10]} />
          <meshPhysicalMaterial {...quartz} />
        </mesh>
      ))}
      {[-1.7, 1.7].map((x) => (
        <mesh key={x} position={[x, 0.08, 0]}>
          <boxGeometry args={[0.04, 0.2, 0.75]} />
          <meshPhysicalMaterial {...quartz} />
        </mesh>
      ))}
    </group>
  );
}

function Wafers() {
  return (
    <>
      {Array.from({ length: WAFERS }, (_, i) => (
        <mesh key={i} position={[-1.4 + i * 0.35, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.6, 0.6, 0.025, 48]} />
          <meshStandardMaterial color="#5a6585" metalness={0.75} roughness={0.2} />
        </mesh>
      ))}
    </>
  );
}

/** Mass-flow controllers and valves feeding the door, on the left. */
function GasPanel() {
  const x = -FLANGE_X - 0.95;
  return (
    <group>
      {[0.5, 0, -0.5].map((y, i) => (
        <group key={y} position={[x, y + 0.2, -0.2]}>
          <mesh>
            <boxGeometry args={[0.36, 0.3, 0.22]} />
            <meshStandardMaterial {...BLACK} />
          </mesh>
          <mesh position={[0, 0.03, 0.112]}>
            <planeGeometry args={[0.2, 0.08]} />
            <meshBasicMaterial color={glow(i === 0 ? "#38bdf8" : "#4ade80", 1.6)} toneMapped={false} />
          </mesh>
          <Pipe from={[0.18, 0, 0]} to={[0.75, 0, 0]} radius={0.035} />
        </group>
      ))}
      <Pipe from={[x + 0.75, 0.7, -0.2]} to={[x + 0.75, -0.3, -0.2]} radius={0.035} />
      <Pipe from={[x + 0.75, 0.2, -0.2]} to={[-FLANGE_X - 0.12, 0.2, -0.2]} radius={0.045} />
    </group>
  );
}

export function CvdFurnace({ heat, cutaway, labels }: { heat: number; cutaway: boolean; labels: boolean }) {
  const [start, length] = sector(cutaway);
  const coilIntensity = 0.3 + heat * 1.9;

  return (
    <group>
      {/* Quartz process tube, longer than the heater. */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[TUBE_RADIUS, TUBE_RADIUS, FLANGE_X * 2, 64, 1, true]} />
        <meshPhysicalMaterial color="#dbeaff" transparent opacity={0.16} roughness={0.05} metalness={0} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>

      {/* Heater: insulation shell and the glowing resistive coils inside it. */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[INSULATION_R, INSULATION_R, HEATER_HALF * 2, 64, 1, true, start, length]} />
        <meshStandardMaterial color="#f1eee8" roughness={0.95} metalness={0} side={THREE.DoubleSide} />
      </mesh>
      {Array.from({ length: 13 }, (_, i) => (
        <mesh key={i} position={[-1.8 + i * 0.3, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[TUBE_RADIUS + 0.17, 0.045, 10, 64]} />
          <meshStandardMaterial color="#ff8a3c" emissive={glow("#ff5a00", 1)} emissiveIntensity={coilIntensity} toneMapped={false} />
        </mesh>
      ))}

      {/* Cabinet around the heater: back, top, bottom, ends, and a front panel when closed. */}
      <group>
        <mesh position={[0, 0, -CABINET.d / 2]}>
          <boxGeometry args={[CABINET.w, CABINET.h, 0.06]} />
          <meshStandardMaterial {...PANEL} />
        </mesh>
        {[CABINET.h / 2, -CABINET.h / 2].map((y) => (
          <mesh key={y} position={[0, y, cutaway ? -CABINET.d / 4 : 0]}>
            <boxGeometry args={[CABINET.w, 0.06, cutaway ? CABINET.d / 2 : CABINET.d]} />
            <meshStandardMaterial {...PANEL} />
          </mesh>
        ))}
        {[CABINET.w / 2, -CABINET.w / 2].map((x) => (
          <mesh key={x} position={[x, 0, 0]}>
            <boxGeometry args={[0.06, CABINET.h, CABINET.d]} />
            <meshStandardMaterial {...PANEL} />
          </mesh>
        ))}
        {!cutaway && (
          <>
            <mesh position={[0, 0, CABINET.d / 2]}>
              <boxGeometry args={[CABINET.w, CABINET.h, 0.06]} />
              <meshStandardMaterial {...PANEL} />
            </mesh>
            {/* Controller with temperature readout and status lamp. */}
            <mesh position={[1.25, 0.85, CABINET.d / 2 + 0.04]}>
              <boxGeometry args={[0.9, 0.5, 0.05]} />
              <meshStandardMaterial {...BLACK} />
            </mesh>
            <mesh position={[1.25, 0.9, CABINET.d / 2 + 0.07]}>
              <planeGeometry args={[0.6, 0.18]} />
              <meshBasicMaterial color={glow("#f87171", 1.6)} toneMapped={false} />
            </mesh>
            <mesh position={[-1.3, 0.95, CABINET.d / 2 + 0.05]}>
              <sphereGeometry args={[0.06, 16, 16]} />
              <meshBasicMaterial color={glow("#4ade80", 1.8)} toneMapped={false} />
            </mesh>
            {/* Vent louvres */}
            {Array.from({ length: 6 }, (_, i) => (
              <mesh key={i} position={[-0.6 + i * 0.24, -0.95, CABINET.d / 2 + 0.035]}>
                <boxGeometry args={[0.12, 0.5, 0.02]} />
                <meshStandardMaterial {...STEEL_DARK} />
              </mesh>
            ))}
          </>
        )}
      </group>

      <Boat />
      <Wafers />

      {/* Load door (left) and exhaust flange (right) on the tube ends. */}
      {[-FLANGE_X, FLANGE_X].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[TUBE_RADIUS + 0.22, TUBE_RADIUS + 0.22, 0.16, 64]} />
            <meshStandardMaterial {...STEEL} />
          </mesh>
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.sign(x) * 0.09, Math.cos(a) * (TUBE_RADIUS + 0.13), Math.sin(a) * (TUBE_RADIUS + 0.13)]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.035, 0.035, 0.05, 6]} />
                <meshStandardMaterial {...STEEL} />
              </mesh>
            );
          })}
        </group>
      ))}
      {/* Door handle */}
      <Pipe from={[-FLANGE_X - 0.1, -0.35, 0.55]} to={[-FLANGE_X - 0.35, -0.35, 0.55]} radius={0.03} />
      <Pipe from={[-FLANGE_X - 0.35, -0.35, 0.55]} to={[-FLANGE_X - 0.35, 0.15, 0.55]} radius={0.03} />
      <Pipe from={[-FLANGE_X - 0.1, 0.15, 0.55]} to={[-FLANGE_X - 0.35, 0.15, 0.55]} radius={0.03} />

      <GasPanel />

      {/* Exhaust: elbow down to the pump, and a capacitance gauge on top. */}
      <Pipe from={[FLANGE_X + 0.08, 0, 0]} to={[FLANGE_X + 0.75, 0, 0]} radius={0.32} />
      <mesh position={[FLANGE_X + 0.75, 0, 0]}>
        <sphereGeometry args={[0.32, 24, 16]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      <Pipe from={[FLANGE_X + 0.75, 0, 0]} to={[FLANGE_X + 0.75, -2.3, 0]} radius={0.32} />
      <Pipe from={[FLANGE_X + 0.4, 0.3, 0]} to={[FLANGE_X + 0.4, 0.75, 0]} radius={0.06} />
      <mesh position={[FLANGE_X + 0.4, 0.95, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.36, 24]} />
        <meshStandardMaterial {...STEEL_DARK} />
      </mesh>

      {/* Base cabinet the furnace stands on. */}
      <mesh position={[-0.2, -CABINET.h / 2 - 0.65, 0]}>
        <boxGeometry args={[7.4, 1.2, CABINET.d + 0.2]} />
        <meshStandardMaterial color="#cfd4dc" metalness={0.2} roughness={0.6} />
      </mesh>

      {labels && (
        <>
          <TextSprite text="pemanas tungku" position={[0, CABINET.h / 2 + 0.35, 0]} height={0.26} color="#e2e8f0" />
          <TextSprite text="pintu muat" position={[-FLANGE_X, 1.45, 0.6]} height={0.24} color="#e2e8f0" />
          <TextSprite text="pengatur aliran gas" position={[-FLANGE_X - 0.95, 1.05, 0]} height={0.22} color="#e2e8f0" />
          <TextSprite text="pengukur tekanan" position={[FLANGE_X + 0.4, 1.45, 0]} height={0.22} color="#e2e8f0" />
          <TextSprite text="ke pompa" position={[FLANGE_X + 1.35, -1.2, 0]} height={0.24} color="#e2e8f0" />
        </>
      )}
    </group>
  );
}
