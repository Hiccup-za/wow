// Entry for the home page: fonts, styles, the race and class grid and the shared footer. No React.
import "@fontsource-variable/source-sans-3/wght.css";
import "./home.css";
import { mountCardShaders } from "./cardShader";
import { mountSiteFooter } from "./siteFooter";
import { CLASSES, FACTIONS, RACES, combosFor, type Combo, type Race } from "./data/combos";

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

const raceLabel = (r: Race) => (r.variant ? `${r.name} (${r.variant})` : r.name);

/** The corner arrow on a card with a guide. */
function arrow(): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("class", "combo-go");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", "M7 17 17 7M8 7h9v9");
  svg.append(path);
  return svg;
}

/** One card: a link when the pairing has a guide, a plain tile when it has none yet. */
function card(c: Combo): HTMLElement {
  const cls = CLASSES[c.classId];
  const hidden = h("span.sr-only", {}, `${raceLabel(c.race)} `);
  const name = h("span.combo-class", {}, cls.name);
  const badge = c.isNew ? h("span.combo-new", {}, "New") : null;

  const tile = c.guide
    ? h(
        "a.combo.live",
        { href: c.guide.href, "data-combo": c.key, "aria-label": `${raceLabel(c.race)} ${cls.name}: ${c.guide.title}` },
        h("span.combo-text", {}, badge, name),
        arrow(),
      )
    : h("div.combo", {}, h("span.combo-text", {}, hidden, badge, name));
  tile.style.setProperty("--cls", cls.color);
  return h("li", {}, tile);
}

function renderCombos(root: HTMLElement) {
  for (const f of FACTIONS) {
    const races = RACES.filter((r) => r.faction === f.id);
    const total = races.reduce((n, r) => n + r.classes.length, 0);
    const section = h(
      "section.faction",
      { "aria-labelledby": `faction-${f.id}` },
      h("h2.section-title", { id: `faction-${f.id}` }, f.name, h("span.section-count", {}, `${total} pairings`)),
    );
    for (const r of races) {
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
          h("ul.combo-grid", {}, ...combosFor(r).map(card)),
        ),
      );
    }
    root.append(section);
  }
}

const combos = document.querySelector<HTMLElement>("[data-combos]");
if (combos) {
  renderCombos(combos);
  mountCardShaders(combos.querySelectorAll<HTMLElement>(".combo.live"));
}

const footer = document.querySelector<HTMLElement>("[data-site-footer]");
if (footer) mountSiteFooter(footer);
