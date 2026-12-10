import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { NODE_BY_ID, NODES } from "./data";
import { MapView, type MapHandle } from "./components/MapView";
import { DetailPanel } from "./components/DetailPanel";
import { Legend, Switch } from "./components/Controls";
import { ProgressBar, RoadList, SourcesPage } from "./components/Pages";
import { GlyphDefs } from "./components/NodeGlyph";
import { useProgress } from "./lib/progress";
import { isChosen, roadInOrder, zoneForLevel, type Choices } from "./lib/route";

type Tab = "map" | "road" | "sources";

/** #/map, #/road, #/sources, or #/node/<id> (the map with a node open). */
function readHash(): { tab: Tab; node: string | null } {
  const h = window.location.hash.replace(/^#\/?/, "");
  const [a, b] = h.split("/");
  if (a === "road" || a === "sources") return { tab: a, node: null };
  if (a === "node" && b && NODE_BY_ID[decodeURIComponent(b)]) return { tab: "map", node: decodeURIComponent(b) };
  return { tab: "map", node: null };
}

export default function App() {
  const { progress, update, toggleDone, markDone, reset } = useProgress();
  const initial = useMemo(readHash, []);
  const [tab, setTab] = useState<Tab>(initial.tab);
  const choices: Choices = useMemo(() => ({ route: progress.route, track: progress.track }), [progress.route, progress.track]);
  const [selectedId, setSelectedId] = useState<string>(() => initial.node ?? zoneForLevel(progress.level, choices).id);
  const done = useMemo(() => new Set(progress.done), [progress.done]);
  const mapRef = useRef<MapHandle>(null);
  const [legendOpen] = useState(() => !window.matchMedia("(max-width: 699px)").matches);
  const pendingFocus = useRef<string | null>(initial.node);

  useEffect(() => {
    const onHash = () => {
      const h = readHash();
      setTab(h.tab);
      if (h.node) {
        setSelectedId(h.node);
        pendingFocus.current = h.node;
      }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // When the map mounts (or we switch back to it) with a node to show, fly there.
  useEffect(() => {
    if (tab !== "map" || !pendingFocus.current) return;
    const id = pendingFocus.current;
    pendingFocus.current = null;
    const t = window.setTimeout(() => mapRef.current?.focusNode(id), 60);
    return () => window.clearTimeout(t);
  }, [tab]);

  const go = (t: Tab) => {
    setTab(t);
    const hash = t === "map" ? `#/node/${selectedId}` : `#/${t}`;
    if (window.location.hash !== hash) window.history.replaceState(null, "", hash);
    window.scrollTo({ top: 0 });
  };

  const select = useCallback((id: string) => {
    setSelectedId(id);
    window.history.replaceState(null, "", `#/node/${id}`);
  }, []);

  /** From the list, the sources page or a "nearby" link: show the node on the map. */
  const open = useCallback(
    (id: string) => {
      select(id);
      if (tab === "map") {
        mapRef.current?.focusNode(id);
        document.getElementById("detail")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      } else {
        pendingFocus.current = id;
        setTab("map");
        window.scrollTo({ top: 0 });
      }
    },
    [select, tab],
  );

  const setLevel = (level: number) => update({ level });

  const tickBehind = () => {
    const ids = NODES.filter((n) => isChosen(n.branch, choices) && n.type !== "dungeon" && n.levels[1] < progress.level).map((n) => n.id);
    markDone(ids);
  };

  const road = roadInOrder(choices);
  const ticked = road.filter((n) => done.has(n.id)).length;
  const selected = NODE_BY_ID[selectedId] ?? NODES[0];
  const name = progress.characterName.trim();

  return (
    <div className="shell">
      <svg width={0} height={0} className="defs-only" aria-hidden="true">
        <defs>
          <GlyphDefs />
        </defs>
      </svg>

      <header className="masthead">
        <div className="eyebrow">{name ? `${name} · ` : ""}Night Elf Priest · WoW: Forever</div>
        <h1>
          Path to <span className="sixty">60</span>
        </h1>
        <p className="lede">
          The gold road is the recommended route from Teldrassil to the level cap. Tap any node for its quests, skips, talent points and
          trainer visits. Drag to pan; scroll or pinch to zoom.
        </p>
      </header>

      <nav className="tabs" aria-label="Views">
        {(
          [
            ["map", "Map"],
            ["road", "Your road"],
            ["sources", "Sources"],
          ] as const
        ).map(([t, label]) => (
          <button key={t} type="button" className={tab === t ? "on" : ""} aria-current={tab === t ? "page" : undefined} onClick={() => go(t)}>
            {label}
          </button>
        ))}
      </nav>

      {tab !== "sources" ? (
        <div className="controls">
          <Switch
            label="Route at 17–23"
            value={progress.route}
            onChange={(route) => update({ route })}
            options={[
              { value: "east", label: "East", hint: "Loch Modan, Redridge, Westfall" },
              { value: "kal", label: "Stay on Kalimdor", hint: "Darkshore, Ashenvale, Stonetalon" },
            ]}
          />
          <Switch
            label="Talents from 17"
            value={progress.track}
            onChange={(track) => update({ track })}
            options={[
              { value: "shadow", label: "Stay Shadow", hint: "Shadowform at 42" },
              { value: "disc", label: "Discipline", hint: "Respec to Shadow at 40" },
            ]}
          />
          <ProgressBar
            progress={progress}
            onLevel={setLevel}
            onName={(characterName) => update({ characterName })}
            onTickBehind={tickBehind}
            onReset={reset}
            ticked={ticked}
            total={road.length}
          />
        </div>
      ) : null}

      {tab === "map" ? (
        <>
          <main className="stage">
            <div className="stage-map">
              <MapView
                handle={mapRef}
                choices={choices}
                level={progress.level}
                done={done}
                selectedId={selected.id}
                onSelect={select}
                name={name}
              />
              <details className="legend-wrap" open={legendOpen}>
                <summary>Map key</summary>
                <Legend />
              </details>
            </div>
            <aside className="stage-panel" id="detail" aria-label="Selected stop">
              <DetailPanel
                node={selected}
                choices={choices}
                level={progress.level}
                done={done.has(selected.id)}
                onToggleDone={() => toggleDone(selected.id)}
                onSetLevel={setLevel}
                onOpen={open}
              />
            </aside>
          </main>
        </>
      ) : null}

      {tab === "road" ? (
        <RoadList choices={choices} level={progress.level} done={done} selectedId={selected.id} onToggle={toggleDone} onOpen={open} />
      ) : null}

      {tab === "sources" ? <SourcesPage onOpen={open} /> : null}

      <footer className="colophon">
        Progress is saved in this browser only. No accounts, no tracking. Every shape is drawn in SVG and CSS; no Blizzard art is used.
        World of Warcraft is a trademark of Blizzard Entertainment; this is an unofficial fan guide.
      </footer>
    </div>
  );
}
