import { describe, expect, it } from "vitest";
import { ROTATIONS, rotationAt, SOURCES, type TalentTrack } from "../data";

const TRACKS: TalentTrack[] = ["shadow", "disc"];

describe("rotation", () => {
  it("covers every level from 1 to 60 once, for both builds", () => {
    for (const t of TRACKS) {
      let next = 1;
      for (const p of ROTATIONS[t]) {
        expect(p.from, `${t}:${p.id}`).toBe(next);
        expect(p.to).toBeGreaterThanOrEqual(p.from);
        next = p.to + 1;
      }
      expect(next, t).toBe(61);
    }
  });

  it("only gates a step on a level inside its phase", () => {
    for (const t of TRACKS)
      for (const p of ROTATIONS[t])
        for (const s of p.steps) if (s.from !== undefined) expect(s.from > p.from && s.from <= p.to, `${t}:${p.id}: ${s.text}`).toBe(true);
  });

  it("cites known sources and uses no em dashes", () => {
    for (const t of TRACKS)
      for (const p of ROTATIONS[t]) {
        expect(p.sources.length).toBeGreaterThan(0);
        for (const s of p.sources) expect(SOURCES).toHaveProperty(s);
        for (const s of [p.title, ...p.steps.map((x) => x.text)]) expect(s.includes("—"), s).toBe(false);
      }
  });

  it("picks the phase for a level", () => {
    expect(rotationAt("shadow", 1).id).toBe("early");
    expect(rotationAt("shadow", 10).id).toBe("dots-wand");
    expect(rotationAt("shadow", 24).id).toBe("flay");
    expect(rotationAt("shadow", 42).id).toBe("shadowform");
    expect(rotationAt("disc", 20).id).toBe("disc");
    expect(rotationAt("disc", 40).id).toBe("shadowform");
    expect(rotationAt("disc", 60).id).toBe("shadowform");
  });
});
