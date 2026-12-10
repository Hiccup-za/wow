import { useEffect, useRef, useState } from "react";
import type { Decision, DecisionId } from "../data";

export type Picks = Partial<Record<DecisionId, string>>;

interface Props {
  level: number;
  decisions: Decision[];
  onConfirm: (picks: Picks) => void;
  onCancel: () => void;
}

/** Asked when "Start from level" skips past a fork: which way did you go? Every fork needs an answer. */
export function DecisionsModal({ level, decisions, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [picks, setPicks] = useState<Picks>({});
  const ready = decisions.every((d) => picks[d.key]);

  useEffect(() => {
    const dlg = ref.current;
    if (dlg && !dlg.open) dlg.showModal();
    return () => dlg?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="modal"
      aria-labelledby="dm-title"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      onClick={(e) => {
        // a click on the backdrop lands on the dialog itself
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <form
        className="modal-body"
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) onConfirm(picks);
        }}
      >
        <h2 id="dm-title" className="modal-title">
          Your choices up to level {level}
        </h2>

        {decisions.map((d) => (
          <fieldset key={d.key} className="modal-decision">
            <legend>
              {d.title} at {d.level}
            </legend>
            <div className="choice-opts">
              {d.options.map((o) => {
                const on = picks[d.key] === o.value;
                return (
                  <div key={o.value} className={`choice-opt ${on ? "on" : ""}`}>
                    <label className="choice-btn">
                      <input
                        type="radio"
                        className="sr-only"
                        name={`dm-${d.key}`}
                        value={o.value}
                        checked={on}
                        onChange={() => setPicks((p) => ({ ...p, [d.key]: o.value }))}
                      />
                      <span className="choice-label">{o.label}</span>
                      <span className="choice-hint">{o.hint}</span>
                      <span className="choice-cta">{on ? "✓ Your choice" : "I took this"}</span>
                    </label>
                  </div>
                );
              })}
            </div>
          </fieldset>
        ))}

        <div className="modal-actions">
          <button type="button" className="stone-btn small modal-cancel" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="stone-btn small" disabled={!ready}>
            Start at level {level}
          </button>
        </div>
      </form>
    </dialog>
  );
}
