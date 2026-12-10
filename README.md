# Path to 60

An interactive levelling map for a **WoW: Forever** Alliance Night Elf Priest, from Teldrassil to level 60.
It's a constellation map in the spirit of a passive-skill tree, dressed as a World of Warcraft talent pane: dark stone, gilt nodes,
a glowing gold road for the chosen route and tooltip-style detail panels. Everything is drawn in SVG and CSS. No Blizzard art.

## What it does

- Spiral node map from level 1 to 60 with smooth pan, wheel, trackpad and pinch zoom, +/- buttons, **You are here** and **Whole map**.
  Keyboard works too: arrows pan, `+`/`-` zoom, `0` whole map, `h` you are here.
- Two switches relight the map:
  - **Route at 17–23**: East (Loch Modan, Redridge, Westfall) or Stay on Kalimdor (Darkshore, Ashenvale, Stonetalon). Both rejoin at the Wetlands.
  - **Talents from 17**: Stay Shadow (Shadowform at 42) or Discipline, respec to Shadow at 40.
- Click any node for its level range, how to get there (with `/way` coordinates you can copy), quest hubs, quests to take and skip,
  items, dungeons, the talent point per level for the chosen build, trainer spells, notes, and a confidence line with linked sources.
- Progress (level, ticked stops, switches, character name) is saved in `localStorage`. No accounts, no analytics.
- **Your road** tab: a plain ordered list for phones. **Sources** tab: every link, and which stops cite it.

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
| `sources.ts` | Every cited link |
| `types.ts` | The `RouteNode` type and friends |

Each node has an `id`, `type`, `levels`, `position` (lane, plus a road `step` or an `atLevel`), `edges`, an optional `branch` tag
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

World of Warcraft is a trademark of Blizzard Entertainment. This is an unofficial fan guide.
