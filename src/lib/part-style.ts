/**
 * Each part of the course has a colour: the interference colour that a
 * layer of silicon dioxide of a given thickness shows on a silicon wafer
 * (the standard oxide colour chart used in cleanrooms). The hex values live
 * in globals.css as --part-a … --part-e; this records where they come from,
 * for the legend on the home page.
 */
export const PART_OXIDE: Record<string, { nm: number; colour: string }> = {
  A: { nm: 120, colour: "biru tua" },
  B: { nm: 210, colour: "kuning keemasan" },
  C: { nm: 280, colour: "ungu kemerahan" },
  D: { nm: 360, colour: "hijau" },
  E: { nm: 150, colour: "biru muda" },
};
