import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { COMBOS } from "./src/data/combos";
import { guidePagePath } from "./src/lib/guidePage";

// The home page at /, the Night Elf Priest levelling map at /path-to-60/, the sources at /sources/ and
// a skeleton guide for every other pairing at /guides/<key>/ (written by npm run pages).
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        home: "index.html",
        pathTo60: "path-to-60/index.html",
        sources: "sources/index.html",
        ...Object.fromEntries(COMBOS.filter((c) => c.guide.skeleton).map((c) => [c.key, guidePagePath(c.key)])),
      },
    },
  },
});
