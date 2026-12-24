// Zufall mit festem Startwert, Rauschen und kleine Mathe-Helfer
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const smax = (a, b, k) => { const h = clamp(0.5 + (0.5 * (a - b)) / k); return lerp(b, a, h) + k * h * (1 - h); };
export const smin = (a, b, k) => -smax(-a, -b, k);

const h2 = (x, y, s) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
/** Wertrauschen -1..1 */
export function noise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let u = x - xi, v = y - yi;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  const a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}
export function fbm(x, y, okt = 4, s = 0) {
  let a = 0.5, r = 0;
  for (let i = 0; i < okt; i++) { r += a * noise(x, y, s + i * 17); x = x * 2.03 + 11.3; y = y * 2.03 - 7.1; a *= 0.5; }
  return r;
}
/** Gratiges Rauschen 0..1, für Bergketten */
export function ridged(x, y, okt = 4, s = 0) {
  let a = 0.55, r = 0, w = 1;
  for (let i = 0; i < okt; i++) {
    let n = 1 - Math.abs(noise(x, y, s + i * 31)); n *= n;
    r += a * n * w; w = clamp(n * 1.6); x = x * 2.07 + 3.7; y = y * 2.07 + 9.2; a *= 0.48;
  }
  return r;
}
/** Abstand Punkt–Polylinie in der Ebene. pts: [[x,z,...]] */
export function distPoly(x, z, pts) {
  let best = { d: 1e9, s: 0, i: 0, t: 0, side: 1 }, len = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const ax = pts[i][0], az = pts[i][1], bx = pts[i + 1][0] - ax, bz = pts[i + 1][1] - az;
    const L2 = bx * bx + bz * bz, t = clamp(((x - ax) * bx + (z - az) * bz) / L2);
    const dx = x - ax - bx * t, dz = z - az - bz * t, d = Math.hypot(dx, dz), L = Math.sqrt(L2);
    if (d < best.d) best = { d, s: len + L * t, i, t, side: bx * (z - az) - bz * (x - ax) >= 0 ? 1 : -1 };
    len += L;
  }
  return best;
}
/** Catmull-Rom durch Punkte beliebiger Dimension */
export function spline(pts, proSegment = 8) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < proSegment; k++) {
      const t = k / proSegment, t2 = t * t, t3 = t2 * t;
      out.push(p1.map((_, j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(pts[pts.length - 1].slice());
  return out;
}
