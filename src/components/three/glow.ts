import * as THREE from "three";

/**
 * A colour pushed above 1 so the scene's Bloom pass (threshold 1, see
 * SceneCanvas) makes it glow. Use only on things that really emit or carry
 * energy: free carriers, evaporated atoms, ion and electron beams, lasers,
 * X-rays, plasma. The material must also set toneMapped={false}, otherwise
 * tone mapping clamps the colour back to 1.
 */
export function glow(color: THREE.ColorRepresentation, strength = 2.2) {
  return new THREE.Color(color).multiplyScalar(strength);
}
