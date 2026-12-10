// The two forks in the road. Each is drawn on the map as a signpost and comes up
// as a step in the journey. All wording here restates the nodes it points at;
// nothing new is claimed.
import type { Confidence, Position, TalentTrack, ZoneRoute } from "./types";
import type { SourceId } from "./sources";

export type DecisionId = "route" | "track";

export interface DecisionOption<T extends string> {
  value: T;
  label: string;
  hint: string;
  /** The first map node down this road. */
  firstNodeId: string;
  points: string[];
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
  forkNodeId: "ds1",
  recommended: "east",
  options: [
    {
      value: "east",
      label: "East",
      hint: "Loch Modan, Redridge, Westfall",
      firstNodeId: "lm",
      points: [
        "The Night Elf road in Bind on Forever's beta-played route.",
        "Boat from Auberdine to Menethil Harbor, then Loch Modan and the new Hall of Thanes dungeon.",
        "Redridge and Westfall with the Deadmines, back to Darkshore at 21, then Stonetalon.",
      ],
    },
    {
      value: "kal",
      label: "Stay on Kalimdor",
      hint: "Darkshore, Ashenvale, Stonetalon",
      firstNodeId: "k1",
      points: [
        "Work Darkshore north to south until 20, then Ashenvale and Stonetalon.",
        "No boats or long flights, all Night Elf ground.",
        "You give up Hall of Thanes and the Deadmines.",
      ],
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
    "Spirit Tap is full at 16. From 17, keep spending in Shadow, or go Discipline and respec to Shadow at 40. The guides disagree on which is better: some stay Shadow all the way, some respec.",
  forkNodeId: "tST",
  recommended: "shadow",
  options: [
    {
      value: "shadow",
      label: "Stay Shadow",
      hint: "Shadowform at 42",
      firstNodeId: "tISW",
      points: [
        "Improved Shadow Word: Pain at 17 and 18, then Shadow Focus, Shadow Reach and Mind Flay.",
        "Shadowform at 42, because your first 2 points went into Wand Specialization.",
        "Finishes at 17 / 3 / 31.",
      ],
    },
    {
      value: "disc",
      label: "Discipline, respec at 40",
      hint: "Shadowform at 40",
      firstNodeId: "xTD",
      points: [
        "Twin Disciplines from 17, then Holy Precision and Mental Strength.",
        "At 40 you have 31 points: reset at the trainer and rebuild as Shadow, with Shadowform two levels sooner.",
        "Finishes at 17 / 0 / 34.",
      ],
    },
  ],
  position: { lane: -190, atLevel: 15.6, labelSide: "left" },
  confidence: "forever",
  sources: ["hbt", "ts", "mob"],
};

export const DECISIONS: Decision[] = [TRACK_DECISION, ROUTE_DECISION];
export const DECISION_BY_ID: Record<string, Decision> = Object.fromEntries(DECISIONS.map((d) => [d.id, d]));
