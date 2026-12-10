// Entry for a guide that is still a skeleton. The page names its pairing in #root's data-guide. The
// site sky is behind it, as on every page.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/source-sans-3/wght.css";
import "./styles.css";
import { GuideSkeleton } from "./components/GuideSkeleton";
import { mountSkyBackground } from "./sky";

const root = document.getElementById("root")!;
const pairing = root.dataset.guide ?? "";

mountSkyBackground();

createRoot(root).render(
  <StrictMode>
    <GuideSkeleton pairing={pairing} />
  </StrictMode>,
);
