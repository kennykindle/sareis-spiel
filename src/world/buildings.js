// Gebäude: Bergrestaurant Sareis mit Terrasse und Bar. Masse in Metern, Terrassenboden = Höhe 0.
import { Geo, ART, vari, misch } from './geo.js';
import { C } from './palette.js';
import { rng, noise, fbm, clamp, spline } from './util.js';

const HOLZ = ART.HOLZ;
/** Lokales Wandsystem: x entlang der Wand von a nach b, y oben, z nach aussen */
export const wand = (g, a, b, y = 0) => { const dx = b[0] - a[0], dz = b[1] - a[1]; g.push(Geo.T(a[0], y, a[1]), Geo.RY(Math.atan2(-dz, dx))); return Math.hypot(dx, dz); };

// --- Blockwand aus einzelnen Balken ---------------------------------------
export function blockwand(g, a, b, { y0 = 0, hoehe, giebel, r, enden = 0, farbe = C.holz, schlicht = false }) {
  const L = wand(g, a, b, y0), H = 0.225, T = 0.055, oben = giebel ? giebel.first : hoehe;
  for (let i = 0; i * H < oben - 0.05; i++) {
    const y = i * H; let x0 = 0, x1 = L;
    if (giebel && y > hoehe - 0.05) { const k = (giebel.first - y) / (giebel.first - hoehe); x0 = L / 2 - (L / 2) * k; x1 = L / 2 + (L / 2) * k; if (x1 - x0 < 0.4) break; }
    const f = vari(farbe, r, 0.2), z = r(), o = { f, art: HOLZ, z, nu: Math.max(1, Math.round((x1 - x0) / 3)), u0: r() * 30, v0: r() * 5 };
    if (schlicht) { g.quad([x0, y, 0], [x1, y, 0], [x1, y + H, T], [x0, y + H, T], { ...o, nu: 1 }); continue; }
    g.quad([x0, y, 0], [x1, y, 0], [x1, y + 0.05, T], [x0, y + 0.05, T], o);
    g.quad([x0, y + 0.05, T], [x1, y + 0.05, T], [x1, y + H - 0.05, T], [x0, y + H - 0.05, T], o);
    g.quad([x0, y + H - 0.05, T], [x1, y + H - 0.05, T], [x1, y + H, 0], [x0, y + H, 0], o);
    if (enden && y < hoehe - 0.2) for (const x of [-0.05, L + 0.05]) g.box(x, y + H / 2, -0.05, (i + enden) % 2 ? 0.2 : 0.3, H - 0.045, 0.2, { f: vari(C.holzDunkel, r, 0.2), art: HOLZ, ohne: x < 0 ? 'r' : 'l' });
  }
  g.quad([0, y0 - 1.6, -0.02], [L, y0 - 1.6, -0.02], [L, y0 + 0.02, -0.02], [0, y0 + 0.02, -0.02], { f: C.beton, art: ART.MAUER, nu: Math.max(1, Math.round(L / 2.5)) });
  g.pop();
}

// --- Fenster / Tür (im Wandsystem) ----------------------------------------
/** Wie hell ein Fenster leuchtet: 0.7 dunkel bis 1 hell, je nach Lage anders */
export const warm = (x) => 0.90 + 0.10 * (Math.abs(Math.sin(x * 12.9898) * 43758.5453) % 1);
export function fenster(g, x, y, w, h, { r, laden = true, sx = 2, sy = 3, rahmen = C.rahmen, glas = C.glas } = {}) {
  const z = 0.06, R = 0.09;
  g.push(Geo.T(x, y, z));
  g.quad([-w / 2, -h / 2, 0.02], [w / 2, -h / 2, 0.02], [w / 2, h / 2, 0.02], [-w / 2, h / 2, 0.02], { f: glas, art: ART.GLAS, z: warm(x + y) });
  const o = { f: vari(rahmen, r, 0.08), art: HOLZ };
  g.box(0, h / 2 + R / 2, 0.05, w + 2 * R, R, 0.14, o); g.box(0, -h / 2 - R / 2, 0.07, w + 2 * R + 0.1, R, 0.2, o);
  g.box(-w / 2 - R / 2, 0, 0.05, R, h, 0.14, o); g.box(w / 2 + R / 2, 0, 0.05, R, h, 0.14, o);
  for (let i = 1; i < sx; i++) g.box(-w / 2 + (w * i) / sx, 0, 0.045, 0.045, h, 0.04, o);
  for (let i = 1; i < sy; i++) g.box(0, -h / 2 + (h * i) / sy, 0.045, w, 0.035, 0.04, o);
  if (laden) for (const s of [-1, 1]) {
    const lw = w * 0.56, cx = s * (w / 2 + R + lw / 2 + 0.02), lh = h + 2 * R;
    for (let k = 0; k < 3; k++) g.box(cx + (k - 1) * (lw / 3), 0, 0.045, lw / 3 - 0.012, lh, 0.05, { f: vari(C.laden, r, 0.12), art: HOLZ, ohne: 'h' });
    for (const yy of [-0.32, 0.32]) g.box(cx, yy * lh, 0.085, lw - 0.04, 0.09, 0.03, { f: vari(C.laden, r, 0.08), art: HOLZ, ohne: 'h' });
  }
  g.pop();
}
export function tuer(g, x, w, h, { r, fenster: f = true, farbe = C.holzDunkel }) {
  g.push(Geo.T(x, 0, 0.06)); const n = Math.round(w / 0.2);
  for (let i = 0; i < n; i++) g.box(-w / 2 + (w * (i + 0.5)) / n, h / 2, 0.03, w / n - 0.012, h, 0.06, { f: vari(farbe, r, 0.14), art: HOLZ, ohne: 'hu' });
  const o = { f: C.rahmen, art: HOLZ };
  g.box(0, h + 0.06, 0.05, w + 0.26, 0.13, 0.16, o); for (const s of [-1, 1]) g.box(s * (w / 2 + 0.065), h / 2, 0.05, 0.13, h, 0.16, o);
  if (f) { g.quad([-w * 0.28, h * 0.6, 0.07], [w * 0.28, h * 0.6, 0.07], [w * 0.28, h * 0.85, 0.07], [-w * 0.28, h * 0.85, 0.07], { f: C.glas, art: ART.GLAS, z: warm(x) }); g.box(0, h * 0.725, 0.08, 0.04, h * 0.25, 0.03, o); g.box(0, h * 0.725, 0.08, w * 0.56, 0.04, 0.03, o); }
  g.box(w * 0.38, h * 0.47, 0.1, 0.05, 0.16, 0.08, { f: C.metallDunkel, art: ART.METALL });
  g.pop();
}

// --- Dicke, weich gerundete Schneeschicht auf einem Dach -------------------
const stufen = (a, b, rand, schritt) => {
  const L = b - a, e = rand.filter((q) => q < L / 2 - 0.05), m0 = a + e[e.length - 1], m1 = b - e[e.length - 1], n = Math.max(1, Math.round((m1 - m0) / schritt));
  return [...e.map((q) => a + q), ...Array.from({ length: n - 1 }, (_, i) => m0 + ((m1 - m0) * (i + 1)) / n), ...e.slice().reverse().map((q) => b - q)];
};
export function schneeFlaeche(g, { x0, x1, z0, z1, y, dicke = 0.45, seed = 1, schritt = 1.25, rund = 0.5, ueber = 0.12, weich = 0.72 }) {
  const xs = stufen(x0, x1, [0, 0.05, 0.18, 0.42, 0.8], schritt), zs = stufen(z0, z1, [0, 0.05, 0.18, 0.42, 0.8], schritt);
  const nx = xs.length, nz = zs.length, pos = [], idx = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    let x = xs[i], z = zs[j]; const innen = i > 3 && i < nx - 4 && j > 3 && j < nz - 4;
    const dx = Math.min(x - x0, x1 - x), dz = Math.min(z - z0, z1 - z), d = Math.min(dx, dz);
    const e = Math.sqrt(Math.max(0, 1 - (1 - clamp(d / rund)) ** 2)), T = dicke * (1 + 0.95 * fbm(x * 0.3 + seed, z * 0.3, 2, seed));
    if (innen) { x += (noise(i * 3.1, j * 1.7, seed) * schritt) * 0.3; z += (noise(i * 1.3, j * 2.9, seed + 5) * schritt) * 0.3; }
    let yy = y(x, z) + T * e;
    if (d < 0.02) { const w = ueber * (0.7 + 0.9 * noise(x * 0.8 + z * 0.8, seed)); yy -= 0.05 + w * 0.7; }
    const hin = (q, a, b, k) => (q - a < 0.02 ? -k : b - q < 0.02 ? k : 0), k = ueber * (0.55 + 0.6 * noise(x * 0.55 + 9, z * 0.55, seed + 2));
    x += hin(xs[i], x0, x1, k); z += hin(zs[j], z0, z1, k);
    pos.push([x, yy, z]);
  }
  const I = (i, j) => j * nx + i;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    if ((i * 7 + j * 3) % 2) idx.push(I(i, j), I(i, j + 1), I(i + 1, j + 1), I(i, j), I(i + 1, j + 1), I(i + 1, j));
    else idx.push(I(i, j), I(i, j + 1), I(i + 1, j), I(i + 1, j), I(i, j + 1), I(i + 1, j + 1));
  }
  // Unterseite des Überhangs
  const rand = []; for (let i = 0; i < nx; i++) rand.push([i, 0]); for (let j = 1; j < nz; j++) rand.push([nx - 1, j]); for (let i = nx - 2; i >= 0; i--) rand.push([i, nz - 1]); for (let j = nz - 2; j >= 0; j--) rand.push([0, j]);
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, basis = pos.length;
  rand.forEach(([i, j]) => { const x = xs[i], z = zs[j], q = [clamp(x, x0 + 0.3, x1 - 0.3), clamp(z, z0 + 0.3, z1 - 0.3)]; pos.push([q[0], y(q[0], q[1]) - 0.03, q[1]]); });
  for (let k = 0; k < rand.length - 1; k++) { const a = I(...rand[k]), b = I(...rand[k + 1]), c = basis + k, d = basis + k + 1; idx.push(a, b, d, a, d, c); }
  g.netz(pos, idx, { f: C.schnee, art: ART.SCHNEE, weich });
}

/** Satteldach, First entlang z von z0 (hinten) bis z1 (vorne, sichtbarer Giebel), Mitte x = 0 */
export function satteldach(g, { hw, traufe, first, z0, z1, ueS = 0.9, ueV = 1.0, ueH = 0.6, r, dicke = 0.45, seed = 1, pfetten = true, schlicht = false }) {
  const m = (first - traufe) / hw, X = hw + ueS, Z0 = z0 - ueH, Z1 = z1 + ueV, D = 0.16;
  const yU = (x) => first - Math.abs(x) * m, L = Z1 - Z0, nn = Math.hypot(1, m), s = X * nn;
  for (const q of [-1, 1]) {
    // Untersicht, Dachplatte, Stirnen
    const a = [0, first, Z0], b = [0, first, Z1], c = [q * X, yU(X), Z1], d = [q * X, yU(X), Z0], up = (p) => [p[0], p[1] + D, p[2]];
    const oU = { f: C.holzDunkel, art: ART.DIELEN, nu: Math.round(L / 2.4), nv: 3 }, oO = { f: C.dach, art: 0 };
    if (q > 0) { g.quad(a, b, c, d, oU); g.quad(up(b), up(a), up(d), up(c), oO); } else { g.quad(b, a, d, c, oU); g.quad(up(a), up(b), up(c), up(d), oO); }
    // Windbretter an den Giebeln, doppelt gestaffelt
    for (const [z, k] of [[Z1, 1], [Z0, -1]]) {
      const zz = z + k * 0.03, o = { f: vari(C.holzDunkel, r, 0.06), art: HOLZ, seg: 1.4 };
      g.balken([0, first - 0.06, zz], [q * (X + 0.02), yU(X) - 0.06, zz], 0.07, 0.36, o);
      g.balken([0, first + 0.1, zz + k * 0.05], [q * (X + 0.05), yU(X) + 0.1, zz + k * 0.05], 0.06, 0.15, { ...o, f: C.rinne });
    }
    // Traufbrett, Rinne
    g.balken([q * X, yU(X) + 0.03, Z0], [q * X, yU(X) + 0.03, Z1], 0.05, 0.2, { f: C.holzTief, art: HOLZ, seg: 2 });
    g.balken([q * (X + 0.08), yU(X) + 0.02, Z0 + 0.1], [q * (X + 0.08), yU(X) + 0.02, Z1 - 0.1], 0.13, 0.11, { f: C.rinne, art: 0 });
    if (schlicht) continue;
    // Sparrenköpfe
    const n = Math.round((L - 0.6) / 1.05);
    for (let i = 0; i <= n; i++) { const z = Z0 + 0.3 + ((L - 0.6) * i) / n; g.balken([q * (hw - 0.1), yU(hw - 0.1) - 0.1, z], [q * (X - 0.08), yU(X - 0.08) - 0.1, z], 0.11, 0.16, { f: vari(C.holz, r, 0.15), art: HOLZ, ohne: 'ol' }); }
  }
  if (pfetten) for (const x of [0, -hw * 0.5, hw * 0.5, -hw + 0.12, hw - 0.12]) g.balken([x, yU(x) - 0.17, z1 - 0.2], [x, yU(x) - 0.17, Z1 - 0.1], 0.2, 0.26, { f: vari(C.holz, r, 0.12), art: HOLZ });
  const rr = 0.55; // First im Schnee abrunden
  schneeFlaeche(g, { x0: -X - 0.02, x1: X + 0.02, z0: Z0 - 0.02, z1: Z1 + 0.04, y: (x) => first + D - (Math.sqrt(x * x + rr * rr) - rr * 0.55) * m, dicke, seed, schritt: schlicht ? 2.4 : 1.25 });
}

// --- Geländer aus einzelnen Stäben mit Schneekante --------------------------
export function gelaender(g, pts, { r, h = 1.06, schnee = true, blende = 0.42, seed = 3, fern = () => false }) {
  const oP = () => ({ f: vari(C.gelaender, r, 0.12), art: HOLZ });
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], L = wand(g, a, b, 0), weit = fern(a, b);
    const n = Math.max(1, Math.round(L / 2.1));
    for (let k = i ? 1 : 0; k <= n; k++) g.box((L * k) / n, h / 2 - 0.1, 0, 0.15, h + 0.2, 0.15, { ...oP(), ohne: 'uo' });
    if (i) g.box(0, h / 2 - 0.1, 0, 0.17, h + 0.2, 0.17, { ...oP(), ohne: 'uo' });
    g.box(L / 2, h - 0.04, 0, L, 0.09, 0.17, { ...oP(), seg: 4, ohne: 'lr' }); g.box(L / 2, 0.14, 0, L, 0.09, 0.08, { ...oP(), seg: 4, ohne: 'lru' });
    const m = Math.round(L / (weit ? 0.24 : 0.19)); for (let k = 0; k < m; k++) g.box((L * (k + 0.5)) / m, h / 2 + 0.02, 0, weit ? 0.13 : 0.105, h - 0.24, 0.045, { ...oP(), ohne: weit ? 'uolr' : 'uo' });
    if (blende) { g.box(L / 2, -blende / 2 + 0.02, 0.09, L + 0.1, blende, 0.07, { f: vari(C.gelaenderDunkel, r, 0.05), art: HOLZ, seg: 3 }); g.box(L / 2, 0.0, 0.14, L + 0.14, 0.07, 0.07, { f: vari(C.gelaender, r, 0.05), art: HOLZ, seg: 4 }); }
    g.pop();
  }
  if (schnee) schneeKante(g, pts.map((p) => [p[0], h + 0.0, p[1]]), 0.13, 0.15, seed, 0.85, 5);
}
/** Schneewulst auf einem Balken */
export function schneeKante(g, pts, b, h, seed = 1, schritt = 0.6, n = 6) {
  const pos = [], idx = []; let reihe = 0;
  const alle = []; for (let i = 0; i < pts.length - 1; i++) { const L = Math.hypot(...pts[i + 1].map((v, k) => v - pts[i][k])), m = Math.max(1, Math.round(L / schritt)); for (let k = i ? 1 : 0; k <= m; k++) alle.push(pts[i].map((v, q) => v + ((pts[i + 1][q] - v) * k) / m)); }
  alle.forEach((p, i) => {
    const a = alle[Math.max(0, i - 1)], c = alle[Math.min(alle.length - 1, i + 1)]; let tx = c[0] - a[0], tz = c[2] - a[2]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    const ende = i === 0 || i === alle.length - 1 ? 0.55 : 1, w = b * (1 + 0.28 * noise(i * 0.9, seed)) * ende, H = h * (1 + 0.45 * noise(i * 0.63 + 5, seed)) * ende;
    for (let k = 0; k < n; k++) { const t = (k / (n - 1)) * Math.PI, q = Math.cos(t) * w, y = k === 0 || k === n - 1 ? -0.03 : Math.sin(t) * H; pos.push([p[0] - tz * q, p[1] + y, p[2] + tx * q]); }
    reihe++;
  });
  for (let i = 0; i < reihe - 1; i++) for (let k = 0; k < n - 1; k++) { const a = i * n + k, d = (i + 1) * n + k; idx.push(a, d + 1, a + 1, a, d, d + 1); }
  g.netz(pos, idx, { f: C.schnee, art: ART.SCHNEE, weich: 0.8 });
  g.faecher(pos.slice(0, n), { f: C.schnee, art: ART.SCHNEE }); g.faecher(pos.slice(-n).reverse(), { f: C.schnee, art: ART.SCHNEE });
}

// --- Möbel -------------------------------------------------------------------
export function bank(g, x, z, L, { r, dreh = 0, lehne = false }) {
  g.push(Geo.T(x, 0, z), Geo.RY(dreh)); const o = () => ({ f: vari(C.tischholz, r, 0.12), art: HOLZ });
  for (const q of [-0.1, 0.1]) g.box(0, 0.45, q, L, 0.06, 0.18, o());
  for (const q of [-L / 2 + 0.2, L / 2 - 0.2]) g.box(q, 0.21, 0, 0.09, 0.42, 0.34, o());
  if (lehne) for (const y of [0.68, 0.88]) g.box(0, y, -0.2, L, 0.14, 0.04, o());
  g.pop();
}
export function tisch(g, x, z, L, { r, dreh = 0 }) {
  g.push(Geo.T(x, 0, z), Geo.RY(dreh)); const o = () => ({ f: vari(C.tischholz, r, 0.12), art: HOLZ });
  for (let k = -2; k <= 2; k++) g.box(0, 0.76, k * 0.16, L, 0.06, 0.15, o());
  for (const q of [-L / 2 + 0.25, L / 2 - 0.25]) { g.balken([q, 0, -0.3], [q, 0.73, 0.22], 0.08, 0.09, o()); g.balken([q, 0, 0.3], [q, 0.73, -0.22], 0.08, 0.09, o()); }
  g.pop();
  for (const s of [-1, 1]) { const c = Math.cos(dreh), si = Math.sin(dreh); bank(g, x + si * s * 0.68, z + c * s * 0.68, L, { r, dreh }); }
}
const hocker = (g, x, z, r) => {
  const o = { f: vari(C.tischholz, r, 0.1), art: HOLZ };
  g.zyl(x, 0.68, z, 0.19, 0.19, 0.07, 8, o);
  for (let k = 0; k < 4; k++) { const a = k * 1.5708 + 0.785; g.balken([x + Math.cos(a) * 0.21, 0, z + Math.sin(a) * 0.21], [x + Math.cos(a) * 0.11, 0.69, z + Math.sin(a) * 0.11], 0.05, 0.05, o); }
  for (let k = 0; k < 4; k++) { const a = k * 1.5708 + 0.785, b = a + 1.5708; g.balken([x + Math.cos(a) * 0.18, 0.26, z + Math.sin(a) * 0.18], [x + Math.cos(b) * 0.18, 0.26, z + Math.sin(b) * 0.18], 0.03, 0.04, o); }
};

// --- Barhäuschen ---------------------------------------------------------------
function barhaus(g, x, z, r) {
  const w = 4.1, t = 3.3, h = 2.55; g.push(Geo.T(x, 0, z)); // Ursprung: Mitte der Front, Front nach +z
  const latten = (a, b, y0, y1, f = C.holz) => { const L = wand(g, a, b, 0), n = Math.round(L / 0.2); for (let i = 0; i < n; i++) g.box((L * (i + 0.5)) / n, (y0 + y1) / 2, 0, L / n - 0.012, y1 - y0, 0.06, { f: vari(f, r, 0.16), art: HOLZ, seg: 1.7, ohne: 'uh' }); g.pop(); };
  latten([-w / 2, 0], [w / 2, 0], 0, 1.02, C.holzHell); // Tresenfront
  latten([w / 2, 0], [w / 2, -t], 0, h); latten([-w / 2, -t], [-w / 2, 0], 0, 1.02); latten([-w / 2, -t], [-w / 2, -1.3], 1.02, h);
  g.quad([w / 2, 0, -t], [-w / 2, 0, -t], [-w / 2, h, -t], [w / 2, h, -t], { f: C.holzDunkel, art: HOLZ, dreh: 1 }); latten([-w / 2 + 0.1, -t + 0.08], [w / 2 - 0.1, -t + 0.08], 1.0, h, C.holzDunkel);
  for (const [px, pz] of [[-w / 2, 0], [w / 2, 0], [-w / 2, -t], [w / 2, -t], [w / 2 - 1.05, 0]]) g.box(px, h / 2, pz, 0.15, h, 0.15, { f: vari(C.holz, r, 0.1), art: HOLZ, seg: 0.9 });
  g.box(0, 1.06, 0.06, w + 0.35, 0.09, 0.62, { f: vari(C.holzHell, r, 0.05), art: HOLZ, seg: 1 }); // Tresenplatte
  g.box(-w / 2 - 0.02, 1.06, -0.8, 0.5, 0.09, 1.5, { f: C.holzHell, art: HOLZ });
  g.box(0, h - 0.12, 0.02, w + 0.1, 0.22, 0.16, { f: C.holzDunkel, art: HOLZ, seg: 1 });
  g.quad([-w / 2, h, 0.02], [w / 2, h, 0.02], [w / 2, h, 0.02], [0, h + 1.05, 0.02], { f: C.holz, art: HOLZ, dreh: 1 });
  for (let i = 0; i < 20; i++) { const a = -w / 2 + (w * (i + 0.5)) / 20, k = (1 - Math.abs(a) / (w / 2)) * 1.05; if (k > 0.06) g.box(a, h + k / 2, 0.03, w / 20 - 0.012, k, 0.05, { f: vari(C.holz, r, 0.15), art: HOLZ, ohne: 'hu' }); }
  // Vordachbrett über dem Ausschank
  g.push(Geo.T(-0.5, h - 0.28, 0.1), Geo.RX(0.42)); for (let k = 0; k < 3; k++) g.box(0, 0, 0.12 + k * 0.17, w - 1.2, 0.035, 0.16, { f: vari(C.holzHell, r, 0.1), art: HOLZ }); g.pop();
  // Regal mit neutralen Flaschen und Gläsern
  const bunt = [[0.05, 0.12, 0.06], [0.16, 0.06, 0.02], [0.42, 0.4, 0.36], [0.02, 0.07, 0.1], [0.3, 0.13, 0.03]];
  for (const y of [1.35, 1.78]) { g.box(0.2, y, -t + 0.32, w - 0.8, 0.045, 0.3, { f: C.holzHell, art: HOLZ }); for (let k = 0; k < 9; k++) { const f = bunt[(r() * 5) | 0], X = -1.3 + k * 0.35 + r() * 0.06, H = 0.2 + r() * 0.1; g.zyl(X, y + 0.02, -t + 0.32, 0.05, 0.05, H * 0.68, 5, { f, deckel: false }); g.zyl(X, y + 0.02 + H * 0.68, -t + 0.32, 0.05, 0.016, H * 0.32, 5, { f, deckel: false }); } }
  for (const X of [-1.5, -1.32, -1.12, -0.2, 0.35, 0.6]) g.zyl(X, 1.105, 0.02 + r() * 0.12, 0.05, 0.055, 0.17 + r() * 0.05, 8, { f: r() < 0.5 ? [0.55, 0.53, 0.5] : [0.32, 0.28, 0.25], art: ART.METALL });
  g.zyl(0.72, 1.1, -0.1, 0.05, 0.04, 0.42, 8, { f: [0.5, 0.48, 0.46], art: ART.METALL });
  // Kreidetafel ohne lesbaren Text
  g.box(w / 2 - 0.52, 1.72, 0.09, 0.62, 0.95, 0.05, { f: C.holzHell, art: HOLZ }); g.box(w / 2 - 0.52, 1.72, 0.12, 0.52, 0.85, 0.02, { f: [0.02, 0.025, 0.025] });
  for (let k = 0; k < 6; k++) g.box(w / 2 - 0.58 + (k % 2) * 0.03, 2.02 - k * 0.11, 0.132, 0.3 - (k % 3) * 0.05, 0.018, 0.004, { f: [0.5, 0.5, 0.48] });
  for (let k = 0; k < 4; k++) hocker(g, -1.42 + k * 0.78, 0.72, r);
  g.push(Geo.T(0, 0, 0)); satteldach(g, { hw: w / 2, traufe: h, first: h + 1.12, z0: -t, z1: 0, ueS: 0.55, ueV: 0.75, ueH: 0.35, r, dicke: 0.34, seed: 21 }); g.pop();
  g.pop();
}

// --- Bogenschild «Sareis» --------------------------------------------------------
const BUCHSTABEN = { // eigene Schrift als Linienzüge, Höhe 1
  S: [[[0.62, 0.86], [0.42, 1.0], [0.16, 0.95], [0.04, 0.78], [0.12, 0.6], [0.36, 0.5], [0.58, 0.38], [0.64, 0.2], [0.48, 0.04], [0.2, 0.0], [0.0, 0.13]], 0.78],
  a: [[[0.46, 0.62], [0.46, 0.0]], [[0.46, 0.3], [0.38, 0.55], [0.18, 0.6], [0.02, 0.42], [0.02, 0.18], [0.18, 0.0], [0.38, 0.06], [0.46, 0.3]], 0.62],
  r: [[[0.04, 0.62], [0.04, 0.0]], [[0.04, 0.38], [0.16, 0.57], [0.34, 0.6]], 0.44],
  e: [[[0.03, 0.32], [0.48, 0.32], [0.42, 0.54], [0.24, 0.62], [0.07, 0.52], [0.02, 0.3], [0.09, 0.08], [0.27, 0.0], [0.46, 0.09]], 0.62],
  i: [[[0.05, 0.62], [0.05, 0.0]], [[0.05, 0.8], [0.05, 0.9]], 0.22],
  s: [[[0.4, 0.5], [0.25, 0.61], [0.07, 0.54], [0.06, 0.39], [0.24, 0.31], [0.41, 0.22], [0.39, 0.06], [0.2, 0.0], [0.02, 0.09]], 0.52],
};
function schild(g, r) { // Ursprung: Mitte Unterkante, Blickrichtung +z
  const B = 1.95, h0 = 0.34, H = 1.12, n = 16, vorn = [[-B, 0], [B, 0]];
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; vorn.push([Math.cos(a) * B, h0 + Math.sin(a) * (H - h0)]); }
  const D = 0.12, o = { f: C.holzHell, art: HOLZ, z: 0.3 };
  for (let i = 1; i < vorn.length - 1; i++) { const q = [vorn[0], vorn[i], vorn[i + 1]]; g.tri(...q.map((p) => [p[0], p[1], D]), { ...o, uv: q }); g.tri(...q.slice().reverse().map((p) => [p[0], p[1], 0]), { ...o, uv: q }); }
  for (let i = 0; i < vorn.length; i++) { const a = vorn[i], b = vorn[(i + 1) % vorn.length]; g.balken([a[0], a[1], D / 2], [b[0], b[1], D / 2], D + 0.08, 0.09, { f: C.holzTief, art: HOLZ }); }
  // Buchstaben als breite Bänder mit sauberen Gehrungen, leicht erhaben
  let x = -1.27; const s = 0.77, dick = 0.068, F = { f: [0.03, 0.02, 0.015], art: 0 };
  for (const b of 'Sareis') { const t = BUCHSTABEN[b]; for (const zug of t.slice(0, -1)) {
    const p = spline(zug, zug.length > 2 ? 4 : 1).map(([u, v]) => [x + u * s, 0.17 + v * s]).filter((q, i, a) => !i || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 0.012), n = p.length, zu = n > 3 && Math.hypot(p[0][0] - p[n - 1][0], p[0][1] - p[n - 1][1]) < 0.02, L = [], R = [];
    const e = (a, c) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; };
    for (let i = 0; i < n; i++) { const v = i ? e(p[i - 1], p[i]) : zu ? e(p[n - 2], p[0]) : e(p[0], p[1]), w = i < n - 1 ? e(p[i], p[i + 1]) : zu ? e(p[0], p[1]) : v; let tx = v[0] + w[0], ty = v[1] + w[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const m = Math.min(1.5, 1 / Math.max(0.5, tx * w[0] + ty * w[1])) * dick, aus = zu ? 0 : i === 0 ? -dick * 0.7 : i === n - 1 ? dick * 0.7 : 0; L.push([p[i][0] - ty * m + tx * aus, p[i][1] + tx * m + ty * aus]); R.push([p[i][0] + ty * m + tx * aus, p[i][1] - tx * m + ty * aus]); }
    const z0 = D + 0.002, z1 = D + 0.035; for (let i = 0; i < n - 1; i++) { const A = L[i], B2 = L[i + 1], C2 = R[i + 1], E = R[i]; g.quad([E[0], E[1], z1], [C2[0], C2[1], z1], [B2[0], B2[1], z1], [A[0], A[1], z1], F); g.quad([A[0], A[1], z1], [B2[0], B2[1], z1], [B2[0], B2[1], z0], [A[0], A[1], z0], F); g.quad([E[0], E[1], z0], [C2[0], C2[1], z0], [C2[0], C2[1], z1], [E[0], E[1], z1], F); }
  } x += t[t.length - 1] * s; }
  schneeKante(g, vorn.slice(3, -1).map((p) => [p[0], p[1] + 0.03, D / 2]), 0.13, 0.13, 8, 0.3);
}

// --- Grundriss, wird auch für Laufkorridor und Gelände gebraucht ------------------
export const PLAN = {
  A: { x0: 0, x1: 9.2, z0: -12, z1: 0 }, B: { x0: 9.2, x1: 18.8, z0: -12.2, z1: -2.6 }, bar: { x: 24.25, z: -3.3 },
  front: [[-2.6, 2.4], [-1.6, 4.0], [8.2, 4.0], [8.2, 5.9], [21, 5.9], [21, 4.9], [29.6, 4.9], [29.6, 4.0], [37.5, 4.0], [37.5, -13.5], [18.8, -13.5]],
};

export function createRestaurant(g) {
  const r = rng(7), P = PLAN;
  // Dielenboden, unterteilt für weiche Umgebungsschatten; Dielen laufen quer zur Front
  const boden = (x0, x1, z0, z1) => { const nx = Math.max(1, Math.round((x1 - x0) / 0.95)), nz = Math.max(1, Math.round((z1 - z0) / 0.95)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const X = (k) => x0 + ((x1 - x0) * k) / nx, Z = (k) => z0 + ((z1 - z0) * k) / nz, p = [[X(i), Z(j + 1)], [X(i + 1), Z(j + 1)], [X(i + 1), Z(j)], [X(i), Z(j)]]; for (const t of [[0, 1, 2], [0, 2, 3]]) g.tri(...t.map((k) => [p[k][0], 0, p[k][1]]), { f: C.dielen, art: ART.DIELEN, uv: t.map((k) => [p[k][1], p[k][0]]) }); } };
  boden(0, 9.2, 0, 4); boden(-1.6, 0, 0, 4); boden(-2.6, -1.6, 0, 2.4); g.tri([-2.6, 0, 2.4], [-1.6, 0, 4], [-1.6, 0, 2.4], { f: C.dielen, art: ART.DIELEN, uv: [[2.4, -2.6], [4, -1.6], [2.4, -1.6]] });
  boden(9.2, 18.8, -2.6, 4); boden(18.8, 37.5, -13.5, 4); boden(8.2, 21, 4, 5.9); boden(21, 29.6, 4, 4.9);
  gelaender(g, P.front, { r, fern: (a, b) => a[1] < -13 && b[1] < -13 });

  // Haus A: Giebel zur Talseite
  const A = { traufe: 3.75, first: 6.65 };
  blockwand(g, [0, 0], [9.2, 0], { hoehe: A.traufe, giebel: { first: A.first }, r, enden: 1 });
  blockwand(g, [0, -12], [0, 0], { hoehe: A.traufe, r, enden: 2 });
  blockwand(g, [9.2, 0], [9.2, -2.6], { hoehe: A.traufe, r, enden: 0 });
  for (const x of [1.95, 4.6, 7.25]) fenster(g, x, 1.62, 0.92, 1.25, { r });
  fenster(g, 4.6, 4.72, 0.92, 1.15, { r });
  g.push(Geo.T(4.6, 0, 0)); satteldach(g, { hw: 4.6, traufe: A.traufe, first: A.first, z0: -12, z1: 0, ueS: 0.95, ueV: 1.1, r, seed: 3 }); g.pop();
  // Schmalseite zum Weg: Fenster, Eingang, Bogenschild
  wand(g, [0, -12], [0, 0]); fenster(g, 9.75, 1.6, 1.15, 1.15, { r }); fenster(g, 3.0, 1.6, 0.95, 1.1, { r }); tuer(g, 6.1, 1.1, 2.15, { r });
  g.push(Geo.T(9.35, 2.72, 1.02)); schild(g, r); g.pop(); for (const x of [8.0, 10.7]) g.balken([x, 3.2, 0.05], [x, 3.0, 1.05], 0.1, 0.12, { f: C.holzDunkel, art: HOLZ }); g.pop();

  // Haus B: First quer, Giebel nach rechts
  const Bm = -7.4, hB = 4.8, BB = { traufe: 3.75, first: 6.95 };
  blockwand(g, [9.2, -2.6], [18.8, -2.6], { hoehe: BB.traufe, r, enden: 2 });
  blockwand(g, [18.8, -2.6], [18.8, -12.2], { hoehe: BB.traufe, giebel: { first: BB.first }, r, enden: 1 });
  blockwand(g, [18.8, -12.2], [0, -12.2], { hoehe: BB.traufe, r, schlicht: true });
  for (const x of [13.35, 16.35]) { g.push(Geo.T(0, 0, -2.6)); fenster(g, x, 1.62, 0.92, 1.25, { r }); g.pop(); }
  wand(g, [18.8, -2.6], [18.8, -12.2]); fenster(g, 1.75, 1.62, 0.92, 1.25, { r }); tuer(g, 4.6, 1.15, 2.3, { r, fenster: false }); fenster(g, 3.7, 4.8, 0.62, 1.05, { r }); fenster(g, 5.9, 4.8, 0.62, 1.05, { r }); g.pop();
  g.push(Geo.T(0, 0, Bm), Geo.RY(Math.PI / 2)); satteldach(g, { hw: hB, traufe: BB.traufe, first: BB.first, z0: 5.2, z1: 18.8, ueS: 0.95, ueV: 1.1, ueH: 0, r, seed: 9 }); g.pop();
  // Hinterer Querbau
  g.push(Geo.T(7.6, 0, 0)); satteldach(g, { hw: 4.6, traufe: 4.7, first: 7.6, z0: -17.5, z1: -8, ueS: 0.8, ueV: 0.2, ueH: 0.9, r, seed: 14, pfetten: false }); g.pop();
  blockwand(g, [12.2, -12], [12.2, -17.5], { hoehe: 4.7, r, schlicht: true }); blockwand(g, [12.2, -17.5], [3, -17.5], { hoehe: 4.7, giebel: { first: 7.6 }, r, schlicht: true }); blockwand(g, [3, -17.5], [3, -12], { hoehe: 4.7, r });

  // Vordach im Winkel zwischen den Häusern
  g.box(11.75, 1.42, -0.42, 0.17, 2.84, 0.17, { f: C.holz, art: HOLZ, seg: 0.8 }); g.balken([9.3, 3.42, -0.42], [12.15, 2.72, -0.42], 0.16, 0.22, { f: C.holz, art: HOLZ, seg: 0.8 }); g.balken([11.75, 2.8, -0.3], [11.75, 2.8, -2.6], 0.16, 0.2, { f: C.holz, art: HOLZ });
  g.balken([11.75, 2.2, -0.42], [11.05, 2.92, -0.42], 0.1, 0.12, { f: C.holz, art: HOLZ });
  { const q = (x, z, y) => [x, 3.55 - (x - 9.25) * 0.25 + y, z]; g.quad(q(9.25, -2.6, 0), q(9.25, 0, 0), q(12.35, 0, 0), q(12.35, -2.6, 0), { f: C.holzDunkel, art: ART.DIELEN, nu: 3, nv: 3 }); g.balken(q(9.25, 0.02, 0.04), q(12.4, 0.02, 0.04), 0.07, 0.28, { f: C.holzDunkel, art: HOLZ, seg: 1 }); g.balken(q(12.37, 0.02, 0.06), q(12.37, -2.6, 0.06), 0.06, 0.2, { f: C.rinne, art: HOLZ });
    schneeFlaeche(g, { x0: 9.1, x1: 12.4, z0: -3.1, z1: 0.06, y: (x) => 3.66 - (x - 9.25) * 0.25, dicke: 0.36, seed: 31, schritt: 0.7 }); }
  wand(g, [9.2, -2.6], [18.8, -2.6]); tuer(g, 1.15, 1.2, 2.2, { r }); g.pop();

  // Kamin
  g.zyl(5.9, 5.7, -5.6, 0.27, 0.27, 2.15, 10, { f: C.metall, art: ART.METALL }); g.zyl(5.9, 7.85, -5.6, 0.34, 0.34, 0.09, 10, { f: C.metallDunkel, art: ART.METALL }); g.zyl(5.9, 7.94, -5.6, 0.3, 0.05, 0.12, 10, { f: C.schnee, art: ART.SCHNEE });
  // Möbel
  for (const x of [1.7, 3.9, 6.0]) tisch(g, x, 1.0, 1.7, { r });
  bank(g, 14.9, -1.95, 3.1, { r, lehne: false });
  g.box(7.75, 0.36, 0.75, 0.75, 0.7, 0.6, { f: C.metallDunkel }); g.box(7.75, 0.74, 0.75, 0.82, 0.07, 0.66, { f: C.metall }); g.zyl(8.55, 0, 0.7, 0.13, 0.13, 0.85, 8, { f: [0.5, 0.46, 0.4], art: ART.METALL }); g.zyl(8.85, 0, 0.8, 0.12, 0.12, 0.72, 8, { f: [0.42, 0.4, 0.36], art: ART.METALL });
  barhaus(g, P.bar.x, P.bar.z, r);

  unterbau(g, r);
}

function unterbau(g, r) {
  const mauer = (a, b, y0, y1, f, art = ART.MAUER) => { const L = wand(g, a, b); g.quad([0, y0, 0], [L, y0, 0], [L, y1, 0], [0, y1, 0], { f, art, nu: Math.max(1, Math.round(L / 1.6)), nv: Math.max(1, Math.round((y1 - y0) / 1.1)) }); g.pop(); };
  const zug = [[0.6, -0.5], [1.4, 2.5], [8.4, 2.5], [8.4, 4.7], [21.2, 4.7], [21.2, 3.85], [37.35, 3.85], [37.35, -13.3], [18.8, -13.3]];
  for (let i = 0; i < zug.length - 1; i++) mauer(zug[i], zug[i + 1], -2.0, -0.05, C.putz);
  // Betonsockel springt leicht vor
  const sockel = [[0.55, -0.5], [1.35, 2.58], [8.32, 2.58], [8.32, 4.78], [21.28, 4.78], [21.28, 3.93], [37.43, 3.93], [37.43, -13.4], [18.8, -13.4]];
  for (let i = 0; i < sockel.length - 1; i++) { mauer(sockel[i], sockel[i + 1], -7.5, i < 4 ? -2.75 : -2.0, C.beton); const y = i < 4 ? -2.75 : -2.0; g.quad([sockel[i][0], y, sockel[i][1]], [sockel[i + 1][0], y, sockel[i + 1][1]], [zug[i + 1][0], y, zug[i + 1][1]], [zug[i][0], y, zug[i][1]], { f: C.beton, art: ART.MAUER }); if (i < 4) mauer(zug[i], zug[i + 1], -2.8, -2.0, C.putz); }
  // Untersicht der Terrasse
  const u = (x0, x1, z0, z1) => g.quad([x0, -0.36, z0], [x1, -0.36, z0], [x1, -0.36, z1], [x0, -0.36, z1], { f: C.holzTief, art: ART.DIELEN, nu: Math.max(1, Math.round((x1 - x0) / 1.5)), nv: 1 });
  u(-2.5, 8.2, -0.4, 4); u(8.2, 21, 4.4, 5.9); u(21, 29.6, 3.7, 4.9); u(29.6, 37.5, 3.7, 4);
  const f = (x, z, w, h, y = -1.35) => { g.push(Geo.T(0, 0, z)); fenster(g, x, y, w, h, { r, laden: false, sx: 2, sy: 2, rahmen: C.holzDunkel }); g.pop(); };
  f(3.9, 2.46, 1.05, 0.8); f(6.9, 2.46, 1.05, 0.75); f(9.7, 4.66, 0.7, 0.55); f(12.3, 4.66, 0.75, 0.6); f(18.7, 4.66, 0.75, 0.55); f(24, 3.8, 1.25, 0.85, -1.4); f(27.9, 3.8, 1.25, 0.85, -1.4);
  g.push(Geo.T(0, -2.75, 4.7)); tuer(g, 15.3, 0.95, 2.05, { r, fenster: false, farbe: C.holz }); g.pop();
  for (const x of [13.7, 17.2, 20.7]) g.box(x, -1.5, 5.35, 0.18, 2.4, 0.18, { f: vari(C.holz, r, 0.1), art: HOLZ, seg: 0.8 });
  // Schräge Streben links
  for (const x of [0.4, 2.6, 5.4, 7.7]) g.balken([x, -0.45, 3.75], [x + 0.55, -3.1, 2.6], 0.17, 0.2, { f: vari(C.holz, r, 0.1), art: HOLZ, seg: 0.8 });
  g.balken([-1.5, -0.5, 3.8], [8.1, -0.5, 3.8], 0.18, 0.24, { f: C.holzDunkel, art: HOLZ, seg: 1.2 });
  // Holzstapel im Schatten unter der Ecke
  for (let i = 0; i < 26; i++) { const y = -1.0 - Math.floor(i / 7) * 0.2; g.push(Geo.T(-1.1 + (i % 7) * 0.24 + (Math.floor(i / 7) % 2) * 0.1, y, 1.5)); g.box(0, 0, 0, 0.2, 0.18, 1.0, { f: vari(C.holzHell, r, 0.25), art: HOLZ }); g.pop(); }
  // Unterer Balkon mit liegenden Brettern
  const y = -2.75, z0 = 4.75, z1 = 7.4, x0 = 8.3, x1 = 21.4;
  g.quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], { f: C.dielen, art: ART.DIELEN, nu: 12, nv: 3 }); g.box((x0 + x1) / 2, y - 0.14, z1, x1 - x0, 0.26, 0.12, { f: C.gelaenderDunkel, art: HOLZ, seg: 1.5 });
  for (let i = 0; i <= 5; i++) { const x = x0 + ((x1 - x0) * i) / 5; g.box(x, y - 1.35, z1 - 0.02, 0.2, 5.0, 0.2, { f: vari(C.holz, r, 0.12), art: HOLZ, seg: 0.9 }); }
  for (let k = 0; k < 4; k++) { const yy = y + 0.24 + k * 0.27; g.box((x0 + x1) / 2, yy, z1 + 0.1, x1 - x0 + 0.2, 0.17, 0.05, { f: vari(C.gelaender, r, 0.12), art: HOLZ, seg: 1.4 }); for (const x of [x0, x1]) g.box(x, yy, (z0 + z1) / 2, 0.05, 0.17, z1 - z0, { f: vari(C.gelaender, r, 0.12), art: HOLZ, seg: 1.4 }); }
}

