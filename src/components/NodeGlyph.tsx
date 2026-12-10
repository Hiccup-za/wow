import type { RouteNode } from "../data";

export const C = {
  stone: "#110e0a",
  stone2: "#1e1811",
  gold: "#e7bd5c",
  goldBright: "#ffd877",
  goldDim: "#8a6a33",
  bronze: "#a07a44",
  parch: "#f2e4bd",
  parchDim: "#b9a982",
  crimson: "#d0603f",
  shadow: "#a77ff0",
  holy: "#86c0ef",
  quest: "#f7cc3e",
  green: "#74c878",
  ink: "#0a0806",
  white: "#f5f1e8",
  tipGreen: "#4fe04f",
};

/** Outer radius of a glyph, for hit areas and selection rings. */
export function glyphRadius(n: Pick<RouteNode, "type">): number {
  switch (n.type) {
    case "start":
    case "cap":
      return 32;
    case "keystone":
      return 26;
    case "zone":
    case "alt-zone":
      return 20;
    default:
      return 15;
  }
}

const OCTAGON = Array.from({ length: 8 }, (_, i) => {
  const a = (Math.PI / 4) * i + Math.PI / 8;
  return `${(25 * Math.cos(a)).toFixed(1)},${(25 * Math.sin(a)).toFixed(1)}`;
}).join(" ");

const MOON = "M4 -15 A15 15 0 1 0 4 15 A11 11 0 1 1 4 -15 Z";

interface Props {
  node: Pick<RouteNode, "type" | "levels" | "rank" | "keystoneColour" | "isNew">;
  done?: boolean;
  dim?: boolean;
  selected?: boolean;
}

/** One node's drawing, centred on 0,0. Pure SVG, no filters (keeps panning smooth). */
export function NodeGlyph({ node: n, done = false, dim = false, selected = false }: Props) {
  const r = glyphRadius(n);
  let body: React.ReactNode;

  switch (n.type) {
    case "start":
    case "cap":
      body = (
        <g>
          <circle r={44} fill="url(#halo-gold)" />
          <circle r={30} fill={done ? "#3a2c12" : C.stone2} stroke={C.gold} strokeWidth={4} />
          <circle r={24} fill="none" stroke={C.goldDim} strokeWidth={1.5} />
          <path d={MOON} fill={C.gold} />
        </g>
      );
      break;
    case "zone":
    case "alt-zone": {
      const ring = n.type === "alt-zone" ? C.bronze : C.gold;
      body = (
        <g>
          <circle r={18} fill={done ? "#3a2c12" : C.stone2} stroke={ring} strokeWidth={3} strokeDasharray={n.type === "alt-zone" ? "7 3" : undefined} />
          <circle r={13} fill="none" stroke={C.goldDim} strokeWidth={1.2} />
          <text y={4} textAnchor="middle" fontSize={11} fontWeight={700} fill={C.parch} className="glyph-num">
            {n.levels[0]}
          </text>
        </g>
      );
      break;
    }
    case "dungeon":
      body = (
        <g>
          <rect x={-11} y={-11} width={22} height={22} transform="rotate(45)" fill="#2a120c" stroke={C.crimson} strokeWidth={2.5} />
          <path d="M-5 6 L-5 -1 A5 5 0 0 1 5 -1 L5 6 Z" fill="none" stroke={n.isNew ? C.quest : C.parchDim} strokeWidth={1.6} />
        </g>
      );
      break;
    case "talent":
    case "disc-talent": {
      const shadow = n.type === "talent";
      body = (
        <g>
          <rect x={-13} y={-13} width={26} height={26} rx={4} fill={shadow ? "#24183a" : "#132436"} stroke={done ? C.gold : C.bronze} strokeWidth={2.5} />
          <rect x={-8} y={-8} width={16} height={16} rx={2} fill="none" stroke={shadow ? C.shadow : C.holy} strokeWidth={2} />
          <rect x={3} y={7} width={20} height={12} rx={3} fill={C.ink} stroke={done ? C.tipGreen : C.goldDim} strokeWidth={1} />
          <text x={13} y={16} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={done ? C.tipGreen : C.quest} className="glyph-num">
            {n.rank}
          </text>
        </g>
      );
      break;
    }
    case "keystone": {
      const holy = n.keystoneColour === "holy";
      const col = holy ? C.holy : C.shadow;
      body = (
        <g>
          <circle r={40} fill={holy ? "url(#halo-holy)" : "url(#halo-shadow)"} />
          <polygon points={OCTAGON} fill={holy ? "#10243a" : "#22123a"} stroke={C.gold} strokeWidth={3} />
          <circle r={12} fill="none" stroke={col} strokeWidth={2.5} />
          <circle r={4.5} fill={col} />
        </g>
      );
      break;
    }
    case "class-quest":
      body = (
        <g>
          <circle r={13} fill={C.stone2} stroke={C.quest} strokeWidth={2.5} />
          <text y={6} textAnchor="middle" fontSize={17} fontWeight={800} fill={C.quest}>
            !
          </text>
        </g>
      );
      break;
    case "milestone":
      body = (
        <g>
          <circle r={12} fill={C.stone2} stroke={C.green} strokeWidth={2.5} />
          <path d="M0 -7 L2 -2 L7 0 L2 2 L0 7 L-2 2 L-7 0 L-2 -2 Z" fill={C.green} />
        </g>
      );
      break;
  }

  const showTick = done && n.type !== "talent" && n.type !== "disc-talent";
  return (
    <g opacity={dim ? 0.36 : 1}>
      {selected ? (
        <circle r={r + 8} fill="none" stroke={C.white} strokeWidth={2} strokeDasharray="5 4" className="sel-ring" />
      ) : null}
      {body}
      {showTick ? (
        <g transform={`translate(${r * 0.72},${-r * 0.72})`}>
          <circle r={6.5} fill="#0b1a0b" stroke={C.tipGreen} strokeWidth={1.5} />
          <path d="M-3 0 L-1 2.5 L3.2 -2.5" fill="none" stroke={C.tipGreen} strokeWidth={1.8} strokeLinecap="round" />
        </g>
      ) : null}
    </g>
  );
}

/** A fork in the road: a gilt diamond with a forked arrow. Pulses until you choose. */
export function SignpostGlyph({ decided = false, selected = false, tone = "gold" }: { decided?: boolean; selected?: boolean; tone?: "gold" | "shadow" }) {
  const col = tone === "shadow" ? C.shadow : C.quest;
  return (
    <g>
      {selected ? <circle r={27} fill="none" stroke={C.white} strokeWidth={2} strokeDasharray="5 4" className="sel-ring" /> : null}
      {!decided ? <circle r={20} fill="none" stroke={col} strokeWidth={2} className="choose-pulse" /> : null}
      <rect x={-13} y={-13} width={26} height={26} transform="rotate(45)" rx={3} fill={decided ? "#2a2110" : C.ink} stroke={col} strokeWidth={2.5} />
      <path d="M0 9 V1 M0 1 L-6 -6 M0 1 L6 -6" fill="none" stroke={C.parch} strokeWidth={2} strokeLinecap="round" />
      <path d="M-8.5 -3.5 L-6.5 -7 L-3 -6.5 M8.5 -3.5 L6.5 -7 L3 -6.5" fill="none" stroke={C.parch} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
      {decided ? (
        <g transform="translate(12,-12)">
          <circle r={6.5} fill="#0b1a0b" stroke={C.tipGreen} strokeWidth={1.5} />
          <path d="M-3 0 L-1 2.5 L3.2 -2.5" fill="none" stroke={C.tipGreen} strokeWidth={1.8} strokeLinecap="round" />
        </g>
      ) : null}
    </g>
  );
}

/** Shared gradients the glyphs reference. Render once inside the map's <defs>. */
export function GlyphDefs() {
  return (
    <>
      <radialGradient id="halo-gold">
        <stop offset="0%" stopColor="#e7bd5c" stopOpacity={0.45} />
        <stop offset="100%" stopColor="#e7bd5c" stopOpacity={0} />
      </radialGradient>
      <radialGradient id="halo-shadow">
        <stop offset="0%" stopColor="#a77ff0" stopOpacity={0.5} />
        <stop offset="100%" stopColor="#a77ff0" stopOpacity={0} />
      </radialGradient>
      <radialGradient id="halo-holy">
        <stop offset="0%" stopColor="#86c0ef" stopOpacity={0.5} />
        <stop offset="100%" stopColor="#86c0ef" stopOpacity={0} />
      </radialGradient>
    </>
  );
}
