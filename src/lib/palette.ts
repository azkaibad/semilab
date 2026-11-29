/**
 * Colours for 3D scenes and diagrams.
 *
 * three.js materials cannot read CSS variables, so the scene palette lives
 * here as plain hex strings. Page chrome (text, borders, buttons) keeps using
 * the theme tokens in `app/globals.css`. Scenes always sit on the dark
 * `SCENE.background`, so these colours are tuned for a dark backdrop.
 *
 * One-off colours that depict a specific material (copper, a spectrum
 * gradient, a photoresist tint) stay next to the drawing that uses them.
 */
export const SCENE = {
  /** Backdrop of every 3D canvas; mirrored by the `--scene` CSS token. */
  background: "#0b1020",
  indigo: "#8296ff",
  cyan: "#5ad1ff",
  green: "#34d399",
  amber: "#f5a524",
  pink: "#f472b6",
  sky: "#7dd3fc",
  /** Bulk substrate in cross-sections. */
  slate: "#475569",
  /** Labels and light details on dark fills. */
  slateLight: "#cbd5e1",
  /** Bright metal: probe tips, glass, metal contacts. */
  silver: "#e2e8f0",
  /** Machined steel parts: chucks, electrodes, holders. */
  steel: "#c9ced9",
  /** Wafers and substrate holders. */
  wafer: "#aab4d4",
  white: "#f8fafc",
} as const;

/**
 * Meaning-bearing colours. Electrons, holes and dopant ions look the same in
 * every chapter, so a learner can carry the colour code from one scene to the next.
 */
export const CARRIER = {
  electron: SCENE.cyan,
  hole: SCENE.amber,
  /** Donor ions (n-type), e.g. phosphorus. */
  donor: SCENE.green,
  /** Acceptor ions (p-type), e.g. boron. */
  acceptor: SCENE.pink,
} as const;
