import { useEffect, useState } from "react";
import { ROTATIONS, rotationAt, type TalentTrack } from "../data";

const span = (from: number, to: number) => (from === to ? `${from}` : `${from}–${to}`);

/** What to press on a pull: follows your level and talent build, with the other level ranges a tap away. */
export function Rotation({ track, level }: { track: TalentTrack; level: number }) {
  const phases = ROTATIONS[track];
  const current = rotationAt(track, level);
  const [shownId, setShownId] = useState(current.id);
  // Levelling up or switching builds brings the list back to where you are.
  useEffect(() => setShownId(current.id), [current.id, track]);
  const shown = phases.find((p) => p.id === shownId) ?? current;

  return (
    <section className="rotation" id="rotation">
      <h2 className="section-title">Your rotation</h2>
      <p className="section-lede">Follows your level and talents.</p>
      <div className="rot-tabs" role="tablist" aria-label="Level range">
        {phases.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={p.id === shown.id}
            className={["rot-tab", p.id === shown.id ? "on" : "", p.id === current.id ? "now" : ""].join(" ")}
            onClick={() => setShownId(p.id)}
          >
            <span className="rot-tab-lv">{span(p.from, p.to)}</span>
            <span className="rot-tab-title">{p.title}</span>
          </button>
        ))}
      </div>
      <ol className="rot-steps" role="tabpanel" aria-label={`${shown.title}, levels ${span(shown.from, shown.to)}`}>
        {shown.steps.map((s) => {
          const later = s.from !== undefined && level < s.from;
          return (
            <li key={s.text} className={later ? "later" : undefined}>
              <span className="rot-text">{s.text}</span>
              {later ? <span className="rot-at">At {s.from}</span> : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
