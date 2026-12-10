// Entry for the home page: fonts, styles and the shared footer. No React.
import "@fontsource-variable/source-sans-3/wght.css";
import "./home.css";
import { mountSiteFooter } from "./siteFooter";

const footer = document.querySelector<HTMLElement>("[data-site-footer]");
if (footer) mountSiteFooter(footer);
