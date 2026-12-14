import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const CAMERA_PATH = [
  { x: 0, y: 1.8, z: 12, tx: 0, ty: 0, tz: 0 },
  { x: -0.35, y: 1.45, z: -6, tx: 0, ty: -0.1, tz: -13 },
  { x: 0.3, y: 1.15, z: -17, tx: 0, ty: 0, tz: -24 },
  { x: 0, y: 1.45, z: -29, tx: 0, ty: -0.15, tz: -36 },
  { x: -0.25, y: 1.2, z: -42, tx: 0, ty: 0, tz: -49 },
  { x: 0.3, y: 1.2, z: -56, tx: 0, ty: 0, tz: -63 },
  { x: 0, y: 1.3, z: -70, tx: 0, ty: 0, tz: -77 }
];

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return 0.5 * (
    2 * p1 +
    (-p0 + p2) * t +
    (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
    (-p0 + 3 * p1 - 3 * p2 + p3) * t3
  );
}

function samplePath(progress) {
  const scaled = gsap.utils.clamp(0, 1, progress) * (CAMERA_PATH.length - 1);
  const index = Math.min(CAMERA_PATH.length - 2, Math.floor(scaled));
  const t = scaled - index;
  const a = CAMERA_PATH[Math.max(0, index - 1)];
  const b = CAMERA_PATH[index];
  const c = CAMERA_PATH[index + 1];
  const d = CAMERA_PATH[Math.min(CAMERA_PATH.length - 1, index + 2)];
  const sample = {};
  for (const key of Object.keys(b)) {
    sample[key] = catmullRom(a[key], b[key], c[key], d[key], t);
  }
  return sample;
}

export function initScrollExperience(camera, { reducedMotion = false } = {}) {
  let lenis = null;
  let trigger = null;

  const applyProgress = progress => {
    const point = samplePath(progress);
    camera.position.set(point.x, point.y, point.z);
    camera.lookAt(point.tx, point.ty, point.tz);
  };

  if (reducedMotion) {
    applyProgress(0);
    return { destroy() {} };
  }

  lenis = new Lenis({
    duration: 1.05,
    smoothWheel: true,
    touchMultiplier: 1.1,
    wheelMultiplier: 0.9
  });

  lenis.on('scroll', ScrollTrigger.update);
  const tick = time => lenis?.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  trigger = ScrollTrigger.create({
    trigger: 'main',
    start: 'top top',
    end: 'bottom bottom',
    scrub: 1.1,
    invalidateOnRefresh: true,
    onUpdate: self => applyProgress(self.progress),
    onRefresh: self => applyProgress(self.progress)
  });

  applyProgress(0);
  requestAnimationFrame(() => ScrollTrigger.refresh());

  return {
    destroy() {
      trigger?.kill();
      gsap.ticker.remove(tick);
      lenis?.destroy();
      lenis = null;
    }
  };
}
