// Every race and class pairing's sky: which scene (src/sky/scenes.ts) and its colours. A pairing's
// card and its guide both draw from this, so they always show the same sky. Neighbouring pairings use
// different scenes or very different colours, so the home page grid never repeats itself.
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
  // Snow blowing across Dun Morogh: ice white and frost blue.
  "dwarf-hunter": { scene: "wind", deep: "#050a12", sky: "#1d3550", accents: ["#cfe9ff", "#6fa8d6"], light: "#ffffff", mote: "#aad372" },
  // The Light through the forge smoke of Ironforge: gold and ember.
  "dwarf-paladin": { scene: "rays", deep: "#0d0703", sky: "#3a2410", accents: ["#ffc75a", "#ff8a3a"], light: "#fff3d0", mote: "#f48cba" },
  // Holy light rippling like sun through meltwater: warm gold and pale blue.
  "dwarf-priest": { scene: "caustics", deep: "#0b0906", sky: "#2f2a1e", accents: ["#ffe7a8", "#9fd6ff"], light: "#fffaf0", mote: "#ffffff" },
  // Coal smoke and copper: a rogue in the deep halls.
  "dwarf-rogue": { scene: "ink", deep: "#070605", sky: "#2a2420", accents: ["#d9884a", "#7a6a5c"], light: "#f0e0d0", mote: "#fff468" },
  // A mountain storm: blue lightning, warm light from the earth below.
  "dwarf-shaman": { scene: "storm", deep: "#04070d", sky: "#26324a", accents: ["#8fd8ff", "#ffb45a"], light: "#e6f2ff", mote: "#0070dd" },
  // The Great Forge: orange fire in black iron.
  "dwarf-warrior": { scene: "magma", deep: "#080404", sky: "#251512", accents: ["#ff7a1a", "#b3200e"], light: "#ffe08a", mote: "#c69b6d" },
  // Arcane engineering: magenta and cyan interference.
  "gnome-mage": { scene: "rings", deep: "#07041a", sky: "#241452", accents: ["#ff5fd2", "#3fe6ff"], light: "#f6e8ff", mote: "#3fc7eb" },
  // Soft holy facets in pastel pink and sky blue.
  "gnome-priest": { scene: "crystal", deep: "#0a0a14", sky: "#3a3660", accents: ["#ffd6f2", "#a8e6ff"], light: "#ffffff", mote: "#fff1a8" },
  // Gnomeregan wiring under radiation: toxic green and warning yellow.
  "gnome-rogue": { scene: "leylines", deep: "#030805", sky: "#0f2a1a", accents: ["#ffd84a", "#3dff8a"], light: "#e8ffe0", mote: "#b6ff3a" },
  // Shadowflame: violet embers and pink flame.
  "gnome-warlock": { scene: "flame", deep: "#06020c", sky: "#1a0a2c", accents: ["#d63cff", "#5a1aa8"], light: "#ffc8f0", mote: "#8788ee" },
  // A power grid under strain: orange current through dark metal.
  "gnome-warrior": { scene: "veins", deep: "#060404", sky: "#1c1410", accents: ["#ffb040", "#ff5a1f"], light: "#fff0d0", mote: "#3fe6ff" },
  // Wind through Elwynn's meadows: green grass and gold light.
  "human-hunter": { scene: "wind", deep: "#050a06", sky: "#1e3a1c", accents: ["#e8d36a", "#6fbf4a"], light: "#fffbe0", mote: "#aad372" },
  // Frost: blue ice facets catching white light.
  "human-mage": { scene: "crystal", deep: "#030714", sky: "#142c55", accents: ["#bfe8ff", "#4d9cff"], light: "#ffffff", mote: "#3fc7eb" },
  // The Light over Northshire: gold shafts through soft haze.
  "human-paladin": { scene: "rays", deep: "#0a0805", sky: "#2b2a3a", accents: ["#ffd877", "#ffb86b"], light: "#fffaf0", mote: "#f48cba" },
  // A dawn aurora in gold and rose.
  "human-priest": { scene: "aurora", deep: "#080614", sky: "#2b2048", accents: ["#ffd877", "#ff9ac8"], light: "#fff4e6", mote: "#ffffff" },
  // Stormwind's alleys at night: ink with a red edge.
  "human-rogue": { scene: "ink", deep: "#060406", sky: "#221820", accents: ["#e0324a", "#6a5a70"], light: "#f0e6ee", mote: "#fff468" },
  // A shadow rift: violet gas spiralling into the dark.
  "human-warlock": { scene: "vortex", deep: "#040208", sky: "#1a0e2c", accents: ["#b06bff", "#4a1a8a"], light: "#f0d8ff", mote: "#8788ee" },
  // Stormwind blue and gold, folding like a banner in the wind.
  "human-warrior": { scene: "smoke", deep: "#03060c", sky: "#13294a", accents: ["#e7bd5c", "#3f78c8"], light: "#fff6e0", mote: "#c69b6d" },
  // Moonkin sky: teal and violet nebula, starlight behind.
  "nightelf-druid": { scene: "nebula", deep: "#040312", sky: "#1b1640", accents: ["#5fe0d0", "#b07bff"], light: "#e8e6ff", mote: "#ff7c0a" },
  // Moonlight through a moonwell: teal and violet.
  "nightelf-hunter": { scene: "caustics", deep: "#020813", sky: "#0d2a3d", accents: ["#7ff5e6", "#9b7bff"], light: "#e8fbff", mote: "#aad372" },
  // Elune's night. Indigo sky, moonwell teal and violet aurora, silver moonlight and the gold of the Holy Light.
  "nightelf-priest": { scene: "aurora", deep: "#05071a", sky: "#1c1850", accents: ["#46d8c8", "#9b7bff"], light: "#dfe6ff", mote: "#ffd877" },
  // Shadowmeld: violet smoke with a silver sheen.
  "nightelf-rogue": { scene: "smoke", deep: "#05040c", sky: "#221a40", accents: ["#c8c8ff", "#6a4cc8"], light: "#f0f0ff", mote: "#fff468" },
  // A Sentinel's watch: moonlight falling through Ashenvale's canopy, silver and violet.
  "nightelf-warrior": { scene: "rays", deep: "#040612", sky: "#1a1a42", accents: ["#c8d4ff", "#7a5cd6"], light: "#f2f4ff", mote: "#c69b6d" },
  // Dawn above the clouds: pink and gold.
  "skyborne-a-druid": { scene: "clouds", deep: "#1c2a5a", sky: "#f0a27a", accents: ["#ffd08a", "#6a5a8a"], light: "#fff6ee", mote: "#ff7c0a" },
  // High air streaming past: white and sky blue.
  "skyborne-a-hunter": { scene: "wind", deep: "#08152a", sky: "#2d5a8a", accents: ["#ffffff", "#8fc8ff"], light: "#ffffff", mote: "#aad372" },
  // The sky past the sky: celestial blue and gold.
  "skyborne-a-mage": { scene: "nebula", deep: "#02040f", sky: "#0f1d45", accents: ["#7fb8ff", "#ffd27a"], light: "#ffffff", mote: "#3fc7eb" },
  // Ripples in still air: grey and pale blue.
  "skyborne-a-rogue": { scene: "rings", deep: "#05070b", sky: "#1e2633", accents: ["#9fd0ff", "#5a6a80"], light: "#eef6ff", mote: "#fff468" },
  // A storm front at sunset: gold light on dark cloud.
  "skyborne-a-warrior": { scene: "clouds", deep: "#141826", sky: "#a86a4a", accents: ["#ffb860", "#3a3a52"], light: "#ffe8cc", mote: "#c69b6d" },
  // Durotar's red dunes under a low sun.
  "orc-hunter": { scene: "sand", deep: "#1a0805", sky: "#5a2412", accents: ["#ff9a52", "#8a3418"], light: "#ffe0b0", mote: "#aad372" },
  // Fire magic: orange flame on red embers.
  "orc-mage": { scene: "flame", deep: "#080302", sky: "#2a0e06", accents: ["#ffb43a", "#e03a10"], light: "#fff2b0", mote: "#3fc7eb" },
  // Rust and soot: ink with an orange edge.
  "orc-rogue": { scene: "ink", deep: "#070403", sky: "#2a1610", accents: ["#ff6a3a", "#6a3a2a"], light: "#f5e0d0", mote: "#fff468" },
  // Blue lightning over Durotar's red sky.
  "orc-shaman": { scene: "storm", deep: "#0a0404", sky: "#3a1a1a", accents: ["#8fd8ff", "#ff7a3a"], light: "#e8f4ff", mote: "#0070dd" },
  // Fel fire: green flame on dark embers.
  "orc-warlock": { scene: "flame", deep: "#020802", sky: "#0a2008", accents: ["#9aff3a", "#2a9a1a"], light: "#f0ffd0", mote: "#8788ee" },
  // Blood and fire: red cracks in black rock.
  "orc-warrior": { scene: "magma", deep: "#070202", sky: "#200808", accents: ["#ff3a1a", "#7a0a0a"], light: "#ffc07a", mote: "#c69b6d" },
  // Wind over Mulgore's grass: gold and green.
  "tauren-druid": { scene: "wind", deep: "#0a0805", sky: "#3a3418", accents: ["#f0d27a", "#8ab04a"], light: "#fff8e0", mote: "#ff7c0a" },
  // Big plains sky at sunset.
  "tauren-hunter": { scene: "clouds", deep: "#1a2240", sky: "#e08a4a", accents: ["#ffc070", "#5a4060"], light: "#fff0dc", mote: "#aad372" },
  // Water totem: bright light through clear blue water.
  "tauren-shaman": { scene: "caustics", deep: "#020a10", sky: "#0c3040", accents: ["#8ff0ff", "#3aa0e0"], light: "#ffffff", mote: "#0070dd" },
  // Dust of the Barrens: ochre and brown.
  "tauren-warrior": { scene: "sand", deep: "#120a05", sky: "#4a3018", accents: ["#e0a860", "#6a4020"], light: "#fff0d0", mote: "#c69b6d" },
  // Darkspear voodoo smoke. Teal-black hollows, jade body, ember crests and the hunter's green deep inside.
  "troll-hunter": { scene: "smoke", deep: "#020b0b", sky: "#0e4f4a", accents: ["#f0a040", "#2fd6a6"], light: "#fff1d6", mote: "#aad372" },
  // Zandalari ice: teal facets.
  "troll-mage": { scene: "crystal", deep: "#020a0c", sky: "#0e3a40", accents: ["#9ff5ff", "#2fd6c6"], light: "#ffffff", mote: "#3fc7eb" },
  // The Echo Isles' shallows: gold light on teal water.
  "troll-priest": { scene: "caustics", deep: "#03100e", sky: "#0e3e3a", accents: ["#ffe9a0", "#3fd6b0"], light: "#fffaf0", mote: "#ffffff" },
  // Jungle ink: dark green with a lime edge.
  "troll-rogue": { scene: "ink", deep: "#030806", sky: "#13261c", accents: ["#c8ff6a", "#3a6a4a"], light: "#f0ffe8", mote: "#fff468" },
  // A spirit storm: magenta lightning in teal cloud.
  "troll-shaman": { scene: "storm", deep: "#03080a", sky: "#173a40", accents: ["#ff7ae0", "#3fe0c8"], light: "#f0ffff", mote: "#0070dd" },
  // Voodoo hex: green and violet pulsing through the dark.
  "troll-warlock": { scene: "veins", deep: "#060310", sky: "#1c0e30", accents: ["#9aff5a", "#a04cff"], light: "#f0e0ff", mote: "#8788ee" },
  // Tribal fire: red cracks with teal heat.
  "troll-warrior": { scene: "magma", deep: "#040707", sky: "#102020", accents: ["#ff5a3a", "#1f8a80"], light: "#ffd8a0", mote: "#c69b6d" },
  // Arcane over the Undercity. A black-violet nebula with plague green in its depths, and threads of frost blue, violet and pale light.
  "undead-mage": { scene: "leylines", deep: "#04030a", sky: "#1e1342", accents: ["#7dff9a", "#9a6bff"], light: "#e8f6ff", mote: "#4fd0ff" },
  // A pale, sickly Light through grey haze.
  "undead-paladin": { scene: "rays", deep: "#06070a", sky: "#22262e", accents: ["#e8f0a0", "#8aa078"], light: "#f6fff0", mote: "#f48cba" },
  // The void: violet and plague green.
  "undead-priest": { scene: "nebula", deep: "#030206", sky: "#160a24", accents: ["#7dff9a", "#8a3cff"], light: "#efe0ff", mote: "#ffffff" },
  // Poison: green smoke with a bright edge.
  "undead-rogue": { scene: "smoke", deep: "#030603", sky: "#10220e", accents: ["#b6ff3a", "#3a8a3a"], light: "#eaffd8", mote: "#fff468" },
  // A plague rift: green gas spiralling into the dark.
  "undead-warlock": { scene: "vortex", deep: "#020502", sky: "#0a1a0a", accents: ["#8aff4a", "#3a6a1a"], light: "#e8ffd0", mote: "#8788ee" },
  // Bone and rot: pale veins pulsing through grey.
  "undead-warrior": { scene: "veins", deep: "#060706", sky: "#22261f", accents: ["#e8e0c8", "#7a9a5a"], light: "#ffffff", mote: "#c69b6d" },
  // Teal sky wind.
  "skyborne-h-druid": { scene: "wind", deep: "#04121a", sky: "#11454f", accents: ["#c8fff4", "#3fc8b0"], light: "#ffffff", mote: "#ff7c0a" },
  // Dusk above the clouds: orange and teal.
  "skyborne-h-hunter": { scene: "clouds", deep: "#0c1a2a", sky: "#d0704a", accents: ["#ff9a5a", "#2a4a5a"], light: "#ffe8d8", mote: "#aad372" },
  // Currents in the dusk air: teal threads.
  "skyborne-h-rogue": { scene: "leylines", deep: "#04060a", sky: "#18222e", accents: ["#5fe0e0", "#4a4a6a"], light: "#e8faff", mote: "#fff468" },
  // A storm among the clouds: white lightning, violet cloud.
  "skyborne-h-shaman": { scene: "storm", deep: "#05061a", sky: "#2a2a5a", accents: ["#d0e8ff", "#7a6aff"], light: "#ffffff", mote: "#0070dd" },
  // A red storm sky.
  "skyborne-h-warrior": { scene: "clouds", deep: "#160a10", sky: "#c0504a", accents: ["#ff8a5a", "#3a2030"], light: "#ffe0d0", mote: "#c69b6d" },
};
