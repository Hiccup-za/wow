// Shared types for the route data. The data files import these; the UI never
// writes back into the data, so correcting a node is a one-file change.

export type NodeType =
  | "start" // the starting zone
  | "zone" // a zone on the main road
  | "alt-zone" // a zone on the alternative road
  | "dungeon" // an optional dungeon
  | "talent" // a talent point on the stay-Shadow build
  | "disc-talent" // a talent point on the Discipline-then-respec build
  | "keystone" // a build-defining talent (Shadowform, the respec)
  | "class-quest"
  | "milestone" // dual spec, Legacy Points
  | "cap"; // level 60

/** Branch tags. A node or edge with no branch is on every road. */
export type Branch = "east" | "kal" | "shadow" | "disc";

export type ZoneRoute = "east" | "kal";
export type TalentTrack = "shadow" | "disc";

/**
 * How sure we are.
 * - blizzard: confirmed by a Blizzard post
 * - forever: from Forever guides on patch 1.60.1
 * - route: route from a Forever guide; quest lists not checked in game
 * - classic: quest names are Classic-based, not yet checked in Forever
 */
export type Confidence = "blizzard" | "forever" | "route" | "classic";

export type EdgeKind = "route" | "spur" | "tether" | "talent";

export interface Edge {
  /** Target node id, or "track" for the main road at this node's own level. */
  to: string;
  kind: EdgeKind;
  branch?: Branch;
}

/**
 * Where the node sits on the spiral map.
 * - lane: distance from the main road (0 = on it, negative = inside the spiral, positive = outside)
 * - step: index along the main road (main-road zones only)
 * - atLevel: level to place it at, for everything off the main road
 */
export interface Position {
  lane: number;
  step?: number;
  atLevel?: number;
  /** Which side of the glyph the map label goes. Default below; move it where labels would clash. */
  labelSide?: LabelSide;
}

export type LabelSide = "below" | "above" | "left" | "right";

export interface NodeDetails {
  travel?: string[];
  hubs?: string[];
  takeQuests?: string[];
  skipQuests?: string[];
  items?: string[];
  dungeons?: string[];
  notes?: string[];
}

export interface RouteNode {
  id: string;
  type: NodeType;
  name: string;
  /** Short label drawn on the map. */
  label: string;
  levels: [number, number];
  /** New in WoW: Forever. */
  isNew?: boolean;
  branch?: Branch;
  /** Talent rank, e.g. "2/2". */
  rank?: string;
  /** Keystone tint: shadow (purple, default) or holy (blue). */
  keystoneColour?: "shadow" | "holy";
  position: Position;
  edges: Edge[];
  summary: string;
  details: NodeDetails;
  confidence: Confidence;
  sources: string[];
}

export interface Source {
  publisher: string;
  title: string;
  url: string;
}

export interface TalentRun {
  from: number;
  to: number;
  talent: string;
  /** 0 for a step that isn't a talent point (the respec). */
  maxRank: number;
  firstRank: number;
  /** What a rank gives, shown after it, e.g. "40% chance per kill" at rank 2. */
  perRank?: (rank: number) => string;
}
