import { BoxGeometry, Color, Fog, InstancedMesh, MeshBasicMaterial, Object3D, PerspectiveCamera, Scene, WebGLRenderer } from 'three';
import { $, clamp, loop, still } from './util';

const CAM = 12, TAN = Math.tan((45 / 2) * (Math.PI / 180));

export function startHero() {
  const hero = $('.hero'), canvas = $<HTMLCanvasElement>('.hero-canvas'), me = $('.hero-me img');
  const small = innerWidth < 861;
  const N = small ? 260 : 720;

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  const scene = new Scene(); scene.fog = new Fog(0x0b0a09, 9, 24);
  const camera = new PerspectiveCamera(45, 1, 0.1, 60); camera.position.z = CAM;
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial(), N);
  mesh.frustumCulled = false; scene.add(mesh);

  const spawn = (u = Math.random()) => ({
    u, lane: (Math.random() * 2 - 1) * (0.35 + 0.65 * Math.random()), z: -9 + Math.random() * 11, speed: 0.02 + Math.random() * 0.035,
    len: 0.5 + Math.random() * 1.5, warm: Math.random() < 0.12, heat: 0, phase: Math.random() * 6.28,
  });
  const ps = Array.from({ length: N }, () => spawn());

  let W = 1, H = 1, fx = 4, fy = 0;
  const resize = () => {
    W = hero.clientWidth; H = hero.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75)); renderer.setSize(W, H, false);
    camera.aspect = W / H; camera.updateProjectionMatrix();
    // The light squeezes together where the laptop is.
    const a = hero.getBoundingClientRect(), b = me.getBoundingClientRect();
    const nx = ((b.left + b.width * 0.32 - a.left) / W) * 2 - 1, ny = 1 - ((b.top + b.height * 0.52 - a.top) / H) * 2;
    fx = nx * CAM * TAN * camera.aspect; fy = ny * CAM * TAN;
  };
  resize();

  // The light bends around the pointer, and a click sends a ripple through it.
  const ptr = { x: 0, y: 0, tx: 0, ty: 0, on: false, until: 0, k: 0 };
  const wave = { x: 0, y: 0, r: 0, k: 0 };
  const move = (e: PointerEvent) => {
    const r = hero.getBoundingClientRect();
    ptr.tx = e.clientX - r.left; ptr.ty = e.clientY - r.top; ptr.on = true; ptr.until = performance.now() + (e.pointerType === 'mouse' ? 1e9 : 900);
    if (ptr.k < 0.05) { ptr.x = ptr.tx; ptr.y = ptr.ty; }
  };
  hero.addEventListener('pointermove', move, { passive: true });
  hero.addEventListener('pointerdown', (e) => { move(e); Object.assign(wave, { x: ptr.tx, y: ptr.ty, r: 0, k: 1 }); }, { passive: true });
  hero.addEventListener('pointerleave', () => { ptr.on = false; });

  const o = new Object3D(), col = new Color(), dim = new Color('#6f655b'), lit = new Color('#fff6ea'), warm = new Color('#b8431a'), hot = new Color('#ff7a3a');
  const R = small ? 120 : 210, BAND = 90;
  const at = (p: (typeof ps)[0], u: number, t: number) => {
    const half = (CAM - p.z) * TAN, X = half * camera.aspect + 2, x0 = -X + 2 * X * u;
    const k = clamp(Math.abs(x0 - fx) / (small ? 4.5 : 8)), w = 0.2 + 0.8 * k * k * (3 - 2 * k);
    let x = x0, y = fy * (1 - k * 0.7) + p.lane * half * 1.05 * w + Math.sin(x0 * 0.5 + p.phase + t * 0.5) * 0.16, glow = 0;
    const unit = (2 * half) / H, px = x / unit + W / 2, py = H / 2 - y / unit;
    const push = (cx: number, cy: number, f: (d: number) => number, size: number) => {
      const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy) || 1, g = f(d);
      x += (dx / d) * g * size * unit; y -= (dy / d) * g * size * unit; glow = Math.max(glow, g);
    };
    if (ptr.k > 0.01) push(ptr.x, ptr.y, (d) => ptr.k * clamp(1 - d / R) ** 1.5, R * 0.6);
    if (wave.k > 0.01) push(wave.x, wave.y, (d) => wave.k * clamp(1 - Math.abs(d - wave.r) / BAND), 46);
    return { x, y, glow };
  };

  const frame = (dt: number, t: number) => {
    const live = ptr.on && performance.now() < ptr.until;
    ptr.k += ((live ? 1 : 0) - ptr.k) * Math.min(1, dt * 5);
    const follow = Math.min(1, dt * 10); ptr.x += (ptr.tx - ptr.x) * follow; ptr.y += (ptr.ty - ptr.y) * follow;
    wave.r += dt * 850; wave.k *= Math.exp(-dt * 1.5);

    for (let i = 0; i < N; i++) {
      const p = ps[i];
      p.u += p.speed * dt;
      if (p.u > 1) Object.assign(p, spawn(0));
      const a = at(p, p.u, t), b = at(p, p.u + 0.006, t), glow = clamp(a.glow * 1.5);
      p.heat += (glow - p.heat) * Math.min(1, dt * (glow > p.heat ? 14 : 2.5));
      const thick = (small ? 0.02 : 0.026) + p.heat * 0.018;
      o.position.set(a.x, a.y, p.z); o.rotation.set(0, 0, Math.atan2(b.y - a.y, b.x - a.x)); o.scale.set(p.len * (small ? 0.6 : 1) * (1 - p.heat * 0.45), thick, thick); o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, p.warm ? col.copy(warm).lerp(hot, p.heat) : col.copy(dim).lerp(lit, p.heat));
    }
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true;
    renderer.render(scene, camera);
  };

  new ResizeObserver(() => { resize(); if (still) frame(0, 0); }).observe(hero);
  if (!still) loop(hero, frame);
  canvas.classList.add('on');
}
