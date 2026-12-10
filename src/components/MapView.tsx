import { memo, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type Ref } from "react";
import { DECISIONS, NODE_BY_ID, NODES, type Branch, type EdgeKind, type LabelSide, type RouteNode } from "../data";
import { DECISION_XY, decisionTether, edgePath, MAP_BOUNDS, NODE_S, NODE_XY, sOfLevel, spiralXY, STARS, TRACK_PATH } from "../lib/layout";
import { nameOf, type Decided } from "../lib/journey";
import { isArea, isChosen, type Choices } from "../lib/route";
import { C, glyphRadius, NodeGlyph, SignpostGlyph } from "./NodeGlyph";

interface View {
  x: number;
  y: number;
  k: number;
}

export interface MapHandle {
  focusNode: (id: string) => void;
  focusHere: () => void;
  wholeMap: () => void;
}

interface Props {
  choices: Choices;
  level: number;
  decided: Decided;
  done: ReadonlySet<string>;
  selectedId: string;
  onSelect: (id: string) => void;
  handle?: Ref<MapHandle>;
}

const K_MIN = 0.2;
const K_MAX = 2.8;
const clampK = (k: number) => Math.min(K_MAX, Math.max(K_MIN, k));

/** Zoom tier decides which labels show; it only changes at thresholds, so React rarely re-renders while zooming. */
const tierOf = (k: number) => (k > 0.62 ? 2 : k > 0.5 ? 1 : 0);

function showLabel(n: RouteNode, tier: number): boolean {
  if (isArea(n) || n.type === "keystone") return true;
  if (n.type === "dungeon" || n.type === "class-quest" || n.type === "milestone") return tier >= 1;
  return tier >= 2;
}

/** Where the "You are here" marker sits: on the road at the player's level, nudged off any zone node. */
function herePoint(level: number): [number, number] {
  let s = sOfLevel(level + 0.5);
  for (const n of NODES) {
    if (n.position.step === undefined) continue;
    const d = s - NODE_S[n.id];
    if (Math.abs(d) < 38) s = NODE_S[n.id] + (level >= 60 ? -38 : 38);
  }
  return spiralXY(s, 0);
}

interface EdgeDraw {
  key: string;
  d: string;
  kind: EdgeKind;
  branch?: Branch;
  from: string;
  to: string;
}

const EDGES: EdgeDraw[] = NODES.flatMap((n) =>
  n.edges.map((e, i) => ({
    key: `${n.id}-${i}`,
    d: edgePath(n, e, NODE_BY_ID[e.to]),
    kind: e.kind,
    branch: e.branch,
    from: n.id,
    to: e.to,
  })),
);

const LEVEL_TICKS = [15, 20, 25, 30, 35, 40, 45, 50, 55].map((L) => {
  const [x, y] = spiralXY(sOfLevel(L), -34);
  return { L, x, y };
});

/** Static background: stars and the stone road. Never re-renders. */
const Backdrop = memo(function Backdrop() {
  return (
    <g>
      {STARS.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} fill={C.parch} opacity={0.18} />
      ))}
      <path d={TRACK_PATH} fill="none" stroke="#3b3122" strokeWidth={10} strokeLinecap="round" opacity={0.55} />
      {LEVEL_TICKS.map(({ L, x, y }) => (
        <text key={L} x={x} y={y + 3} textAnchor="middle" fontSize={9} fill={C.parchDim} opacity={0.7}>
          {L}
        </text>
      ))}
    </g>
  );
});

/** All paths. Re-renders only when the switches or ticks change. */
const Edges = memo(function Edges({ choices, done }: { choices: Choices; done: ReadonlySet<string> }) {
  const lit: React.ReactNode[] = [];
  const unlit: React.ReactNode[] = [];
  for (const e of EDGES) {
    const on =
      isChosen(e.branch, choices) && (e.kind === "spur" || e.kind === "tether" ? isChosen(NODE_BY_ID[e.from].branch, choices) : true);
    const walked = done.has(e.from) && (e.to === "track" || done.has(e.to));
    if (e.kind === "spur") {
      unlit.push(<path key={e.key} d={e.d} fill="none" stroke={C.crimson} strokeWidth={1.8} strokeDasharray="3 4" opacity={on ? 0.75 : 0.3} />);
    } else if (e.kind === "tether") {
      unlit.push(<path key={e.key} d={e.d} fill="none" stroke={C.parchDim} strokeWidth={1.2} strokeDasharray="2 4" opacity={0.55} />);
    } else if (e.kind === "talent") {
      const col = e.branch === "disc" ? C.holy : C.shadow;
      if (on) {
        lit.push(
          <g key={e.key}>
            <path d={e.d} fill="none" stroke={col} strokeWidth={10} opacity={0.14} strokeLinecap="round" />
            <path d={e.d} fill="none" stroke={col} strokeWidth={walked ? 4 : 3} opacity={0.92} strokeLinecap="round" />
          </g>,
        );
      } else {
        unlit.push(<path key={e.key} d={e.d} fill="none" stroke={col} strokeWidth={1.6} strokeDasharray="6 6" opacity={0.35} />);
      }
    } else if (on) {
      lit.push(
        <g key={e.key}>
          <path d={e.d} fill="none" stroke={C.gold} strokeWidth={16} opacity={0.1} strokeLinecap="round" />
          <path d={e.d} fill="none" stroke={C.gold} strokeWidth={9} opacity={0.16} strokeLinecap="round" />
          <path d={e.d} fill="none" stroke={walked ? C.goldBright : C.gold} strokeWidth={walked ? 5.5 : 4} strokeLinecap="round" opacity={walked ? 1 : 0.88} />
        </g>,
      );
    } else {
      unlit.push(<path key={e.key} d={e.d} fill="none" stroke={C.bronze} strokeWidth={2.4} strokeDasharray="8 7" opacity={0.6} />);
    }
  }
  return (
    <g>
      <g>{unlit}</g>
      <g className="lit-paths">{lit}</g>
    </g>
  );
});

/** Text position for a label on one side of a glyph of radius r. Right labels clear the rank badge. */
function labelAt(side: LabelSide | undefined, r: number) {
  switch (side) {
    case "above":
      return { x: 0, y: -(r + 6), textAnchor: "middle", dominantBaseline: "alphabetic" } as const;
    case "left":
      return { x: -(r + 6), y: 0, textAnchor: "end", dominantBaseline: "central" } as const;
    case "right":
      return { x: r + 11, y: 0, textAnchor: "start", dominantBaseline: "central" } as const;
    default:
      return { x: 0, y: r + 6, textAnchor: "middle", dominantBaseline: "hanging" } as const;
  }
}

const labelFill = (n: RouteNode) =>
  n.type === "dungeon" ? "#ffb39a" : n.type === "talent" ? "#d6c2ff" : n.type === "disc-talent" ? "#bfe0ff" : C.parch;

/** All nodes and their labels. */
const Nodes = memo(function Nodes(props: {
  choices: Choices;
  done: ReadonlySet<string>;
  selectedId: string;
  tier: number;
}) {
  const { choices, done, selectedId, tier } = props;
  return (
    <g>
      {NODES.map((n) => {
        const [x, y] = NODE_XY[n.id];
        const dim = !isChosen(n.branch, choices);
        const r = glyphRadius(n);
        return (
          <g
            key={n.id}
            data-node={n.id}
            transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`}
            className="map-node"
            role="button"
            tabIndex={-1}
            aria-label={`${n.name}, ${n.levels[0] === n.levels[1] ? `level ${n.levels[0]}` : `levels ${n.levels[0]} to ${n.levels[1]}`}`}
          >
            <circle r={r + 8} fill="transparent" />
            <NodeGlyph node={n} done={done.has(n.id)} dim={dim} selected={n.id === selectedId} />
            {showLabel(n, tier) ? (
              <text
                {...labelAt(n.position.labelSide, r)}
                className={isArea(n) || n.type === "keystone" ? "map-label map-label-major" : "map-label"}
                fill={labelFill(n)}
                stroke={C.ink}
                paintOrder="stroke"
                opacity={dim ? 0.45 : 1}
              >
                {n.label}
              </text>
            ) : null}
          </g>
        );
      })}
    </g>
  );
});

/** The two forks, drawn as signposts you click to choose. */
const Signposts = memo(function Signposts(props: { choices: Choices; decided: Decided; selectedId: string }) {
  const { choices, decided, selectedId } = props;
  return (
    <g>
      {DECISIONS.map((d) => {
        const [x, y] = DECISION_XY[d.id];
        const made = decided[d.key];
        const pick = d.options.find((o) => o.value === choices[d.key]);
        return (
          <g key={d.id}>
            <path d={decisionTether(d.id, d.forkNodeId)} stroke={d.key === "track" ? C.shadow : C.quest} strokeWidth={1.4} strokeDasharray="2 4" opacity={0.7} fill="none" />
            <g
              data-node={d.id}
              transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`}
              className="map-node signpost"
              role="button"
              tabIndex={-1}
              aria-label={`${d.title} at level ${d.level}`}
            >
              <circle r={28} fill="transparent" />
              <SignpostGlyph decided={made} selected={d.id === selectedId} tone={d.key === "track" ? "shadow" : "gold"} />
              <text {...labelAt(d.position.labelSide, 18)} className="map-label map-label-major" fill={made ? C.parch : C.quest} stroke={C.ink} paintOrder="stroke">
                {made && pick ? pick.label : d.label}
              </text>
            </g>
          </g>
        );
      })}
    </g>
  );
});

function HereMarker({ level }: { level: number }) {
  const [x, y] = herePoint(level);
  return (
    <g transform={`translate(${x.toFixed(1)},${y.toFixed(1)})`} pointerEvents="none">
      <circle r={14} fill="none" stroke={C.tipGreen} strokeWidth={3} className="here-pulse" />
      <circle r={7} fill={C.tipGreen} stroke={C.ink} strokeWidth={2} />
      <g className="here-badge">
        <rect x={-66} y={-15} width={132} height={22} rx={4} fill="#0b1a0b" stroke={C.tipGreen} strokeWidth={1.5} />
        <text y={1} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={C.tipGreen}>
          {`You are here · ${level}`}
        </text>
      </g>
    </g>
  );
}

export function MapView({ choices, decided, level, done, selectedId, onSelect, handle }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const view = useRef<View | null>(null);
  const size = useRef({ w: 0, h: 0 });
  const anim = useRef<number>(0);
  const [tier, setTier] = useState(2);
  const tierRef = useRef(2);

  const apply = useCallback(() => {
    const v = view.current;
    const g = gRef.current;
    const svg = svgRef.current;
    if (!v || !g || !svg) return;
    g.setAttribute("transform", `translate(${v.x.toFixed(2)},${v.y.toFixed(2)}) scale(${v.k.toFixed(4)})`);
    svg.style.setProperty("--ls", String(1 / Math.max(v.k, 0.6)));
    const t = tierOf(v.k);
    if (t !== tierRef.current) {
      tierRef.current = t;
      setTier(t);
    }
  }, []);

  const set = useCallback(
    (v: View) => {
      cancelAnimationFrame(anim.current);
      view.current = { ...v, k: clampK(v.k) };
      apply();
    },
    [apply],
  );

  /** Ease to a view over ~420ms (instant if the user prefers reduced motion). */
  const animateTo = useCallback(
    (target: View) => {
      cancelAnimationFrame(anim.current);
      const from = view.current;
      if (!from || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        view.current = target;
        apply();
        return;
      }
      const t0 = performance.now();
      const dur = 420;
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / dur);
        const e = 1 - Math.pow(1 - t, 3);
        // interpolate zoom in log space so it feels even
        const k = Math.exp(Math.log(from.k) + (Math.log(target.k) - Math.log(from.k)) * e);
        view.current = { k, x: from.x + (target.x - from.x) * e, y: from.y + (target.y - from.y) * e };
        apply();
        if (t < 1) anim.current = requestAnimationFrame(step);
      };
      anim.current = requestAnimationFrame(step);
    },
    [apply],
  );

  const fitView = useCallback((): View => {
    const { w, h } = size.current;
    const bw = MAP_BOUNDS.maxX - MAP_BOUNDS.minX;
    const bh = MAP_BOUNDS.maxY - MAP_BOUNDS.minY;
    const k = clampK(Math.min(w / bw, h / bh));
    const cx = (MAP_BOUNDS.minX + MAP_BOUNDS.maxX) / 2;
    const cy = (MAP_BOUNDS.minY + MAP_BOUNDS.maxY) / 2;
    return { k, x: w / 2 - cx * k, y: h / 2 - cy * k };
  }, []);

  const centreOn = useCallback((p: [number, number], k: number): View => {
    const { w, h } = size.current;
    return { k, x: w / 2 - p[0] * k, y: h / 2 - p[1] * k };
  }, []);

  const levelRef = useRef(level);
  levelRef.current = level;

  useImperativeHandle(
    handle,
    () => ({
      focusNode: (id) => {
        const p = NODE_XY[id] ?? DECISION_XY[id];
        if (p) animateTo(centreOn(p, Math.max(view.current?.k ?? 1, 0.85)));
      },
      focusHere: () => animateTo(centreOn(herePoint(levelRef.current), Math.max(view.current?.k ?? 1, 0.95))),
      wholeMap: () => animateTo(fitView()),
    }),
    [animateTo, centreOn, fitView],
  );

  // Track size; set the first view once we know it.
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const r = entries[0].contentRect;
      const prev = size.current;
      size.current = { w: r.width, h: r.height };
      if (!view.current) {
        view.current = r.width < 760 ? centreOn(herePoint(levelRef.current), 0.85) : fitView();
        apply();
      } else if (prev.w && prev.h) {
        // keep the same world point in the centre when the box resizes
        const v = view.current;
        set({ k: v.k, x: v.x + (r.width - prev.w) / 2, y: v.y + (r.height - prev.h) / 2 });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [apply, centreOn, fitView, set]);

  const zoomAt = useCallback(
    (cx: number, cy: number, f: number) => {
      const v = view.current;
      if (!v) return;
      const k2 = clampK(v.k * f);
      const q = k2 / v.k;
      set({ k: k2, x: cx - (cx - v.x) * q, y: cy - (cy - v.y) * q });
    },
    [set],
  );

  // Wheel and trackpad pinch (ctrlKey). Needs a non-passive listener to stop the page scrolling.
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? r.height : 1;
      const dy = e.deltaY * unit;
      if (e.ctrlKey || e.deltaMode !== 0 || Math.abs(e.deltaX) < 0.5) {
        zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0015)));
      } else {
        // two-finger trackpad scroll: pan
        const v = view.current;
        if (v) set({ ...v, x: v.x - e.deltaX * unit, y: v.y - dy });
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [set, zoomAt]);

  // Pointer pan, pinch and tap.
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(0);
  const downNode = useRef<string | null>(null);
  const pinchDist = useRef(0);

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    cancelAnimationFrame(anim.current);
    const target = e.target as Element;
    svgRef.current?.setPointerCapture(e.pointerId);
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (ptrs.current.size === 1) {
      moved.current = 0;
      downNode.current = target.closest("[data-node]")?.getAttribute("data-node") ?? null;
      svgRef.current?.classList.add("dragging");
    } else {
      downNode.current = null;
      const [a, b] = Array.from(ptrs.current.values());
      pinchDist.current = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const prev = ptrs.current.get(e.pointerId);
    const svg = svgRef.current;
    const v = view.current;
    if (!prev || !svg || !v) return;
    if (ptrs.current.size === 1) {
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      moved.current += Math.abs(dx) + Math.abs(dy);
      ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      set({ ...v, x: v.x + dx, y: v.y + dy });
    } else if (ptrs.current.size === 2) {
      const [a0, b0] = Array.from(ptrs.current.values());
      const mid0 = { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 };
      ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const [a, b] = Array.from(ptrs.current.values());
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const f = pinchDist.current > 0 ? dist / pinchDist.current : 1;
      pinchDist.current = dist;
      moved.current += 10;
      const r = svg.getBoundingClientRect();
      const cx = mid.x - r.left;
      const cy = mid.y - r.top;
      const k2 = clampK(v.k * f);
      const q = k2 / v.k;
      set({ k: k2, x: cx - (cx - v.x) * q + (mid.x - mid0.x), y: cy - (cy - v.y) * q + (mid.y - mid0.y) });
    }
  };

  const onPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    const wasSingle = ptrs.current.size === 1;
    ptrs.current.delete(e.pointerId);
    if (wasSingle && moved.current < 7 && downNode.current && e.type === "pointerup") onSelect(downNode.current);
    if (ptrs.current.size < 2) pinchDist.current = 0;
    if (ptrs.current.size === 0) svgRef.current?.classList.remove("dragging");
    // a lifted finger leaves one pointer: restart its pan from where it is
    downNode.current = null;
  };

  // Keyboard: arrows pan, +/- zoom, 0 whole map, H you are here.
  const onKeyDown = (e: React.KeyboardEvent<SVGSVGElement>) => {
    const v = view.current;
    if (!v) return;
    const { w, h } = size.current;
    const step = 80;
    const map: Record<string, () => void> = {
      ArrowLeft: () => set({ ...v, x: v.x + step }),
      ArrowRight: () => set({ ...v, x: v.x - step }),
      ArrowUp: () => set({ ...v, y: v.y + step }),
      ArrowDown: () => set({ ...v, y: v.y - step }),
      "+": () => zoomAt(w / 2, h / 2, 1.25),
      "=": () => zoomAt(w / 2, h / 2, 1.25),
      "-": () => zoomAt(w / 2, h / 2, 0.8),
      "0": () => animateTo(fitView()),
      h: () => animateTo(centreOn(herePoint(levelRef.current), Math.max(v.k, 0.95))),
    };
    const fn = map[e.key];
    if (fn) {
      e.preventDefault();
      fn();
    }
  };

  const zoomButton = (f: number) => () => {
    const v = view.current;
    if (!v) return;
    const { w, h } = size.current;
    const k2 = clampK(v.k * f);
    const q = k2 / v.k;
    animateTo({ k: k2, x: w / 2 - (w / 2 - v.x) * q, y: h / 2 - (h / 2 - v.y) * q });
  };

  const selectedName = useMemo(() => nameOf(selectedId), [selectedId]);

  return (
    <div ref={wrapRef} className="map-frame">
      <svg
        ref={svgRef}
        className="map-svg"
        tabIndex={0}
        role="application"
        aria-roledescription="levelling map"
        aria-label={`Levelling map. Selected: ${selectedName}. Drag or use the arrow keys to pan, scroll, pinch or press plus and minus to zoom.`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
      >
        <defs>
          <radialGradient id="map-bg" cx="50%" cy="45%" r="75%">
            <stop offset="0%" stopColor="#2a2015" />
            <stop offset="60%" stopColor="#15100b" />
            <stop offset="100%" stopColor="#080605" />
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#map-bg)" />
        <g ref={gRef}>
          <Backdrop />
          <Edges choices={choices} done={done} />
          <Nodes choices={choices} done={done} selectedId={selectedId} tier={tier} />
          <Signposts choices={choices} decided={decided} selectedId={selectedId} />
          <HereMarker level={level} />
        </g>
      </svg>
      <div className="map-zoom">
        <button type="button" className="stone-btn icon" onClick={zoomButton(1.3)} aria-label="Zoom in">
          +
        </button>
        <button type="button" className="stone-btn icon" onClick={zoomButton(1 / 1.3)} aria-label="Zoom out">
          −
        </button>
      </div>
      <div className="map-jump">
        <button type="button" className="stone-btn" onClick={() => animateTo(centreOn(herePoint(levelRef.current), Math.max(view.current?.k ?? 1, 0.95)))}>
          You are here
        </button>
        <button type="button" className="stone-btn" onClick={() => animateTo(fitView())}>
          Whole map
        </button>
      </div>
    </div>
  );
}
