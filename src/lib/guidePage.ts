// The HTML for a skeleton guide's page. scripts/guide-pages.ts writes one per pairing to
// guides/<key>/index.html, and a test checks the files still match. No imports, so Node can run it.

export interface GuidePageInfo {
  key: string;
  /** "Alliance" or "Horde". */
  faction: string;
  /** "Skyborne (High Order)", "Troll". */
  race: string;
  /** "Hunter". */
  className: string;
  title: string;
  /** The sky's deep colour, for the browser's theme colour. */
  themeColor: string;
}

export const guidePagePath = (key: string) => `guides/${key}/index.html`;

export const guidePageHtml = (g: GuidePageInfo) => `<!doctype html>
<!-- Written by npm run pages (scripts/guide-pages.ts). Change the script, not this file. -->
<html lang="en-GB">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="${g.themeColor}" />
    <meta name="description" content="An interactive levelling map for a WoW: Forever ${g.faction} ${g.race} ${g.className}." />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <title>${g.title} · ${g.race} ${g.className}</title>
  </head>
  <body>
    <div id="root" data-guide="${g.key}"></div>
    <script type="module" src="/src/guide.tsx"></script>
  </body>
</html>
`;
