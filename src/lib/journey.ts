// The guided journey: the chosen road broken into stops, and each stop into
// steps you tick by hand. Pure functions only; progress.ts stores the ticks.
import { DECISIONS, NODE_BY_ID, NODES, ROUTE_DECISION, TRACK_DECISION, type Decision, type DecisionId, type RouteNode } from "../data";
import { NODE_S } from "./layout";
import { isArea, isChosen, talentAt, trainerAt, typeLabel, type Choices } from "./route";

export type StepKind = "travel" | "quest" | "level" | "task" | "dungeon" | "decision" | "leave";

export interface Step {
  id: string;
  kind: StepKind;
  title: string;
  lines?: string[];
  optional?: boolean;
  /** The map node the step is about, if any. */
  nodeId?: string;
  level?: number;
  decision?: Decision;
}

export interface Stage {
  node: RouteNode;
  index: number;
  steps: Step[];
  next: RouteNode | null;
  /** Levels you reach while here. */
  levels: number[];
}

export type Decided = Record<DecisionId, boolean>;

/** Zones on the chosen road, in travel order. Level 60 is the finish line, not a stop. */
export function stopsFor(c: Choices): RouteNode[] {
  return NODES.filter((n) => isArea(n) && n.type !== "cap" && isChosen(n.branch, c)).sort(
    (a, b) => NODE_S[a.id] - NODE_S[b.id] || a.levels[0] - b.levels[0],
  );
}

/** The stop you reach a level in: the last one you arrived at below that level. */
function ownerIndex(stops: RouteNode[], level: number): number {
  let idx = 0;
  stops.forEach((s, i) => {
    if (s.levels[0] < level) idx = i;
  });
  return idx;
}

const levelSpan = (n: RouteNode) => (n.levels[0] === n.levels[1] ? `${n.levels[0]}` : `${n.levels[0]}–${n.levels[1]}`);

const decisionStep = (d: Decision): Step => ({ id: `decide:${d.key}`, kind: "decision", title: d.title, level: d.level, decision: d, nodeId: d.id });

export function buildJourney(c: Choices): Stage[] {
  const stops = stopsFor(c);
  const owned: number[][] = stops.map(() => []);
  for (let L = 2; L <= 60; L++) owned[ownerIndex(stops, L)].push(L);

  // Class quests and milestones happen at a level; dungeons are optional detours.
  const tasks = NODES.filter((n) => (n.type === "class-quest" || n.type === "milestone") && isChosen(n.branch, c));
  const dungeons = NODES.filter((n) => n.type === "dungeon" && isChosen(n.branch, c)).sort((a, b) => NODE_S[a.id] - NODE_S[b.id]);

  return stops.map((node, index) => {
    const next = stops[index + 1] ?? null;
    const steps: Step[] = [];
    const d = node.details;

    if (node.type !== "start") {
      steps.push({ id: `travel:${node.id}`, kind: "travel", title: `Get to ${node.name}`, lines: d.travel });
    }
    for (const q of d.takeQuests ?? []) steps.push({ id: `q:${node.id}:${q}`, kind: "quest", title: q });

    for (const L of owned[index]) {
      if (L === TRACK_DECISION.level) steps.push(decisionStep(TRACK_DECISION));
      const lines: string[] = [];
      const t = L >= 10 ? talentAt(c.track, L) : null;
      if (t) lines.push(`Talent point: ${t}`);
      const tr = trainerAt(L);
      if (tr) lines.push(`Trainer: ${tr}`);
      steps.push({ id: `lvl:${L}`, kind: "level", title: `Reach level ${L}`, lines, level: L });
      for (const tk of tasks.filter((n) => n.levels[0] === L)) {
        steps.push({ id: `node:${tk.id}`, kind: "task", title: `${typeLabel(tk)}: ${tk.name}`, lines: tk.details.travel, nodeId: tk.id, level: L });
      }
    }

    for (const dg of dungeons.filter((n) => ownerIndex(stops, Math.ceil(n.position.atLevel ?? n.levels[0])) === index)) {
      steps.push({ id: `node:${dg.id}`, kind: "dungeon", title: `${dg.name}, ${levelSpan(dg)}`, optional: true, nodeId: dg.id });
    }

    if (node.id === ROUTE_DECISION.forkNodeId) steps.push(decisionStep(ROUTE_DECISION));

    steps.push({
      id: `leave:${node.id}`,
      kind: "leave",
      title: next ? `Move on to ${next.name}` : "Reach level 60",
      lines: node.type === "start" ? d.travel : undefined,
      nodeId: next?.id,
    });

    return { node, index, steps, next, levels: owned[index] };
  });
}

export interface JourneyState {
  stages: Stage[];
  /** Index of the stop you're on; stages.length once you reach 60. */
  current: number;
  finished: boolean;
  level: number;
  /** Map nodes on the chosen road that are complete. */
  doneNodes: Set<string>;
}

export function journeyState(c: Choices, checked: ReadonlySet<string>): JourneyState {
  const stages = buildJourney(c);
  let current = stages.findIndex((s) => !checked.has(`leave:${s.node.id}`));
  const finished = current === -1;
  if (finished) current = stages.length;

  let level = 1;
  for (const id of checked) {
    const m = /^lvl:(\d+)$/.exec(id);
    if (m) level = Math.max(level, Number(m[1]));
  }
  if (finished) level = 60;
  else level = Math.max(level, stages[current].node.levels[0]);

  const doneNodes = new Set<string>();
  for (const s of stages) if (checked.has(`leave:${s.node.id}`)) doneNodes.add(s.node.id);
  if (finished) doneNodes.add("cap60");
  for (const n of NODES) {
    if (!isChosen(n.branch, c)) continue;
    if (n.type === "talent" || n.type === "disc-talent" || n.type === "keystone") {
      let all = true;
      for (let L = Math.max(2, n.levels[0]); L <= n.levels[1]; L++) if (!checked.has(`lvl:${L}`)) all = false;
      if (all) doneNodes.add(n.id);
    } else if (n.type === "class-quest" || n.type === "milestone" || n.type === "dungeon") {
      if (checked.has(`node:${n.id}`)) doneNodes.add(n.id);
    }
  }
  return { stages, current, finished, level, doneNodes };
}

export const isStepDone = (s: Step, checked: ReadonlySet<string>, decided: Decided): boolean =>
  s.kind === "decision" && s.decision ? decided[s.decision.key] : checked.has(s.id);

/**
 * Can this step be ticked yet? Stops ahead of you are locked, and so is
 * everything after a choice you haven't made.
 */
export function lockedSteps(stage: Stage, current: number, decided: Decided): Set<string> {
  const out = new Set<string>();
  if (stage.index > current) {
    for (const s of stage.steps) out.add(s.id);
    return out;
  }
  let blocked = false;
  for (const s of stage.steps) {
    if (blocked) out.add(s.id);
    if (s.kind === "decision" && s.decision && !decided[s.decision.key] && stage.index === current) blocked = true;
  }
  return out;
}

/** The stop a level falls in, e.g. where a talent point or class quest happens. */
export function stageForLevel(stages: Stage[], level: number): Stage {
  return stages.find((s) => s.levels.includes(level)) ?? stages[0];
}

/** The stop that covers a map node, for "happens during" links. */
export function stageForNode(stages: Stage[], n: RouteNode): Stage | null {
  const own = stages.find((s) => s.node.id === n.id);
  if (own) return own;
  const byStep = stages.find((s) => s.steps.some((st) => st.nodeId === n.id && st.kind !== "leave"));
  if (byStep) return byStep;
  if (n.type === "cap" || isArea(n)) return null;
  return stageForLevel(stages, Math.max(2, Math.ceil(n.position.atLevel ?? n.levels[0])));
}

/** Everything you'd have ticked by reaching a level: for "I'm already level N". */
export function checksUpToLevel(c: Choices, level: number, keep: ReadonlySet<string>): { checked: string[]; decided: Partial<Decided> } {
  const stages = buildJourney(c);
  const out = new Set<string>();
  stages.forEach((s, i) => {
    const next = stages[i + 1];
    const left = next ? next.node.levels[0] <= level : level >= 60;
    for (const st of s.steps) {
      if (st.kind === "decision") continue;
      if (st.optional) {
        if (keep.has(st.id)) out.add(st.id);
        continue;
      }
      if (st.kind === "level" || st.kind === "task") {
        if ((st.level ?? 99) <= level) out.add(st.id);
      } else if (left) out.add(st.id);
    }
  });
  const decided: Partial<Decided> = {};
  for (const d of DECISIONS) if (level >= d.level) decided[d.key] = true;
  return { checked: Array.from(out), decided };
}

/** Forks you pass on the way to a level, in the order you reach them. */
export function decisionsBy(level: number): Decision[] {
  return DECISIONS.filter((d) => level >= d.level).sort((a, b) => a.level - b.level);
}

/** Forks you'd pass on the way to a level but haven't chosen at yet. */
export function decisionsToAsk(level: number, decided: Decided): Decision[] {
  return decisionsBy(level).filter((d) => !decided[d.key]);
}

/** Selection ids are node ids or signpost ids. */
export function nameOf(id: string): string {
  return NODE_BY_ID[id]?.name ?? DECISIONS.find((d) => d.id === id)?.title ?? id;
}
