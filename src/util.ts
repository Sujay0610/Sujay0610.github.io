export const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector(s) as T;
export const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => [...r.querySelectorAll(s)] as T[];
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Small seeded random, so drawings look the same on every visit. */
export const seeded = (s: number) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Calls draw(dt, time) each frame, only while el is on screen and the tab is visible. */
export function loop(el: Element, draw: (dt: number, t: number) => void) {
  let id = 0, last = 0, seen = false;
  const tick = (now: number) => { id = requestAnimationFrame(tick); const dt = Math.min(0.05, (now - last) / 1000); last = now; draw(dt, now / 1000); };
  const sync = () => {
    const run = seen && !document.hidden;
    if (run && !id) { last = performance.now(); id = requestAnimationFrame(tick); }
    if (!run && id) { cancelAnimationFrame(id); id = 0; }
  };
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; sync(); }).observe(el);
  document.addEventListener('visibilitychange', sync);
}

export function fit(c: HTMLCanvasElement, max = 2) {
  const d = Math.min(max, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight;
  c.width = Math.round(w * d); c.height = Math.round(h * d);
  const g = c.getContext('2d')!; g.setTransform(d, 0, 0, d, 0, 0);
  return { g, w, h };
}
