import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DECISION_BY_ID, DECISIONS, NODE_BY_ID, type DecisionId, type TalentTrack, type ZoneRoute } from "./data";
import { MapView, type MapHandle } from "./components/MapView";
import { DetailPanel } from "./components/DetailPanel";
import { Legend } from "./components/Controls";
import { RoadList } from "./components/Pages";
import { Rotation } from "./components/Rotation";
import { GlyphDefs } from "./components/NodeGlyph";
import { SiteFooter } from "./components/SiteFooter";
import { JumpModal, type Picks } from "./components/JumpModal";
import { Modal } from "./components/Modal";
import { useProgress } from "./lib/progress";
import { decisionsBy, decisionsToAsk, journeyState, type Stage } from "./lib/journey";
import type { Choices } from "./lib/route";

const known = (id: string) => !!NODE_BY_ID[id] || !!DECISION_BY_ID[id];

/** #/node/<id> opens a stop; #/node/<id>/focus also flies the map there (links from the Sources page); #/road scrolls to the road list. */
function readHash(): { node: string | null; section: string | null; focus: boolean } {
  const h = window.location.hash.replace(/^#\/?/, "");
  const [a, b, c] = h.split("/");
  if (a === "node" && b && known(decodeURIComponent(b))) return { node: decodeURIComponent(b), section: null, focus: c === "focus" };
  if (a === "road") return { node: null, section: a, focus: false };
  return { node: null, section: null, focus: false };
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

  /** Open a node from the list below the map: scroll back up to the map once the panel has re-rendered. */
  const [scrollReq, setScrollReq] = useState<{ id: string } | null>(null);
  const openFromList = useCallback(
    (id: string) => {
      select(id);
      setScrollReq({ id });
    },
    [select],
  );
  // Scrolling in the same tick as the panel swap gets cancelled in Safari when the layout is stacked.
  useEffect(() => {
    if (!scrollReq) return;
    const raf = requestAnimationFrame(() => {
      stageRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      mapRef.current?.focusNode(scrollReq.id);
    });
    return () => cancelAnimationFrame(raf);
  }, [scrollReq]);

  useEffect(() => {
    // On load the stop opens in the panel but the map stays on the whole map, unless the link asks to fly there.
    // The flag comes off the address so a reload doesn't fly again.
    const go = (h: ReturnType<typeof readHash>, fly: boolean) => {
      if (h.node) {
        const id = h.node;
        setSelectedId(id);
        if (h.focus) window.history.replaceState(null, "", `#/node/${encodeURIComponent(id)}`);
        if (fly || h.focus) window.setTimeout(() => mapRef.current?.focusNode(id), 60);
      } else if (h.section) {
        document.getElementById(h.section)?.scrollIntoView({ block: "start" });
      }
    };
    go(initial, false);
    const onHash = () => go(readHash(), true);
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

  /** Clear everything, open the first stop and show the whole map. Asks first. */
  const [confirmingReset, setConfirmingReset] = useState(false);
  const resetAll = useCallback(() => {
    setConfirmingReset(false);
    reset();
    select("teld");
    mapRef.current?.wholeMap();
  }, [reset, select]);

  /** "Start from level N": tick everything up to N, then open the stop you're on and fly the map there. */
  const [jumped, setJumped] = useState(0);
  const doJump = useCallback(
    (level: number, picks: Picks = {}) => {
      jumpToLevel(level, {
        ...(picks.route ? { route: picks.route as ZoneRoute } : {}),
        ...(picks.track ? { track: picks.track as TalentTrack } : {}),
      });
      setJumped((n) => n + 1);
    },
    [jumpToLevel],
  );
  /** Going back, or past a fork you haven't chosen at, opens the jump modal first. */
  const [jumpTo, setJumpTo] = useState<{ level: number; back: boolean } | null>(null);
  const onJump = useCallback(
    (level: number) => {
      const back = level < journey.level;
      if (back || decisionsToAsk(level, progress.decided).length) setJumpTo({ level, back });
      else doJump(level);
    },
    [doJump, journey.level, progress.decided],
  );
  const madePicks: Picks = {
    ...(progress.decided.route ? { route: progress.route } : {}),
    ...(progress.decided.track ? { track: progress.track } : {}),
  };
  useEffect(() => {
    if (!jumped) return;
    select(currentStopId);
    mapRef.current?.focusNode(currentStopId);
    // only after a jump, not whenever the current stop changes
  }, [jumped]);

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
        <div className="eyebrow">
          <a className="home-link" href="/">All guides</a>
          <span aria-hidden="true"> / </span>
          Night Elf Priest · WoW: Forever
        </div>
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
            onReset={() => setConfirmingReset(true)}
            onJump={onJump}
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

      <Rotation track={choices.track} level={journey.level} />

      <RoadList choices={choices} decided={progress.decided} journey={journey} selectedId={selectedId} onOpen={openFromList} />

      <SiteFooter />

      {jumpTo ? (
        <JumpModal
          level={jumpTo.level}
          back={jumpTo.back}
          decisions={decisionsBy(jumpTo.level)}
          initial={madePicks}
          clears={jumpTo.back ? DECISIONS.filter((d) => jumpTo.level < d.level && progress.decided[d.key]) : []}
          onCancel={() => setJumpTo(null)}
          onConfirm={(picks) => {
            setJumpTo(null);
            doJump(jumpTo.level, picks);
          }}
        />
      ) : null}

      {confirmingReset ? (
        <Modal title="Reset all progress?" submitLabel="Reset" danger onSubmit={resetAll} onCancel={() => setConfirmingReset(false)}>
          <p className="modal-text">Every ticked step and both choices are cleared, and you start again at level 1.</p>
        </Modal>
      ) : null}
    </div>
  );
}
