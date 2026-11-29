"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { SCENE } from "@/lib/palette";
import { useInView } from "@/lib/useInView";
import { SceneBoundary, SceneFallback } from "./SceneBoundary";

function CameraDistance({ distance }: { distance: number }) {
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    camera.position.setLength(distance);
    camera.updateProjectionMatrix();
  }, [camera, distance]);
  return null;
}

type Props = {
  children: ReactNode;
  /** Direction the camera looks from; its length is replaced by `distance`. */
  direction?: [number, number, number];
  distance: number;
  autoRotate?: boolean;
  label: string;
};

/**
 * Every 3D scene goes through this component. It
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
}: Props) {
  const container = useRef<HTMLDivElement>(null);
  const inView = useInView(container);
  const fallback = <SceneFallback />;

  return (
    <div ref={container} className="h-full w-full">
      <SceneBoundary fallback={fallback}>
        <Canvas
          dpr={[1, 2]}
          frameloop={inView ? "always" : "never"}
          camera={{ position: direction, fov: 40, near: 0.1, far: 200 }}
          fallback={fallback}
          role="img"
          aria-label={label}
        >
          <color attach="background" args={[SCENE.background]} />
          <ambientLight intensity={0.8} />
          <directionalLight position={[5, 8, 6]} intensity={1.8} />
          <directionalLight position={[-6, -3, -4]} intensity={0.5} />
          <CameraDistance distance={distance} />
          {children}
          <OrbitControls
            makeDefault
            enablePan={false}
            enableZoom={false}
            autoRotate={autoRotate}
            autoRotateSpeed={0.9}
          />
        </Canvas>
      </SceneBoundary>
    </div>
  );
}
