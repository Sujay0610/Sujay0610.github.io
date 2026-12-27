import Lenis from 'lenis';
import './style.css';
import { startMap } from './map';
import { startPipeline } from './pipeline';
import { startReviews } from './reviewsheaf';
import { $, $$, clamp, still } from './util';

document.documentElement.classList.add('js');

const lenis = still ? null : new Lenis({ autoRaf: true, anchors: true, lerp: 0.12 });
const updateReviews = startReviews((y) => (lenis ? lenis.scrollTo(y, { duration: 1 }) : scrollTo(0, y)));

// Statement lights up word by word.
const say = $('.say-text');
const walk = (n: Node) => {
  for (const k of [...n.childNodes]) {
    if (k.nodeType === 3) k.replaceWith(...k.textContent!.split(/(\s+)/).map((w) => { if (!w.trim()) return document.createTextNode(w); const s = document.createElement('span'); s.className = 'w'; s.textContent = w; return s; }));
    else walk(k);
  }
};
walk(say);
const words = $$('.w', say), sun = $('.hi-me');
const update = () => {
  const r = say.getBoundingClientRect(), p = still ? 1 : clamp((innerHeight * 0.86 - r.top) / (r.height + innerHeight * 0.3));
  words.forEach((w, i) => w.classList.toggle('lit', i < Math.ceil(p * words.length)));
  updateReviews();
  const s = sun.getBoundingClientRect(); if (!still) sun.style.setProperty('--sun', String(0.35 + 0.65 * clamp((innerHeight - s.top) / (s.height * 0.8))));
};
const nav = $('.nav');
let lastY = scrollY;
const navState = () => {
  const y = scrollY, d = y - lastY; if (Math.abs(d) < 6) return; lastY = y;
  nav.classList.toggle('away', d > 0 && y > 160); nav.classList.toggle('solid', y > 160);
};
let queued = false;
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; update(); navState(); }); } };
addEventListener('scroll', queue, { passive: true }); addEventListener('resize', queue); update();

// Numbers count up the first time they come into view.
if (!still) {
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; io.unobserve(e.target);
    const el = e.target as HTMLElement, full = el.textContent!, m = full.match(/[\d,]+/)!, end = Number(m[0].replace(/,/g, '')), t0 = performance.now();
    el.style.minWidth = `${el.offsetWidth}px`;
    const step = (t: number) => { const k = clamp((t - t0) / 1100), v = Math.round(end * (1 - (1 - k) ** 4)); el.textContent = k < 1 ? full.replace(m[0], v.toLocaleString('en-US')) : full; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  $$('[data-count]').forEach((e) => io.observe(e));
}

// The avatar introduces itself once, then talks when poked.
const bubble = $('.bubble'), poke = matchMedia('(pointer: coarse)').matches ? 'Tap me for more.' : 'Click me for more.';
const chat = ['By day, I build AI agents for a security platform.', 'After hours, I built ReviewSheaf and Gen GiggZ.', poke, 'I also have a published paper. Scroll down for it.', 'AI for security, security for AI. I like both.', 'Go, Rust and Python, mostly.', 'Running on filter coffee.', 'Okay, your turn. Say hi!'];
let line = 0;
const talk = () => { bubble.textContent = chat[line++ % chat.length]; bubble.classList.remove('talk'); void bubble.offsetWidth; bubble.classList.add('talk'); };
const intro = setInterval(() => { if (line < 3) talk(); else clearInterval(intro); }, 4200);
$('.hero-me img').addEventListener('click', () => { clearInterval(intro); talk(); });

startMap();
startPipeline();

$('.copy').addEventListener('click', async (e) => {
  const b = e.currentTarget as HTMLButtonElement;
  try { await navigator.clipboard.writeText('sujay0610@gmail.com'); b.textContent = 'Copied'; } catch { b.textContent = 'Press and hold to copy'; }
  setTimeout(() => { b.textContent = 'Copy'; }, 1800);
});

// The 3D stream loads last, so the page is readable right away.
const go = () => import('./hero').then((m) => m.startHero()).catch(() => {});
if ('requestIdleCallback' in window) requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 300);
