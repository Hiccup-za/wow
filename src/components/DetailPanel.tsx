import { useEffect, useRef, useState } from "react";
import { Pencil, RotateCcw } from "lucide-react";
import { DECISION_BY_ID, NODE_BY_ID, ROUTE_DECISION, SOURCES, TRACK_DECISION, type Decision, type DecisionId, type RouteNode } from "../data";
import { isStepDone, lockedSteps, stageForNode, type Decided, type JourneyState, type Stage, type Step } from "../lib/journey";
import { clampLevel } from "../lib/progress";
import { CONFIDENCE_TEXT, isArea, isChosen, levelsOf, levelText, talentAt, trainerAt, typeLabel, type Choices } from "../lib/route";

export type ChooseFn = (key: DecisionId, value: string) => void;

interface Props {
  selectedId: string;
  choices: Choices;
  decided: Decided;
  checked: ReadonlySet<string>;
  journey: JourneyState;
  onToggle: (id: string) => void;
  onLeave: (stage: Stage) => void;
  onChoose: ChooseFn;
  onOpen: (id: string) => void;
  onReset: () => void;
  onJump: (level: number) => void;
}

/* ---------- small pieces ---------- */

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

/** Splits "/way Zone 12.3 45.6" out so it can be copied with one tap. */
function TravelLine({ text }: { text: string }) {
  const m = text.match(/\/way [^()]+?\d+(\.\d+)? \d+(\.\d+)?/);
  if (!m || m.index === undefined) return <>{text}</>;
  return (
    <>
      {text.slice(0, m.index)}
      <button type="button" className="way-chip" title="Copy to clipboard" onClick={() => void navigator.clipboard?.writeText(m[0]).catch(() => undefined)}>
        {m[0]}
      </button>
      {text.slice(m.index + m[0].length)}
    </>
  );
}

function Sources({ ids, confidence }: { ids: readonly string[]; confidence: RouteNode["confidence"] }) {
  const unique = ids.filter((s, i, a) => a.indexOf(s) === i);
  return (
    <footer className="tip-foot">
      <p className={`conf conf-${confidence}`}>{CONFIDENCE_TEXT[confidence]}.</p>
      <p>
        Sources:{" "}
        {unique.map((id, i) => {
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
  );
}

/** The two roads of a fork as buttons. Used in the checklist and on the signpost's own panel. */
function Choice({ d, choices, decided, onChoose, onOpen, full }: { d: Decision; choices: Choices; decided: Decided; onChoose: ChooseFn; onOpen: (id: string) => void; full?: boolean }) {
  const current = choices[d.key];
  const made = decided[d.key];
  return (
    <div className={`choice ${full ? "full" : ""}`}>
      <div className="choice-opts" role="radiogroup" aria-label={d.title}>
        {d.options.map((o) => {
          const on = made && o.value === current;
          return (
            <div key={o.value} className={`choice-opt ${on ? "on" : ""}`}>
              <button type="button" role="radio" aria-checked={on} className="choice-btn" onClick={() => onChoose(d.key, o.value)}>
                <span className="choice-label">{o.label}</span>
                {o.value === d.recommended ? <span className="rec">Recommended</span> : null}
                <span className="choice-hint">{o.hint}</span>
                {full ? (
                  <ul className="choice-points">
                    {o.points.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                ) : null}
                <span className="choice-cta">{on ? "✓ Your choice" : made ? "Switch to this" : "Choose this"}</span>
              </button>
              {full ? (
                <button type="button" className="link-btn small" onClick={() => onOpen(o.firstNodeId)}>
                  First stop: {NODE_BY_ID[o.firstNodeId]?.name}
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
      {!full ? (
        <button type="button" className="link-btn small" onClick={() => onOpen(d.id)}>
          Compare both roads
        </button>
      ) : null}
    </div>
  );
}

/* ---------- the checklist for one stop ---------- */

const GROUPS: Record<string, string> = {
  travel: "Getting there",
  quest: "Quests to take",
  level: "Levels, talents and training",
  dungeon: "Optional dungeons",
  leave: "Moving on",
};
const groupOf = (s: Step) =>
  s.kind === "task" || (s.kind === "decision" && s.decision?.key === "track") ? "level" : s.kind === "decision" ? "leave" : s.kind;

function StepLines({ lines }: { lines?: string[] }) {
  if (!lines?.length) return null;
  return (
    <ul className="step-lines">
      {lines.map((l) => (
        <li key={l}>
          <TravelLine text={l} />
        </li>
      ))}
    </ul>
  );
}

function Checklist(props: Props & { stage: Stage }) {
  const { stage, journey, checked, decided, choices, onToggle, onLeave, onChoose, onOpen } = props;
  const locked = lockedSteps(stage, journey.current, decided);
  const isCurrent = stage.index === journey.current;
  const isPast = stage.index < journey.current;
  const required = stage.steps.filter((s) => !s.optional && s.kind !== "leave");
  const ticked = required.filter((s) => isStepDone(s, checked, decided)).length;
  const nextId = isCurrent ? stage.steps.find((s) => !s.optional && !locked.has(s.id) && !isStepDone(s, checked, decided))?.id : undefined;
  const prev = journey.stages[stage.index - 1];

  const items: React.ReactNode[] = [];
  let lastGroup = "";
  for (const s of stage.steps) {
    const g = groupOf(s);
    if (g !== lastGroup) items.push(<li key={`g-${g}`} className="step-group">{GROUPS[g]}</li>);
    lastGroup = g;
    const isLocked = locked.has(s.id);
    const doneHere = isStepDone(s, checked, decided);

    if (s.kind === "decision" && s.decision) {
      items.push(
        <li key={s.id} className={`step decision ${doneHere ? "done" : ""} ${s.id === nextId ? "next" : ""}`}>
          <div className="step-title">
            {s.decision.title} at {s.decision.level}
            {s.id === nextId ? <span className="next-tag">Next</span> : null}
          </div>
          <p className="step-note">{s.decision.question}</p>
          {stage.index <= journey.current ? <Choice d={s.decision} choices={choices} decided={decided} onChoose={onChoose} onOpen={onOpen} /> : null}
        </li>,
      );
    } else if (s.kind === "leave") {
      items.push(
        <li key={s.id} className="step leave">
          <StepLines lines={s.lines} />
          {isPast ? (
            <p className="left-note">
              <span className="ok">✓ Moved on.</span>{" "}
              <button type="button" className="link-btn small" onClick={() => onToggle(s.id)}>
                Reopen this stop
              </button>
            </p>
          ) : (
            <button type="button" className="move-on" disabled={isLocked || !isCurrent} onClick={() => onLeave(stage)}>
              {s.title} <span aria-hidden="true">›</span>
            </button>
          )}
          {isCurrent && isLocked ? <p className="soft-note">Make the choice above first.</p> : null}
          {isCurrent && !isLocked && ticked < required.length ? (
            <p className="soft-note">
              {required.length - ticked} {required.length - ticked === 1 ? "step" : "steps"} not ticked yet. You can still move on.
            </p>
          ) : null}
        </li>,
      );
    } else {
      items.push(
        <li key={s.id} className={`step ${s.kind} ${doneHere ? "done" : ""} ${isLocked ? "locked" : ""} ${s.id === nextId ? "next" : ""}`}>
          <label>
            <input type="checkbox" checked={doneHere} disabled={isLocked} onChange={() => onToggle(s.id)} />
            <span className="step-title">
              {s.title}
              {s.id === nextId ? <span className="next-tag">Next</span> : null}
            </span>
          </label>
          <StepLines lines={s.lines} />
          {s.nodeId && (s.kind === "task" || s.kind === "dungeon") ? (
            <button type="button" className="link-btn small step-more" onClick={() => onOpen(s.nodeId!)}>
              Details
            </button>
          ) : null}
        </li>,
      );
    }
  }

  return (
    <section className={`checklist ${isCurrent ? "current" : isPast ? "past" : "future"}`} aria-label={`Steps for ${stage.node.name}`}>
      <div className="checklist-head">
        <h3>{isCurrent ? "Your steps here" : isPast ? "Done here" : "Coming up"}</h3>
        <span className="count">
          {ticked} of {required.length} ticked
        </span>
      </div>
      {!isCurrent && !isPast && prev ? <p className="soft-note">Unlocks when you move on from {prev.node.name}.</p> : null}
      <ol className="steps">{items}</ol>
    </section>
  );
}

/* ---------- panels ---------- */

function DecisionPanel(props: Props & { d: Decision }) {
  const { d, choices, decided, onChoose, onOpen } = props;
  const made = decided[d.key];
  return (
    <>
      <header>
        <h2 className="tip-title">{d.title}</h2>
        <p className="tip-meta">
          <span>Decision</span>
          <span aria-hidden="true">·</span>
          <span>Level {d.level}</span>
          {made ? <span className="ok">Chosen</span> : <span className="here">Not chosen yet</span>}
        </p>
      </header>
      <p className="tip-summary">{d.question}</p>
      <Choice d={d} choices={choices} decided={decided} onChoose={onChoose} onOpen={onOpen} full />
      <p className="soft-note">You can change your mind later. The map, your checklist and your road all follow the choice.</p>
      <Sources ids={d.sources} confidence={d.confidence} />
    </>
  );
}

const decisionFor = (n: RouteNode): Decision | null =>
  n.branch === "east" || n.branch === "kal" ? ROUTE_DECISION : n.branch === "shadow" || n.branch === "disc" ? TRACK_DECISION : null;

function NodePanel(props: Props & { n: RouteNode }) {
  const { n, choices, decided, checked, journey, onToggle, onChoose, onOpen } = props;
  const onRoad = isChosen(n.branch, choices);
  const stage = onRoad ? stageForNode(journey.stages, n) : null;
  const ownStage = stage && stage.node.id === n.id ? stage : null;
  const done = journey.doneNodes.has(n.id);
  const here = ownStage && ownStage.index === journey.current;
  const status = done ? "Done" : here ? "You're here" : null;
  // A talent node on one route shows that route's points, whichever route you're on.
  const track = n.branch === "shadow" || n.branch === "disc" ? n.branch : choices.track;
  const trackName = TRACK_DECISION.options.find((o) => o.value === track)?.label ?? track;
  const d = decisionFor(n);
  const option = d?.options.find((o) => o.value === n.branch);

  // Off the checklist (talents, or roads you didn't take), show the level-by-level plan read-only.
  const showLevelLines = !ownStage && n.type !== "dungeon" && n.type !== "class-quest" && n.type !== "milestone";
  const talentLines = showLevelLines
    ? levelsOf(n)
        .filter((L) => L >= 10)
        .flatMap((L) => {
          const t = talentAt(track, L);
          return t ? [`${onRoad && checked.has(`lvl:${L}`) ? "✓ " : ""}Level ${L}: ${t}`] : [];
        })
    : [];
  const trainerLines =
    showLevelLines && isArea(n)
      ? levelsOf(n).flatMap((L) => {
          const t = trainerAt(L);
          return t ? [`Level ${L}: ${t}`] : [];
        })
      : [];
  const taskStep = stage?.steps.find((s) => s.nodeId === n.id && (s.kind === "task" || s.kind === "dungeon"));
  const ahead = stage ? stage.index > journey.current : false;

  return (
    <>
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
        </p>
      </header>

      <p className="tip-summary">{n.summary}</p>

      {!onRoad && d && option ? (
        <div className="offroad">
          <p>
            Not on your road. This stop is on <strong>{option.label}</strong>
            {decided[d.key] ? "." : ", and you haven't chosen yet."}
          </p>
          <div className="offroad-actions">
            <button type="button" className="stone-btn small" onClick={() => onChoose(d.key, option.value)}>
              Take this road instead
            </button>
            <button type="button" className="link-btn small" onClick={() => onOpen(d.id)}>
              Compare both
            </button>
          </div>
        </div>
      ) : null}

      {stage && !ownStage ? (
        <div className="during">
          {taskStep ? (
            <label className={`tick ${ahead ? "locked" : ""}`}>
              <input type="checkbox" checked={checked.has(taskStep.id)} disabled={ahead} onChange={() => onToggle(taskStep.id)} />
              <span>{n.type === "dungeon" ? "Done (optional)" : "Done"}</span>
            </label>
          ) : null}
          <span>
            {n.type === "talent" || n.type === "disc-talent" || n.type === "keystone" ? "Points spent during " : "Happens during "}
            <button type="button" className="link-btn" onClick={() => onOpen(stage.node.id)}>
              {stage.node.name}
            </button>
            {stage.index === journey.current ? ", where you are now" : ""}.
          </span>
        </div>
      ) : null}

      {ownStage ? <Checklist {...props} stage={ownStage} /> : null}

      <div className="tip-body">
        {!ownStage ? <Section title="Getting there" items={n.details.travel} tone="parch" mark="›" render={(t) => <TravelLine text={t} />} /> : null}
        <Section title={n.type === "dungeon" ? "On the route" : "Quest hubs"} items={n.details.hubs} tone="parch" mark="•" />
        {!ownStage ? <Section title="Quests to take" items={n.details.takeQuests} tone="white" mark="!" /> : null}
        <Section title="Quests to skip" items={n.details.skipQuests} tone="red" mark="✕" />
        <Section title="Items and rewards" items={n.details.items} tone="green" mark="◇" />
        <Section title="Dungeons nearby" items={n.details.dungeons} tone="coral" mark="◈" />
        <Section title={`Talent points · ${trackName}`} items={talentLines} tone="green" mark="◆" />
        <Section title="At the trainer" items={trainerLines} tone="white" mark="✦" />
        <Section title="Notes" items={n.details.notes} tone="parch" mark="›" />
      </div>

      <Sources ids={n.sources} confidence={n.confidence} />
    </>
  );
}

/** Where you are on the whole journey, always at the top of the panel. */
function JourneyBar(props: { journey: JourneyState; selectedId: string; onOpen: (id: string) => void; editing: boolean; onEdit: () => void }) {
  const { journey, selectedId, onOpen, editing, onEdit } = props;
  const { stages, current, finished, level } = journey;
  const stop = stages[current];
  const pct = ((level - 1) / 59) * 100;
  return (
    <div className="journey-bar">
      <div className="jb-row">
        <button
          type="button"
          className="jb-level"
          aria-expanded={editing}
          aria-controls="jb-jump"
          title="Start from a level"
          onClick={onEdit}
        >
          Level {level}
          <Pencil size={12} strokeWidth={2.2} aria-hidden="true" />
        </button>
        <span className="jb-where">
          {finished ? (
            "Level 60. The road is done."
          ) : (
            <>
              Stop {current + 1} of {stages.length}: <strong>{stop.node.name}</strong>
            </>
          )}
        </span>
        {!finished && selectedId !== stop.node.id ? (
          <button type="button" className="link-btn small" onClick={() => onOpen(stop.node.id)}>
            Back to your stop
          </button>
        ) : null}
      </div>
      <div className="jb-bar" role="progressbar" aria-label="Level progress" aria-valuemin={1} aria-valuemax={60} aria-valuenow={level}>
        <div style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** "Start from level N", under the journey bar. */
function JumpForm({ level, onJump, onReset, onClose }: { level: number; onJump: (level: number) => void; onReset: () => void; onClose: () => void }) {
  const [value, setValue] = useState(String(level));
  return (
    <form
      id="jb-jump"
      className="jb-jump"
      onSubmit={(e) => {
        e.preventDefault();
        const L = clampLevel(Number(value));
        if (L < level && !window.confirm(`Go back to level ${L}? Every step after level ${L} is unticked.`)) return;
        onClose();
        if (L !== level) onJump(L);
      }}
    >
      <label htmlFor="jb-jump-input">Start from level</label>
      <input
        id="jb-jump-input"
        type="number"
        inputMode="numeric"
        min={1}
        max={60}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
        }}
      />
      <button type="submit" className="stone-btn small">
        Start here
      </button>
      <button
        type="button"
        className="reset-btn"
        aria-label="Reset all progress"
        title="Reset all progress"
        onClick={() => {
          if (window.confirm("Reset all progress? Every ticked step and both choices are cleared, and you start again at level 1.")) {
            onClose();
            onReset();
          }
        }}
      >
        <RotateCcw size={15} strokeWidth={2} aria-hidden="true" />
      </button>
      <button type="button" className="stone-btn small jb-cancel" onClick={onClose}>
        Cancel
      </button>
    </form>
  );
}

export function DetailPanel(props: Props) {
  const [editingLevel, setEditingLevel] = useState(false);
  const d = DECISION_BY_ID[props.selectedId];
  const n = NODE_BY_ID[props.selectedId];
  const tipRef = useRef<HTMLElement>(null);
  // a new stop starts at its top
  useEffect(() => {
    if (tipRef.current) tipRef.current.scrollTop = 0;
  }, [props.selectedId]);
  return (
    <div className="panel">
      <div className="jb-wrap">
        <JourneyBar
          journey={props.journey}
          selectedId={props.selectedId}
          onOpen={props.onOpen}
          editing={editingLevel}
          onEdit={() => setEditingLevel((e) => !e)}
        />
      </div>
      {editingLevel ? (
        <JumpForm level={props.journey.level} onJump={props.onJump} onReset={props.onReset} onClose={() => setEditingLevel(false)} />
      ) : null}
      <article className="tooltip" aria-live="polite" ref={tipRef}>
        {d ? <DecisionPanel {...props} d={d} /> : n ? <NodePanel {...props} n={n} /> : null}
      </article>
    </div>
  );
}
