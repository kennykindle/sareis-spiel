// Bausteine der Landschaft: Tanne, Latschenkiefer, Fels, Zaun
import { Geo, ART, vari, misch } from './geo.js';
import { C } from './palette.js';
import { rng, noise, clamp, lerp } from './util.js';
import { ziel } from './farben.js';

/** Tanne aus Etagen mit rundlich hängenden Schneelappen, darunter dunkle Nadeln. Höhe ca. h Meter */
export function createFir(g, { h = 5, seed = 1, schnee = 1, fein = 4 } = {}) {
  const r = rng(seed), etagen = 5, lappen = 8, n = lappen * fein;
  g.zyl(0, -0.4, 0, h * 0.045, h * 0.032, h * 0.3 + 0.4, 6, { f: C.stamm, art: ART.HOLZ, deckel: false });
  for (let e = 0; e < etagen; e++) {
    const t = e / (etagen - 1), y0 = h * (0.14 + 0.64 * t), R = h * lerp(0.275, 0.105, Math.pow(t, 0.9)), H = h * lerp(0.27, 0.25, t), ph = r() * 6.28, dick = h * 0.036 * schnee;
    const gr = Array.from({ length: lappen }, () => [0.90 + r() * 0.2, r()]), A = [], M = [], I = [], U = [], K = [], X = [];
    for (let i = 0; i < n; i++) {
      const l = gr[(i / fein) | 0], b = (i % fein) / fein, rund = Math.pow(Math.sin(Math.PI * b), 0.55), a = ph - (i / n) * 6.28318, c = Math.cos(a), s = Math.sin(a);
      const q = R * lerp(0.76, l[0], rund), y = y0 + h * lerp(0.026, -0.030 - 0.012 * l[1], rund), P = (k, yy) => [c * q * k, yy, s * q * k];
      A.push(P(0.965, y + dick)); U.push(P(1.03, y + dick * 0.15)); M.push(P(0.62, y0 + H * 0.34 + dick * lerp(0.5, 1.15, rund))); I.push(P(0.30, y0 + H * 0.70 + dick * 0.5));
      K.push(P(0.985, y - h * 0.026)); X.push([c * R * 0.2, y0 + h * 0.035, s * R * 0.2]);
    }
    const spitze = [0, y0 + H + (e === etagen - 1 ? h * 0.06 : h * 0.01), 0], pos = [...U, ...A, ...M, ...I, spitze], idx = [];
    for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + ((i + 1) % n); idx.push(a, b, b + n, a, b + n, a + n); }
    for (let i = 0; i < n; i++) idx.push(3 * n + i, 3 * n + ((i + 1) % n), 4 * n);
    g.netz(pos, idx, { f: C.schnee, art: ART.SCHNEE, weich: 0.6 });
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, u = { f: vari(C.tanne, r, 0.2), art: ART.NADEL }, d = { f: C.tanneTief, art: ART.NADEL, ao: [0.4, 0.4, 0.8] };
      g.tri(K[i], K[j], U[j], u); g.tri(K[i], U[j], U[i], u); g.tri(X[i], X[j], K[j], d); g.tri(X[i], K[j], K[i], { ...d, ao: [0.4, 0.8, 0.8] }); }
  }
}

/** Nadelbüschel: kantiger Zweig mit abstehenden Nadelspitzen. fein: 4 Flächen pro Spitze, sonst 2 */
function bueschel(g, r, L, farbe, fein = true) {
  const n = fein ? 7 : 6, ph = r() * 6;
  for (let k = 0; k < n; k++) {
    const stock = k % 2, a = ph + (k / n) * 6.283 + r() * 0.3, auf = (stock ? 0.75 : 0.35) + r() * 0.35, y = L * (stock ? 0.5 : 0.18), l = L * (0.40 + r() * 0.14) * (fein ? 1 : 1.15), b = L * (fein ? 0.13 : 0.19);
    const dx = Math.cos(a) * Math.cos(auf), dy = Math.sin(auf), dz = Math.sin(a) * Math.cos(auf), sx = -Math.sin(a) * b, sz = Math.cos(a) * b;
    const s = [dx * l, y + dy * l, dz * l], f = vari(farbe, r, 0.38), o = { f, art: ART.NADEL, ao: [0.45, 0.6, 1] };
    const A = [dx * b * 0.3, y - b * 1.1, dz * b * 0.3], B = [sx, y + b * 0.4, sz], D = [-sx, y + b * 0.4, -sz], E = [-dx * b * 0.4, y + b * 1.3, -dz * b * 0.4];
    if (!fein) { g.tri(B, D, s, { ...o, f: vari(f, r, 0.15) }); g.tri(D, B, [s[0], s[1] - b * 0.5, s[2]], o); continue; }
    g.tri(A, B, s, o); g.tri(D, A, s, o); g.tri(B, E, s, { ...o, f: vari(f, r, 0.15) }); g.tri(E, D, s, { ...o, f: vari(f, r, 0.15) });
  }
  const sp = { f: vari(farbe, r, 0.25), art: ART.NADEL, ao: [0.7, 0.7, 1] }, m = fein ? 4 : 3;
  for (let k = 0; k < m; k++) { const a = (k / m) * 6.283 + ph, b = a + 6.283 / m, q = L * 0.12; g.tri([Math.cos(b) * q, L * 0.55, Math.sin(b) * q], [Math.cos(a) * q, L * 0.55, Math.sin(a) * q], [0, L * 1.1, 0], sp); }
}
/** Flache, unregelmässige Schneeplatte */
function platte(g, r, x, y, z, R, H, neig, dreh) {
  const m = 6, ring = (q, yy) => Array.from({ length: m }, (_, i) => { const a = -(i / m) * 6.283, k = R * q * (0.78 + 0.44 * noise(i * 2.3 + x, z * 3 + q, 7)); return [Math.cos(a) * k * 1.25, yy + (r() - 0.5) * H * 0.35, Math.sin(a) * k * 0.9]; });
  g.push(Geo.T(x, y, z), Geo.RY(dreh), Geo.RZ(-neig));
  const pos = [...ring(1.05, -H * 0.1), ...ring(0.74, H * 0.78), [0, H, 0]], idx = [];
  for (let i = 0; i < m; i++) { const a = i, b = (i + 1) % m; idx.push(a, b, b + m, a, b + m, a + m, m + i, m + b, 2 * m); }
  g.netz(pos, idx, { f: C.schnee, art: ART.SCHNEE, weich: 0.55 }); g.pop();
}
/** Latschenkiefer: niedriger, breiter Busch aus vielen Büscheln. b = Breite in Metern */
export function createMugoPine(g, { b = 3, h = 1.3, seed = 1, anzahl = 46, schnee = 1, fein = true } = {}) {
  const r = rng(seed);
  // dunkler Kern tief im Busch, damit man nie hindurchsieht
  const n = 8, kern = [[0.55, -1.1], [0.46, 0.0], [0.36, 0.26], [0.12, 0.42]].map(([q, y]) => Array.from({ length: n }, (_, i) => { const a = -(i / n) * 6.283, k = q * (0.88 + 0.24 * noise(i * 1.7, y * 5, seed)); return [Math.cos(a) * b * 0.5 * k, y * h, Math.sin(a) * b * 0.5 * k]; }));
  g.loft(kern, { f: C.latscheTief, art: ART.NADEL, deckel: true });
  for (let i = 0; i < anzahl; i++) {
    const t = (i + 0.4) / anzahl, a = i * 2.39996 + r() * 0.5, q = Math.pow(t, 0.55) * (0.92 + r() * 0.12), kuppel = Math.sqrt(Math.max(0, 1 - q * q * 0.94));
    const x = Math.cos(a) * q * b * 0.45, z = Math.sin(a) * q * b * 0.45, L = (0.42 + r() * 0.2) * (0.75 + 0.28 * h), y = h * 0.8 * kuppel - L * 0.42 + (r() - 0.35) * h * 0.2;
    const neig = q * 1.0 + (r() - 0.5) * 0.35;
    g.push(Geo.T(x, y, z), Geo.RY(-a), Geo.RZ(-neig), Geo.RY(r() * 6)); bueschel(g, r, L, misch(C.latsche, C.latscheOliv, r()), fein); g.pop();
  }
  const kr = Math.round(b * (fein ? 7 : 5)); for (let i = 0; i < kr; i++) { const a = (i / kr) * 6.283 + r() * 0.4, L = 0.5 + r() * 0.25, q = i % 2 ? 0.44 : 0.30; g.push(Geo.T(Math.cos(a) * b * q, h * (i % 2 ? 0.02 : 0.20) + (r() - 0.5) * 0.16, Math.sin(a) * b * q), Geo.RY(-a), Geo.RZ(-0.8 - r() * 0.4), Geo.RY(r() * 6)); bueschel(g, r, L, misch(C.latsche, C.latscheTief, r()), fein); g.pop(); }
  const np = Math.round(b * b * (fein ? 1.5 : 1.15) * schnee);
  for (let i = 0; i < np; i++) { const t = (i + 0.5) / np, a = i * 2.39996 + 1, q = Math.sqrt(t) * 0.9, kuppel = Math.sqrt(1 - q * q * 0.9), R = 0.17 + r() * 0.24; platte(g, r, Math.cos(a) * q * b * 0.44, h * 0.8 * kuppel + 0.10 + (r() - 0.5) * 0.12, Math.sin(a) * q * b * 0.44, R, 0.10 + R * 0.35, q * 0.75, -a); }
}
/** Latschen für die Ferne: wenige kantige, stachlige Polster mit Schnee */
export function createMugoPineFern(g, { b = 3.4, h = 1.5, seed = 1, polster = 9 } = {}) {
  const r = rng(seed), n = 4;
  for (let i = 0; i < polster; i++) {
    const t = (i + 0.3) / polster, a = i * 2.39996 + r(), q = Math.sqrt(t), x = Math.cos(a) * q * b * 0.46, z = Math.sin(a) * q * b * 0.46, H = h * (1.0 - 0.45 * q) * (0.8 + r() * 0.45), R = b * (0.15 + r() * 0.05), ph = r() * 6, f = misch(misch(C.latsche, C.latscheOliv, r() * 0.7), C.latscheTief, 0.3);
    const P = (w, k, y) => [x + Math.cos(w) * R * k, y, z + Math.sin(w) * R * k];
    for (let j = 0; j < n; j++) { // buschige Spitzen, zwei Etagen
      const w = ph - (j / n) * 6.283, d = 0.72, o = () => ({ f: vari(f, r, 0.4), art: ART.NADEL, ao: [0.5, 0.5, 1] });
      const s1 = P(w, 1.3 + r() * 0.35, H * (0.46 + r() * 0.2)), s2 = P(w + 0.7, 0.75 + r() * 0.3, H * (0.92 + r() * 0.28));
      g.tri(P(w + d, 0.85, -H * 0.3), P(w - d, 0.85, -H * 0.3), s1, o()); g.tri(P(w - d, 0.7, H * 0.55), P(w + d, 0.7, H * 0.55), s1, o()); g.tri(P(w + d + 0.7, 0.72, H * 0.3), P(w - d + 0.7, 0.72, H * 0.3), s2, o());
    }
    if (r() < 0.72) { const k = R * (0.75 + r() * 0.4), m = 5, y = H * 0.93, K = Array.from({ length: m }, (_, j) => { const w = ph - (j / m) * 6.283, l = k * (0.75 + r() * 0.5); return [x + Math.cos(w) * l * 1.15, y - 0.1 * h - r() * 0.05, z + Math.sin(w) * l * 1.15]; }); for (let j = 0; j < m; j++) g.tri(K[j], K[(j + 1) % m], [x, y + 0.12 * h, z], { f: vari(C.schnee, r, 0.03), art: ART.SCHNEE }); }
  }
}
/** Tanne für mittlere Distanz (Lifthang): gleiche Form, viel weniger Flächen */
export function createFirMittel(g, { h = 7, seed = 1, etagen = 4, n = 12 } = {}) {
  const r = rng(seed);
  g.zyl(0, -0.6, 0, h * 0.04, h * 0.03, h * 0.2 + 0.6, 5, { f: C.stamm, art: ART.HOLZ, deckel: false });
  for (let e = 0; e < etagen; e++) {
    const t = e / (etagen - 1), y0 = h * (0.13 + 0.60 * t), R = h * lerp(0.25, 0.11, t), H = h * lerp(0.34, 0.27, t), ph = r() * 6.28, S = () => ({ f: vari(C.schnee, r, 0.03), art: ART.SCHNEE });
    const A = [], U = [], M = [];
    for (let i = 0; i < n; i++) { const a = ph - (i / n) * 6.28318, sp = i % 2 === 0, q = R * (sp ? 1 + (r() - 0.5) * 0.18 : 0.79), y = y0 + (sp ? -h * 0.032 : h * 0.016); A.push([Math.cos(a) * q, y + h * 0.022, Math.sin(a) * q]); U.push([Math.cos(a) * q * 0.97, y - h * 0.022, Math.sin(a) * q * 0.97]); M.push([Math.cos(a) * q * 0.5, y0 + H * 0.46, Math.sin(a) * q * 0.5]); }
    const spitze = [0, y0 + H, 0], mitte = [0, y0 + h * 0.05, 0];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, u = { f: vari(C.tanne, r, 0.25), art: ART.NADEL }; g.tri(A[i], A[j], M[j], S()); g.tri(A[i], M[j], M[i], S()); if (i % 2 === 0) { g.tri(M[i], M[j], spitze, S()); g.tri(M[j], M[(i + 2) % n], spitze, S()); } g.tri(U[i], U[j], A[j], u); g.tri(U[i], A[j], A[i], u); g.tri(mitte, U[j], U[i], { f: C.tanneTief, art: ART.NADEL, ao: [0.4, 0.8, 0.8] }); }
  }
}
/** Tanne für die Ferne: zwei schlichte Kegel, nur manche Flächen verschneit */
export function createFirFern(g, { h = 9, seed = 1 } = {}) {
  const r = rng(seed), n = 6;
  for (let e = 0; e < 2; e++) { const y0 = h * (0.04 + e * 0.34), R = h * (0.19 - e * 0.06), y1 = y0 + h * (0.6 + e * 0.02), ph = r() * 6; for (let i = 0; i < n; i++) { const a = ph - (i / n) * 6.283, b = ph - ((i + 1) / n) * 6.283, k = i % 2 ? 0.18 + r() * 0.3 : r() * 0.12; g.tri([Math.cos(a) * R, y0 + (i % 2) * h * 0.02, Math.sin(a) * R], [Math.cos(b) * R, y0 + ((i + 1) % 2) * h * 0.02, Math.sin(b) * R], [0, y1, 0], { f: vari(misch(C.tanne, C.schneeKuehl, k), r, 0.12), art: ART.NADEL }); } }
}

/** Kantiger Felsblock mit Schneehaube, sitzt im Schnee (kein sichtbarer Boden) */
export function createRock(g, { s = 2, h = 1.4, seed = 1, schnee = true } = {}) {
  const r = rng(seed), n = 8 + ((r() * 3) | 0), f0 = misch(C.fels, C.felsGrau, r() * 0.6), prof = [[1.9, -2.4], [1.28, -0.1], [1.04, 0.42], [0.66, 0.80]];
  const ringe = prof.map(([q, y], k) => Array.from({ length: n }, (_, i) => { const a = -(i / n) * 6.283 + (k % 2) * 0.22 + (r() - 0.5) * 0.35, m = q * (0.82 + r() * 0.36); return [Math.cos(a) * s * m, y * h * (0.88 + r() * 0.24), Math.sin(a) * s * m * 0.85]; }));
  g.loft(ringe, { seite: () => ({ f: vari(misch(f0, r() < 0.5 ? C.felsHell : C.felsDunkel, r() * 0.7), r, 0.08), z: r() }), f: f0, art: ART.FELS, deckel: true });
  if (schnee) {
    const oben = ringe[3].map((p) => [p[0] * 1.06, p[1] - 0.02, p[2] * 1.06]), rand = ringe[2].map((p, i) => { const k = 0.25 + r() * 0.65, q = ringe[3][i]; return [lerp(q[0], p[0], k) * 1.07, lerp(q[1], p[1], k) + 0.03, lerp(q[2], p[2], k) * 1.07]; });
    const d = h * 0.13 + 0.06, hoch = (R, q, y) => R.map((p) => [p[0] * q, p[1] + y, p[2] * q]);
    g.loft([rand, hoch(rand, 0.99, d), hoch(oben, 0.92, d * 1.25), hoch(oben, 0.42, d * 1.7)], { f: C.schnee, art: ART.SCHNEE, deckel: true });
  }
}

/** Felsband im Hang: folgt einer Linie, oben liegt eine dicke Schneelippe. boden(x,z) = Geländehöhe */
export function createCrag(g, linie, { hoehe = 7, seed = 1, boden, raus = 1 }) {
  const r = rng(seed), pts = [], schritt = 2.5;
  for (let i = 0; i < linie.length - 1; i++) { const a = linie[i], b = linie[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / schritt)); for (let k = i ? 1 : 0; k <= n; k++) pts.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]); }
  const N = pts.length, reihen = 6, G = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)]; let nx = -(b[1] - a[1]), nz = b[0] - a[0]; const l = Math.hypot(nx, nz); nx = (nx / l) * raus; nz = (nz / l) * raus;
    const ende = Math.min(1, Math.min(i, N - 1 - i) / 2.6), H = hoehe * ende * (0.8 + 0.4 * r()), v = 0.8 * noise(i * 0.55, seed), x0 = p[0] + nx * v * 1.6, z0 = p[1] + nz * v * 1.6;
    const top = boden(x0 - nx * 3.4, z0 - nz * 3.4), sp = [];
    const punkt = (o, y) => [x0 + nx * o + (r() - 0.5) * 0.7, y, z0 + nz * o + (r() - 0.5) * 0.7];
    sp.push([x0 - nx * 5.6, boden(x0 - nx * 5.6, z0 - nz * 5.6) - 0.35, z0 - nz * 5.6], [x0 - nx * 3.3, top + 0.42 * ende, z0 - nz * 3.3], punkt(0.35, top + 0.1 * ende - 0.05), punkt(0.75 + r() * 0.2, top - (0.7 + r() * 0.5) * ende));
    const fuss = Math.min(top - 0.6, boden(x0 + nx * 3.5, z0 + nz * 3.5)) - 1.4, y0 = sp[3][1];
    for (let k = 0; k < reihen - 2; k++) { const t = (k + 1) / (reihen - 2); sp.push(punkt(0.1 + ende * (0.3 + t * 2.4 + (r() - 0.5) * 1.9), lerp(y0, fuss, t + (k < reihen - 3 ? (r() - 0.5) * 0.16 : 0)))); }
    G.push(sp);
  });
  for (let i = 0; i < N - 1; i++) for (let k = 0; k < G[0].length - 1; k++) {
    const a = G[i][k], b = G[i][k + 1], c = G[i + 1][k + 1], d = G[i + 1][k], fels = k >= 3;
    const o = () => (fels ? { f: vari(misch(misch(C.fels, C.felsGrau, r() * 0.35), r() < 0.45 ? C.felsHell : C.felsDunkel, r() * 0.75), r, 0.08), art: ART.FELS, z: r() } : { f: vari(C.schnee, r, 0.015), art: ART.SCHNEE });
    const T = raus > 0 ? (p, q, s) => g.tri(p, q, s, o()) : (p, q, s) => g.tri(p, s, q, o());
    if (r() < 0.5) { T(a, b, c); T(a, c, d); } else { T(a, b, d); T(b, c, d); }
  }
}

/** Holzzaun entlang von Punkten [x,z]; boden(x,z) = Geländehöhe */
export function createFence(g, pts, { boden, seed = 5, abstand = 2.3, h = 1.05, schnee = true }) {
  const r = rng(seed), P = []; let rest = 0;
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); let s = rest; while (s < L) { P.push([lerp(a[0], b[0], s / L), lerp(a[1], b[1], s / L)]); s += abstand; } rest = s - L; }
  const O = P.map(([x, z]) => [x, boden(x, z), z]), o = (f = C.holz) => ({ f: vari(f, r, 0.15), art: ART.HOLZ });
  O.forEach((p, i) => { const q = O[Math.min(O.length - 1, i + 1)], v = O[Math.max(0, i - 1)]; g.push(Geo.T(p[0], p[1], p[2]), Geo.RY(Math.atan2(-(q[2] - v[2]), q[0] - v[0])), Geo.RZ((r() - 0.5) * 0.06)); g.box(0, h / 2 - 0.25, 0, 0.15, h + 0.62, 0.13, o()); if (schnee) g.loft([[-1, -1], [1, 1]].map((_, k) => [[-0.09, 0.08], [0.09, 0.08], [0.09, -0.08], [-0.09, -0.08]].map(([x, z]) => [x * (k ? 0.6 : 1), h + 0.06 + k * 0.09, z * (k ? 0.6 : 1)])), { f: C.schnee, art: ART.SCHNEE, deckel: true, gleich: true }); g.pop(); });
  for (let i = 0; i < O.length - 1; i++) for (const y of [0.42, 0.85]) { const a = O[i], b = O[i + 1]; g.balken([a[0], a[1] + y + (r() - 0.5) * 0.04, a[2]], [b[0], b[1] + y + (r() - 0.5) * 0.04, b[2]], 0.055, 0.13, o()); }
}

/** Brauner Grasfleck im Schneewall: flache Erde mit vielen dürren Halmen, Schneebrocken am Rand */
export function createGrasfleck(g, { s = 0.8, seed = 1 } = {}) {
  const r = rng(seed), n = 9, R = (q, y) => Array.from({ length: n }, (_, i) => { const a = -(i / n) * 6.283, m = s * q * (0.7 + r() * 0.6); return [Math.cos(a) * m * 1.5, y + r() * 0.03, Math.sin(a) * m * 0.8]; });
  g.loft([R(1.05, -0.12), R(0.7, 0.05)], { f: C.gras, art: ART.NADEL, deckel: true, seite: () => ({ f: vari(misch(C.gras, C.schneeWarm, 0.25), r, 0.3) }) });
  for (let i = 0; i < 34; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * s, x = Math.cos(a) * q * 1.35, z = Math.sin(a) * q * 0.75, h = 0.16 + r() * 0.24, b = r() * 6.283, w = 0.035 + r() * 0.03, dx = Math.cos(b) * w, dz = Math.sin(b) * w, nx = (r() - 0.5) * 0.28, nz = (r() - 0.5) * 0.28, f = vari(misch(C.gras, C.tischholz, 0.25 + r() * 0.5), r, 0.3); for (const k of [1, -1]) g.tri([x - dx * k, -0.02, z - dz * k], [x + dx * k, -0.02, z + dz * k], [x + nx, h, z + nz], { f, art: ART.NADEL }); }
  for (let i = 0; i < 5; i++) { const a = r() * 6.283, k = 0.12 + r() * 0.16; g.push(Geo.T(Math.cos(a) * s * 1.35, -0.02, Math.sin(a) * s * 0.85)); const K = (q, y) => Array.from({ length: 6 }, (_, j) => { const w = -(j / 6) * 6.283; return [Math.cos(w) * k * q * (0.8 + r() * 0.4), y * k, Math.sin(w) * k * q * (0.8 + r() * 0.4)]; }); g.loft([K(1.5, 0), K(1.0, 0.75), K(0.4, 1.05)], { f: C.schnee, art: ART.SCHNEE, deckel: true }); g.pop(); }
}
/** Schräge Lawinenverbauung aus Holzstangen. Ursprung am Boden, Hang fällt nach +z */
export function createLawinenverbauung(g, { b = 3.2, h = 2.3, seed = 1 } = {}) {
  const r = rng(seed), o = () => ({ f: vari(C.holzTief, r, 0.3), art: ART.HOLZ });
  g.push(Geo.RX(-0.5));
  for (const x of [-b * 0.36, b * 0.36]) g.box(x, h / 2 - 0.3, -0.08, 0.13, h + 0.6, 0.13, o());
  for (let k = 0; k < 6; k++) g.box((r() - 0.5) * 0.15, 0.25 + (k * (h - 0.3)) / 5, 0.03, b * (0.94 + r() * 0.1), 0.17, 0.09, o());
  g.box(0, h - 0.02, 0.03, b * 0.9, 0.08, 0.16, { f: C.schnee, art: ART.SCHNEE });
  g.pop();
  for (const x of [-b * 0.36, b * 0.36]) g.balken([x, h * 0.72, -h * 0.40], [x, -0.7, h * 0.42], 0.12, 0.12, o());
}
export const ROT = ziel('#d8442a'), ORANGE = ziel('#ef7a2c');
/** Pistenstange, rot-orange geringelt */
export function createPistenstange(g, h = 2.1) {
  const n = 5; for (let k = 0; k < n; k++) g.zyl(0, -0.3 + (k * (h + 0.3)) / n, 0, 0.045, 0.045, (h + 0.3) / n, 6, { f: k % 2 ? ORANGE : ROT, deckel: k === n - 1 });
}
/** Rotes Fangnetz entlang von Punkten [x,z] */
export function createFangnetz(g, pts, { boden, h = 1.25, seed = 3 }) {
  const r = rng(seed), o = { f: ROT, art: ART.STOFF }, P = [];
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4)); for (let k = i ? 1 : 0; k <= n; k++) { const x = lerp(a[0], b[0], k / n), z = lerp(a[1], b[1], k / n); P.push([x, boden(x, z), z]); } }
  P.forEach((p) => { g.push(Geo.T(p[0], p[1], p[2])); g.zyl(0, -0.3, 0, 0.035, 0.035, h + 0.55, 5, { f: ORANGE }); g.pop(); });
  const band = (a, b, w) => { for (const s of [1, -1]) { const q = [[a[0], a[1] - w, a[2]], [b[0], b[1] - w, b[2]], [b[0], b[1] + w, b[2]], [a[0], a[1] + w, a[2]]]; if (s > 0) { g.tri(q[0], q[1], q[2], o); g.tri(q[0], q[2], q[3], o); } else { g.tri(q[0], q[2], q[1], o); g.tri(q[0], q[3], q[2], o); } } };
  for (let i = 0; i < P.length - 1; i++) {
    const a = P[i], b = P[i + 1], A = (y, t = 0) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t) + y - 0.12 * Math.sin(t * 3.14), lerp(a[2], b[2], t)];
    for (const [y, w] of [[h, 0.035], [0.12, 0.03]]) for (let k = 0; k < 3; k++) band(A(y, k / 3), A(y, (k + 1) / 3), w);
    for (let k = 0; k < 8; k++) { band(A(0.12, k / 8), A(h, (k + 1.6) / 9.6), 0.014); band(A(h, k / 8), A(0.12, (k + 1.6) / 9.6), 0.014); }
  }
}
/** Schlanker Antennenmast */
export function createAntenne(g, h = 15) {
  const o = { f: C.metall, art: ART.METALL }, w = 0.24;
  for (let k = 0; k < 3; k++) { const a = (k / 3) * 6.283; g.balken([Math.cos(a) * w, -1, Math.sin(a) * w], [Math.cos(a) * w * 0.5, h * 0.72, Math.sin(a) * w * 0.5], 0.05, 0.05, o); }
  for (let i = 0; i < 14; i++) { const y = (k) => (k * h * 0.72) / 14, q = (k) => w * (1 - 0.5 * (k / 14)), a = (i % 3) * 2.094, b = a + 2.094; g.balken([Math.cos(a) * q(i), y(i), Math.sin(a) * q(i)], [Math.cos(b) * q(i + 1), y(i + 1), Math.sin(b) * q(i + 1)], 0.03, 0.03, o); }
  g.zyl(0, h * 0.7, 0, 0.06, 0.03, h * 0.3, 6, o); for (const y of [0.62, 0.78, 0.86]) g.box(0.22, h * y, 0, 0.12, 0.9, 0.12, { f: C.putz });
}
/** Absperrband rot-weiss zwischen Pfosten [x,z] */
export function createAbsperrband(g, pts, { boden, h = 0.95 }) {
  const P = pts.map(([x, z]) => [x, boden(x, z), z]), weiss = { f: [0.85, 0.85, 0.85], art: ART.STOFF }, rot = { f: ROT, art: ART.STOFF };
  P.forEach((p) => { g.push(Geo.T(p[0], p[1], p[2])); g.zyl(0, -0.4, 0, 0.045, 0.04, h + 0.5, 6, { f: C.metallDunkel, art: ART.METALL }); g.zyl(0, -0.02, 0, 0.2, 0.13, 0.1, 8, { f: C.metallDunkel, art: ART.METALL }); g.pop(); });
  for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, Math.round(L / 0.42)), q = (k) => [lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n) + h - 0.16 * Math.sin((k / n) * 3.14), lerp(a[2], b[2], k / n)]; for (let k = 0; k < n; k++) g.balken(q(k), q(k + 1), 0.012, 0.085, { ...(k % 2 ? weiss : rot), ohne: 'lr' }); }
}
/** Fahnenmast */
export function createFahnenmast(g, x, y, z, h = 6.2) {
  g.zyl(x, y, z, 0.06, 0.045, h, 8, { f: C.holzDunkel, art: ART.HOLZ }); g.zyl(x, y + h, z, 0.075, 0.03, 0.12, 8, { f: C.metallDunkel });
}
