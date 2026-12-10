// The site's sky: which scene (src/sky/scenes.ts) and its colours. Every page draws it behind its
// content: the home page, the sources and every guide.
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

/**
 * Elune's night, first made for the Night Elf Priest. Indigo sky, moonwell teal and violet aurora,
 * silver moonlight and the gold of the Holy Light.
 */
export const SITE_SKY: SkyTheme = {
  scene: "aurora",
  deep: "#05071a",
  sky: "#1c1850",
  accents: ["#46d8c8", "#9b7bff"],
  light: "#dfe6ff",
  mote: "#ffd877",
};
