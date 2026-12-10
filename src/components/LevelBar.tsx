import { useState, type ReactNode } from "react";
import { Pencil, RotateCcw } from "lucide-react";
import { clampLevel } from "../lib/level";

interface Props {
  /** The level you're at, 1 to 60. */
  level: number;
  /** "Start from level N": called with the new level when it changes. */
  onJump: (level: number) => void;
  /** The red reset button beside "Start here". The page asks before it clears anything. */
  onReset: () => void;
  /** Beside the level on its row: where you are on the road, and any link back to it. */
  children?: ReactNode;
}

/**
 * The level bar at the top of every guide's stop panel: the level, which opens "Start from level",
 * what you pass in beside it, and a bar from 1 to 60. Every guide uses this one; don't build another.
 */
export function LevelBar({ level, onJump, onReset, children }: Props) {
  const [editing, setEditing] = useState(false);
  const pct = ((level - 1) / 59) * 100;
  return (
    <>
      <div className="jb-wrap">
        <div className="journey-bar">
          <div className="jb-row">
            <button
              type="button"
              className="jb-level"
              aria-expanded={editing}
              aria-controls="jb-jump"
              title="Start from a level"
              onClick={() => setEditing((e) => !e)}
            >
              Level {level}
              <Pencil size={12} strokeWidth={2.2} aria-hidden="true" />
            </button>
            {children}
          </div>
          <div className="jb-bar" role="progressbar" aria-label="Level progress" aria-valuemin={1} aria-valuemax={60} aria-valuenow={level}>
            <div style={{ width: `${pct}%` }} />
          </div>
        </div>
      </div>
      {editing ? <JumpForm level={level} onJump={onJump} onReset={onReset} onClose={() => setEditing(false)} /> : null}
    </>
  );
}

/** "Start from level N", under the level bar. */
function JumpForm({ level, onJump, onReset, onClose }: { level: number; onJump: (level: number) => void; onReset: () => void; onClose: () => void }) {
  const [value, setValue] = useState(String(level));
  return (
    <form
      id="jb-jump"
      className="jb-jump"
      onSubmit={(e) => {
        e.preventDefault();
        const L = clampLevel(Number(value));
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
          onClose();
          onReset();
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
