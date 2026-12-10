// Pure helpers: which road is lit, what each level brings. No React here.
import {
  DISC_PLAN,
  MAIN_ROAD,
  NODES,
  SHADOW_PLAN,
  SWP_RANK_LEVELS,
  TRAINER_SPELLS,
  type Branch,
  type Confidence,
  type NodeType,
  type RouteNode,
  type TalentRun,
  type TalentTrack,
  type ZoneRoute,
} from "../data";
import { NODE_S } from "./layout";

export interface Choices {
  route: ZoneRoute;
  track: TalentTrack;
}

/** Is this branch tag on the chosen road? Untagged means always. */
export function isChosen(branch: Branch | undefined, c: Choices): boolean {
  if (!branch) return true;
  return branch === c.route || branch === c.track;
}

export const AREA_TYPES: NodeType[] = ["start", "zone", "alt-zone", "cap"];
export const isArea = (n: RouteNode): boolean => AREA_TYPES.includes(n.type);
export const isTalent = (n: RouteNode): boolean => n.type === "talent" || n.type === "disc-talent" || n.type === "keystone";

export function planFor(track: TalentTrack): TalentRun[] {
  return track === "shadow" ? SHADOW_PLAN : DISC_PLAN;
}

/** The talent point spent at a level, e.g. "Spirit Tap 3/5 (60% chance per kill)". */
export function talentAt(track: TalentTrack, level: number): string | null {
  for (const r of planFor(track)) {
    if (level >= r.from && level <= r.to) {
      if (r.maxRank === 0) return r.talent;
      const rank = r.firstRank + level - r.from;
      return `${r.talent} ${rank}/${r.maxRank}${r.perRank ? ` (${r.perRank(rank)})` : ""}`;
    }
  }
  return null;
}

/** What the Priest trainer offers at a level, or null. */
export function trainerAt(level: number): string | null {
  const parts: string[] = [];
  if (TRAINER_SPELLS[level]) parts.push(TRAINER_SPELLS[level]);
  if (SWP_RANK_LEVELS.includes(level) && level !== 4) parts.push("a new Shadow Word: Pain rank: always train it");
  return parts.length ? parts.join("; ") : null;
}

export function levelsOf(n: RouteNode): number[] {
  const out: number[] = [];
  for (let L = n.levels[0]; L <= n.levels[1]; L++) out.push(L);
  return out;
}

export function typeLabel(n: RouteNode): string {
  switch (n.type) {
    case "start":
      return "Starting zone";
    case "zone":
      return "Zone";
    case "alt-zone":
      return "Alternative zone";
    case "dungeon":
      return "Optional dungeon";
    case "talent":
      return "Talent · Stay Shadow";
    case "disc-talent":
      return "Talent · Discipline, then respec";
    case "keystone":
      return "Keystone talent";
    case "class-quest":
      return "Class quest";
    case "milestone":
      return "Milestone";
    case "cap":
      return "Journey's end";
  }
}

export const levelText = (n: RouteNode): string =>
  n.levels[0] === n.levels[1] ? `Level ${n.levels[0]}` : `Levels ${n.levels[0]}–${n.levels[1]}`;

export const levelShort = (n: RouteNode): string =>
  n.levels[0] === n.levels[1] ? `${n.levels[0]}` : `${n.levels[0]}–${n.levels[1]}`;

export const CONFIDENCE_TEXT: Record<Confidence, string> = {
  blizzard: "Confirmed by Blizzard",
  forever: "From Forever guides on patch 1.60.1",
  route: "Route from a Forever guide; quest lists not checked in game",
  classic: "Unconfirmed / Classic-based: quest names not yet checked in Forever",
};

/** Zones on the chosen road whose level range covers a level. */
export function zonesAtLevel(level: number, c: Choices): RouteNode[] {
  return NODES.filter(
    (n) => isArea(n) && n.type !== "cap" && isChosen(n.branch, c) && level >= n.levels[0] && level <= n.levels[1],
  );
}

/** "Your road, in order": zones, class quests, milestones and keystones on the chosen road. */
export function roadInOrder(c: Choices): RouteNode[] {
  const rank = (n: RouteNode) => (isArea(n) ? 0 : n.type === "keystone" ? 2 : 1);
  return NODES.filter(
    (n) =>
      (isArea(n) || n.type === "keystone" || n.type === "class-quest" || n.type === "milestone") &&
      isChosen(n.branch, c),
  ).sort((a, b) => NODE_S[a.id] - NODE_S[b.id] || rank(a) - rank(b));
}

/** The main-road or alternative zone the player is in at a level. */
export function zoneForLevel(level: number, c: Choices): RouteNode {
  const z = zonesAtLevel(level, c);
  // prefer the later zone when ranges touch (e.g. 17 is both Darkshore and Loch Modan)
  return z.length ? z[z.length - 1] : level >= 60 ? MAIN_ROAD[MAIN_ROAD.length - 1] : MAIN_ROAD[0];
}
