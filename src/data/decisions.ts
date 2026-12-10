// The two forks in the road. Each is drawn on the map as a signpost and comes up
// as a step in the journey. All wording here restates the nodes it points at;
// nothing new is claimed.
import type { Confidence, Position, TalentTrack, ZoneRoute } from "./types";
import type { SourceId } from "./sources";

export type DecisionId = "route" | "track";

export interface DecisionOption<T extends string> {
  value: T;
  label: string;
  /** What this option plays like, in a few words. */
  playstyle: string;
  hint: string;
  /** The first map node down this road. */
  firstNodeId: string;
  gains: string[];
  costs: string[];
  /** Who should take it. */
  pickIf: string;
}

interface DecisionBase<K extends DecisionId, T extends string> {
  key: K;
  /** Map and hash id. */
  id: string;
  title: string;
  /** Short map label. */
  label: string;
  level: number;
  question: string;
  /** The recommended option and why, in one or two sentences. */
  advice: string;
  /** The map node the road forks at. */
  forkNodeId: string;
  /** The recommended option: lit on the map until you choose. */
  recommended: T;
  options: [DecisionOption<T>, DecisionOption<T>];
  position: Position;
  confidence: Confidence;
  sources: SourceId[];
}

export type RouteDecision = DecisionBase<"route", ZoneRoute>;
export type TrackDecision = DecisionBase<"track", TalentTrack>;
export type Decision = RouteDecision | TrackDecision;

export const ROUTE_DECISION: RouteDecision = {
  key: "route",
  id: "choose-road",
  title: "Choose your road",
  label: "Choose road",
  level: 17,
  question: "Darkshore takes you to about 17. Then go east to the Eastern Kingdoms, or stay on Kalimdor. Both roads meet again in the Wetlands at 23.",
  advice: "Go east unless you'd rather not group up. You get two dungeons on the way, and the flight paths you'll need when the road comes back east at 24.",
  forkNodeId: "ds1",
  recommended: "east",
  options: [
    {
      value: "east",
      label: "East",
      playstyle: "More variety and two dungeons",
      hint: "Loch Modan, Redridge, Westfall",
      firstNodeId: "lm",
      gains: [
        "The new Hall of Thanes dungeon from Loch Modan, and the Deadmines from Westfall.",
        "Flight paths in Loch Modan, Ironforge, Redridge, Stormwind and Westfall, ready for when you come back at 24.",
        "The Shipwright's Satchel bag is worth doing, because you pass through Stormwind anyway.",
      ],
      costs: [
        "More travel: the boat from Auberdine to Menethil Harbor, then back to Darkshore at 21.",
        "Your level 20 class quest waits until you're back in Darkshore at 21.",
      ],
      pickIf: "You want dungeons and new zones, and don't mind the boat rides.",
    },
    {
      value: "kal",
      label: "Stay on Kalimdor",
      playstyle: "Solo questing with no travel",
      hint: "Darkshore, Ashenvale, Stonetalon",
      firstNodeId: "k1",
      gains: [
        "No boats or long flights: Darkshore north to south until 20, then Ashenvale and Stonetalon, all Night Elf ground.",
        "Darnassus stays close for your level 20 class quest.",
      ],
      costs: ["You skip Hall of Thanes and the Deadmines.", "No Eastern Kingdoms flight paths until you reach the Wetlands at 23."],
      pickIf: "You'd rather quest solo, without waiting for groups or boats.",
    },
  ],
  position: { lane: 105, atLevel: 15.4 },
  confidence: "route",
  sources: ["bof", "hbr", "wfg", "tfg"],
};

export const TRACK_DECISION: TrackDecision = {
  key: "track",
  id: "choose-talents",
  title: "Choose your talents",
  label: "Choose talents",
  level: 17,
  question:
    "Spirit Tap is full at 16. From 17 you keep spending in Shadow, or go Discipline and rebuild as Shadow at 40. Both play the same once you have Shadowform, so this choice is about how you level from 17 to 39.",
  advice: "Stay Shadow unless you keep dying or stopping to drink. It kills faster from 24, and there's no reset at 40.",
  forkNodeId: "tST",
  recommended: "shadow",
  options: [
    {
      value: "shadow",
      label: "Stay Shadow",
      playstyle: "A caster who kills faster",
      hint: "Shadowform at 42",
      firstNodeId: "tISW",
      gains: [
        "Faster kills from 24: Shadow Word: Pain on two or three mobs, then Mind Flay between your other spells.",
        "Vampiric Embrace from 27 heals you as you deal damage.",
        "No talent reset at 40.",
      ],
      costs: [
        "A slow start: until Mind Flay at 24 your wand still does most of the work.",
        "You spend more mana, so expect more stops to drink.",
        "Shadowform at 42, two levels later, and 31 Shadow points at 60.",
      ],
      pickIf: "You want bigger pulls and faster kills, and you're happy to watch your mana.",
    },
    {
      value: "disc",
      label: "Discipline, respec at 40",
      playstyle: "A tough wand user who rarely stops",
      hint: "Shadowform at 40",
      firstNodeId: "xTD",
      gains: [
        "Few stops: Meditation keeps your mana coming back while you cast, and a stronger Power Word: Shield soaks more hits.",
        "Penance from 35 hits a mob or heals you.",
        "Shadowform at 40, two levels sooner, and 34 Shadow points at 60.",
        "Your points go into shields and mana, which helps if you heal dungeons.",
      ],
      costs: [
        "Slower kills: no Mind Flay or Vampiric Embrace before 40, so your wand does most of the damage.",
        "At 40 you reset your talents at the trainer and rebuild as Shadow.",
      ],
      pickIf: "You'd rather play safe and steady, or you want to heal dungeons before 40.",
    },
  ],
  position: { lane: -190, atLevel: 15.6, labelSide: "left" },
  confidence: "forever",
  sources: ["hbt", "ts", "mob"],
};

export const DECISIONS: Decision[] = [TRACK_DECISION, ROUTE_DECISION];
export const DECISION_BY_ID: Record<string, Decision> = Object.fromEntries(DECISIONS.map((d) => [d.id, d]));
