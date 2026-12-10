import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Three pages: the home page at /, the levelling map at /path-to-60/ and the sources at /sources/.
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        home: "index.html",
        pathTo60: "path-to-60/index.html",
        sources: "sources/index.html",
      },
    },
  },
});
