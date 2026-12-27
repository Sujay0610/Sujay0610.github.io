import { $, $$, fit, loop, still } from './util';

export function startPipeline() {
  const box = $('.pipe'), canvas = $<HTMLCanvasElement>('canvas', box), nodes = $$('li i', box), ml = $('.ml', box), status = $('.pipe-status');
  let g: CanvasRenderingContext2D, W = 0, H = 0, tall = false, c: [number, number][] = [];
  const size = () => {
    ({ g, w: W, h: H } = fit(canvas)); tall = innerWidth <= 860;
    const r = box.getBoundingClientRect();
    c = nodes.map((n) => { const b = n.getBoundingClientRect(); return [b.left - r.left + b.width / 2, b.top - r.top + b.height / 2]; });
    if (still) draw(0);
  };
  interface Dot { d: number; off: number; v: number; bad: boolean; out: number }
  let dots: Dot[] = [], flagged = 0, wait = 0, calm = 0;
  const make = (bad: boolean, d = 0): Dot => ({ d, off: (Math.random() - 0.5) * (bad ? 0 : 44), v: bad ? 330 : 240 + Math.random() * 230, bad, out: 0 });

  const draw = (dt: number) => {
    const axis = tall ? 1 : 0, start = tall ? c[0][1] - 60 : 0, end = tall ? c[4][1] + 40 : W, gate = c[3][axis], mid = c[0][1 - axis];
    if ((wait -= dt) < 0) { wait = tall ? 0.05 : 0.022; dots.push(make(false)); }
    if (calm > 0 && (calm -= dt) <= 0) ml.classList.remove('alert');
    g.clearRect(0, 0, W, H);
    for (const p of dots) {
      const pos = start + p.d;
      if (p.bad && pos >= gate) { if (!p.out) { flagged++; calm = 1.4; ml.classList.add('alert'); status.textContent = flagged === 1 ? 'Caught it. The ML models flagged one attack.' : `${flagged} attacks flagged so far.`; } p.out += dt; }
      else p.d += p.v * dt * (tall ? 0.6 : 1);
      // Squeeze towards the centre of each stage.
      const near = Math.min(...c.map((n) => Math.abs(n[axis] - pos))), o = p.off * Math.min(1, 0.25 + near / 120);
      const drift = p.out * (tall ? 200 : 170), x = tall ? mid + o - (p.bad ? drift * 0.2 : 0) : pos, y = tall ? pos : mid + o - (p.bad ? drift : 0);
      g.globalAlpha = p.bad ? Math.max(0, 1 - p.out * 1.5) : Math.min(1, p.d / 90, (end - pos) / 90) * 0.7;
      g.fillStyle = p.bad ? '#ff5a1f' : '#cbbfb2';
      const L = p.bad ? 24 : 13, T = p.bad ? 8 : 3;
      g.beginPath(); tall ? g.roundRect(x - T / 2, y - L / 2, T, L, T / 2) : g.roundRect(x - L / 2, y - T / 2, L, T, T / 2); g.fill();
    }
    g.globalAlpha = 1;
    dots = dots.filter((p) => start + p.d < end && p.out < 0.7);
  };
  size(); for (let i = 0; i < 120; i++) dots.push(make(false, Math.random() * (tall ? H : W)));
  new ResizeObserver(size).observe(box); document.fonts?.ready.then(size);
  if (still) draw(0); else loop(box, draw);
  $('.inject').addEventListener('click', () => {
    if (still) { ml.classList.add('alert'); status.textContent = `${++flagged} flagged by the ML models.`; return; }
    dots.push(make(true)); status.textContent = 'On its way. Watch the ML models.';
  });
}
