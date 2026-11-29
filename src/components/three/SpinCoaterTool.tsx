"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { glow } from "./glow";
import { TextSprite } from "./TextSprite";

/**
 * The body of a generic spin coater: a bench cabinet with a control panel,
 * a catch cup (bowl) that collects the liquid flung off the wafer, a hinged
 * clear lid, a dispense nozzle on its arm, and an exhaust/drain line at the
 * back. No particular vendor's tool is copied.
 *
 * The wafer and chuck spin in SpinCoater (wafer top near y = 0 in the
 * coater's group, radius 1.5). Cutaway mode opens the lid and removes the
 * front of the bowl.
 */

const BOWL_RIM = 2.1;
const DECK = -0.35;
const CUT = Math.PI / 2.8;

const STEEL = { color: "#c7ccd4", metalness: 0.85, roughness: 0.38 } as const;
const PANEL = { color: "#e6e9ee", metalness: 0.15, roughness: 0.55 } as const;
const BLACK = { color: "#22262e", metalness: 0.3, roughness: 0.6 } as const;

const sector = (cutaway: boolean): [number, number] => (cutaway ? [CUT, Math.PI * 2 - CUT * 2] : [0, Math.PI * 2]);

function Bowl({ cutaway }: { cutaway: boolean }) {
  const [start, length] = sector(cutaway);
  const points = useMemo(
    () =>
      [
        [0.7, -0.62],
        [1.7, -0.55],
        [2.0, -0.35],
        [BOWL_RIM, 0.0],
        [BOWL_RIM, 0.32],
        [1.9, 0.42],
        [1.75, 0.38],
      ].map(([r, y]) => new THREE.Vector2(r, y)),
    [],
  );
  return (
    <mesh>
      <latheGeometry args={[points, 96, start, length]} />
      <meshStandardMaterial color="#9aa2b0" metalness={0.6} roughness={0.35} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Clear lid hinged at the back; opened in cutaway mode. */
function Lid({ open }: { open: boolean }) {
  return (
    <group position={[0, 0.46, -BOWL_RIM - 0.1]} rotation={[open ? -1.15 : 0, 0, 0]}>
      <mesh position={[0, 0, BOWL_RIM + 0.1]}>
        <cylinderGeometry args={[BOWL_RIM + 0.12, BOWL_RIM + 0.12, 0.05, 72]} />
        <meshPhysicalMaterial color="#dfe9ff" transparent opacity={0.22} roughness={0.05} metalness={0} depthWrite={false} />
      </mesh>
      {/* hinge */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.06, 0.06, 0.9, 16]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      {/* handle at the front edge */}
      <mesh position={[0, 0.07, BOWL_RIM * 2 + 0.15]}>
        <boxGeometry args={[0.6, 0.08, 0.12]} />
        <meshStandardMaterial {...BLACK} />
      </mesh>
    </group>
  );
}

/** Straight tube between two points. */
function Rod({ from, to, radius }: { from: [number, number, number]; to: [number, number, number]; radius: number }) {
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
      <meshStandardMaterial {...STEEL} />
    </mesh>
  );
}

/** Dispense nozzle on a swing arm, parked over the wafer centre. */
function Nozzle() {
  return (
    <group>
      <mesh position={[2.45, 0.4, -1.6]}>
        <cylinderGeometry args={[0.1, 0.12, 1.5, 20]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      <Rod from={[2.45, 1.15, -1.6]} to={[0, 1.15, 0]} radius={0.05} />
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.06, 0.025, 0.45, 16]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
    </group>
  );
}

export function SpinCoaterBody({ cutaway, labels }: { cutaway: boolean; labels: boolean }) {
  return (
    <group>
      <Bowl cutaway={cutaway} />
      {/* Bowl collar sitting on the deck, and the motor housing under the chuck. */}
      <mesh position={[0, -0.6, 0]}>
        <cylinderGeometry args={[0.55, 0.55, 0.5, 32]} />
        <meshStandardMaterial {...BLACK} />
      </mesh>

      {/* Cabinet with the deck the bowl sits in. */}
      <mesh position={[0, DECK - 0.95, 0]}>
        <boxGeometry args={[5.2, 1.9, 4.8]} />
        <meshStandardMaterial {...PANEL} />
      </mesh>
      {/* Control panel: display, keypad, start button. */}
      <group position={[0, DECK - 0.75, 2.41]}>
        <mesh>
          <boxGeometry args={[3.2, 0.9, 0.04]} />
          <meshStandardMaterial {...BLACK} />
        </mesh>
        <mesh position={[-0.75, 0.1, 0.025]}>
          <planeGeometry args={[1.2, 0.42]} />
          <meshBasicMaterial color={glow("#38bdf8", 1.6)} toneMapped={false} />
        </mesh>
        {Array.from({ length: 6 }, (_, i) => (
          <mesh key={i} position={[0.35 + (i % 3) * 0.28, 0.17 - Math.floor(i / 3) * 0.26, 0.04]}>
            <boxGeometry args={[0.2, 0.18, 0.05]} />
            <meshStandardMaterial color="#4b5263" metalness={0.2} roughness={0.5} />
          </mesh>
        ))}
        <mesh position={[1.3, 0.0, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.14, 0.14, 0.06, 24]} />
          <meshBasicMaterial color={glow("#4ade80", 1.6)} toneMapped={false} />
        </mesh>
      </group>

      <Lid open={cutaway} />
      {cutaway && <Nozzle />}

      {/* Exhaust and drain at the back. */}
      <mesh position={[1.6, DECK - 0.4, -2.75]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.22, 0.22, 0.6, 24]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>

      {labels && (
        <>
          <TextSprite text="tutup bening" position={[0, 1.05, 0.4]} height={0.26} color="#e2e8f0" />
          <TextSprite text="mangkuk penampung" position={[2.8, 0.35, 1.2]} height={0.24} color="#e2e8f0" />
          <TextSprite text="panel kendali" position={[0, DECK - 1.55, 2.7]} height={0.24} color="#e2e8f0" />
          <TextSprite text="saluran buang" position={[2.4, DECK - 0.05, -2.9]} height={0.22} color="#e2e8f0" />
        </>
      )}
    </group>
  );
}
