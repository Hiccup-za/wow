// Every race and class pairing you can play in WoW: Forever, from Blizzard's race and class tables.
// Source: SOURCES.blizraces. Keep this list to what that table shows: never add a pairing it doesn't.
import type { SourceId } from "./sources";

export type Faction = "alliance" | "horde";

export type ClassId = "druid" | "hunter" | "mage" | "paladin" | "priest" | "rogue" | "shaman" | "warlock" | "warrior";

/** The usual in-game class colours, used only as an accent on each square. */
export const CLASSES: Record<ClassId, { name: string; color: string }> = {
  druid: { name: "Druid", color: "#ff7c0a" },
  hunter: { name: "Hunter", color: "#aad372" },
  mage: { name: "Mage", color: "#3fc7eb" },
  paladin: { name: "Paladin", color: "#f48cba" },
  priest: { name: "Priest", color: "#ffffff" },
  rogue: { name: "Rogue", color: "#fff468" },
  shaman: { name: "Shaman", color: "#0070dd" },
  warlock: { name: "Warlock", color: "#8788ee" },
  warrior: { name: "Warrior", color: "#c69b6d" },
};

export interface Race {
  id: string;
  name: string;
  /** Shown after the name, for Skyborne's two factional variants. */
  variant?: string;
  faction: Faction;
  classes: ClassId[];
  /** Pairings Blizzard names as new in Forever. */
  newClasses?: ClassId[];
  /** A race that's new in Forever. */
  isNew?: boolean;
}

/** Faction, then races in the order of Blizzard's tables. */
export const RACES: Race[] = [
  { id: "dwarf", name: "Dwarf", faction: "alliance", classes: ["hunter", "paladin", "priest", "rogue", "shaman", "warrior"], newClasses: ["shaman"] },
  { id: "gnome", name: "Gnome", faction: "alliance", classes: ["mage", "priest", "rogue", "warlock", "warrior"], newClasses: ["priest"] },
  { id: "human", name: "Human", faction: "alliance", classes: ["hunter", "mage", "paladin", "priest", "rogue", "warlock", "warrior"], newClasses: ["hunter"] },
  { id: "nightelf", name: "Night Elf", faction: "alliance", classes: ["druid", "hunter", "priest", "rogue", "warrior"] },
  { id: "skyborne-a", name: "Skyborne", variant: "High Order", faction: "alliance", classes: ["druid", "hunter", "mage", "rogue", "warrior"], isNew: true },
  { id: "orc", name: "Orc", faction: "horde", classes: ["hunter", "mage", "rogue", "shaman", "warlock", "warrior"], newClasses: ["mage"] },
  { id: "tauren", name: "Tauren", faction: "horde", classes: ["druid", "hunter", "shaman", "warrior"] },
  { id: "troll", name: "Troll", faction: "horde", classes: ["hunter", "mage", "priest", "rogue", "shaman", "warlock", "warrior"], newClasses: ["warlock"] },
  { id: "undead", name: "Undead", faction: "horde", classes: ["mage", "paladin", "priest", "rogue", "warlock", "warrior"], newClasses: ["paladin"] },
  { id: "skyborne-h", name: "Skyborne", variant: "Windshapers", faction: "horde", classes: ["druid", "hunter", "rogue", "shaman", "warrior"], isNew: true },
];

export const FACTIONS: { id: Faction; name: string }[] = [
  { id: "alliance", name: "Alliance" },
  { id: "horde", name: "Horde" },
];

export const COMBO_SOURCE: SourceId = "blizraces";

export interface Guide {
  title: string;
  href: string;
  /** Not built yet: the page has the guide's layout, its sky and the level bar, but no route. */
  skeleton: boolean;
}

/** Guides with a route. Every other pairing has a skeleton guide at /guides/<key>/. */
const BUILT: Record<string, Guide> = {
  "nightelf-priest": { title: "Path to 60", href: "/path-to-60/", skeleton: false },
};

export const guideFor = (key: string): Guide => BUILT[key] ?? { title: "Path to 60", href: `/guides/${key}/`, skeleton: true };

/** "Skyborne (High Order)", or just the race's name. */
export const raceLabel = (r: Race) => (r.variant ? `${r.name} (${r.variant})` : r.name);

export interface Combo {
  key: string;
  race: Race;
  classId: ClassId;
  isNew: boolean;
  guide: Guide;
}

export const combosFor = (race: Race): Combo[] =>
  race.classes.map((c) => {
    const key = `${race.id}-${c}`;
    return { key, race, classId: c, isNew: !!race.newClasses?.includes(c), guide: guideFor(key) };
  });

export const COMBOS: Combo[] = RACES.flatMap(combosFor);

/** Every pairing's guide, keyed by `${raceId}-${classId}`. */
export const GUIDES: Record<string, Guide> = Object.fromEntries(COMBOS.map((c) => [c.key, c.guide]));
