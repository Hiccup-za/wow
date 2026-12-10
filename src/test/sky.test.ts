import { describe, expect, it } from "vitest";
import { CLASSES, COMBOS, FACTIONS, raceLabel } from "../data";
import { guidePageHtml, guidePagePath } from "../lib/guidePage";
import { SCENES, SITE_SKY } from "../sky";

// Every skeleton guide page's HTML, keyed by its path: "guides/troll-hunter/index.html".
const PAGES = Object.fromEntries(
  Object.entries(import.meta.glob<string>("../../guides/*/index.html", { query: "?raw", import: "default", eager: true })).map(([k, v]) => [
    k.replace("../../", ""),
    v,
  ]),
);

describe("site sky", () => {
  it("uses a scene that exists", () => {
    expect(SCENES).toHaveProperty(SITE_SKY.scene);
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
      });
      expect(PAGES[guidePagePath(c.key)], c.key).toBe(html);
      expect(c.guide.href, c.key).toBe(`/${guidePagePath(c.key).replace("index.html", "")}`);
    }
  });
});
