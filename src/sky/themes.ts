// The pairings with a sky: which scene (src/sky/scenes.ts) and its colours. A pairing's card and its
// guide both draw from this, so they always show the same sky. Pairings not listed have no sky.
import type { SkyScene } from "./scenes";

type Hex = `#${string}`;

/** One sky: its scene and the six colours that scene is painted in. */
export interface SkyTheme {
  scene: SkyScene;
  deep: Hex;
  sky: Hex;
  accents: [Hex, Hex];
  light: Hex;
  mote: Hex;
}

/** Themes by pairing key, `${raceId}-${classId}`. */
export const THEMES: Record<string, SkyTheme> = {
  // Elune's night. Indigo sky, moonwell teal and violet aurora, silver moonlight and the gold of the Holy Light.
  "nightelf-priest": { scene: "aurora", deep: "#05071a", sky: "#1c1850", accents: ["#46d8c8", "#9b7bff"], light: "#dfe6ff", mote: "#ffd877" },
};
