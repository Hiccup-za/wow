import { describe, expect, it } from "vitest";
import { CLASSES, COMBOS, COMBO_SOURCE, GUIDES, RACES, SOURCES } from "../data";

describe("race and class pairings", () => {
  it("matches Blizzard's tables: 56 pairings, 28 a side", () => {
    expect(COMBOS).toHaveLength(56);
    expect(COMBOS.filter((c) => c.race.faction === "alliance")).toHaveLength(28);
    expect(COMBOS.filter((c) => c.race.faction === "horde")).toHaveLength(28);
  });

  it("has unique races and no repeated class within a race", () => {
    expect(new Set(RACES.map((r) => r.id)).size).toBe(RACES.length);
    for (const r of RACES) expect(new Set(r.classes).size, r.id).toBe(r.classes.length);
  });

  it("only marks playable pairings as new", () => {
    for (const r of RACES) for (const c of r.newClasses ?? []) expect(r.classes, `${r.id} ${c}`).toContain(c);
    expect(COMBOS.filter((c) => c.isNew).map((c) => c.key).sort()).toEqual(
      ["dwarf-shaman", "gnome-priest", "human-hunter", "orc-mage", "troll-warlock", "undead-paladin"].sort(),
    );
  });

  it("every guide belongs to a playable pairing", () => {
    const keys = new Set(COMBOS.map((c) => c.key));
    for (const k of Object.keys(GUIDES)) expect(keys.has(k), k).toBe(true);
  });

  it("knows every class and cites a real source", () => {
    for (const c of COMBOS) expect(CLASSES).toHaveProperty(c.classId);
    expect(SOURCES).toHaveProperty(COMBO_SOURCE);
  });

  it("uses no em dashes", () => {
    const text = [...RACES.flatMap((r) => [r.name, r.variant ?? ""]), ...Object.values(GUIDES).map((g) => g.title)];
    for (const t of text) expect(t.includes("—"), t).toBe(false);
  });
});
