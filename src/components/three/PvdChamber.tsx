"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { glow } from "./glow";
import { TextSprite } from "./TextSprite";

/**
 * The outside of a generic R&D / pilot-line PVD system, the kind found in
 * university cleanrooms and fab development labs: a vertical stainless-steel
 * bell with bolted flanges, a viewport, a turbo pump behind a gate valve, a
 * vacuum gauge, a substrate-rotation motor on the lid, all on a frame.
 * No particular vendor's tool is copied.
 *
 * Coordinates match PvdExplorer: sources sit near y = −1.5, the substrate
 * near y = +1.5, and the deposition volume spans |x| < 1.6, |z| < 1.2.
 *
 * In cutaway mode the front third of the bell, lid and base is removed so
 * the process inside stays visible.
 */

export const CHAMBER_RADIUS = 1.95;
const WALL = 0.06;
const BOTTOM = -1.72;
const TOP = 1.72;
const HEIGHT = TOP - BOTTOM;
const FLANGE_R = CHAMBER_RADIUS + 0.2;
/** Open sector facing the camera (+z) in cutaway mode. */
const CUT = Math.PI / 3;

const STEEL = { color: "#c7ccd4", metalness: 0.88, roughness: 0.38 } as const;
const STEEL_DARK = { color: "#737b89", metalness: 0.75, roughness: 0.45 } as const;
const BLACK = { color: "#22262e", metalness: 0.3, roughness: 0.6 } as const;

/** thetaStart/thetaLength for a full or cut-open cylinder (three.js measures θ from +z). */
function sector(cutaway: boolean): [number, number] {
  return cutaway ? [CUT, Math.PI * 2 - CUT * 2] : [0, Math.PI * 2];
}

/** Ring of bolt heads on a flange, leaving out the ones in the cut-open sector. */
function BoltRing({ radius, y, count, cutaway }: { radius: number; y: number; count: number; cutaway: boolean }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const angles = useMemo(() => {
    const all = Array.from({ length: count }, (_, i) => (i / count) * Math.PI * 2);
    // An angle is inside the cut when it lies within CUT of +z.
    return cutaway ? all.filter((a) => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > CUT) : all;
  }, [count, cutaway]);

  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    angles.forEach((angle, i) => {
      matrix.setPosition(Math.sin(angle) * radius, y, Math.cos(angle) * radius);
      mesh.current?.setMatrixAt(i, matrix);
    });
    if (mesh.current) {
      mesh.current.count = angles.length;
      mesh.current.instanceMatrix.needsUpdate = true;
      mesh.current.computeBoundingBox();
    }
  }, [angles, radius, y]);

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
      <cylinderGeometry args={[0.045, 0.045, 0.07, 6]} />
      <meshStandardMaterial {...STEEL} />
    </instancedMesh>
  );
}

/** A circular viewport on a vertical cylinder wall at angle θ: flange, glass, bolts. Shared with other chambers. */
export function Viewport({ angle, y, radius = CHAMBER_RADIUS, scale = 1 }: { angle: number; y: number; radius?: number; scale?: number }) {
  return (
    <group position={[Math.sin(angle) * radius, y, Math.cos(angle) * radius]} rotation={[0, angle, 0]} scale={scale}>
      <mesh position={[0, 0, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.3, 0.3, 0.2, 32]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      <mesh position={[0, 0, 0.23]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.42, 0.42, 0.07, 40]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      {/* Glass: dark and glossy, with a faint glow when the process inside is running. */}
      <mesh position={[0, 0, 0.27]}>
        <circleGeometry args={[0.27, 40]} />
        <meshPhysicalMaterial color="#1b2442" metalness={0} roughness={0.05} clearcoat={1} emissive="#ff9a3c" emissiveIntensity={0.08} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.28]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.04, 6]} />
            <meshStandardMaterial {...STEEL} />
          </mesh>
        );
      })}
    </group>
  );
}

/** Side port with gate valve and a turbomolecular pump, on the +x side. */
function PumpStack() {
  const y = -0.55;
  return (
    <group position={[CHAMBER_RADIUS, y, 0]}>
      {/* port tube and flange */}
      <mesh position={[0.3, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.42, 0.42, 0.6, 40]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      <mesh position={[0.62, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.6, 0.6, 0.08, 40]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      {/* gate valve body and its pneumatic actuator */}
      <mesh position={[0.84, 0.15, 0]}>
        <boxGeometry args={[0.36, 1.5, 1.2]} />
        <meshStandardMaterial {...STEEL_DARK} />
      </mesh>
      <mesh position={[0.84, 1.15, 0]}>
        <cylinderGeometry args={[0.16, 0.16, 0.55, 24]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      {/* turbo pump: flange, ribbed body, motor housing */}
      <mesh position={[1.06, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.6, 0.6, 0.08, 40]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      <mesh position={[1.45, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.5, 0.5, 0.7, 40]} />
        <meshStandardMaterial color="#d9dde3" metalness={0.6} roughness={0.35} />
      </mesh>
      {[1.22, 1.38, 1.54, 1.7].map((x) => (
        <mesh key={x} position={[x, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.5, 0.018, 8, 48]} />
          <meshStandardMaterial {...STEEL_DARK} />
        </mesh>
      ))}
      <mesh position={[1.95, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.38, 0.45, 0.3, 32]} />
        <meshStandardMaterial {...BLACK} />
      </mesh>
      {/* foreline hose down to the roughing pump */}
      <mesh position={[2.15, -0.5, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 1.0, 16]} />
        <meshStandardMaterial {...STEEL_DARK} />
      </mesh>
    </group>
  );
}

/** Ionisation/Pirani gauge on a short port on the lid, with a lit display. */
function Gauge() {
  return (
    <group position={[-1.1, TOP + 0.14, -0.9]}>
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.4, 16]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      <mesh position={[0, 0.55, 0]}>
        <boxGeometry args={[0.42, 0.32, 0.26]} />
        <meshStandardMaterial {...BLACK} />
      </mesh>
      <mesh position={[0, 0.57, 0.131]}>
        <planeGeometry args={[0.3, 0.12]} />
        <meshBasicMaterial color={glow("#4ade80", 1.7)} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Motor that spins the substrate holder, with its feedthrough. */
function RotationMotor() {
  return (
    <group position={[0, TOP + 0.14, 0]}>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.16, 0.2, 0.24, 24]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.22, 0.22, 0.36, 24]} />
        <meshStandardMaterial {...BLACK} />
      </mesh>
    </group>
  );
}

/** Frame the system stands on. */
function Frame() {
  const top = BOTTOM - 0.3;
  return (
    <group>
      <mesh position={[0.9, top, 0]}>
        <boxGeometry args={[6.2, 0.12, 3.2]} />
        <meshStandardMaterial color="#9aa1ad" metalness={0.5} roughness={0.5} />
      </mesh>
      {[-2.05, 3.85].flatMap((x) =>
        [-1.45, 1.45].map((z) => (
          <mesh key={`${x}${z}`} position={[x, top - 0.45, z]}>
            <boxGeometry args={[0.12, 0.8, 0.12]} />
            <meshStandardMaterial color="#9aa1ad" metalness={0.5} roughness={0.5} />
          </mesh>
        )),
      )}
      {/* support ring between base plate and frame */}
      <mesh position={[0, BOTTOM - 0.15, 0]}>
        <cylinderGeometry args={[1.2, 1.3, 0.2, 40]} />
        <meshStandardMaterial {...STEEL_DARK} />
      </mesh>
    </group>
  );
}

export function PvdChamber({ cutaway, labels }: { cutaway: boolean; labels: boolean }) {
  const [start, length] = sector(cutaway);
  const cutFace = useMemo(
    () =>
      [-CUT, CUT].map((angle) => ({
        angle,
        x: Math.sin(angle) * (CHAMBER_RADIUS - WALL / 2),
        z: Math.cos(angle) * (CHAMBER_RADIUS - WALL / 2),
      })),
    [],
  );

  return (
    <group>
      {/* Bell wall: polished outside, duller inside. */}
      <mesh>
        <cylinderGeometry args={[CHAMBER_RADIUS, CHAMBER_RADIUS, HEIGHT, 96, 1, true, start, length]} />
        <meshStandardMaterial {...STEEL} side={THREE.FrontSide} />
      </mesh>
      <mesh>
        <cylinderGeometry args={[CHAMBER_RADIUS - WALL, CHAMBER_RADIUS - WALL, HEIGHT, 96, 1, true, start, length]} />
        <meshStandardMaterial {...STEEL_DARK} side={THREE.BackSide} />
      </mesh>
      {cutaway &&
        cutFace.map(({ angle, x, z }) => (
          <mesh key={angle} position={[x, 0, z]} rotation={[0, angle, 0]}>
            <boxGeometry args={[0.012, HEIGHT, WALL]} />
            <meshStandardMaterial color="#e6e9ee" metalness={0.6} roughness={0.25} />
          </mesh>
        ))}

      {/* Lid and base plate with their flanges and bolts. */}
      {[TOP + 0.07, BOTTOM - 0.06].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[FLANGE_R, FLANGE_R, y > 0 ? 0.14 : 0.12, 96, 1, false, start, length]} />
          <meshStandardMaterial {...STEEL} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <BoltRing radius={FLANGE_R - 0.09} y={TOP + 0.17} count={32} cutaway={cutaway} />
      <BoltRing radius={FLANGE_R - 0.09} y={BOTTOM - 0.01} count={32} cutaway={cutaway} />

      {/* Substrate holder (platen) with a wafer facing down. */}
      <mesh position={[0, TOP - 0.18, 0]}>
        <cylinderGeometry args={[1.3, 1.3, 0.08, 64]} />
        <meshStandardMaterial {...STEEL_DARK} />
      </mesh>
      <mesh position={[0, TOP - 0.24, 0]}>
        <cylinderGeometry args={[0.95, 0.95, 0.03, 64]} />
        <meshStandardMaterial color="#3d4458" metalness={0.75} roughness={0.18} />
      </mesh>
      <mesh position={[0, TOP - 0.06, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.2, 12]} />
        <meshStandardMaterial {...STEEL} />
      </mesh>

      {/* Shutter, swung open, on its rotary arm. */}
      <group position={[-1.2, 0, -0.7]}>
        <mesh position={[0, -0.6, 0]}>
          <cylinderGeometry args={[0.04, 0.04, 2.2, 12]} />
          <meshStandardMaterial {...STEEL} />
        </mesh>
        <mesh position={[0.35, 0.48, 0.15]} rotation={[0, -0.5, 0]}>
          <cylinderGeometry args={[0.55, 0.55, 0.025, 40]} />
          <meshStandardMaterial {...STEEL} />
        </mesh>
      </group>

      <Viewport angle={-1.35} y={0.25} />
      <Viewport angle={-2.6} y={0.6} />
      <PumpStack />
      <Gauge />
      <RotationMotor />
      <Frame />

      {labels && (
        <>
          <TextSprite text="pompa turbo" position={[CHAMBER_RADIUS + 1.5, -1.25, 0.2]} height={0.24} color="#e2e8f0" />
          <TextSprite text="gate valve" position={[CHAMBER_RADIUS + 0.85, 1.25, 0.6]} height={0.22} color="#e2e8f0" />
          <TextSprite text="jendela intip" position={[-2.45, 0.85, 0.5]} height={0.22} color="#e2e8f0" />
          <TextSprite text="pengukur tekanan" position={[-1.15, TOP + 1.05, -0.9]} height={0.22} color="#e2e8f0" />
          <TextSprite text="motor pemutar substrat" position={[0.6, TOP + 0.95, 0]} height={0.22} color="#e2e8f0" />
        </>
      )}
    </group>
  );
}
