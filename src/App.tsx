import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DECISION_BY_ID, NODE_BY_ID, type DecisionId, type TalentTrack, type ZoneRoute } from "./data";
import { MapView, type MapHandle } from "./components/MapView";
import { DetailPanel } from "./components/DetailPanel";
import { Legend } from "./components/Controls";
import { ProgressBox, RoadList, SourcesSection } from "./components/Pages";
import { GlyphDefs } from "./components/NodeGlyph";
import { useProgress } from "./lib/progress";
import { journeyState, type Stage } from "./lib/journey";
import type { Choices } from "./lib/route";

const known = (id: string) => !!NODE_BY_ID[id] || !!DECISION_BY_ID[id];

/** #/node/<id> opens a stop; #/road and #/sources scroll to those sections. */
function readHash(): { node: string | null; section: string | null } {
  const h = window.location.hash.replace(/^#\/?/, "");
  const [a, b] = h.split("/");
  if (a === "node" && b && known(decodeURIComponent(b))) return { node: decodeURIComponent(b), section: null };
  if (a === "road" || a === "sources") return { node: null, section: a };
  return { node: null, section: null };
}

export default function App() {
  const { progress, toggle, choose, jumpToLevel, reset } = useProgress();
  const choices: Choices = useMemo(() => ({ route: progress.route, track: progress.track }), [progress.route, progress.track]);
  const checked = useMemo(() => new Set(progress.checked), [progress.checked]);
  const journey = useMemo(() => journeyState(choices, checked), [choices, checked]);
  const initial = useMemo(readHash, []);
  const currentStopId = journey.finished ? "cap60" : journey.stages[journey.current].node.id;
  const [selectedId, setSelectedId] = useState<string>(() => initial.node ?? currentStopId);
  const mapRef = useRef<MapHandle>(null);
  const stageRef = useRef<HTMLElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const [legendOpen] = useState(() => !window.matchMedia("(max-width: 699px)").matches);

  const select = useCallback((id: string) => {
    setSelectedId(id);
    window.history.replaceState(null, "", `#/node/${id}`);
  }, []);

  /** Bring the panel's top into view if it has scrolled off the top of the screen. */
  const revealPanel = () => {
    const top = panelRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  /** Open a node from inside the panel: show it on the map too. */
  const open = useCallback(
    (id: string) => {
      select(id);
      mapRef.current?.focusNode(id);
      revealPanel();
    },
    [select],
  );

  /** Open a node from the list below the map: scroll back up to the map. */
  const openFromList = useCallback(
    (id: string) => {
      select(id);
      stageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      window.setTimeout(() => mapRef.current?.focusNode(id), 80);
    },
    [select],
  );

  useEffect(() => {
    const go = (h: ReturnType<typeof readHash>) => {
      if (h.node) {
        const id = h.node;
        setSelectedId(id);
        window.setTimeout(() => mapRef.current?.focusNode(id), 60);
      } else if (h.section) {
        document.getElementById(h.section)?.scrollIntoView({ block: "start" });
      }
    };
    go(initial);
    const onHash = () => go(readHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [initial]);

  /** "Move on": tick the stop off, then open the next one and fly the map there. */
  const onLeave = useCallback(
    (stage: Stage) => {
      toggle(`leave:${stage.node.id}`);
      const next = stage.next?.id ?? "cap60";
      select(next);
      mapRef.current?.focusNode(next);
      revealPanel();
    },
    [toggle, select],
  );

  /** Clear everything and go back to the first stop. */
  const resetAll = useCallback(() => {
    reset();
    select("teld");
    mapRef.current?.focusNode("teld");
  }, [reset, select]);

  const onChoose = useCallback(
    (key: DecisionId, value: string) => {
      if (key === "route") choose("route", value as ZoneRoute);
      else choose("track", value as TalentTrack);
    },
    [choose],
  );

  return (
    <div className="shell">
      <header className="masthead">
        <div className="eyebrow">Night Elf Priest · WoW: Forever</div>
        <h1>Path to 60</h1>
      </header>

      <main className="stage" ref={stageRef}>
        <div className="stage-map">
          <MapView
            handle={mapRef}
            choices={choices}
            decided={progress.decided}
            level={journey.level}
            done={journey.doneNodes}
            selectedId={selectedId}
            onSelect={select}
          />
        </div>
        <aside className="stage-panel" ref={panelRef} aria-label="Selected stop">
          <DetailPanel
            selectedId={selectedId}
            choices={choices}
            decided={progress.decided}
            checked={checked}
            journey={journey}
            onToggle={toggle}
            onLeave={onLeave}
            onChoose={onChoose}
            onOpen={open}
          />
        </aside>
      </main>

      <details className="legend-wrap" open={legendOpen}>
        <summary>Map key</summary>
        <Legend />
      </details>

      <svg width={0} height={0} className="defs-only" aria-hidden="true">
        <defs>
          <GlyphDefs />
        </defs>
      </svg>

      <ProgressBox level={journey.level} onJump={jumpToLevel} onReset={resetAll} />

      <RoadList choices={choices} decided={progress.decided} journey={journey} selectedId={selectedId} onOpen={openFromList} />

      <SourcesSection onOpen={openFromList} />

      <footer className="colophon">
        Progress is saved in this browser only. No accounts, no tracking. Every shape is drawn in SVG and CSS; no Blizzard art is used. World of
        Warcraft is a trademark of Blizzard Entertainment; this is an unofficial fan guide.
      </footer>
    </div>
  );
}
