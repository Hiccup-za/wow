// Writes guides/<key>/index.html for every skeleton guide, and removes pages for pairings that no
// longer have one. Run with: npm run pages
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { CLASSES, COMBOS, FACTIONS, raceLabel } from "../src/data/combos.ts";
import { guidePageHtml, guidePagePath } from "../src/lib/guidePage.ts";
import { THEMES } from "../src/sky/themes.ts";

const skeletons = COMBOS.filter((c) => c.guide.skeleton);
const keep = new Set(skeletons.map((c) => c.key));

for (const c of skeletons) {
  const path = guidePagePath(c.key);
  mkdirSync(path.replace(/\/index\.html$/, ""), { recursive: true });
  writeFileSync(
    path,
    guidePageHtml({
      key: c.key,
      faction: FACTIONS.find((f) => f.id === c.race.faction)!.name,
      race: raceLabel(c.race),
      className: CLASSES[c.classId].name,
      title: c.guide.title,
      themeColor: THEMES[c.key]?.deep ?? "#110e0a",
    }),
  );
}

for (const dir of readdirSync("guides")) if (!keep.has(dir)) rmSync(`guides/${dir}`, { recursive: true });

console.log(`Wrote ${skeletons.length} guide pages.`);
