import { useId } from "react";
import type { NodeType, RouteNode } from "../data";
import { C, NodeGlyph } from "./NodeGlyph";

interface Option<T extends string> {
  value: T;
  label: string;
  hint?: string;
}

/** A two-or-more-way toggle, styled as a stone and gilt switch. Keyboard: arrow keys move between options. */
export function Switch<T extends string>(props: {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  const id = useId();
  const { label, options, value, onChange } = props;
  const move = (dir: number) => {
    const i = options.findIndex((o) => o.value === value);
    onChange(options[(i + dir + options.length) % options.length].value);
  };
  return (
    <div className="switch">
      <div className="switch-label" id={id}>
        {label}
      </div>
      <div
        className="switch-track"
        role="radiogroup"
        aria-labelledby={id}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowDown") {
            e.preventDefault();
            move(1);
          } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
            e.preventDefault();
            move(-1);
          }
        }}
      >
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={o.value === value}
            tabIndex={o.value === value ? 0 : -1}
            className={o.value === value ? "on" : ""}
            onClick={() => onChange(o.value)}
          >
            <span className="opt-label">{o.label}</span>
            {o.hint ? <span className="opt-hint">{o.hint}</span> : null}
          </button>
        ))}
      </div>
    </div>
  );
}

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
        <svg width={46} height={16} aria-hidden="true">
          <line x1={2} y1={4} x2={44} y2={4} stroke={C.gold} strokeWidth={4} strokeLinecap="round" />
          <line x1={2} y1={12} x2={44} y2={12} stroke={C.bronze} strokeWidth={2} strokeDasharray="6 5" />
        </svg>
        Chosen road · road not taken
      </li>
    </ul>
  );
}
