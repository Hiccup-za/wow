import { useState } from "react";
import { DECISIONS, NODES, ROUTE_DECISION, SOURCES, type Decision, type RouteNode } from "../data";
import type { Decided, JourneyState } from "../lib/journey";
import { CONFIDENCE_TEXT, isArea, levelShort, roadInOrder, talentAt, type Choices } from "../lib/route";
import { clampLevel } from "../lib/progress";
import { GlyphSwatch } from "./Controls";
import { SignpostGlyph } from "./NodeGlyph";

type Row = { kind: "node"; n: RouteNode } | { kind: "decision"; d: Decision };

const dungeonsFor = (n: RouteNode) => (n.details.dungeons ?? []).map((d) => d.replace(/\s\d.*$/, "").replace(/:.*$/, "")).join(", ");

/** "Your road, in order": the plain list, for phones and for a quick read. */
export function RoadList(props: { choices: Choices; decided: Decided; journey: JourneyState; selectedId: string; onOpen: (id: string) => void }) {
  const { choices, decided, journey, selectedId, onOpen } = props;
  const rows: Row[] = [];
  for (const n of roadInOrder(choices)) {
    rows.push({ kind: "node", n });
    // Both forks come at 17, at the end of Darkshore.
    if (n.id === ROUTE_DECISION.forkNodeId) for (const d of DECISIONS) rows.push({ kind: "decision", d });
  }
  const hereId = journey.finished ? "cap60" : journey.stages[journey.current]?.node.id;
  return (
    <section className="road" id="road">
      <h2 className="section-title">Your road, in order</h2>
      <p className="section-lede">Follows your choices. Tap a stop to open it on the map with its steps.</p>
      <ol className="road-list">
        {rows.map((r) => {
          if (r.kind === "decision") {
            const { d } = r;
            const pick = d.options.find((o) => o.value === choices[d.key]);
            return (
              <li key={d.id} className={["decision", decided[d.key] ? "done" : "", d.id === selectedId ? "sel" : ""].join(" ")}>
                <span className="road-lv">{d.level}</span>
                <span className="road-glyph">
                  <svg width={26} height={26} viewBox="-20 -20 40 40" aria-hidden="true">
                    <SignpostGlyph decided={decided[d.key]} tone={d.key === "track" ? "shadow" : "gold"} />
                  </svg>
                </span>
                <span className="road-main">
                  <button type="button" className="road-name" onClick={() => onOpen(d.id)}>
                    {d.title}
                  </button>
                  <span className="road-sub">{decided[d.key] ? `Chosen: ${pick?.label}` : `Not chosen yet. Showing the recommended ${pick?.label}.`}</span>
                </span>
              </li>
            );
          }
          const { n } = r;
          const done = journey.doneNodes.has(n.id);
          const here = n.id === hereId;
          const talents = isArea(n)
            ? Array.from(new Set(Array.from({ length: n.levels[1] - n.levels[0] + 1 }, (_, i) => talentAt(choices.track, n.levels[0] + i)?.replace(/ \d+\/\d+$/, "")).filter(Boolean)))
            : [];
          return (
            <li key={n.id} className={[here ? "here" : "", done ? "done" : "", n.id === selectedId ? "sel" : ""].join(" ")}>
              <span className="road-lv">{levelShort(n)}</span>
              <span className="road-glyph">
                <GlyphSwatch type={n.type} size={26} done={done} />
              </span>
              <span className="road-main">
                <button type="button" className="road-name" onClick={() => onOpen(n.id)}>
                  {n.name}
                  {n.isNew ? <span className="new-badge">New</span> : null}
                  {here ? <span className="here-badge-inline">You're here</span> : null}
                </button>
                {dungeonsFor(n) ? <span className="road-sub">Dungeons: {dungeonsFor(n)}</span> : null}
                {talents.length ? <span className="road-sub talent">Talents: {talents.join(", ")}</span> : null}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Name, "I'm already level N", and start over. */
export function CharacterBox(props: { name: string; level: number; onName: (n: string) => void; onJump: (level: number) => void; onReset: () => void }) {
  const { name, level, onName, onJump, onReset } = props;
  const [jump, setJump] = useState(String(level));
  return (
    <section className="character" id="character">
      <h2 className="section-title">Your character</h2>
      <div className="char-row">
        <label className="field">
          <span>Name</span>
          <input id="cname" type="text" maxLength={24} value={name} onChange={(e) => onName(e.target.value)} placeholder="Name" />
        </label>
        <form
          className="field jump"
          onSubmit={(e) => {
            e.preventDefault();
            const L = clampLevel(Number(jump));
            if (window.confirm(`Tick every step up to level ${L}? Steps beyond it are unticked.`)) onJump(L);
          }}
        >
          <label htmlFor="jump">Already levelling? Start from level</label>
          <span className="jump-row">
            <input id="jump" type="number" inputMode="numeric" min={1} max={60} value={jump} onChange={(e) => setJump(e.target.value)} />
            <button type="submit" className="stone-btn small">
              Jump
            </button>
          </span>
        </form>
        <button
          type="button"
          className="link-btn small"
          onClick={() => {
            if (window.confirm("Start the journey again from level 1? Your ticks and choices on this device are cleared.")) onReset();
          }}
        >
          Start over
        </button>
      </div>
    </section>
  );
}

export function SourcesSection({ onOpen }: { onOpen: (id: string) => void }) {
  const citedBy = (key: string) => NODES.filter((n) => n.sources.includes(key));
  const byPublisher = Object.entries(SOURCES).sort(([, a], [, b]) => a.publisher.localeCompare(b.publisher) || a.title.localeCompare(b.title));
  const counts = NODES.reduce<Record<string, number>>((acc, n) => ((acc[n.confidence] = (acc[n.confidence] ?? 0) + 1), acc), {});
  return (
    <section className="sources" id="sources">
      <h2 className="section-title">Sources</h2>
      <p className="section-lede">
        Every link the map cites, and the stops that lean on it. WoW: Forever differs from Classic and from retail, so where a fact hasn't been
        confirmed for Forever it's labelled, or left out.
      </p>
      <ul className="source-list">
        {byPublisher.map(([key, s]) => {
          const nodes = citedBy(key);
          return (
            <li key={key}>
              <a href={s.url} target="_blank" rel="noreferrer noopener">
                <span className="src-pub">{s.publisher}</span> · {s.title}
              </a>
              <span className="src-url">{s.url}</span>
              {nodes.length ? (
                <span className="src-cited">
                  Cited by{" "}
                  {nodes.map((n, i) => (
                    <span key={n.id}>
                      {i > 0 ? ", " : ""}
                      <button type="button" className="link-btn" onClick={() => onOpen(n.id)}>
                        {n.label}
                      </button>
                    </span>
                  ))}
                </span>
              ) : (
                <span className="src-cited">General reference</span>
              )}
            </li>
          );
        })}
      </ul>

      <h3 className="sub-title">How sure is each stop?</h3>
      <ul className="conf-list">
        {(Object.keys(CONFIDENCE_TEXT) as (keyof typeof CONFIDENCE_TEXT)[]).map((c) => (
          <li key={c}>
            <span className={`conf conf-${c}`}>{CONFIDENCE_TEXT[c]}</span>: {counts[c] ?? 0} stops
          </li>
        ))}
      </ul>

      <h3 className="sub-title">What's still unconfirmed</h3>
      <div className="prose">
        <p>
          The Wetlands quest names come from Forever Mastery's Wetlands guide, which says itself that all 50 of its quests are Classic data, with
          none yet confirmed in Forever. They're labelled unconfirmed / Classic-based wherever they appear.
        </p>
        <p>
          From 30 onwards the stops follow WowHandbook's Alliance route with its hubs and quest counts. Duskwood, Stranglethorn, Desolace, the
          Badlands, Dustwallow, Tanaris, Searing Gorge and Silithus now list the quests from WowHandbook's zone guides. Those guides cover a
          whole zone rather than one visit, and nobody has checked the lists in game yet. Riverglades, the Hinterlands, Shen'dralas, Feralas,
          Un'Goro, Azshara, the Burning Steppes, Felwood, Winterspring, the Plaguelands, Mount Hyjal and the late Wetlands and Hillsbrad stop
          still have hubs only: no quest names were verified for them.
        </p>
        <p>
          Wowhead's and Mobalytics' Forever pages block automated reading, so details credited to them come from the original prototype's
          research, not a fresh check. Item drop rates and dungeon loot tables are left out on purpose.
        </p>
      </div>
    </section>
  );
}
