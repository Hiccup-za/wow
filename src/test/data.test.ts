import { describe, expect, it } from "vitest";
import { DECISIONS, DISC_PLAN, NODE_BY_ID, NODES, ROTATIONS, SHADOW_PLAN, SOURCES } from "../data";
import { isChosen, roadInOrder, talentAt } from "../lib/route";

const allText = (o: unknown): string[] =>
  typeof o === "string" ? [o] : Array.isArray(o) ? o.flatMap(allText) : o && typeof o === "object" ? Object.values(o).flatMap(allText) : [];

describe("route data", () => {
  it("has unique ids", () => {
    expect(new Set(NODES.map((n) => n.id)).size).toBe(NODES.length);
  });

  it("every node cites at least one known source", () => {
    for (const n of NODES) {
      expect(n.sources.length, n.id).toBeGreaterThan(0);
      for (const s of n.sources) expect(SOURCES, `${n.id} cites ${s}`).toHaveProperty(s);
    }
  });

  it("every edge points at a real node or the track", () => {
    for (const n of NODES) for (const e of n.edges) expect(e.to === "track" || !!NODE_BY_ID[e.to], `${n.id} -> ${e.to}`).toBe(true);
  });

  it("every node has a summary and a sane level range", () => {
    for (const n of NODES) {
      expect(n.summary.length, n.id).toBeGreaterThan(10);
      expect(n.levels[0]).toBeGreaterThanOrEqual(1);
      expect(n.levels[1]).toBeLessThanOrEqual(60);
      expect(n.levels[0]).toBeLessThanOrEqual(n.levels[1]);
    }
  });

  it("uses no em dashes in any copy", () => {
    for (const n of NODES) for (const t of allText(n)) expect(t.includes("—"), `${n.id}: ${t}`).toBe(false);
  });

  it("never names another guide in the app's copy", () => {
    const publishers = [...new Set(Object.values(SOURCES).map((s) => s.publisher))];
    const copy = [...NODES.map((n) => [n.name, n.label, n.summary, n.details]), ...DECISIONS.map((d) => [d.question, d.advice, d.options]), ROTATIONS].flatMap(allText);
    for (const t of copy) {
      for (const p of publishers) expect(t.toLowerCase().includes(p.toLowerCase()), `${p} in: ${t}`).toBe(false);
      expect(/\bguides?\b|disagree/i.test(t), t).toBe(false);
    }
  });

  it("uses British spelling for levelling", () => {
    for (const n of NODES) for (const t of allText(n)) expect(/\bleveling\b/i.test(t.replace(/https?:\S+/g, "")), `${n.id}: ${t}`).toBe(false);
  });
});

describe("branches", () => {
  const reachable = (route: "east" | "kal", track: "shadow" | "disc") => {
    const c = { route, track } as const;
    const seen = new Set<string>(["teld"]);
    const q = ["teld"];
    while (q.length) {
      const n = NODE_BY_ID[q.shift()!];
      for (const e of n.edges) {
        if (e.to === "track" || e.kind !== "route" || !isChosen(e.branch, c) || seen.has(e.to)) continue;
        seen.add(e.to);
        q.push(e.to);
      }
    }
    return seen;
  };

  it("both zone routes reach the Wetlands and level 60", () => {
    for (const r of ["east", "kal"] as const) {
      const s = reachable(r, "shadow");
      expect(s.has("wl1")).toBe(true);
      expect(s.has("cap60")).toBe(true);
    }
  });

  it("the east route skips the Kalimdor stops and vice versa", () => {
    expect(reachable("east", "shadow").has("k1")).toBe(false);
    expect(reachable("kal", "shadow").has("lm")).toBe(false);
  });

  it("the road list follows the switches", () => {
    const east = roadInOrder({ route: "east", track: "shadow" }).map((n) => n.id);
    const kal = roadInOrder({ route: "kal", track: "disc" }).map((n) => n.id);
    expect(east).toContain("lm");
    expect(east).toContain("kSF");
    expect(east).not.toContain("k1");
    expect(kal).toContain("k1");
    expect(kal).toContain("kRe");
    expect(kal).not.toContain("kSF");
  });
});

describe("talent plan", () => {
  it("covers every level 10 to 60 once on both builds", () => {
    for (const plan of [SHADOW_PLAN, DISC_PLAN]) {
      for (let L = 10; L <= 60; L++) expect(plan.filter((r) => L >= r.from && L <= r.to).length, `level ${L}`).toBe(1);
    }
  });

  it("every talent node's name and rank match its own build's plan at its last level", () => {
    for (const n of NODES.filter((x) => x.type === "talent" || x.type === "disc-talent")) {
      const tracks = n.branch === "shadow" || n.branch === "disc" ? [n.branch] : (["shadow", "disc"] as const);
      for (const t of tracks) expect(talentAt(t, n.levels[1]), `${n.id} on ${t}`).toMatch(new RegExp(`^${n.name.replace(/[.:]/g, "\\$&")} ${n.rank}\\b`));
    }
  });

  it("matches the brief's opening points", () => {
    expect(talentAt("shadow", 11)).toBe("Wand Specialization 2/2");
    expect(talentAt("shadow", 12)).toBe("Spirit Tap 1/5 (20% chance per kill)");
    expect(talentAt("shadow", 16)).toBe("Spirit Tap 5/5 (100% chance per kill)");
    expect(talentAt("shadow", 18)).toBe("Improved Shadow Word: Pain 2/2");
    expect(talentAt("shadow", 42)).toBe("Shadowform 1/1");
    expect(talentAt("disc", 40)).toMatch(/Respec to Shadow/);
  });
});
