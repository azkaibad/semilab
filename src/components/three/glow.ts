import * as THREE from "three";

/** Bloom starts above this luminance (see SceneCanvas). */
export const GLOW_THRESHOLD = 1.4;

/**
 * A colour lifted to a fixed brightness (relative luminance `strength`,
 * above GLOW_THRESHOLD) so the scene's Bloom pass makes it glow. Scaling to
 * a luminance rather than by a fixed factor makes amber, cyan and red glow
 * equally, whatever their hue. Polished metal stays below the threshold, so
 * reflections do not flare.
 *
 * Use only on things that really emit or carry energy: free carriers,
 * evaporated atoms, ion and electron beams, lasers, X-rays, plasma. The
 * material must also set toneMapped={false}, otherwise tone mapping clamps
 * the colour back to 1.
 */
export function glow(color: THREE.ColorRepresentation, strength = 2.2) {
  const result = new THREE.Color(color);
  // three.js keeps colours in linear space, where luminance is this weighted sum.
  const luminance = 0.2126 * result.r + 0.7152 * result.g + 0.0722 * result.b;
  return result.multiplyScalar(strength / Math.max(luminance, 0.05));
}
