# Path to 60

An interactive levelling map for a **WoW: Forever** Alliance Night Elf Priest, from Teldrassil to level 60.
A spiral node map in the spirit of a passive-skill tree, with a glowing gold road for your route and WoW-style tooltip panels.
Everything is drawn in SVG and CSS. No Blizzard art.

## What it does

- Spiral node map from level 1 to 60 with smooth pan, wheel, trackpad and pinch zoom, +/- buttons, **You are here** and **Whole map**.
  Keyboard works too: arrows pan, `+`/`-` zoom, `0` whole map, `h` you are here.
- **Choices live on the map.** Two diamond signposts mark the forks at 17. Tap one to compare both roads and choose:
  - **Choose your road**: East (Loch Modan, Redridge, Westfall) or Stay on Kalimdor (Darkshore, Ashenvale, Stonetalon). Both rejoin at the Wetlands.
  - **Choose your talents**: Stay Shadow (Shadowform at 42) or Discipline, respec to Shadow at 40.

  Tapping a stop on the road you didn't take offers **Take this road instead**. The map, the checklist and the road list all follow.
- **A guided journey.** Each stop on your road is broken into steps you tick by hand: getting there, quests to take, each level
  (with that level's talent point and trainer spells), class quests, milestones and optional dungeons. The next step is flagged.
  Both choices come up as steps in Darkshore, and anything after an unmade choice stays locked. **Move on** finishes a stop,
  opens the next one and flies the map there. Stops ahead of you are read-only until you reach them.
- Click any node for its level range, `/way` coordinates you can copy, quest hubs, quests to skip, items, dungeons and notes.
- Progress (ticked steps and choices) is saved in `localStorage`. Tap **Level N** on the level bar to start from any level: it ticks
  every step up to that level. The red reset button in the same row clears all progress.
  No accounts, no analytics.
- Below the map: **Your road, in order** (a plain list for phones).
- Sources live on their own page at `/sources/`, linked from the home page, so they stay out of the guide: every link,
  which stops cite it, and how sure each stop is.
- Every page ends with the same footer: the trademark note, with a Sources link on the right. React pages render
  `<SiteFooter />` (`src/components/SiteFooter.tsx`); plain pages add an empty `<footer data-site-footer>` and call
  `mountSiteFooter()` from `src/siteFooter.ts`. New pages should use one of these, not their own footer.

## Every pairing's guide and sky

- Every race and class pairing has a guide. The Night Elf Priest has the full map at `/path-to-60/`; every other
  pairing has a skeleton at `/guides/<race>-<class>/`: the guide's layout and the shared level bar, with no route yet.
  Those pages are written by `npm run pages` (`scripts/guide-pages.ts`) from `src/data/combos.ts`; `npm test` fails
  if they're out of date.
- The level bar (`src/components/LevelBar.tsx`) is the one level component every guide uses: the level, "Start from
  level" and reset. Pass what goes beside the level as children. Don't build another.
- Each pairing has its own sky, drawn by a WebGL shader behind its card on the home page and behind its guide.
  `src/sky/themes.ts` picks a scene and six colours per pairing, from the race's homeland and the class's magic;
  `src/sky/scenes.ts` holds the scenes (aurora, smoke, ley lines, flame, storm, caustics, frost, holy rays, nebula,
  vortex, magma, ink, clouds, wind, interference, veins, dunes). A card and its guide always draw the same theme.

## Data

All route data lives in `src/data`, separate from the UI:

| File | What's in it |
| --- | --- |
| `nodes/route.ts` | Main-road zones, Teldrassil to level 60 |
| `nodes/alternative.ts` | The stay-on-Kalimdor zones at 17–23 |
| `nodes/dungeons.ts` | Optional dungeons |
| `nodes/milestones.ts` | Class quests, dual spec, Legacy Points |
| `nodes/talents-shadow.ts`, `nodes/talents-disc.ts` | The two talent tracks |
| `talentPlan.ts` | Talent point per level for each build |
| `trainer.ts` | New trainer spells by level |
| `decisions.ts` | The two forks: options, wording and signpost positions |
| `combos.ts` | Every playable race and class pairing in Forever, which are new, and which have a guide |
| `sources.ts` | Every cited link |
| `types.ts` | The `RouteNode` type and friends |

Each node has an `id`, `type`, `levels`, `position` (lane, plus a road `step` or an `atLevel`, and an optional `labelSide` to move a clashing map label), `edges`, an optional `branch` tag
(`east`, `kal`, `shadow`, `disc`), `details`, `confidence` and `sources`.

**House rule: never invent quest names, item names, drop rates or numbers.** If something isn't confirmed for Forever, leave it out or
mark the node `confidence: "classic"` (shown as "Unconfirmed / Classic-based"). Every node must cite at least one source; `npm test`
checks that, along with edge targets, level ranges, branch reachability, the talent plan and spelling.

## Develop

```sh
npm install
npm run dev      # local dev server
npm test         # data integrity tests
npm run build    # type-check and build to dist/
```

Vite + React + TypeScript, static output, no backend.

The site has two pages, both built by `vite.config.ts`:

| Page | URL | Source |
| --- | --- | --- |
| Home: every race and class pairing, as cards | `/` | `index.html`, `src/home.ts`, `src/home.css` (no React) |
| Path to 60: the levelling map | `/path-to-60/` | `path-to-60/index.html`, `src/main.tsx` |

The home page draws one card per playable race and class pairing (56, from Blizzard's race and class tables), grouped by
faction and race. A card with a guide is lit and links to it; the rest stay plain until their guide exists. To add a guide, add an entry to
`GUIDES` in `src/data/combos.ts`, keyed `race-class` (for example `nightelf-priest`). `npm test` checks the 56 pairings and that
every guide key is a real pairing.

World of Warcraft is a trademark of Blizzard Entertainment. This is an unofficial fan guide.
