// The one footer every page uses. React pages render <SiteFooter />; plain pages call mountSiteFooter().
import "./footer.css";

export const FOOTER_NOTE = "World of Warcraft is a trademark of Blizzard Entertainment. This is an unofficial fan site.";
export const SOURCES_HREF = "/sources/";

/** True on the sources page itself, so its link can say so. */
export const onSourcesPage = () => window.location.pathname.replace(/\/?$/, "/") === SOURCES_HREF;

/** Fill an empty <footer> on a page without React. */
export function mountSiteFooter(el: HTMLElement) {
  el.className = "site-foot";
  const note = document.createElement("p");
  note.textContent = FOOTER_NOTE;
  const link = document.createElement("a");
  link.className = "foot-link";
  link.href = SOURCES_HREF;
  link.textContent = "Sources";
  if (onSourcesPage()) link.setAttribute("aria-current", "page");
  el.replaceChildren(note, link);
}
