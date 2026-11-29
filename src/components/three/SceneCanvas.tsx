"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Environment, Lightformer, OrbitControls } from "@react-three/drei";
import { Bloom, EffectComposer, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useInView } from "@/lib/useInView";
import { GLOW_THRESHOLD } from "./glow";
import { SceneBoundary, SceneFallback } from "./SceneBoundary";

function CameraDistance({ distance }: { distance: number }) {
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    camera.position.setLength(distance);
    camera.updateProjectionMatrix();
  }, [camera, distance]);
  return null;
}

/**
 * A small photo studio, filmed once into the environment map: a broad
 * softbox overhead, a warm key on the right, a cool rim behind. Metals and
 * glossy materials reflect it, which is what makes them read as metal
 * instead of flat grey. Built from Lightformers, so no HDR file is fetched.
 */
function Studio() {
  return (
    <Environment resolution={256} frames={1} environmentIntensity={0.85}>
      <Lightformer form="rect" intensity={1.3} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 6, 1]} />
      <Lightformer form="rect" intensity={1.5} color="#fff1df" position={[6, 2, 3]} rotation-y={-Math.PI / 2.4} scale={[4, 6, 1]} />
      <Lightformer form="rect" intensity={0.8} color="#9fb2ff" position={[-6, 1, -4]} rotation-y={Math.PI / 3} scale={[3, 8, 1]} />
      <Lightformer form="ring" intensity={0.8} color="#c7d2ff" position={[0, 1, 8]} scale={3} />
      <Lightformer form="rect" intensity={0.35} color="#1a2550" position={[0, -5, 0]} rotation-x={-Math.PI / 2} scale={[20, 20, 1]} />
    </Environment>
  );
}

/** Rounds to a coarse grid so small motions do not re-render the shadow. */
const coarse = (value: number) => Math.round(value * 4) / 4;

/**
 * A soft contact shadow just under whatever the scene contains, so objects
 * sit on something instead of floating in the dark. The scene's bounds are
 * re-measured twice a second; the shadow is re-rendered only when they
 * change, which keeps it nearly free for static models.
 */
function GroundShadow({ target }: { target: React.RefObject<THREE.Group | null> }) {
  const [bounds, setBounds] = useState<{ y: number; x: number; z: number; size: number; height: number } | null>(null);
  const box = useRef(new THREE.Box3());
  const tick = useRef(0);

  useFrame(() => {
    if (!target.current || tick.current++ % 30 !== 0) return;
    box.current.setFromObject(target.current);
    if (box.current.isEmpty()) return;
    const size = box.current.getSize(new THREE.Vector3());
    const centre = box.current.getCenter(new THREE.Vector3());
    const next = {
      y: coarse(box.current.min.y) - 0.02,
      x: coarse(centre.x),
      z: coarse(centre.z),
      size: coarse(Math.max(size.x, size.z) * 1.6 + 1),
      height: coarse(size.y),
    };
    if (!bounds || Object.keys(next).some((k) => next[k as keyof typeof next] !== bounds[k as keyof typeof bounds])) {
      setBounds(next);
    }
  });

  if (!bounds) return null;
  return (
    <ContactShadows
      // A new key re-films the shadow once with the new bounds.
      key={`${bounds.y}:${bounds.size}:${bounds.height}`}
      frames={1}
      position={[bounds.x, bounds.y, bounds.z]}
      scale={bounds.size}
      // Only parts near the floor cast; a tall rod far above it should not smear the ground.
      far={Math.min(Math.max(bounds.height * 0.5, 0.6), 2)}
      blur={2.4}
      opacity={0.5}
      resolution={256}
      color="#000814"
    />
  );
}

/** Phones and tablets: cheaper anti-aliasing and a lower pixel ratio keep the glow affordable. */
// Scenes load only in the browser (dynamic import with ssr: false), so reading
// the media query during the first render cannot cause a hydration mismatch.
function useLowPower() {
  const [low] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);
  return low;
}

type Props = {
  children: ReactNode;
  /** Direction the camera looks from; its length is replaced by `distance`. */
  direction?: [number, number, number];
  distance: number;
  autoRotate?: boolean;
  label: string;
  /** Contact shadow under the model. Off for things that float, such as a single atom. */
  shadow?: boolean;
};

/**
 * Every 3D scene goes through this component. It
 * - lights the scene like a studio (environment reflections, key and rim
 *   light), grounds it with a soft contact shadow, and makes emitters glow;
 * - stops rendering while the canvas is scrolled out of view, so a chapter
 *   with several scenes only spends GPU time on the one being looked at;
 * - shows a readable fallback when WebGL is missing or the scene crashes.
 */
export function SceneCanvas({
  children,
  direction = [1, 0.7, 1.4],
  distance,
  autoRotate = false,
  label,
  shadow = true,
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const model = useRef<THREE.Group>(null);
  const inView = useInView(container);
  const lowPower = useLowPower();
  const fallback = <SceneFallback />;

  return (
    <div
      ref={container}
      className="h-full w-full"
      // A soft pool of light behind the model instead of a flat backdrop. The
      // edges end on the plain scene colour, so side panels next to a canvas meet it without a seam.
      style={{
        background:
          "radial-gradient(110% 90% at 50% 32%, #1c2654 0%, #111836 42%, #0b1020 78%)",
      }}
    >
      <SceneBoundary fallback={fallback}>
        <Canvas
          dpr={lowPower ? [1, 1.5] : [1, 2]}
          frameloop={inView ? "always" : "never"}
          camera={{ position: direction, fov: 40, near: 0.1, far: 200 }}
          gl={{ alpha: true, antialias: true }}
          fallback={fallback}
          role="img"
          aria-label={label}
        >
          <Studio />
          <ambientLight intensity={0.35} />
          <directionalLight position={[4, 7, 5]} intensity={1.4} color="#fff4e8" />
          <directionalLight position={[-5, 3, -6]} intensity={0.45} color="#a9b8ff" />
          <CameraDistance distance={distance} />
          <group ref={model}>{children}</group>
          {shadow && <GroundShadow target={model} />}
          <OrbitControls
            makeDefault
            enablePan={false}
            enableZoom={false}
            enableDamping
            dampingFactor={0.08}
            autoRotate={autoRotate}
            autoRotateSpeed={0.9}
          />
          {/*
            Glow for whatever emits energy: carriers, evaporated atoms, beams,
            lasers, hot heaters. Only colours lifted past GLOW_THRESHOLD with
            glow() and toneMapped={false} bloom; the rest is untouched.
          */}
          <EffectComposer multisampling={lowPower ? 0 : 4}>
            <Bloom mipmapBlur luminanceThreshold={GLOW_THRESHOLD} luminanceSmoothing={0.08} intensity={0.85} radius={0.7} levels={lowPower ? 5 : 7} />
            {/* The composer renders off-screen, where three skips tone mapping; apply the same ACES curve here so colours match the scenes without bloom. */}
            <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
          </EffectComposer>
        </Canvas>
      </SceneBoundary>
    </div>
  );
}
