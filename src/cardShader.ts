// Calm animated backgrounds for the home page's live cards. One shared WebGL context draws each
// card in turn and copies the frame onto that card's own 2D canvas, so any number of cards stay
// within the browser's WebGL context limit. Only cards on screen are drawn, at most 30 times a
// second, so a grid of every pairing stays light. Without WebGL the cards keep their CSS gradient.
import { createSky, skyFor, type SkyTheme } from "./sky";

interface Card {
  el: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  theme: SkyTheme;
  seed: number;
  hover: number;
  hoverTarget: number;
  visible: boolean;
}

/**
 * Paint each card whose pairing has a sky in that sky. A card names its pairing in data-combo. The
 * theme's colours also go on the card as --fx-* properties for the rim and fallback.
 */
export function mountCardShaders(elements: Iterable<HTMLElement>) {
  // Only cards whose pairing has a sky.
  const els = [...elements].filter((el) => skyFor(el.dataset.combo ?? ""));
  const themes = els.map((el) => skyFor(el.dataset.combo ?? "")!);
  els.forEach((el, i) => {
    const th = themes[i];
    el.style.setProperty("--fx-deep", th.deep);
    el.style.setProperty("--fx-sky", th.sky);
    el.style.setProperty("--fx-a", th.accents[0]);
    el.style.setProperty("--fx-b", th.accents[1]);
    el.style.setProperty("--fx-light", th.light);
    el.style.setProperty("--fx-mote", th.mote);
  });
  if (!els.length) return;

  const glCanvas = document.createElement("canvas");
  const gl = glCanvas.getContext("webgl", { preserveDrawingBuffer: true, antialias: false, alpha: false });
  if (!gl) return;

  const drawSky = createSky(gl);
  if (!drawSky) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const dpr = () => Math.min(window.devicePixelRatio || 1, 1.5);

  const cards: Card[] = [];
  els.forEach((el, i) => {
    const canvas = document.createElement("canvas");
    canvas.className = "combo-fx";
    canvas.setAttribute("aria-hidden", "true");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    el.prepend(canvas);
    el.classList.add("has-fx");
    const card: Card = { el, canvas, ctx, theme: themes[i], seed: i * 7.31, hover: 0, hoverTarget: 0, visible: true };
    const set = (on: boolean) => () => {
      card.hoverTarget = on ? 1 : 0;
      wake();
    };
    el.addEventListener("pointerenter", set(true));
    el.addEventListener("pointerleave", set(false));
    el.addEventListener("focus", set(true));
    el.addEventListener("blur", set(false));
    cards.push(card);
  });

  const size = (c: Card) => {
    const w = Math.max(1, Math.round(c.el.clientWidth * dpr()));
    const h = Math.max(1, Math.round(c.el.clientHeight * dpr()));
    if (c.canvas.width !== w || c.canvas.height !== h) {
      c.canvas.width = w;
      c.canvas.height = h;
    }
  };

  const draw = (c: Card, time: number) => {
    const { width: w, height: h } = c.canvas;
    if (glCanvas.width < w || glCanvas.height < h) {
      glCanvas.width = Math.max(glCanvas.width, w);
      glCanvas.height = Math.max(glCanvas.height, h);
    }
    drawSky({ width: w, height: h, time, theme: c.theme, hover: c.hover, seed: c.seed });
    // The viewport sits at the bottom-left of the shared canvas, which is its top-left in 2D terms.
    c.ctx.drawImage(glCanvas, 0, glCanvas.height - h, w, h, 0, 0, w, h);
  };

  let frame = 0;
  let lost = false;
  const start = performance.now();
  let last = start;
  let drawn = -Infinity;

  const tick = (now: number) => {
    frame = 0;
    if (lost) return;
    const still = reduceMotion.matches;
    // Hold to about 30 frames a second, unless a hover is easing.
    const easingNow = cards.some((c) => c.visible && c.hover !== c.hoverTarget);
    if (!still && !easingNow && now - drawn < 33) {
      wake();
      return;
    }
    drawn = now;
    const time = still ? 6 : (now - start) / 1000;
    const dt = Math.min(now - last, 100);
    last = now;
    let easing = false;
    for (const c of cards) {
      if (!c.visible) continue;
      // Ease the hover over about 150ms, in step with the card's CSS transition.
      c.hover = still ? c.hoverTarget : c.hover + (c.hoverTarget - c.hover) * (1 - Math.exp(-dt / 40));
      if (Math.abs(c.hoverTarget - c.hover) < 0.002) c.hover = c.hoverTarget;
      else easing = true;
      size(c);
      draw(c, time);
    }
    if (!still || easing) wake();
  };

  function wake() {
    if (!frame && !lost && cards.some((c) => c.visible)) frame = requestAnimationFrame(tick);
  }

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const c = cards.find((x) => x.el === e.target);
      if (c) c.visible = e.isIntersecting;
    }
    wake();
  });
  const ro = new ResizeObserver(() => wake());
  for (const c of cards) {
    io.observe(c.el);
    ro.observe(c.el);
  }
  reduceMotion.addEventListener("change", wake);

  glCanvas.addEventListener("webglcontextlost", () => {
    lost = true;
    for (const c of cards) {
      c.canvas.remove();
      c.el.classList.remove("has-fx");
    }
  });

  wake();
}
