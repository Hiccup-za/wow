import type { NodeType, RouteNode } from "../data";
import { C, NodeGlyph, SignpostGlyph } from "./NodeGlyph";

const LEGEND: { type: NodeType; label: string; rank?: string }[] = [
  { type: "zone", label: "Zone on the route" },
  { type: "alt-zone", label: "Alternative zone" },
  { type: "dungeon", label: "Optional dungeon" },
  { type: "talent", label: "Talent · Stay Shadow", rank: "5/5" },
  { type: "disc-talent", label: "Talent · Discipline, respec", rank: "5/5" },
  { type: "keystone", label: "Keystone talent" },
  { type: "class-quest", label: "Class quest" },
  { type: "milestone", label: "Milestone" },
];

export function GlyphSwatch({ type, rank, size = 34, done }: { type: NodeType; rank?: string; size?: number; done?: boolean }) {
  const node: Pick<RouteNode, "type" | "levels" | "rank"> = { type, levels: [10, 10], rank };
  const scale = type === "keystone" ? 0.6 : type === "start" || type === "cap" ? 0.48 : 0.82;
  return (
    <svg width={size} height={size} viewBox="-17 -17 34 34" aria-hidden="true" className="swatch">
      <g transform={`scale(${scale})`}>
        <NodeGlyph node={node} done={done} />
      </g>
    </svg>
  );
}

export function Legend() {
  return (
    <ul className="legend" aria-label="Map key">
      {LEGEND.map((l) => (
        <li key={l.type}>
          <span className="swatch-well">
            <GlyphSwatch type={l.type} rank={l.rank} />
          </span>
          {l.label}
        </li>
      ))}
      <li>
        <span className="swatch-well">
          <svg width={34} height={34} viewBox="-20 -20 40 40" aria-hidden="true" className="swatch">
            <SignpostGlyph />
          </svg>
        </span>
        Decision: click to choose
      </li>
      <li>
        <svg width={46} height={16} aria-hidden="true">
          <line x1={2} y1={4} x2={44} y2={4} stroke={C.gold} strokeWidth={4} strokeLinecap="round" />
          <line x1={2} y1={12} x2={44} y2={12} stroke={C.bronze} strokeWidth={2} strokeDasharray="6 5" />
        </svg>
        Chosen road · road not taken
      </li>
    </ul>
  );
}
