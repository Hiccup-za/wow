import { NODE_BY_ID, SOURCES, type RouteNode } from "../data";
import {
  CONFIDENCE_TEXT,
  isArea,
  isChosen,
  levelsOf,
  levelText,
  talentAt,
  trainerAt,
  typeLabel,
  zonesAtLevel,
  zoneForLevel,
  type Choices,
} from "../lib/route";

interface Props {
  node: RouteNode;
  choices: Choices;
  level: number;
  done: boolean;
  onToggleDone: () => void;
  onSetLevel: (level: number) => void;
  onOpen: (id: string) => void;
}

function Section({ title, items, tone, mark, render }: { title: string; items?: string[]; tone: string; mark: string; render?: (s: string) => React.ReactNode }) {
  if (!items || items.length === 0) return null;
  return (
    <section className="tip-section">
      <h3>{title}</h3>
      <ul className={`tip-list ${tone}`}>
        {items.map((it, i) => (
          <li key={i}>
            <span className="mark" aria-hidden="true">
              {mark}
            </span>
            <span>{render ? render(it) : it}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Splits "/way Zone 12.3 45.6" out so it can be shown as a copyable code chip. */
function TravelLine({ text }: { text: string }) {
  const m = text.match(/\/way [^()]+?\d+(\.\d+)? \d+(\.\d+)?/);
  if (!m || m.index === undefined) return <>{text}</>;
  const before = text.slice(0, m.index);
  const after = text.slice(m.index + m[0].length);
  return (
    <>
      {before}
      <button
        type="button"
        className="way-chip"
        title="Copy to clipboard"
        onClick={() => void navigator.clipboard?.writeText(m[0]).catch(() => undefined)}
      >
        {m[0]}
      </button>
      {after}
    </>
  );
}

export function DetailPanel({ node: n, choices, level, done, onToggleDone, onSetLevel, onOpen }: Props) {
  const levels = levelsOf(n);
  const onRoad = isChosen(n.branch, choices);
  const trackName = choices.track === "shadow" ? "Stay Shadow" : "Discipline, respec at 40";

  // Talent point and trainer visits over this node's levels (not for dungeons: their ranges are too wide to be useful).
  const showLevelLines = n.type !== "dungeon";
  const talentLines = showLevelLines
    ? levels.filter((L) => L >= 10).flatMap((L) => {
        const t = talentAt(choices.track, L);
        return t ? [`Level ${L}: ${t}`] : [];
      })
    : [];
  const trainerLines = showLevelLines
    ? levels.flatMap((L) => {
        const t = trainerAt(L);
        return t ? [`Level ${L}: ${t}`] : [];
      })
    : [];

  // For dungeons, quests and milestones: which zones on your road are nearby at that level.
  const at = n.position.atLevel ?? n.levels[0];
  const nearby = !isArea(n) && n.type !== "talent" && n.type !== "disc-talent" ? zonesAtLevel(Math.floor(at), choices) : [];

  const status = done ? "Done" : zoneForLevel(level, choices).id === n.id ? "You're here" : level > n.levels[1] ? "Behind you" : null;
  const uniqueSources = n.sources.filter((s, i, a) => a.indexOf(s) === i);

  return (
    <article className="tooltip" aria-live="polite">
      <header>
        <h2 className="tip-title">
          {n.name}
          {n.rank && (n.type === "talent" || n.type === "disc-talent") ? <span className="tip-rank"> {n.rank}</span> : null}
          {n.isNew ? <span className="new-badge">New in Forever</span> : null}
        </h2>
        <p className="tip-meta">
          <span>{typeLabel(n)}</span>
          <span aria-hidden="true">·</span>
          <span>{levelText(n)}</span>
          {status ? <span className={done ? "ok" : "here"}>{status}</span> : null}
          {!onRoad ? <span className="off">Not on your chosen road</span> : null}
        </p>
      </header>

      <p className="tip-summary">{n.summary}</p>

      <div className="tip-actions">
        <label className="tick">
          <input type="checkbox" checked={done} onChange={onToggleDone} />
          <span>Done</span>
        </label>
        {isArea(n) && n.type !== "cap" && level !== n.levels[0] ? (
          <button type="button" className="stone-btn small" onClick={() => onSetLevel(n.levels[0])}>
            I'm here: set level {n.levels[0]}
          </button>
        ) : null}
      </div>

      <div className="tip-body">
        <Section title="Getting there" items={n.details.travel} tone="parch" mark="›" render={(t) => <TravelLine text={t} />} />
        <Section title={n.type === "dungeon" ? "On the route" : "Quest hubs"} items={n.details.hubs} tone="parch" mark="•" />
        <Section title="Quests to take" items={n.details.takeQuests} tone="white" mark="!" />
        <Section title="Quests to skip" items={n.details.skipQuests} tone="red" mark="✕" />
        <Section title="Items and rewards" items={n.details.items} tone="green" mark="◇" />
        <Section title="Dungeons nearby" items={n.details.dungeons} tone="coral" mark="◈" />
        <Section title={`Talent points · ${trackName}`} items={talentLines} tone="green" mark="◆" />
        <Section title="At the trainer" items={trainerLines} tone="white" mark="✦" />
        {nearby.length > 0 ? (
          <section className="tip-section">
            <h3>Nearby on your road</h3>
            <ul className="tip-list parch">
              {nearby.map((z) => (
                <li key={z.id}>
                  <span className="mark" aria-hidden="true">
                    ›
                  </span>
                  <button type="button" className="link-btn" onClick={() => onOpen(z.id)}>
                    {z.name}, {z.levels[0]}–{z.levels[1]}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <Section title="Notes" items={n.details.notes} tone="parch" mark="›" />
      </div>

      <footer className="tip-foot">
        <p className={`conf conf-${n.confidence}`}>{CONFIDENCE_TEXT[n.confidence]}.</p>
        <p>
          Sources:{" "}
          {uniqueSources.map((id, i) => {
            const s = SOURCES[id as keyof typeof SOURCES];
            if (!s) return null;
            return (
              <span key={id}>
                {i > 0 ? ", " : ""}
                <a href={s.url} target="_blank" rel="noreferrer noopener" title={s.title}>
                  {s.publisher}: {s.title}
                </a>
              </span>
            );
          })}
        </p>
      </footer>
    </article>
  );
}

export const firstSelectable = (id: string | null | undefined): string | null => (id && NODE_BY_ID[id] ? id : null);
