import { NODES, SOURCES, type RouteNode } from "../data";
import { CONFIDENCE_TEXT, isArea, levelShort, roadInOrder, talentAt, zoneForLevel, type Choices } from "../lib/route";
import { clampLevel, type Progress } from "../lib/progress";
import { GlyphSwatch } from "./Controls";

export function ProgressBar(props: {
  progress: Progress;
  onLevel: (l: number) => void;
  onName: (n: string) => void;
  onTickBehind: () => void;
  onReset: () => void;
  ticked: number;
  total: number;
}) {
  const { progress, onLevel, onName, onTickBehind, onReset, ticked, total } = props;
  const pct = ((progress.level - 1) / 59) * 100;
  return (
    <div className="progress">
      <div className="level-box">
        <label htmlFor="level" className="switch-label">
          Your level
        </label>
        <div className="stepper">
          <button type="button" className="stone-btn icon" aria-label="Level down" onClick={() => onLevel(clampLevel(progress.level - 1))}>
            −
          </button>
          <input
            id="level"
            type="number"
            inputMode="numeric"
            min={1}
            max={60}
            value={progress.level}
            onChange={(e) => onLevel(clampLevel(Number(e.target.value)))}
          />
          <button type="button" className="stone-btn icon" aria-label="Level up" onClick={() => onLevel(clampLevel(progress.level + 1))}>
            +
          </button>
        </div>
      </div>
      <div className="xp">
        <div className="xp-bar" role="progressbar" aria-valuemin={1} aria-valuemax={60} aria-valuenow={progress.level} aria-label="Level progress">
          <div className="xp-fill" style={{ width: `${pct}%` }} />
          {[10, 20, 30, 40, 50].map((L) => (
            <span key={L} className="xp-tick" style={{ left: `${((L - 1) / 59) * 100}%` }} />
          ))}
        </div>
        <div className="xp-text">
          <span>
            Level {progress.level} of 60 · {ticked} of {total} stops ticked
          </span>
          <span className="xp-actions">
            <button type="button" className="link-btn" onClick={onTickBehind}>
              Tick everything below {progress.level}
            </button>
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                if (window.confirm("Clear your level, ticks and name on this device?")) onReset();
              }}
            >
              Reset
            </button>
          </span>
        </div>
      </div>
      <div className="name-box">
        <label htmlFor="cname" className="switch-label">
          Character
        </label>
        <input id="cname" type="text" maxLength={24} value={progress.characterName} onChange={(e) => onName(e.target.value)} placeholder="Name" />
      </div>
    </div>
  );
}

export function RoadList(props: {
  choices: Choices;
  level: number;
  done: ReadonlySet<string>;
  selectedId: string;
  onToggle: (id: string) => void;
  onOpen: (id: string) => void;
}) {
  const { choices, level, done, selectedId, onToggle, onOpen } = props;
  const road = roadInOrder(choices);
  const hereId = zoneForLevel(level, choices).id;
  const dungeonsFor = (n: RouteNode) =>
    (n.details.dungeons ?? []).map((d) => d.replace(/\s\d.*$/, "").replace(/:.*$/, "")).join(", ");
  return (
    <section className="road">
      <h2 className="section-title">Your road, in order</h2>
      <p className="section-lede">
        Follows the two switches. Tick stops as you finish them; tap a name to open it on the map.
      </p>
      <ol className="road-list">
        {road.map((n) => {
          const here = n.id === hereId;
          const talents = isArea(n)
            ? Array.from(new Set(Array.from({ length: n.levels[1] - n.levels[0] + 1 }, (_, i) => talentAt(choices.track, n.levels[0] + i)?.replace(/ \d+\/\d+$/, "")).filter(Boolean)))
            : [];
          return (
            <li key={n.id} className={[here ? "here" : "", done.has(n.id) ? "done" : "", n.id === selectedId ? "sel" : ""].join(" ")}>
              <input type="checkbox" aria-label={`Done: ${n.name}`} checked={done.has(n.id)} onChange={() => onToggle(n.id)} />
              <span className="road-lv">{levelShort(n)}</span>
              <span className="road-glyph">
                <GlyphSwatch type={n.type} size={26} done={done.has(n.id)} />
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

export function SourcesPage({ onOpen }: { onOpen: (id: string) => void }) {
  const citedBy = (key: string) => NODES.filter((n) => n.sources.includes(key));
  const byPublisher = Object.entries(SOURCES).sort(([, a], [, b]) => a.publisher.localeCompare(b.publisher) || a.title.localeCompare(b.title));
  const counts = NODES.reduce<Record<string, number>>((acc, n) => ((acc[n.confidence] = (acc[n.confidence] ?? 0) + 1), acc), {});
  return (
    <section className="sources">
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

      <h2 className="section-title">How sure is each stop?</h2>
      <ul className="conf-list">
        {(Object.keys(CONFIDENCE_TEXT) as (keyof typeof CONFIDENCE_TEXT)[]).map((c) => (
          <li key={c}>
            <span className={`conf conf-${c}`}>{CONFIDENCE_TEXT[c]}</span>: {counts[c] ?? 0} stops
          </li>
        ))}
      </ul>

      <h2 className="section-title">What's still unconfirmed</h2>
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
