import { useState } from "react";
import { CLASSES, COMBOS, raceLabel } from "../data/combos";
import { useGuideLevel } from "../lib/level";
import { LevelBar } from "./LevelBar";
import { Modal } from "./Modal";
import { SiteFooter } from "./SiteFooter";

/**
 * A guide's page with its layout and no route yet: the masthead, the map frame, the stop panel with
 * the shared level bar, the rotation and road sections and the footer. Uses the full guide's classes.
 */
export function GuideSkeleton({ pairing }: { pairing: string }) {
  const combo = COMBOS.find((c) => c.key === pairing);
  const { level, setLevel, reset } = useGuideLevel(pairing);
  const [confirmingReset, setConfirmingReset] = useState(false);
  if (!combo) return null;

  return (
    <div className="shell skeleton">
      <header className="masthead">
        <div className="eyebrow">
          <a className="home-link" href="/">All guides</a>
          <span aria-hidden="true"> / </span>
          {raceLabel(combo.race)} {CLASSES[combo.classId].name} · WoW: Forever
        </div>
        <h1>{combo.guide.title}</h1>
      </header>

      <main className="stage">
        <div className="stage-map">
          <div className="map-frame" />
        </div>
        <aside className="stage-panel" aria-label="Selected stop">
          <div className="panel">
            <LevelBar level={level} onJump={setLevel} onReset={() => setConfirmingReset(true)} />
            <article className="tooltip" />
          </div>
        </aside>
      </main>

      <section className="rotation" id="rotation">
        <h2 className="section-title">Your rotation</h2>
      </section>

      <section className="road" id="road">
        <h2 className="section-title">Your road, in order</h2>
      </section>

      <SiteFooter />

      {confirmingReset ? (
        <Modal
          title="Reset all progress?"
          submitLabel="Reset"
          danger
          onSubmit={() => {
            setConfirmingReset(false);
            reset();
          }}
          onCancel={() => setConfirmingReset(false)}
        >
          <p className="modal-text">You start again at level 1.</p>
        </Modal>
      ) : null}
    </div>
  );
}
