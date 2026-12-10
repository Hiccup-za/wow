// Places every node on an Archimedean spiral that winds outward from the centre:
// level 1 at the top, level 60 on the outer ring. Lanes push nodes inside or
// outside the main road (talent tracks inside, dungeons outside).
import { DECISIONS, MAIN_ROAD, NODES, type Edge, type RouteNode } from "../data";

const A = 200; // starting radius
const B = 75; // radius gained per radian
const STEP = 100; // arc length between main-road zones
const TH0 = -Math.PI / 2;

/** Arc-length lookup table: [s, theta]. */
const ARC: [number, number][] = (() => {
  const t: [number, number][] = [[0, 0]];
  let s = 0;
  let th = 0;
  const dth = 0.0016;
  for (let i = 0; i < 6000; i++) {
    const r = A + B * th;
    s += Math.sqrt(r * r + B * B) * dth;
    th += dth;
    t.push([s, th]);
  }
  return t;
})();

function thetaAt(s: number): number {
  let lo = 0;
  let hi = ARC.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (ARC[m][0] < s) lo = m;
    else hi = m;
  }
  const [s0, t0] = ARC[lo];
  const [s1, t1] = ARC[hi];
  return t0 + (t1 - t0) * ((s - s0) / (s1 - s0 || 1));
}

/** Point on the spiral at arc length s, shifted by lane. */
export function spiralXY(s: number, lane: number): [number, number] {
  const th = thetaAt(s);
  const r = A + B * th + lane;
  const a = th + TH0;
  return [r * Math.cos(a), r * Math.sin(a)];
}

const stepS = (i: number): number => (i === 0 ? 0 : (i + 1.2) * STEP);

/** Level -> arc length anchors, taken from the main road. */
const ANCHORS: [number, number][] = (() => {
  const out: [number, number][] = [];
  for (const n of MAIN_ROAD) {
    const step = n.position.step ?? 0;
    const L = step === 0 ? 8 : n.levels[0];
    if (!out.length || L > out[out.length - 1][0]) out.push([L, stepS(step)]);
  }
  return out;
})();

/** Arc length for a (fractional) level. */
export function sOfLevel(level: number): number {
  if (level <= ANCHORS[0][0]) return 0;
  for (let i = 1; i < ANCHORS.length; i++) {
    const [l0, s0] = ANCHORS[i - 1];
    const [l1, s1] = ANCHORS[i];
    if (level <= l1) return s0 + ((s1 - s0) * (level - l0)) / (l1 - l0);
  }
  return ANCHORS[ANCHORS.length - 1][1];
}

const sOfNode = (n: RouteNode): number =>
  n.position.step !== undefined ? stepS(n.position.step) : sOfLevel(n.position.atLevel ?? n.levels[0]);

export const NODE_S: Record<string, number> = Object.fromEntries(NODES.map((n) => [n.id, sOfNode(n)]));
export const NODE_XY: Record<string, [number, number]> = Object.fromEntries(
  NODES.map((n) => [n.id, spiralXY(NODE_S[n.id], n.position.lane)]),
);

/** Signposts for the two forks. */
export const DECISION_XY: Record<string, [number, number]> = Object.fromEntries(
  DECISIONS.map((d) => [d.id, spiralXY(sOfLevel(d.position.atLevel ?? d.level), d.position.lane)]),
);

/** A short dashed line from a signpost to the node the road forks at. */
export function decisionTether(id: string, forkNodeId: string): string {
  const [x1, y1] = DECISION_XY[id];
  const [x2, y2] = NODE_XY[forkNodeId];
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

/** SVG path for an edge, following the spiral and easing between lanes. */
export function edgePath(from: RouteNode, edge: Edge, to: RouteNode | undefined): string {
  let sA: number;
  let lA: number;
  let sB: number;
  let lB: number;
  if (edge.to === "track") {
    // spur or tether: from the main road at this node's level, out to the node
    sA = NODE_S[from.id];
    lA = 0;
    sB = NODE_S[from.id];
    lB = from.position.lane;
  } else {
    if (!to) return "";
    sA = NODE_S[from.id];
    lA = from.position.lane;
    sB = NODE_S[to.id];
    lB = to.position.lane;
  }
  const n = Math.max(2, Math.ceil(Math.abs(sB - sA) / 6));
  let d = "";
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const ease = t * t * (3 - 2 * t);
    const [x, y] = spiralXY(sA + (sB - sA) * t, lA + (lB - lA) * ease);
    d += (i === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1);
  }
  return d;
}

/** The faint stone road under everything. */
export const TRACK_PATH: string = (() => {
  const end = stepS(MAIN_ROAD.length - 1);
  let d = "";
  for (let s = 0; s <= end; s += 10) {
    const [x, y] = spiralXY(s, 0);
    d += (s === 0 ? "M" : "L") + x.toFixed(1) + " " + y.toFixed(1);
  }
  return d;
})();

/** Visual centre of the swirl: the middle of the main road's bounding box. The moon emblem sits here. */
export const SWIRL_CENTRE: [number, number] = (() => {
  const pts = MAIN_ROAD.map((n) => NODE_XY[n.id]);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
})();

/** Fixed scatter of background stars (seeded, so it never jumps). */
export const STARS: [number, number, number][] = (() => {
  const out: [number, number, number][] = [];
  let seed = 7;
  const rnd = (): number => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  for (let i = 0; i < 160; i++) out.push([rnd() * 1900 - 950, rnd() * 1800 - 1000, rnd() * 1.4 + 0.3]);
  return out;
})();

/** World-space bounds of the whole map, for "Whole map". */
export const MAP_BOUNDS = (() => {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const [x, y] of Object.values(NODE_XY)) {
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }
  const pad = 70;
  return { minX: minX - pad, minY: minY - pad, maxX: maxX + pad, maxY: maxY + pad };
})();
