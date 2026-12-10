import { describe, expect, it } from "vitest";
import { DECISIONS, NODE_BY_ID } from "../data";
import { buildJourney, checksUpToLevel, decisionsBy, decisionsToAsk, journeyState, lockedSteps, stageForNode } from "../lib/journey";
import type { Choices } from "../lib/route";

const ALL: Choices[] = [
  { route: "east", track: "shadow" },
  { route: "east", track: "disc" },
  { route: "kal", track: "shadow" },
  { route: "kal", track: "disc" },
];
const none = { route: false, track: false };
const both = { route: true, track: true };

describe("journey", () => {
  it("reaches every level from 2 to 60 exactly once, on every road", () => {
    for (const c of ALL) {
      const levels = buildJourney(c).flatMap((s) => s.steps.filter((x) => x.kind === "level").map((x) => x.level));
      expect(levels).toEqual(Array.from({ length: 59 }, (_, i) => i + 2));
    }
  });

  it("follows the route choice between Darkshore and the Wetlands", () => {
    const ids = (c: Choices) => buildJourney(c).map((s) => s.node.id);
    const east = ids({ route: "east", track: "shadow" });
    const kal = ids({ route: "kal", track: "shadow" });
    expect(east.slice(0, 7)).toEqual(["teld", "ds1", "lm", "rw", "ds2", "st1", "wl1"]);
    expect(kal.slice(0, 6)).toEqual(["teld", "ds1", "k1", "k2", "k3", "wl1"]);
  });

  it("puts both choices in Darkshore, before the level 17 point and before moving on", () => {
    for (const c of ALL) {
      const ds1 = buildJourney(c)[1];
      const ids = ds1.steps.map((s) => s.id);
      expect(ids.indexOf("decide:track")).toBeLessThan(ids.indexOf("lvl:17"));
      expect(ids.indexOf("decide:route")).toBe(ids.length - 2);
      expect(ids[ids.length - 1]).toBe("leave:ds1");
    }
  });

  it("every step id is unique within a road", () => {
    for (const c of ALL) {
      const ids = buildJourney(c).flatMap((s) => s.steps.map((x) => x.id));
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("talent lines follow the talent choice", () => {
    const line = (c: Choices) => buildJourney(c)[1].steps.find((s) => s.id === "lvl:17")?.lines?.[0];
    expect(line({ route: "east", track: "shadow" })).toBe("Talent point: Improved Shadow Word: Pain 1/2");
    expect(line({ route: "east", track: "disc" })).toBe("Talent point: Twin Disciplines 1/5");
  });

  it("locks what comes after a choice you haven't made", () => {
    const c: Choices = { route: "east", track: "shadow" };
    const { checked } = checksUpToLevel(c, 12, new Set());
    const st = journeyState(c, new Set(checked));
    const ds1 = st.stages[st.current];
    expect(ds1.node.id).toBe("ds1");
    const locked = lockedSteps(ds1, st.current, none);
    expect(locked.has("lvl:16")).toBe(false);
    expect(locked.has("lvl:17")).toBe(true);
    expect(locked.has("leave:ds1")).toBe(true);
    expect(lockedSteps(ds1, st.current, both).size).toBe(0);
    // stops ahead are locked whole
    expect(lockedSteps(st.stages[st.current + 1], st.current, both).has("leave:lm")).toBe(true);
  });

  it("jumping to a level ticks everything before it and works out where you are", () => {
    for (const c of ALL) {
      for (const L of [1, 12, 17, 23, 30, 45, 59]) {
        const { checked, decided } = checksUpToLevel(c, L, new Set());
        const st = journeyState(c, new Set(checked));
        expect(st.level, `${c.route}/${c.track} ${L}`).toBe(Math.max(L, 1));
        const stop = st.stages[st.current].node;
        expect(stop.levels[0], `${stop.id} at ${L}`).toBeLessThanOrEqual(L === 1 ? 1 : L);
        expect(decided.route === true, `decided at ${L}`).toBe(L >= 17);
      }
    }
  });

  it("asks for the forks a jump passes that haven't been chosen yet", () => {
    expect(decisionsToAsk(16, none)).toEqual([]);
    const keys = decisionsToAsk(17, none).map((d) => d.key).sort();
    expect(keys).toEqual(["route", "track"]);
    expect(decisionsToAsk(40, { route: true, track: false }).map((d) => d.key)).toEqual(["track"]);
    expect(decisionsToAsk(60, both)).toEqual([]);
    // going back still shows every fork on the way, chosen or not
    expect(decisionsBy(20).length).toBe(2);
    expect(decisionsBy(16)).toEqual([]);
  });

  it("follows the picked road when jumping past a fork", () => {
    const { checked } = checksUpToLevel({ route: "kal", track: "disc" }, 21, new Set());
    expect(checked).toContain("leave:k1");
    expect(checked).not.toContain("leave:lm");
  });

  it("marks talent nodes done once their levels are reached", () => {
    const c: Choices = { route: "east", track: "shadow" };
    const st = journeyState(c, new Set(checksUpToLevel(c, 16, new Set()).checked));
    expect(st.doneNodes.has("tWS")).toBe(true);
    expect(st.doneNodes.has("tST")).toBe(true);
    expect(st.doneNodes.has("tISW")).toBe(false);
    expect(st.doneNodes.has("teld")).toBe(true);
    expect(st.doneNodes.has("ds1")).toBe(false);
  });

  it("finishing every stop reaches 60", () => {
    const c: Choices = { route: "kal", track: "disc" };
    const st = journeyState(c, new Set(checksUpToLevel(c, 60, new Set()).checked));
    expect(st.finished).toBe(true);
    expect(st.level).toBe(60);
    expect(st.doneNodes.has("cap60")).toBe(true);
  });

  it("finds the stop a talent or class quest happens in", () => {
    const stages = buildJourney({ route: "east", track: "shadow" });
    expect(stageForNode(stages, NODE_BY_ID.tST)?.node.id).toBe("ds1");
    expect(stageForNode(stages, NODE_BY_ID.qRH)?.node.id).toBe("teld");
    expect(stageForNode(stages, NODE_BY_ID.dHoT)?.node.id).toBe("lm");
  });

  it("each signpost points at real nodes and cites known sources", () => {
    for (const d of DECISIONS) {
      expect(NODE_BY_ID[d.forkNodeId]).toBeTruthy();
      for (const o of d.options) expect(NODE_BY_ID[o.firstNodeId]?.branch).toBe(o.value);
      expect(JSON.stringify(d).includes("—")).toBe(false);
    }
  });
});
