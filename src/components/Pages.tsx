import { DECISIONS, ROUTE_DECISION, type Decision, type RouteNode } from "../data";
import type { Decided, JourneyState } from "../lib/journey";
import { isArea, levelShort, roadInOrder, talentAt, type Choices } from "../lib/route";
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
            ? Array.from(new Set(Array.from({ length: n.levels[1] - n.levels[0] + 1 }, (_, i) => talentAt(choices.track, n.levels[0] + i)?.replace(/ \d+\/\d+( \(.*\))?$/, "")).filter(Boolean)))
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
