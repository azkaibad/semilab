"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { Viewport } from "./PvdChamber";
import { TextSprite } from "./TextSprite";

/**
 * The outside of a generic Czochralski crystal puller, as used by wafer
 * makers: a water-cooled stainless furnace chamber with a domed lid and
 * viewports, an isolation valve, a tall narrow pull chamber the ingot rises
 * into, and the seed lift-and-rotation head on top; argon enters at the top
 * and leaves through exhaust lines at the bottom. Inside the furnace: graphite
 * insulation and a conical heat shield over the melt. No particular vendor's
 * machine is copied.
 *
 * Coordinates match CzochralskiExplorer (melt surface near y = −0.95 in the
 * explorer's group, ingot rising above it). Cutaway mode removes the front of
 * every shell so the crucible, heater and growing ingot are visible.
 */

const CUT = Math.PI / 3;
const FURNACE_R = 2.05;
const FURNACE_BOTTOM = -2.35;
const FURNACE_TOP = 0.45;
const NECK_R = 0.85;
const NECK_BOTTOM = 1.3;
const NECK_TOP = 4.0;
const MELT = -0.95;

const STEEL = { color: "#c7ccd4", metalness: 0.85, roughness: 0.38 } as const;
const STEEL_DARK = { color: "#737b89", metalness: 0.7, roughness: 0.45 } as const;
const GRAPHITE = { color: "#2b2e35", metalness: 0.2, roughness: 0.85 } as const;
const BLACK = { color: "#22262e", metalness: 0.3, roughness: 0.6 } as const;

const sector = (cutaway: boolean): [number, number] => (cutaway ? [CUT, Math.PI * 2 - CUT * 2] : [0, Math.PI * 2]);

/** Open-ended vertical shell (cylinder or cone), cut open at the front in cutaway mode. */
function Shell({
  top,
  bottom,
  y0,
  y1,
  cutaway,
  material,
}: {
  top: number;
  bottom: number;
  y0: number;
  y1: number;
  cutaway: boolean;
  material: typeof STEEL | typeof GRAPHITE | typeof STEEL_DARK;
}) {
  const [start, length] = sector(cutaway);
  return (
    <mesh position={[0, (y0 + y1) / 2, 0]}>
      <cylinderGeometry args={[top, bottom, y1 - y0, 96, 1, true, start, length]} />
      <meshStandardMaterial {...material} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Flange ring with bolts at height y. */
function Flange({ radius, y, cutaway, bolts = 24 }: { radius: number; y: number; cutaway: boolean; bolts?: number }) {
  const [start, length] = sector(cutaway);
  const shown = Array.from({ length: bolts }, (_, i) => (i / bolts) * Math.PI * 2).filter(
    (a) => !cutaway || Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > CUT,
  );
  return (
    <group position={[0, y, 0]}>
      <mesh>
        <cylinderGeometry args={[radius + 0.16, radius + 0.16, 0.12, 96, 1, false, start, length]} />
        <meshStandardMaterial {...STEEL} side={THREE.DoubleSide} />
      </mesh>
      {shown.map((a) => (
        <mesh key={a} position={[Math.sin(a) * (radius + 0.09), 0.08, Math.cos(a) * (radius + 0.09)]}>
          <cylinderGeometry args={[0.035, 0.035, 0.06, 6]} />
          <meshStandardMaterial {...STEEL} />
        </mesh>
      ))}
    </group>
  );
}

/** Domed lid from the furnace wall up to the neck, as a surface of revolution. */
function Dome({ cutaway }: { cutaway: boolean }) {
  const [start, length] = sector(cutaway);
  const points = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const t = i / 15;
        // Quarter-ellipse from the wall (r = FURNACE_R) to the neck (r = NECK_R).
        const r = NECK_R + (FURNACE_R - NECK_R) * Math.cos((t * Math.PI) / 2);
        const y = FURNACE_TOP + (NECK_BOTTOM - FURNACE_TOP) * Math.sin((t * Math.PI) / 2);
        return new THREE.Vector2(r, y);
      }),
    [],
  );
  return (
    <mesh>
      <latheGeometry args={[points, 96, start, length]} />
      <meshStandardMaterial {...STEEL} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Pipe({ from, to, radius = 0.08 }: { from: [number, number, number]; to: [number, number, number]; radius?: number }) {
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
      <cylinderGeometry args={[radius, radius, length, 16]} />
      <meshStandardMaterial {...STEEL_DARK} />
    </mesh>
  );
}

export function CzChamber({ cutaway, labels }: { cutaway: boolean; labels: boolean }) {
  return (
    <group>
      {/* Furnace chamber: water-cooled wall, base plate, domed lid. */}
      <Shell top={FURNACE_R} bottom={FURNACE_R} y0={FURNACE_BOTTOM} y1={FURNACE_TOP} cutaway={cutaway} material={STEEL} />
      <Flange radius={FURNACE_R} y={FURNACE_TOP - 0.02} cutaway={cutaway} bolts={36} />
      <Flange radius={FURNACE_R} y={FURNACE_BOTTOM} cutaway={cutaway} bolts={36} />
      <Dome cutaway={cutaway} />

      {/* Hot zone: graphite insulation cylinder and the conical heat shield over the melt. */}
      <Shell top={1.75} bottom={1.75} y0={FURNACE_BOTTOM + 0.15} y1={MELT + 0.6} cutaway={cutaway} material={GRAPHITE} />
      <Shell top={1.6} bottom={0.82} y0={MELT + 0.25} y1={MELT + 1.15} cutaway={cutaway} material={STEEL_DARK} />

      {/* Crucible shaft through the base. */}
      <mesh position={[0, FURNACE_BOTTOM - 0.35, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 1.4, 20]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>

      {/* Isolation valve and the pull chamber the ingot rises into. */}
      <Flange radius={NECK_R} y={NECK_BOTTOM} cutaway={cutaway} />
      <mesh position={[0, NECK_BOTTOM + 0.22, 0]}>
        <boxGeometry args={[2.3, 0.32, 0.5]} />
        <meshStandardMaterial {...STEEL_DARK} />
      </mesh>
      <Shell top={NECK_R} bottom={NECK_R} y0={NECK_BOTTOM + 0.38} y1={NECK_TOP} cutaway={cutaway} material={STEEL} />
      <Flange radius={NECK_R} y={NECK_BOTTOM + 0.38} cutaway={cutaway} />
      <Flange radius={NECK_R} y={NECK_TOP} cutaway={cutaway} />

      {/* Seed lift and rotation head with its cable drum and motor. */}
      <group position={[0, NECK_TOP + 0.45, 0]}>
        <mesh>
          <cylinderGeometry args={[1.0, 1.0, 0.7, 48]} />
          <meshStandardMaterial {...STEEL} />
        </mesh>
        <mesh position={[0.65, 0.6, 0]}>
          <boxGeometry args={[0.6, 0.5, 0.5]} />
          <meshStandardMaterial {...BLACK} />
        </mesh>
        <mesh position={[-0.2, 0.55, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.3, 0.3, 0.5, 32]} />
          <meshStandardMaterial {...STEEL_DARK} />
        </mesh>
      </group>

      {/* Viewports to watch the meniscus, angled at the melt. */}
      <Viewport angle={-1.25} y={-0.25} radius={FURNACE_R} scale={0.75} />
      <Viewport angle={1.25} y={-0.25} radius={FURNACE_R} scale={0.75} />
      <Viewport angle={-1.15} y={2.6} radius={NECK_R} scale={0.5} />

      {/* Argon in at the top, exhaust out at the bottom to the pumps. */}
      <Pipe from={[0.95, NECK_TOP + 0.3, -0.3]} to={[1.8, NECK_TOP + 0.3, -0.3]} radius={0.06} />
      <Pipe from={[1.8, NECK_TOP + 0.3, -0.3]} to={[1.8, NECK_TOP - 1.5, -0.3]} radius={0.06} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <Pipe from={[side * 1.2, FURNACE_BOTTOM - 0.05, -0.9]} to={[side * 1.2, FURNACE_BOTTOM - 0.75, -0.9]} radius={0.16} />
          <Pipe from={[side * 1.2, FURNACE_BOTTOM - 0.75, -0.9]} to={[side * 2.6, FURNACE_BOTTOM - 0.75, -0.9]} radius={0.16} />
        </group>
      ))}

      {/* Platform */}
      <mesh position={[0, FURNACE_BOTTOM - 1.08, 0]}>
        <boxGeometry args={[6, 0.14, 4]} />
        <meshStandardMaterial color="#9aa1ad" metalness={0.5} roughness={0.5} />
      </mesh>

      {labels && (
        <>
          <TextSprite text="kepala pemutar dan penarik" position={[0, NECK_TOP + 1.35, 0]} height={0.26} color="#e2e8f0" />
          <TextSprite text="ruang tarik" position={[1.55, 2.6, 0.4]} height={0.26} color="#e2e8f0" />
          <TextSprite text="katup isolasi" position={[1.75, NECK_BOTTOM + 0.25, 0.5]} height={0.24} color="#e2e8f0" />
          <TextSprite text="ruang tungku" position={[2.75, -0.9, 0.6]} height={0.26} color="#e2e8f0" />
          <TextSprite text="jendela intip" position={[-2.65, 0.15, 0.9]} height={0.24} color="#e2e8f0" />
          <TextSprite text="argon masuk" position={[2.35, NECK_TOP - 0.3, -0.3]} height={0.22} color="#e2e8f0" />
          <TextSprite text="ke pompa" position={[3.0, FURNACE_BOTTOM - 0.45, -0.9]} height={0.22} color="#e2e8f0" />
        </>
      )}
    </group>
  );
}
