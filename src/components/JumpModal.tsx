import { useState } from "react";
import type { Decision, DecisionId } from "../data";
import { Modal } from "./Modal";

export type Picks = Partial<Record<DecisionId, string>>;

interface Props {
  /** The level you're jumping to. */
  level: number;
  /** True when it's lower than the level you're on. */
  back: boolean;
  /** Every fork you pass on the way to `level`. Each needs an answer. */
  decisions: Decision[];
  /** Choices already made, shown selected. */
  initial: Picks;
  /** Choices going back clears, at forks above `level`. */
  clears: Decision[];
  onConfirm: (picks: Picks) => void;
  onCancel: () => void;
}

/** "Start from level N": confirms going back, and asks which way you went at each fork on the way. */
export function JumpModal({ level, back, decisions, initial, clears, onConfirm, onCancel }: Props) {
  const [picks, setPicks] = useState<Picks>(initial);
  const ready = decisions.every((d) => picks[d.key]);

  return (
    <Modal
      title={back ? `Go back to level ${level}?` : `Your choices up to level ${level}`}
      submitLabel={back ? `Go back to level ${level}` : `Start at level ${level}`}
      submitDisabled={!ready}
      onSubmit={() => onConfirm(picks)}
      onCancel={onCancel}
    >
      {back ? (
        <p className="modal-text">
          Every step after level {level} is unticked
          {clears.length ? `, and ${clears.length === 1 ? "your choice" : "both your choices"} at ${clears[0].level} ${clears.length === 1 ? "is" : "are"} cleared` : ""}.
        </p>
      ) : null}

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
                      name={`jump-${d.key}`}
                      value={o.value}
                      checked={on}
                      onChange={() => setPicks((p) => ({ ...p, [d.key]: o.value }))}
                    />
                    <span className="choice-label">{o.label}</span>
                    <span className="choice-style">{o.playstyle}</span>
                    <span className="choice-hint">{o.hint}</span>
                    <span className="choice-cta">{on ? "✓ Your choice" : "I took this"}</span>
                  </label>
                </div>
              );
            })}
          </div>
        </fieldset>
      ))}
    </Modal>
  );
}
