import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Two pages: the home page at / and the levelling map at /path-to-60/.
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        home: "index.html",
        pathTo60: "path-to-60/index.html",
      },
    },
  },
});
