// Entry for /sources/: every link the guides cite, kept out of the guides themselves.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/source-sans-3/wght.css";
import "./home.css";
import "./sources.css";
import { COMBO_SOURCE, COMBOS, DECISIONS, NODES, ROTATIONS, SOURCES, TRACK_DECISION } from "./data";
import { SiteFooter } from "./components/SiteFooter";
import { mountSkyBackground } from "./sky";
import { CONFIDENCE_TEXT, levelText, typeLabel } from "./lib/route";

const stopHref = (id: string) => `/path-to-60/#/node/${encodeURIComponent(id)}/focus`;

/** Nodes and the two forks, in one list, ordered by the level they start at. */
const STOPS = [
  ...NODES.map((n) => ({ id: n.id, name: n.name, label: n.label, start: n.levels[0], meta: `${typeLabel(n)} · ${levelText(n)}`, confidence: n.confidence, sources: n.sources })),
  ...DECISIONS.map((d) => ({ id: d.id, name: d.title, label: d.title, start: d.level, meta: `Decision · Level ${d.level}`, confidence: d.confidence, sources: d.sources as string[] })),
].sort((a, b) => a.start - b.start || a.name.localeCompare(b.name));

const unique = (ids: readonly string[]) => ids.filter((s, i, a) => a.indexOf(s) === i);

function SourcesPage() {
  const byPublisher = Object.entries(SOURCES).sort(([, a], [, b]) => a.publisher.localeCompare(b.publisher) || a.title.localeCompare(b.title));
  const citedBy = (key: string) => STOPS.filter((s) => s.sources.includes(key));
  const counts = STOPS.reduce<Record<string, number>>((acc, s) => ((acc[s.confidence] = (acc[s.confidence] ?? 0) + 1), acc), {});

  return (
    <div className="home sources-page">
      <header className="home-head">
        <div className="eyebrow">
          <a className="crumb" href="/">All guides</a>
          <span aria-hidden="true"> / </span>
          Path to 60
        </div>
        <h1>Sources</h1>
        <p className="lede">
          Every link the guides cite, and how sure each Path to 60 stop is. WoW: Forever differs from Classic and from retail, so where a fact hasn't
          been confirmed for Forever it's labelled here, or left out of the guide.
        </p>
      </header>

      <main>
        <h2 className="section-title">Links</h2>
        <ul className="source-list">
          {byPublisher.map(([key, s]) => {
            const stops = citedBy(key);
            return (
              <li key={key}>
                <a href={s.url} target="_blank" rel="noreferrer noopener">
                  <span className="src-pub">{s.publisher}</span> · {s.title}
                </a>
                <span className="src-url">{s.url}</span>
                <span className="src-cited">
                  {stops.length ? (
                    <>
                      Cited by{" "}
                      {stops.map((st, i) => (
                        <span key={st.id}>
                          {i > 0 ? ", " : ""}
                          <a href={stopHref(st.id)}>{st.label}</a>
                        </span>
                      ))}
                    </>
                  ) : key === COMBO_SOURCE ? (
                    "Cited by the race and class grid on the home page"
                  ) : (
                    "General reference"
                  )}
                </span>
              </li>
            );
          })}
        </ul>

        <h2 className="section-title">How sure is each stop?</h2>
        <ul className="conf-list">
          {(Object.keys(CONFIDENCE_TEXT) as (keyof typeof CONFIDENCE_TEXT)[]).map((c) => (
            <li key={c}>
              <span className={`conf-${c}`}>{CONFIDENCE_TEXT[c]}</span>: {counts[c] ?? 0} stops
            </li>
          ))}
        </ul>

        <h2 className="section-title">Every stop, with its sources</h2>
        <ul className="stop-list">
          {STOPS.map((st) => (
            <li key={st.id}>
              <a className="stop-name" href={stopHref(st.id)}>
                {st.name}
              </a>
              <span className="stop-meta">{st.meta}</span>
              <span className={`stop-conf conf-${st.confidence}`}>{CONFIDENCE_TEXT[st.confidence]}</span>
              <span className="stop-src">
                {unique(st.sources).map((id, i) => {
                  const s = SOURCES[id as keyof typeof SOURCES];
                  if (!s) return null;
                  return (
                    <span key={id}>
                      {i > 0 ? ", " : ""}
                      <a href={s.url} target="_blank" rel="noreferrer noopener">
                        {s.publisher}: {s.title}
                      </a>
                    </span>
                  );
                })}
              </span>
            </li>
          ))}
        </ul>

        <h2 className="section-title">Rotation</h2>
        <div className="prose">
          <p>
            The rotation under the map comes from Timesaver's rotation lists, WowHandbook's levelling habits and Warcraft Tavern's build notes.
            Warcraft Tavern wrote its builds for the beta, which stopped at level 30. Wowhead's Priest pages couldn't be read, and Mobalytics
            blocks automated reading, so neither is used. The guides agree on the shape: shield, open with a big hit, a DoT, then the wand until
            Shadowform. Where they differ on detail, such as WowHandbook preferring the wand to Smite early, the step follows the guide named
            first.
          </p>
        </div>
        <ul className="stop-list">
          {TRACK_DECISION.options.flatMap((o) =>
            ROTATIONS[o.value].map((p) => (
              <li key={`${o.value}:${p.id}`}>
                <span className="stop-name">{p.title}</span>
                <span className="stop-meta">
                  {o.label} · Levels {p.from}–{p.to}
                </span>
                <span className="stop-src">
                  {p.sources.map((id, i) => (
                    <span key={id}>
                      {i > 0 ? ", " : ""}
                      <a href={SOURCES[id].url} target="_blank" rel="noreferrer noopener">
                        {SOURCES[id].publisher}: {SOURCES[id].title}
                      </a>
                    </span>
                  ))}
                </span>
              </li>
            )),
          )}
        </ul>

        <h2 className="section-title">Race and class pairings</h2>
        <div className="prose">
          <p>
            The home page shows one card for each of the {COMBOS.length} race and class pairings you can play in WoW: Forever, taken from{" "}
            <a href={SOURCES[COMBO_SOURCE].url} target="_blank" rel="noreferrer noopener">
              Blizzard's race and class tables
            </a>
            . Skyborne is split by faction: the Alliance's High Order and the Horde's Windshapers have different classes. Blizzard's intro names
            one class for each, but its tables list five, so the tables are used here.
          </p>
          <p>
            A New badge marks a pairing Blizzard names as new in Forever: Orc Mage, Troll Warlock, Undead Paladin, Human Hunter, Gnome Priest and
            Dwarf Shaman. Skyborne is new as a whole race. Blizzard says the new pairings "include" these, so the list may not be complete.
          </p>
        </div>

        <h2 className="section-title">What's still unconfirmed</h2>
        <div className="prose">
          <p>
            The Wetlands quest names come from Forever Mastery's Wetlands guide, which says itself that all 50 of its quests are Classic data, with
            none yet confirmed in Forever.
          </p>
          <p>
            From 30 onwards the stops follow WowHandbook's Alliance route with its hubs and quest counts. Duskwood, Stranglethorn, Desolace, the
            Badlands, Dustwallow, Tanaris, Searing Gorge and Silithus list the quests from WowHandbook's zone guides. Those guides cover a whole
            zone rather than one visit, and nobody has checked the lists in game yet. Riverglades, the Hinterlands, Shen'dralas, Feralas, Un'Goro,
            Azshara, the Burning Steppes, Felwood, Winterspring, the Plaguelands, Mount Hyjal and the late Wetlands and Hillsbrad stop still have
            hubs only: no quest names were verified for them.
          </p>
          <p>
            Wowhead's and Mobalytics' Forever pages block automated reading, so details credited to them come from the original prototype's
            research, not a fresh check. Item drop rates and dungeon loot tables are left out on purpose.
          </p>
          <p>
            The Menethil Harbor flight master's coordinates are from Classic. Blizzard published no level range for Shen'dralas: 38 to 45 comes
            from the quests players have recorded there. Blizzard corrected Krol'dok Stronghold's range to 40 to 45. WowHandbook places its
            Badlands section at 38 to 43, a little later than the Badlands stop.
          </p>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}

mountSkyBackground();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <SourcesPage />
  </StrictMode>,
);
