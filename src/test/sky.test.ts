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
  it("keeps the Night Elf Priest's sky, and only gives skies to pairings with a guide", () => {
    expect(THEMES).toHaveProperty("nightelf-priest");
    for (const key of Object.keys(THEMES)) expect(GUIDES, key).toHaveProperty(key);
  });

  it("only uses scenes that exist", () => {
    for (const [key, th] of Object.entries(THEMES)) expect(SCENES, key).toHaveProperty(th.scene);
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
        themeColor: THEMES[c.key]?.deep ?? "#110e0a",
      });
      expect(PAGES[guidePagePath(c.key)], c.key).toBe(html);
      expect(c.guide.href, c.key).toBe(`/${guidePagePath(c.key).replace("index.html", "")}`);
    }
  });
});
