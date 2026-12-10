import { routeNodes } from "./nodes/route";
import { alternativeNodes } from "./nodes/alternative";
import { dungeonsNodes } from "./nodes/dungeons";
import { milestonesNodes } from "./nodes/milestones";
import { talentsShadowNodes } from "./nodes/talents-shadow";
import { talentsDiscNodes } from "./nodes/talents-disc";
import type { RouteNode } from "./types";

export * from "./types";
export { SOURCES } from "./sources";
export type { SourceId } from "./sources";
export { SHADOW_PLAN, DISC_PLAN } from "./talentPlan";
export { TRAINER_SPELLS, SWP_RANK_LEVELS } from "./trainer";
export { ROTATIONS, rotationAt } from "./rotation";
export type { RotationPhase, RotationStep } from "./rotation";
export { DECISIONS, DECISION_BY_ID, ROUTE_DECISION, TRACK_DECISION } from "./decisions";
export type { Decision, DecisionId, DecisionOption } from "./decisions";
export { CLASSES, COMBOS, COMBO_SOURCE, FACTIONS, GUIDES, RACES, combosFor, guideFor, raceLabel } from "./combos";
export type { ClassId, Combo, Faction, Guide, Race } from "./combos";

export const NODES: RouteNode[] = [
  ...routeNodes,
  ...alternativeNodes,
  ...dungeonsNodes,
  ...milestonesNodes,
  ...talentsShadowNodes,
  ...talentsDiscNodes,
];

export const NODE_BY_ID: Record<string, RouteNode> = Object.fromEntries(NODES.map((n) => [n.id, n]));

/** Main-road zones in order. */
export const MAIN_ROAD: RouteNode[] = NODES.filter((n) => n.position.step !== undefined).sort(
  (a, b) => (a.position.step ?? 0) - (b.position.step ?? 0),
);

export const FIRST_NODE_ID = MAIN_ROAD[0].id;
