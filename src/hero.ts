import { BoxGeometry, Color, Fog, InstancedMesh, MeshBasicMaterial, Object3D, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { $, clamp, loop, still } from './util';

const CAM = 12, TAN = Math.tan((45 / 2) * (Math.PI / 180));
const lines: Record<number, string> = { 1: 'Got one.', 5: "Five. You’re good at this.", 10: 'Ten. Want a job in security?', 25: 'Okay, leave some for the firewall.' };

export function startHero() {
  const hero = $('.hero'), canvas = $<HTMLCanvasElement>('.hero-canvas'), ring = $('.scanner'), bubble = $('.bubble'), me = $('.hero-me img');
  const touch = matchMedia('(pointer: coarse)').matches;
  const small = innerWidth < 861;
  const N = small ? 280 : 820, B = 140;

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: !small, powerPreference: 'high-performance' });
  const scene = new Scene(); scene.fog = new Fog(0x0b0a09, 9, 24);
  const camera = new PerspectiveCamera(45, 1, 0.1, 60); camera.position.z = CAM;
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial(), N);
  const bits = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ color: 0xff7a3a }), B);
  mesh.frustumCulled = bits.frustumCulled = false;
  scene.add(mesh, bits);

  const spawn = (u = Math.random()) => ({
    u, lane: (Math.random() * 2 - 1) * (0.35 + 0.65 * Math.random()), z: -9 + Math.random() * 11, speed: 0.03 + Math.random() * 0.045,
    len: 0.18 + Math.random() * 0.62, bad: Math.random() < (small ? 0.045 : 0.028), heat: 0, phase: Math.random() * 6.28,
  });
  const ps = Array.from({ length: N }, () => spawn());
  const sparks = Array.from({ length: B }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0 }));
  let nextSpark = 0;

  let W = 1, H = 1, fx = 4, fy = 0;
  const resize = () => {
    W = hero.clientWidth; H = hero.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75)); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    // The stream squeezes together where the laptop is.
    const a = hero.getBoundingClientRect(), b = me.getBoundingClientRect();
    const nx = ((b.left + b.width * 0.32 - a.left) / W) * 2 - 1, ny = 1 - ((b.top + b.height * 0.52 - a.top) / H) * 2;
    fx = nx * CAM * TAN * camera.aspect; fy = ny * CAM * TAN;
  };
  resize();

  const ptr = { x: 0, y: 0, on: false, until: 0 };
  let caught = 0;
  const move = (e: PointerEvent) => {
    const r = hero.getBoundingClientRect();
    ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.on = true; ptr.until = performance.now() + (e.pointerType === 'mouse' ? 1e9 : 900);
  };
  hero.addEventListener('pointermove', move, { passive: true });
  hero.addEventListener('pointerdown', move, { passive: true });
  hero.addEventListener('pointerleave', () => { ptr.on = false; });

  const say = (t: string) => { bubble.textContent = t; bubble.classList.remove('talk'); void bubble.offsetWidth; bubble.classList.add('talk'); };
  if (still) { ps.forEach((p) => { p.heat = p.bad ? 1 : 0; }); }
  else setTimeout(() => { if (!caught) say(touch ? 'Tap the orange packets. They bite.' : 'Sweep your cursor over the orange packets. They bite.'); }, 2600);

  const o = new Object3D(), col = new Color(), dim = new Color('#8d8073'), lit = new Color('#fff6ea'), hot = new Color('#ff5a1f'), hotDim = new Color('#e04a14');
  const at = (p: (typeof ps)[0], u: number, t: number) => {
    const half = (CAM - p.z) * TAN, X = half * camera.aspect + 1.5, x = -X + 2 * X * u;
    const k = clamp(Math.abs(x - fx) / (small ? 4.5 : 8)), w = 0.2 + 0.8 * k * k * (3 - 2 * k);
    return { x, half, y: fy * (1 - k * 0.7) + p.lane * half * 1.05 * w + Math.sin(x * 0.5 + p.phase + t * 0.5) * 0.16 };
  };

  const frame = (dt: number, t: number) => {
    const live = ptr.on && performance.now() < ptr.until;
    const auto = !live && !touch;
    const sx = live ? ptr.x : W * (0.72 + 0.19 * Math.sin(t * 0.55)), sy = live ? ptr.y : H * ((small ? 0.8 : 0.5) + (small ? 0.12 : 0.32) * Math.sin(t * 0.83));
    ring.classList.toggle('on', !still && (live || auto));
    ring.style.transform = `translate(${sx}px, ${sy}px)`;
    const R = small ? 65 : 85;

    for (let i = 0; i < N; i++) {
      const p = ps[i];
      p.u += p.speed * dt * (p.bad ? 0.75 : 1);
      if (p.u > 1) { Object.assign(p, spawn(0)); }
      const a = at(p, p.u, t), b = at(p, p.u + 0.004, t);
      const px = (a.x / (a.half * camera.aspect) + 1) * 0.5 * W, py = (1 - a.y / a.half) * 0.5 * H;
      const near = !still && (live || auto) && Math.hypot(px - sx, py - sy) < R;
      p.heat += ((near ? 1 : 0) - p.heat) * Math.min(1, dt * (near ? 16 : 3));
      if (near && p.bad && p.heat > 0.5) {
        for (let n = 0; n < 12; n++) {
          const s = sparks[nextSpark++ % B], g = Math.random() * 6.28, v = 1.5 + Math.random() * 4;
          Object.assign(s, { x: a.x, y: a.y, z: p.z, vx: Math.cos(g) * v, vy: Math.sin(g) * v, vz: Math.random() * 3, life: 1 });
        }
        ring.classList.remove('hit'); void ring.offsetWidth; ring.classList.add('hit');
        if (live) { caught++; say(lines[caught] ?? `${caught} caught.`); }
        Object.assign(p, spawn(0));
      }
      const fatness = small ? 0.62 : 1, thick = (p.bad ? 0.1 : 0.05 + p.heat * 0.03) * fatness;
      o.position.set(a.x, a.y, p.z); o.rotation.set(0, 0, Math.atan2(b.y - a.y, b.x - a.x)); o.scale.set(p.len * (p.bad ? 1.15 : 1) * fatness, thick, thick); o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, p.bad ? col.copy(hotDim).lerp(hot, p.heat) : col.copy(dim).lerp(lit, p.heat));
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true;

    for (let i = 0; i < B; i++) {
      const s = sparks[i]; s.life = Math.max(0, s.life - dt * 1.5);
      const drag = Math.exp(-dt * 2.6); s.vx *= drag; s.vy *= drag; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
      o.position.set(s.x, s.y, s.z); o.rotation.set(s.life * 6, s.life * 9, i); o.scale.setScalar(0.13 * s.life + 1e-5); o.updateMatrix(); bits.setMatrixAt(i, o.matrix);
    }
    bits.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  };

  new ResizeObserver(() => { resize(); if (still) frame(0, 0); }).observe(hero);
  if (!still) loop(hero, frame);
  canvas.classList.add('on');
}
