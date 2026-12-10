// Class quests and milestones.
// One entry per node. Edit freely: the map, panel and list read straight from here.
import type { RouteNode } from "../types";

export const milestonesNodes: RouteNode[] = [
  {
    id: "qRH",
    type: "class-quest",
    name: "Returning Home",
    label: "Starshards quest",
    levels: [10, 10],
    position: { lane: -65, atLevel: 10 },
    edges: [{ to: "track", kind: "tether" }],
    summary: "Night Elf Priest class quest at 10. It teaches Starshards, your race-only spell. If it isn't done yet, it's still worth the trip while you're near Darnassus.",
    details: {
      travel: [
        "Laurna Morninglight, Dolanaar. /way Teldrassil 55.6 56.8",
        "Turn in to Priestess Alathea, Temple of the Moon in Darnassus. /way Darnassus 39.5 81.2",
      ],
      items: [
        "Starshards, plus 210 XP",
      ],
      notes: [
        "Higher ranks of Starshards come from the class trainer.",
      ],
    },
    confidence: "forever",
    sources: ["az", "wh", "ts"],
  },
  {
    id: "qEG",
    type: "class-quest",
    name: "Elune's Grace",
    label: "Elune's Grace quest",
    levels: [20, 20],
    position: { lane: -62, atLevel: 20.5 },
    edges: [{ to: "track", kind: "tether" }],
    summary: "Your level 20 race-only spell, from a class quest in Darnassus.",
    details: {
      travel: [
        "Quest giver: Astarii Starseeker, Darnassus.",
        "On the east route you're in Redridge at 20 and back in Darkshore at 21: do it then.",
      ],
    },
    confidence: "forever",
    sources: ["ts", "wh"],
  },
  {
    id: "mLeg",
    type: "milestone",
    name: "First Legacy Point",
    label: "Legacy Point",
    levels: [25, 25],
    position: { lane: -65, atLevel: 25 },
    edges: [{ to: "track", kind: "tether" }],
    summary: "The account-wide Legacy System unlocks with your first Legacy Point, normally when your first character reaches 25.",
    details: {
      notes: [
        "For levelling, Well Rested speeds up rested XP.",
        "Talented makes talent points arrive earlier (up to level 5 instead of 10) and needs Well Rested 5/5 first. That one helps your next character.",
      ],
    },
    confidence: "blizzard",
    sources: ["blizleg"],
  },
  {
    id: "mDual",
    type: "milestone",
    name: "Dual Specialisation",
    label: "Dual spec",
    levels: [40, 40],
    position: { lane: -65, atLevel: 40 },
    edges: [{ to: "track", kind: "tether" }],
    summary: "Unlocks at level 40 at your Priest trainer. Keep two builds and swap outside combat.",
    details: {
      notes: [
        "A natural pair: your Shadow questing build plus a dungeon-healing build (Timesaver has a Discipline healer 40–60 build).",
      ],
    },
    confidence: "forever",
    sources: ["hbt", "ts"],
  },
];
