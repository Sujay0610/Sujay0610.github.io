import { $, $$, clamp, loop, seeded, still } from './util';

type P = [number, number];
interface Hood { name: string; at: P; cat: string; job: string; when: string }
const hoods: Hood[] = [
  { name: 'Hebbal', at: [77.597, 13.035], cat: 'Loading & moving', job: 'Move a 1BHK, third floor', when: 'Saturday morning' },
  { name: 'Malleshwaram', at: [77.571, 13.003], cat: 'Home cook', job: 'Cook dinner for six', when: 'Tonight' },
  { name: 'Indiranagar', at: [77.641, 12.978], cat: 'Events', job: 'Crew for a café gig', when: 'Friday, 6 to 10 pm' },
  { name: 'MG Road', at: [77.606, 12.975], cat: 'Delivery', job: 'Run documents across town', when: 'In the next hour' },
  { name: 'Koramangala', at: [77.624, 12.935], cat: 'AC & appliances', job: 'Fix an AC that drips', when: 'This afternoon' },
  { name: 'Jayanagar', at: [77.583, 12.925], cat: 'Cleaning', job: 'Deep clean a 2BHK', when: 'Sunday' },
  { name: 'HSR', at: [77.645, 12.912], cat: 'Delivery', job: 'Pick up a cake, keep it level', when: '5 pm today' },
];
const cats = ['Cleaning', 'Delivery', 'AC & appliances', 'Home cook', 'Loading & moving', 'Events'];
const C: P = [77.61, 12.972];

const roads: P[][] = [];
const ringRoad = (r: number, wob: number, seed: number) => {
  const f = seeded(seed), o = [f() * 6, f() * 6];
  roads.push(Array.from({ length: 73 }, (_, i) => { const a = (i / 72) * Math.PI * 2, k = r + wob * Math.sin(a * 3 + o[0]) + wob * 0.6 * Math.sin(a * 5 + o[1]); return [C[0] + Math.cos(a) * k, C[1] + Math.sin(a) * k] as P; }));
};
ringRoad(0.028, 0.003, 4); ringRoad(0.066, 0.006, 9);
for (const [a, bend] of [[0.2, 0.3], [0.95, -0.25], [1.75, 0.2], [2.5, -0.3], [3.3, 0.25], [4.05, -0.2], [4.75, 0.28], [5.5, -0.25]])
  roads.push(Array.from({ length: 40 }, (_, i) => { const r = 0.004 + (i / 39) * 0.2, th = a + bend * Math.sin(r * 26); return [C[0] + Math.cos(th) * r, C[1] + Math.sin(th) * r] as P; }));
const lakes: [number, number, number, number][] = [[77.62, 12.983, 0.006, 0.004], [77.668, 12.937, 0.016, 0.006], [77.588, 13.046, 0.008, 0.004], [77.552, 12.955, 0.004, 0.006], [77.615, 12.906, 0.005, 0.004]];

export function startMap() {
  const sec = $('.gz'), box = $('.gz-map'), canvas = $<HTMLCanvasElement>('canvas', box), pins = $('.pins', box), pop = $('.pop', box), hint = $('.gz-hint'), chips = $('.chips', sec);
  const g = canvas.getContext('2d')!, base = document.createElement('canvas');
  let W = 0, H = 0, S = 1, cx = 0, cy = 0, D = 1, mode = 'work', cat = cats[0];
  let anchor: P | null = null;
  const px = ([x, y]: P): P => [cx + (x - C[0]) * S, cy - (y - C[1]) * S];
  const geo = (x: number, y: number): P => [(x - cx) / S + C[0], C[1] - (y - cy) / S];

  const paint = () => {
    base.width = canvas.width; base.height = canvas.height;
    const b = base.getContext('2d')!; b.setTransform(D, 0, 0, D, 0, 0);
    b.fillStyle = '#0b0a09'; b.fillRect(0, 0, W, H);
    // Side streets: patches, each with its own street angle, like a real city.
    const rnd = seeded(21), seeds = Array.from({ length: 110 }, () => ({ x: C[0] + (rnd() - 0.5) * 0.36, y: C[1] + (rnd() - 0.5) * 0.26, a: rnd() * 1.57, gap: 0.0021 + rnd() * 0.0022 }));
    const wet = (x: number, y: number) => lakes.some(([a, c, rx, ry]) => ((x - a) / rx) ** 2 + ((y - c) / ry) ** 2 < 1.1);
    b.lineWidth = 1; b.strokeStyle = 'rgba(222,200,182,.2)'; b.beginPath();
    const reach = 0.026, st = 0.0016;
    seeds.forEach((s, id) => {
      for (const turn of [0, Math.PI / 2]) {
        const c = Math.cos(s.a + turn), n = Math.sin(s.a + turn);
        for (let off = -reach; off < reach; off += s.gap * (turn ? 1.7 : 1)) {
          let pen = false;
          for (let d = -reach; d < reach; d += st) {
            const x = s.x + c * d - n * off, y = s.y + n * d + c * off;
            let best = 1, who = -1;
            for (let k = 0; k < seeds.length; k++) { const q = (seeds[k].x - x) ** 2 + (seeds[k].y - y) ** 2; if (q < best) { best = q; who = k; } }
            if (who !== id || wet(x, y) || rnd() < 0.05) { pen = false; continue; }
            const [X, Y] = px([x, y]); pen ? b.lineTo(X, Y) : b.moveTo(X, Y); pen = true;
          }
        }
      }
    });
    b.stroke();
    b.fillStyle = '#231e1b';
    for (const [x, y, rx, ry] of lakes) { const [X, Y] = px([x, y]); b.beginPath(); b.ellipse(X, Y, rx * S, ry * S, 0.3, 0, 7); b.fill(); }
    b.lineJoin = 'round'; b.lineCap = 'round';
    for (const [w, c] of [[7, '#0b0a09'], [3, '#6b5547']] as const) { b.lineWidth = w; b.strokeStyle = c; for (const r of roads) { b.beginPath(); r.forEach((q, i) => { const [X, Y] = px(q); i ? b.lineTo(X, Y) : b.moveTo(X, Y); }); b.stroke(); } }
  };

  const rnd = seeded(5), cars = Array.from({ length: 46 }, (_, i) => ({ r: roads[i % roads.length], u: rnd(), v: (0.012 + rnd() * 0.02) * (rnd() < 0.5 ? -1 : 1) }));
  const draw = (dt: number) => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(base, 0, 0); g.setTransform(D, 0, 0, D, 0, 0);
    g.fillStyle = '#ff5a1f';
    for (const c of cars) {
      c.u = (c.u + c.v * dt + 1) % 1;
      const f = c.u * (c.r.length - 1), i = Math.floor(f), a = c.r[i], b = c.r[Math.min(i + 1, c.r.length - 1)], k = f - i;
      const [X, Y] = px([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
      g.globalAlpha = 0.85; g.beginPath(); g.arc(X, Y, 2.1, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  };

  const place = () => {
    if (!anchor || pop.hidden) return;
    const [x, y] = px(anchor), w = pop.offsetWidth, h = pop.offsetHeight, up = y - h - 34;
    pop.style.left = `${clamp(x - w / 2, 12, W - w - 12)}px`;
    pop.style.top = `${up > 64 ? up : Math.min(y + 34, H - h - 10)}px`;
  };
  const show = (at: P, top: string, title: string, sub: string, btn?: string, act?: () => void) => {
    anchor = at; pop.hidden = false; pop.replaceChildren();
    const add = (t: string, s: string) => { const e = document.createElement(t); e.textContent = s; pop.append(e); return e; };
    add('p', top); add('b', title); add('p', sub);
    if (btn) add('button', btn).addEventListener('click', act!);
    pop.style.animation = 'none'; void pop.offsetWidth; pop.style.animation = ''; place();
  };

  const post = (at: P) => {
    const near = hoods.reduce((a, b) => (Math.hypot(a.at[0] - at[0], a.at[1] - at[1]) < Math.hypot(b.at[0] - at[0], b.at[1] - at[1]) ? a : b));
    $$('.drop', pins).forEach((d) => d.remove());
    const d = document.createElement('span'), [x, y] = px(at); d.className = 'drop'; d.style.left = `${x}px`; d.style.top = `${y}px`; pins.append(d);
    show(at, `Near ${near.name}`, `${cat}: posted`, 'People close by would see this first.');
  };

  const pinEls = hoods.map((h) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pin'; b.append(document.createElement('i'), h.name);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      if (mode === 'hire') return post(h.at);
      pinEls.forEach((p) => p.classList.toggle('on', p === b));
      if (b.classList.contains('done')) return show(h.at, h.name, "This one’s yours", 'Go get it done.');
      show(h.at, `${h.cat}, ${h.name}`, h.job, h.when, 'Take the job', () => { b.classList.add('done'); show(h.at, h.name, "It’s yours", "In the app you’d be chatting with them now."); });
    });
    pins.append(b); return b;
  });
  pins.addEventListener('click', (e) => { const r = box.getBoundingClientRect(); if (mode === 'hire') post(geo(e.clientX - r.left, e.clientY - r.top)); else { pop.hidden = true; pinEls.forEach((p) => p.classList.remove('on')); } });

  cats.forEach((c) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = c; b.setAttribute('aria-pressed', String(c === cat));
    b.addEventListener('click', () => { cat = c; $$('button', chips).forEach((x) => x.setAttribute('aria-pressed', String(x === b))); });
    chips.append(b);
  });
  const toggles = $$('.toggle button', sec);
  toggles.forEach((t) => t.addEventListener('click', () => {
    mode = t.dataset.mode!; toggles.forEach((x) => x.setAttribute('aria-pressed', String(x === t)));
    const hire = mode === 'hire'; pins.classList.toggle('hire', hire); chips.hidden = !hire; pop.hidden = true;
    pinEls.forEach((p) => p.classList.remove('on')); $$('.drop', pins).forEach((d) => d.remove());
    hint.textContent = hire ? 'Pick what you need, then tap anywhere on the map.' : 'Tap a pin to see a sample job.';
  }));

  let lastW = 0;
  const size = () => {
    W = box.clientWidth; H = box.clientHeight; if (!W || (W === lastW && Math.abs(canvas.height / D - H) < 90)) return; lastW = W;
    D = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(W * D); canvas.height = Math.round(H * D);
    const wide = innerWidth > 860; S = wide ? Math.min(H / 0.165, W / 0.2) : Math.min(H / 0.155, W / 0.118); cx = W * (wide ? 0.7 : 0.5); cy = H * 0.52;
    paint(); draw(0); hoods.forEach((h, i) => { const [x, y] = px(h.at); pinEls[i].style.left = `${x}px`; pinEls[i].style.top = `${y}px`; }); place();
  };
  new ResizeObserver(size).observe(box); size();
  if (!still) loop(box, draw);
  const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); if (mode === 'work' && pop.hidden) pinEls[5].click(); } }, { threshold: 0.5 }); io.observe(box);
}
