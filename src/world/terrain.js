// Ein einziges Gelände für die ganze Welt. Unregelmässige Dreiecke: nah fein, fern grob, bis in den Dunst.
import Delaunator from 'delaunator';
import { Geo, ART, vari, misch } from './geo.js';
import { C } from './palette.js';
import { PLAN } from './buildings.js';
import { rng, noise, fbm, ridged, clamp, lerp, smooth, smax, distPoly, spline } from './util.js';

export const TAL = -80;            // Höhe des Talbodens unter der Terrasse
export const TAL_Y = TAL + 4;      // ebener Platz bei der Talstation Malbun
export const TAL_X = -201;         // Mitte Talstation
export const BERG_X = -41;         // Mitte Bergstation
export const BERG_Z = -1.5;        // Seilachse oben (unten z = 0)

// --- Wege --------------------------------------------------------------------
export const WEG = spline([[-44, 0.4], [-36, 0.7], [-29, 1.0], [-21, 2.2], [-13, 2.4], [-6.5, 1.7], [-1.9, 1.25]], 6);
/** Weg im Tal: vom Start vorne zum Lifteinstieg */
export const TALWEG = spline([[-238, 52], [-229, 37], [-222, 25], [-215.5, 14.5], [-209, 5.4]], 6);
/** Seitenarm ins Dorf, abgesperrt */
export const DORFWEG = spline([[-217.5, 18], [-218.5, 8], [-214, -4], [-207, -17], [-203.5, -34], [-203, -54], [-212, -80]], 6);
const PISTE_XZ = spline([[-38, 9.5], [-26, 10.2], [-15, 11.6], [-5, 15.6], [6, 22.5], [20, 31], [38, 42], [62, 60], [96, 88], [130, 128], [150, 175]], 8);
const HANG_XZ = spline([[-46, 12.5], [-60, 20], [-80, 25], [-101, 17], [-119, 0], [-138, -15], [-158, -15], [-174, -2], [-186, 12], [-198, 21]], 8);
const WEG_B = 3.2, PISTE_B = 3.4;

const abfall = (d) => 0.46 * (Math.sqrt(d * d + 20) - Math.sqrt(20));
const grat = (x) => (x >= -47 ? 0.10 * Math.max(0, x - 60) * smooth(60, 200, x) - 5 * smooth(40, 75, x) : TAL * (0.55 * clamp((-47 - x) / 141) + 0.45 * smooth(0, 1, (-47 - x) / 141)));
/** Platz im Tal: hier ist es eben */
const PLATZ = [[-224, 28], [-209, 4], [-197, 1]], DORF = [[-231, -4], [-222, -36], [-182, -30]];

const TALACHSE = [[-225, 20], [-250, -250], [-330, -620], [-300, -1100], [-420, -2200]];
/** Natürliche Höhe ohne Wege und Gebäude */
export function natur(x, z) {
  const y0 = grat(x); let y;
  const stufe = -(2.7 * smooth(-4.5, 4, x) + 2.1 * smooth(8, 34, x)) * smooth(-13, 3.5, z) - 1.3 * smooth(14, 22, x) * smooth(-30, -12, z);
  const flach = lerp(0.5, 1, smooth(-150, -62, x)); // unten läuft der Hang breit aus
  if (z > 0) y = y0 + stufe - abfall(Math.max(0, z - 5.2)) * flach;
  else {
    const d = Math.max(0, -5.5 - z), b = smooth(-80, -20, x), hang = 4.2 * smooth(0, 13, d) * (0.75 + 0.5 * noise(x * 0.07, z * 0.07, 40)) + 1.2 * smooth(8, 50, d) - 52 * smooth(48, 210, d);
    y = y0 + stufe + lerp(-abfall(d) * flach, hang, b);
  }
  // Felsgipfel hinter Restaurant und Bergstation (aus Lift, Weg und Terrasse zu sehen)
  const rp = Math.hypot((x - 395) / 1.15, (z + 235) / 1.0), k = clamp(1 - rp / 165);
  if (k > 0) y += 190 * Math.pow(k, 1.1) * (0.5 + 0.8 * ridged(x * 0.0125 + 3, z * 0.0125, 4, 5)) + 26 * smooth(0.12, 0.4, k) * (ridged(x * 0.042, z * 0.036, 2, 15) - 0.45);
  // Bergketten ringsum
  const D = distPoly(x, z, [[-215, 0], [150, -40]]).d;
  // Das Tal läuft nach hinten links weiter, darum sieht man dort weit
  const offen = smooth(70, 520, distPoly(x, z, TALACHSE).d);
  const fern = TAL + smooth(190, 1150, D) * (0.10 + 0.90 * offen) * lerp(1, 0.40, smooth(-140, 160, x)) * (470 * ridged(x * 0.0016 + 7.3, z * 0.0016 + 2.1, 5, 77) + 70) + (12 + 30 * offen) * smooth(200, 520, D) * (ridged(x * 0.0075, z * 0.0075, 3, 78) - 0.3) + (6 + 10 * offen) * smooth(200, 420, D) * fbm(x * 0.012, z * 0.012, 3, 9);
  y = smax(smax(y, TAL, 16), fern, 30);
  const dt = Math.min(distPoly(x, z, PLATZ).d - 14, distPoly(x, z, DORF).d - 16);
  const nah = Math.min(distPoly(x, z, WEG).d, Math.max(0, dt), Math.max(0, Math.hypot(Math.max(0, Math.abs(x - 17) - 21), Math.max(0, Math.abs(z + 4) - 11))));
  y += (fbm(x * 0.05 + 4, z * 0.05, 2, 21) * 4.2 * smooth(6, 34, nah) + fbm(x * 0.125 + 1, z * 0.125, 2, 23) * 2.9 * smooth(3, 13, nah)) * lerp(0.6, 1, smooth(-190, -150, x));
  return x < -120 ? lerp(TAL_Y, y, smooth(0, 26, dt)) : y;
}
// Pistenhöhe aus dem natürlichen Hang geglättet
const glaette = (xz, ende) => {
  const ys = xz.map((p) => natur(p[0], p[1]) - 0.2); if (ende !== undefined) ys[ys.length - 1] = ende;
  for (let k = 0; k < 30; k++) for (let i = 1; i < ys.length - 1; i++) ys[i] = (ys[i - 1] + ys[i] * 2 + ys[i + 1]) / 4;
  return xz.map((p, i) => [p[0], p[1], ys[i]]);
};
export const PISTE = glaette(PISTE_XZ), HANGPISTE = glaette(HANG_XZ, TAL_Y - 0.1);
const TAL3 = TALWEG.map((p) => [p[0], p[1], TAL_Y]), DORF3 = DORFWEG.map((p) => [p[0], p[1], TAL_Y]);
/** Alle Bahnen, in die das Gelände eingeebnet wird: [Punkte, halbe Breite, Rillen, Randwall] */
export const BAHNEN = [
  { pts: PISTE, b: PISTE_B, rillen: 1, seed: 12, wall: 0.42, schritt: 1.9 },
  { pts: HANGPISTE, aus: true, b: 4.2, rillen: 1, seed: 17, wall: 0.4, schritt: 2.2 },
  { pts: DORF3, b: 2.7, rillen: 0.7, seed: 23, wall: 0.4, schritt: 1.6 },
  { pts: TAL3, b: 3.4, rillen: 1, seed: 21, wall: 0.45, schritt: 1.0 },
];

// Felsbänder im Hang: [Linie, Höhe]; die Talseite liegt rechts der Laufrichtung (+z)
export const FELSBAENDER = [
  { linie: [[-50, 31], [-40, 35], [-29, 33], [-19, 37], [-8, 45], [3, 49]], h: 8.5 },
  { linie: [[45, 23], [55, 21], [67, 26], [80, 25], [92, 30]], h: 7.5 },
];
const felsStufe = (x, z) => { let y = 0; for (const b of FELSBAENDER) { const d = distPoly(x, z, b.linie); if (d.d > 60) continue; const L = (b.L ||= b.linie.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - b.linie[i][0], p[1] - b.linie[i][1]), 0)); const e = Math.min(1, Math.min(d.s, L - d.s) / 8), sd = d.d * d.side; if (e > 0 && sd > -2.8) y -= b.h * e * smooth(-2.8, -1.0, sd) * (1 - smooth(12, 55, sd)); } return y; };

const inBox = (b, x, z, r = 0) => x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r;
const HAUS = [{ x0: 0, x1: 18.8, z0: -12.2, z1: 0 }, { x0: 3, x1: 12.2, z0: -17.5, z1: -12 }, { x0: 1.4, x1: 37.3, z0: -13.3, z1: 2.4 }, { x0: 8.4, x1: 37.3, z0: 0, z1: 3.8 }];

/** Endgültige Geländehöhe (für Figuren, Bäume, Zäune) */
export function hoehe(x, z) {
  let y = natur(x, z) + (x > -60 ? felsStufe(x, z) : 0);
  for (const B of BAHNEN) {
    const p = distPoly(x, z, B.pts); if (p.d > B.b + 6) continue;
    const py = lerp(B.pts[p.i][2], B.pts[p.i + 1][2], p.t); y = lerp(py, y, smooth(B.b + 0.4, B.b + 5.5, p.d));
  }
  if (x < -55) return y;
  // Vorplatz der Bergstation
  y = lerp(0, y, smooth(0, 5, Math.hypot(Math.max(0, Math.abs(x - BERG_X) - 8), Math.max(0, Math.abs(z - BERG_Z - 0.5) - 4.5))));
  const w = distPoly(x, z, WEG); y = lerp(0, y, Math.max(z > WEG[w.i][1] ? smooth(WEG_B - 0.1, WEG_B + 1.9, w.d) : smooth(WEG_B + 0.4, WEG_B + 3.4, w.d), smooth(-3.2, -1.2, x) * smooth(1.8, 3.2, z)));
  // kniehoher Schneewall auf der Bergseite des Weges
  if (z < 2) y += 0.62 * Math.exp(-(((w.d - 4.3) / 0.8) ** 2)) * (0.7 + 0.6 * noise(x * 0.8, z * 0.8, 3)) * smooth(-31, -27, x) * smooth(0, -2.2, x);
  if (inBox({ x0: -2.6, x1: 0, z0: 0, z1: 4 }, x, z)) y = Math.min(y, -0.35);
  return y;
}
const mulde = (x, z) => HAUS.some((b, i) => inBox(b, x, z, i > 1 ? -0.25 : -0.85)) || (x > -1.6 && x < 9 && z > 0.6 && z < 3.2);

// --- Punkte: Quadtree mit Streuung, Dichte nimmt mit der Entfernung ab --------------
const NAH = [[-34, 2], [0, 2], [38, 0]], NAH_TAL = [[-228, 30], [-208, 2], [-192, 0]], LIFT = [[-190, 0], [-50, 0]];
function punkte(r) {
  const P = [], R = 4600;
  const s = (x, z) => {
    const d = distPoly(x, z, NAH).d, t = distPoly(x, z, NAH_TAL).d, l = distPoly(x, z, LIFT).d; let f = 99; if (d < 90) for (const b of FELSBAENDER) f = Math.min(f, distPoly(x, z, b.linie).d);
    const berg = d < 8 ? 1.5 + d * 0.06 : d < 45 ? 2.0 + (d - 8) * 0.085 : 5.1 + (d - 45) * 0.062, tal = t < 14 ? 2.5 : 2.5 + (t - 14) * 0.075, hang = l < 14 ? 4.6 : 4.6 + (l - 14) * 0.07;
    return Math.min(f < 5 ? 1.9 : 99, berg, tal, hang) + Math.max(0, Math.min(d, t, l) - 700) * 0.05;
  };
  const rek = (x, z, g) => { // Zelle mit Mitte x,z und Kantenlänge g
    if (g > s(x, z) * 1.25 || g > 700) { const q = g / 4; rek(x - q, z - q, g / 2); rek(x + q, z - q, g / 2); rek(x - q, z + q, g / 2); rek(x + q, z + q, g / 2); return; }
    P.push([x + (r() - 0.5) * g * 0.92, z + (r() - 0.5) * g * 0.92]);
  };
  rek(-80, -20, R * 2);
  return P;
}
/** Liefert { berg, tal, fern[] }: zwei fein aufgelöste Spielbereiche und den Rest in Sektoren */
export function createTerrain() {
  const r = rng(99), P = punkte(r);
  // Stützpunkte entlang der Hausmauern: saubere Schneekante
  const kanten = [[-2.7, 2.3], [-1.5, 4.0], [1.2, 2.6], [8.3, 2.7], [8.3, 4.9], [21.3, 4.9], [21.3, 4.05], [37.5, 4.05], [37.5, -13.5], [18.9, -13.5], [18.9, -12.4], [12.3, -12.4], [12.3, -17.6], [2.9, -17.6], [2.9, -12.4], [-0.1, -12.3], [-0.1, 0], [-2.7, 0], [-2.7, 2.3]];
  const nahKante = (x, z) => distPoly(x, z, kanten).d;
  const pts = P.filter(([x, z]) => nahKante(x, z) > 0.7 && BAHNEN.every((B) => distPoly(x, z, B.pts).d > B.b + 1.9));
  for (const B of BAHNEN) for (let i = 0; i < B.pts.length - 1; i++) { const a = B.pts[i], b = B.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 3)), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; for (let k = 0; k < n; k++) for (const q of [-1.42, -1.0, 0, 1.0, 1.42]) { const t = (k + (Math.abs(q) > 1.2 ? r() * 0.7 : 0.5)) / n, w = q * B.b * (1 + (Math.abs(q) > 1.2 ? (r() - 0.5) * 0.12 : 0)), x = lerp(a[0], b[0], t) + nx * w, z = lerp(a[1], b[1], t) + nz * w; if (BAHNEN.every((A) => A === B || distPoly(x, z, A.pts).d > A.b * 1.3)) pts.push([x, z]); } }
  for (let i = 0; i < kanten.length - 1; i++) { const a = kanten[i], b = kanten[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.1)), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; for (let k = 0; k < n; k++) { const x = lerp(a[0], b[0], k / n), z = lerp(a[1], b[1], k / n); pts.push([x + nx * 0.4, z + nz * 0.4], [x - nx * 0.4, z - nz * 0.4]); } }
  const N = pts.length, pos = pts.map(([x, z]) => { let y = hoehe(x, z); if (mulde(x, z)) y = Math.min(y, z > 1.2 && x > 8 ? -7 : -1.6); if (distPoly(x, z, WEG).d < WEG_B + 0.8) y -= 0.3; if (BAHNEN.some((B) => { const q = distPoly(x, z, B.pts); return q.d < B.b * 1.2 && !(B.aus && q.i > B.pts.length - 4); })) y -= 0.6; for (const b of FELSBAENDER) { const d = distPoly(x, z, b.linie), q = d.d * d.side; if (q < 0.5 && q > -4.4) y -= 0.55; } return [x, y, z]; });
  const tri = Delaunator.from(pts).triangles, berg = new Geo(), tal = new Geo(), S = 14, fern = Array.from({ length: S }, () => new Geo()), bIdx = [], tIdx = [], fTeil = Array.from({ length: S }, () => []), sektor = (x, z) => Math.min(S - 1, Math.floor(((Math.atan2(z, x + 80) + Math.PI) / (2 * Math.PI)) * S));
  const mitte = (i) => [0, 1, 2].map((k) => (pos[tri[i]][k] + pos[tri[i + 1]][k] + pos[tri[i + 2]][k]) / 3);
  for (let i = 0; i < tri.length; i += 3) {
    const m = mitte(i); if ([0, 1, 2].every((k) => mulde(pos[tri[i + k]][0], pos[tri[i + k]][2]))) continue;
    // Delaunator liefert die Ecken im Uhrzeigersinn von oben; umdrehen, damit die Normale nach oben zeigt
    const a = pos[tri[i]], b = pos[tri[i + 1]], c = pos[tri[i + 2]], up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    const ids = up > 0 ? [tri[i], tri[i + 1], tri[i + 2]] : [tri[i], tri[i + 2], tri[i + 1]];
    (distPoly(m[0], m[2], NAH).d < 62 ? bIdx : distPoly(m[0], m[2], NAH_TAL).d < 45 ? tIdx : fTeil[sektor(m[0], m[2])]).push(...ids);
  }
  // Fels in zusammenhängenden Zonen: erst pro Eckpunkt aus geglätteter Steilheit, dann pro Fläche gemittelt
  const vn = new Float32Array(N * 3);
  for (const I of [bIdx, tIdx, ...fTeil]) for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [pos[I[i]], pos[I[i + 1]], pos[I[i + 2]]], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2], n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx]; for (let k = 0; k < 3; k++) for (let q = 0; q < 3; q++) vn[I[i + k] * 3 + q] += n[q]; }
  const felsig = pos.map((p, i) => { const D = Math.max(0, Math.min(distPoly(p[0], p[2], NAH).d, distPoly(p[0], p[2], NAH_TAL).d, distPoly(p[0], p[2], LIFT).d) + 20), l = Math.hypot(vn[i * 3], vn[i * 3 + 1], vn[i * 3 + 2]) || 1, ny = vn[i * 3 + 1] / l, g = smooth(70, 150, D), grenze = lerp(0.2, 0.735, g) + 0.17 * noise(p[0] * 0.018, p[2] * 0.018, 8) - 0.05 * smooth(700, 2200, D); return p[1] < TAL + 14 ? 0 : clamp((grenze - ny) * 6 + 0.5); });
  const faerbe = (i, Q, n, ids) => {
    const D = Math.min(distPoly(Q[0][0], Q[0][2], NAH).d, distPoly(Q[0][0], Q[0][2], NAH_TAL).d) + 20, gross = smooth(80, 220, D), f = (felsig[ids[0]] + felsig[ids[1]] + felsig[ids[2]]) / 3;
    const w = smooth(230, 420, D);
    if (f > 0.5 && n.y < lerp(0.72 - 0.10 * w, 0.80, r()) && r() > 0.16 * w) { const t = misch(misch(misch(C.fels, C.felsGrau, 0.3 + 0.5 * gross), r() < 0.5 ? C.felsHell : C.felsDunkel, r()), misch(C.felsFern, C.felsFernDunkel, r()), Math.max(w, gross * 0.35)); return { f: vari(t, r, 0.16 + 0.2 * w), art: ART.FELS, z: r() }; }
    // Facetten, die sich stärker als ihre Umgebung von der Sonne abwenden, werden kühler und dunkler (wie in den Vorlagen)
    const s = [0, 0, 0]; for (const k of ids) for (let q = 0; q < 3; q++) s[q] += vn[k * 3 + q]; const sl = Math.hypot(...s) || 1, rel = (n.x - s[0] / sl) * -0.717 + (n.y - s[1] / sl) * 0.418 + (n.z - s[2] / sl) * 0.557, dunkel = clamp(-rel * lerp(3.0, 7.0, smooth(22, 45, D)) + (r() - 0.55) * 0.5 * smooth(22, 45, D)) * 0.9;
    const t = r(), F = vari(misch(C.schnee, t < 0.4 ? C.schneeWarm : t < 0.75 ? C.schneeKuehl : C.schneeRosa, 0.15 + 1.05 * r()), r, 0.025); return { f: [F[0] * (1 - 0.66 * dunkel), F[1] * (1 - 0.62 * dunkel), F[2] * (1 - 0.47 * dunkel)], art: ART.SCHNEE };
  };
  berg.netz(pos, bIdx, { weich: 0.12, pro: faerbe }); tal.netz(pos, tIdx, { weich: 0.12, pro: faerbe }); fern.forEach((g, i) => g.netz(pos, fTeil[i], { weich: 0, pro: faerbe }));
  return { berg, tal, fern };
}

// --- Präparierte Bahn mit klumpigen Schneerändern ----------------------------------
function bahn(g, linie, hoeheVon, { b, rillen, seed, wall = 0.42, schritt = 0.9, aus = false, offen = () => false, weg = null }) {
  const r = rng(seed), P = []; let s = 0;
  for (let i = 0; i < linie.length - 1; i++) { const a = linie[i], c = linie[i + 1], L = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(L / schritt)); for (let k = i ? 1 : 0; k <= n; k++) { const t = k / n; P.push({ x: lerp(a[0], c[0], t), z: lerp(a[1], c[1], t), y: hoeheVon(i, t), s: s + L * t }); } s += L; }
  const q = [-1.52, -1.3, -1.14, -1.0, -0.9, 0, 0.9, 1.0, 1.14, 1.3, 1.52], prof = [-0.9, 0.25, 1.0, 0.5, 0.02, 0, 0.02, 0.5, 1.0, 0.25, -0.9];
  const pos = [], uvs = [], idx = [], m = q.length;
  P.forEach((p, i) => {
    const a = P[Math.max(0, i - 1)], c = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(c.x - a.x, c.z - a.z), nx = -(c.z - a.z) / l, nz = (c.x - a.x) / l;
    q.forEach((w, k) => { const rand = Math.abs(w) > 0.95, v = b * w * (1 + (rand ? 0.10 * noise(p.s * 0.35, w * 3, seed) : 0)); let y = p.y - (aus ? 0.9 * smooth(s - 7, s, p.s) - 0.1 : 0); if (rand) y += offen(p.x, p.z) ? Math.min(0.03, prof[k]) : (prof[k] > 0 ? wall * prof[k] * (0.35 + 0.55 * noise(p.s * 0.9, k * 1.7, seed) + 0.85 * r()) : prof[k]); else y += 0.03 * noise(p.s * 0.5, w * 4, seed);
      pos.push([p.x + nx * v, y, p.z + nz * v]); uvs.push([p.s, v]); });
  });
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < m - 1; k++) { const a = i * m + k, d = (i + 1) * m + k; if (weg?.(pos[a][0], pos[a][2]) || weg?.(pos[d + 1][0], pos[d + 1][2])) continue; if (r() < 0.5) idx.push(a, a + 1, d + 1, a, d + 1, d); else idx.push(a, a + 1, d, a + 1, d + 1, d); }
  const innen = (i) => { const k = idx[i * 3] % m; return k >= 3 && k <= m - 5; };
  g.netz(pos, idx, { weich: 0.75, uvs, pro: (i) => (innen(i) ? { f: C.schnee, art: ART.PISTE, z: rillen } : { f: vari(C.schnee, r, 0.02), art: ART.SCHNEE }) });
  // lose Schneebrocken am Bahnrand, wie vom Pistenfahrzeug aufgeworfen
  for (let i = 1; i < P.length - 1; i++) for (const s of [-1, 1]) { if (r() < 0.62 || offen(P[i].x, P[i].z)) continue;
    const p = P[i], c = P[i + 1], l = Math.hypot(c.x - p.x, c.z - p.z) || 1, w = b * s * (0.97 + r() * 0.36), k = 0.10 + r() * r() * 0.26, ph = r() * 6, x = p.x - ((c.z - p.z) / l) * w, z = p.z + ((c.x - p.x) / l) * w, y = p.y + (Math.abs(w) > b * 1.02 && Math.abs(w) < b * 1.24 ? wall * 0.75 : 0.02);
    const ring = (q, h) => Array.from({ length: 5 }, (_, j) => { const a = ph - (j / 5) * 6.283, m = k * q * (0.75 + r() * 0.5); return [x + Math.cos(a) * m, y + h * k, z + Math.sin(a) * m]; });
    g.loft([ring(1.35, -0.35), ring(0.85, 0.42), ring(0.3, 0.66)], { f: vari(C.schnee, r, 0.03), art: ART.SCHNEE, deckel: true }); }
}
/** Berg: Pisten und Laufweg oben. Tal: Weg zum Lift und Dorfweg */
export function createWege(g, wo) {
  const zeichne = (B, offen, weg) => bahn(g, B.pts, (i, t) => lerp(B.pts[i][2], B.pts[i + 1][2], t), { ...B, offen, weg });
  if (wo === 'berg') {
    zeichne(BAHNEN[0]);
    bahn(g, WEG.map((p) => [p[0], p[1], 0]), () => -0.02, { b: WEG_B * 0.92, rillen: 0, seed: 14, wall: 0.3, schritt: 0.8, offen: (x) => x < -33 });
  } else if (wo === 'hang') zeichne(BAHNEN[1], (x) => x < -190);
  else {
    const beiTal = (x, z) => distPoly(x, z, TALWEG).d < 6.6, beiDorf = (x, z) => distPoly(x, z, DORFWEG).d < 4.6 && z < 20;
    zeichne(BAHNEN[2], beiTal, (x, z) => distPoly(x, z, TALWEG).d < 3.1); zeichne(BAHNEN[3], (x, z) => beiDorf(x, z) || z < 9);
  }
}
