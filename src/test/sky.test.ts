import { describe, expect, it } from "vitest";
import { CLASSES, COMBOS, FACTIONS, GUIDES, raceLabel } from "../data";
import { guidePageHtml, guidePagePath } from "../lib/guidePage";
import { SCENES, THEMES } from "../sky";

// Every skeleton guide page's HTML, keyed by its path: "guides/troll-hunter/index.html".
const PAGES = Object.fromEntries(
  Object.entries(import.meta.glob<string>("../../guides/*/index.html", { query: "?raw", import: "default", eager: true })).map(([k, v]) => [
    k.replace("../../", ""),
    v,
  ]),
);

describe("guide skies", () => {
  it("gives every pairing its own sky theme, so its card and its guide match", () => {
    for (const c of COMBOS) expect(THEMES, c.key).toHaveProperty(c.key);
    for (const key of Object.keys(THEMES)) expect(GUIDES, key).toHaveProperty(key);
  });

  it("only uses scenes that exist", () => {
    for (const [key, th] of Object.entries(THEMES)) expect(SCENES, key).toHaveProperty(th.scene);
  });

  it("never paints two pairings of one race the same way", () => {
    const seen = new Map<string, string>();
    for (const c of COMBOS) {
      const th = THEMES[c.key];
      const sig = `${c.race.id}:${th.scene}:${th.accents.join()}`;
      expect(seen.get(sig), `${c.key} repeats ${seen.get(sig)}`).toBeUndefined();
      seen.set(sig, c.key);
    }
  });
});

describe("skeleton guide pages", () => {
  it("has an up-to-date page for every skeleton guide, and no others (run npm run pages)", () => {
    const skeletons = COMBOS.filter((c) => c.guide.skeleton);
    expect(Object.keys(PAGES).sort()).toEqual(skeletons.map((c) => guidePagePath(c.key)).sort());
    for (const c of skeletons) {
      const html = guidePageHtml({
        key: c.key,
        faction: FACTIONS.find((f) => f.id === c.race.faction)!.name,
        race: raceLabel(c.race),
        className: CLASSES[c.classId].name,
        title: c.guide.title,
        themeColor: THEMES[c.key].deep,
      });
      expect(PAGES[guidePagePath(c.key)], c.key).toBe(html);
      expect(c.guide.href, c.key).toBe(`/${guidePagePath(c.key).replace("index.html", "")}`);
    }
  });
});
