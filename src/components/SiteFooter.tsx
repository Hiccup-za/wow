import { FOOTER_NOTE, SOURCES_HREF, onSourcesPage } from "../siteFooter";

/** The shared site footer: the trademark note, with a Sources link on the right. */
export function SiteFooter() {
  return (
    <footer className="site-foot">
      <p>{FOOTER_NOTE}</p>
      <a className="foot-link" href={SOURCES_HREF} aria-current={onSourcesPage() ? "page" : undefined}>
        Sources
      </a>
    </footer>
  );
}
