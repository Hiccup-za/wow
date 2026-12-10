// Entry for the home page: fonts, styles, the site sky, the active guides, the race and class grid of
// guides still being built, and the shared footer. No React.
import "@fontsource-variable/source-sans-3/wght.css";
import "./home.css";
import { mountSkyBackground } from "./sky";
import { mountSiteFooter } from "./siteFooter";
import { CLASSES, COMBOS, FACTIONS, RACES, combosFor, raceLabel, type Combo } from "./data/combos";

type Child = Node | string | null | undefined | false;

/** A tiny element builder: tag.class.class, attributes, children. */
function h(tag: string, attrs: Record<string, string> = {}, ...children: Child[]): HTMLElement {
  const [name, ...classes] = tag.split(".");
  const el = document.createElement(name);
  if (classes.length) el.className = classes.join(" ");
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  for (const c of children) if (c) el.append(c);
  return el;
}

/** A guide in the grid that's still being built: a plain card that links to its skeleton. */
function card(c: Combo): HTMLElement {
  const cls = CLASSES[c.classId];
  const badge = c.isNew ? h("span.combo-new", {}, "New") : null;
  const tile = h(
    "a.combo",
    { href: c.guide.href, "aria-label": `${raceLabel(c.race)} ${cls.name}: ${c.guide.title}` },
    h("span.combo-text", {}, badge, h("span.combo-class", {}, cls.name)),
  );
  tile.style.setProperty("--cls", cls.color);
  return h("li", {}, tile);
}

/** An active guide: its pairing and its title, in a gold frame. */
function guideCard(c: Combo): HTMLElement {
  const cls = CLASSES[c.classId];
  const tile = h(
    "a.guide-card",
    { href: c.guide.href },
    h("span.guide-card-who", {}, `${raceLabel(c.race)} ${cls.name}`),
    h("span.guide-card-title", {}, c.guide.title),
  );
  tile.style.setProperty("--cls", cls.color);
  return h("li", {}, tile);
}

function renderActive(root: HTMLElement) {
  const active = COMBOS.filter((c) => !c.guide.skeleton);
  if (!active.length) return;
  root.append(
    h(
      "section.active-guides",
      { "aria-labelledby": "active-guides" },
      h(
        "h2.section-title",
        { id: "active-guides" },
        "Active guides",
        h("span.section-count", {}, `${active.length} ${active.length === 1 ? "guide" : "guides"}`),
      ),
      h("ul.guide-grid", {}, ...active.map(guideCard)),
    ),
  );
}

/** Every pairing whose guide is still being built, by faction and race. */
function renderCombos(root: HTMLElement) {
  for (const f of FACTIONS) {
    const races = RACES.filter((r) => r.faction === f.id)
      .map((r) => ({ r, combos: combosFor(r).filter((c) => c.guide.skeleton) }))
      .filter((x) => x.combos.length);
    const total = races.reduce((n, x) => n + x.combos.length, 0);
    const section = h(
      "section.faction",
      { "aria-labelledby": `faction-${f.id}` },
      h("h2.section-title", { id: `faction-${f.id}` }, f.name, h("span.section-count", {}, `${total} in progress`)),
    );
    for (const { r, combos } of races) {
      section.append(
        h(
          "div.race",
          {},
          h(
            "h3.race-name",
            {},
            r.name,
            r.variant ? h("span.race-variant", {}, r.variant) : null,
            r.isNew ? h("span.combo-new", {}, "New race") : null,
          ),
          h("ul.combo-grid", {}, ...combos.map(card)),
        ),
      );
    }
    root.append(section);
  }
}

mountSkyBackground();

const combos = document.querySelector<HTMLElement>("[data-combos]");
if (combos) {
  renderActive(combos);
  renderCombos(combos);
}

const footer = document.querySelector<HTMLElement>("[data-site-footer]");
if (footer) mountSiteFooter(footer);
