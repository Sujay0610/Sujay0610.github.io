import { $, $$, clamp } from './util';

export function startReviews(scrollTo: (y: number) => void) {
  const sec = $('.rs'), stars = $$('.stars button', sec);
  let picked = 0, step = 0;
  const paint = (n: number) => stars.forEach((s, i) => s.classList.toggle('on', i < n));
  const result = (n: number) => {
    const good = n >= 4;
    $('.res-h', sec).textContent = good ? 'Off to Google' : 'Straight to the team';
    $('.res-stars', sec).textContent = '★'.repeat(n) + '☆'.repeat(5 - n);
    $('.res-t', sec).textContent = good ? 'Ananya gets the Google review page, already open. All she has to do is post.' : "Ananya can say what went wrong, and the clinic hears it first. It’s a private note.";
    $('.res-b', sec).textContent = good ? 'Post review' : 'Send privately';
  };
  const go = (n: number) => { const top = sec.getBoundingClientRect().top + scrollY, room = sec.offsetHeight - innerHeight; scrollTo(top + room * [0.08, 0.45, 0.85][n - 1]); };

  const update = () => {
    const r = sec.getBoundingClientRect(), p = clamp(-r.top / (r.height - innerHeight));
    const s = p < 0.27 ? 1 : p < 0.66 ? 2 : 3;
    if (!picked) paint(s === 2 ? Math.round(clamp((p - 0.34) / 0.24) * 5) : s === 3 ? 5 : 0);
    if (s !== step) { step = s; sec.dataset.step = String(s); if (s === 3) result(picked || 5); if (s === 1) picked = 0; }
  };
  stars.forEach((s, i) => {
    s.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') paint(i + 1); });
    s.addEventListener('pointerleave', () => paint(picked));
    s.addEventListener('click', () => { picked = i + 1; paint(picked); result(picked); setTimeout(() => go(3), 350); });
  });
  $('.msg-btn', sec).addEventListener('click', () => go(2));
  $$('.rs-steps li', sec).forEach((li) => li.addEventListener('click', () => go(Number(li.dataset.n))));
  result(5); update();
  return update;
}
