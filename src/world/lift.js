// Sessellift: Seilverlauf, Stationen, Stützen und Sessel. Nur Geometrie und Rechnung, kein Three.js.
import { Geo, ART, vari } from './geo.js';
import { C } from './palette.js';
import { ziel } from './farben.js';
import { schneeFlaeche, fenster } from './buildings.js';
import { rng, lerp, spline } from './util.js';
import { hoehe, TAL_X, TAL_Y, BERG_X, BERG_Z } from './terrain.js';

export const SEIL_H = 4.7;     // Seil über Boden in den Stationen
export const HAENGER = 4.14;   // Seil bis Sitzfläche
export const SPUR = 2.6;       // Abstand Fahrspur zur Mittelachse
const RAD_TAL = TAL_X - 3.2, RAD_BERG = BERG_X + 3.4; // Umlenkräder
export const EINSTIEG_X = TAL_X + 1.6, AUSSTIEG_X = BERG_X - 0.6;
const achseZ = (x) => lerp(0, BERG_Z, (x - TAL_X) / (BERG_X - TAL_X));
export const STUETZEN = [-183, -157, -128, -99, -73, -56].map((x, i) => { const z = achseZ(x); return { x, z, y: hoehe(x, z), h: [8.6, 10.4, 11, 11, 10, 7.2][i] }; });

// Seil als feine Kurve über die Stützen, mit leichtem Durchhang dazwischen
const STATION = 6.6, stuetz = [[RAD_TAL, TAL_Y + SEIL_H], [TAL_X + STATION, TAL_Y + SEIL_H], ...STUETZEN.map((s) => [s.x, s.y + s.h]), [BERG_X - STATION, SEIL_H], [RAD_BERG, SEIL_H]];
const kurve = []; stuetz.forEach((p, i) => { if (i === stuetz.length - 1) { kurve.push(p); return; } const q = stuetz[i + 1], L = q[0] - p[0], n = Math.max(3, Math.round(L / 1.6)), sag = i === 0 || i === stuetz.length - 2 ? 0 : 0.012 * L; for (let k = 0; k < n; k++) { const t = k / n; kurve.push([p[0] + L * t, lerp(p[1], q[1], t) - 4 * sag * t * (1 - t)]); } });
for (let k = 0; k < 3; k++) for (let i = 2; i < kurve.length - 2; i++) kurve[i][1] = (kurve[i - 1][1] + kurve[i][1] * 2 + kurve[i + 1][1]) / 4;
const LAENGE = [0]; for (let i = 1; i < kurve.length; i++) LAENGE.push(LAENGE[i - 1] + Math.hypot(kurve[i][0] - kurve[i - 1][0], kurve[i][1] - kurve[i - 1][1], achseZ(kurve[i][0]) - achseZ(kurve[i - 1][0])));
export const STRECKE = LAENGE[LAENGE.length - 1], BOGEN = Math.PI * SPUR, UMLAUF = 2 * STRECKE + 2 * BOGEN;
const aufKurve = (s) => { let a = 0, b = LAENGE.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (LAENGE[m] <= s) a = m; else b = m; } const t = Math.min(1, Math.max(0, (s - LAENGE[a]) / (LAENGE[b] - LAENGE[a]))); return [lerp(kurve[a][0], kurve[b][0], t), lerp(kurve[a][1], kurve[b][1], t)]; };
/** Punkt auf dem Umlauf. s in Metern: bergwärts (vorne, +z), Bogen oben, talwärts, Bogen unten. gier = Drehung um y (0 = Fahrt nach +x) */
export function seil(s, o = {}) {
  s = ((s % UMLAUF) + UMLAUF) % UMLAUF;
  if (s < STRECKE) { const [x, y] = aufKurve(s); o.x = x; o.y = y; o.z = achseZ(x) + SPUR; o.gier = 0; return o; }
  s -= STRECKE;
  if (s < BOGEN) { const a = s / SPUR; o.x = RAD_BERG + Math.sin(a) * SPUR; o.y = SEIL_H; o.z = achseZ(RAD_BERG) + Math.cos(a) * SPUR; o.gier = a; return o; }
  s -= BOGEN;
  if (s < STRECKE) { const [x, y] = aufKurve(STRECKE - s); o.x = x; o.y = y; o.z = achseZ(x) - SPUR; o.gier = Math.PI; return o; }
  s -= STRECKE; const a = s / SPUR; o.x = RAD_TAL - Math.sin(a) * SPUR; o.y = TAL_Y + SEIL_H; o.z = -Math.cos(a) * SPUR; o.gier = Math.PI + a; return o;
}
/** Bogenlänge auf der Bergspur für eine x-Position */
export const sBeiX = (x) => { let a = 0, b = kurve.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (kurve[m][0] <= x) a = m; else b = m; } return lerp(LAENGE[a], LAENGE[b], (x - kurve[a][0]) / (kurve[b][0] - kurve[a][0])); };
export const S_EINSTIEG = sBeiX(EINSTIEG_X), S_AUSSTIEG = sBeiX(AUSSTIEG_X);

const M = (f = C.metall, r) => ({ f: r ? vari(f, r, 0.08) : f, art: ART.METALL });
export function createSeile(g) {
  const seilF = { f: ziel('#5a5860') };
  for (const s of [1, -1]) { const p = kurve.filter((_, i) => i % 3 === 0 || i === kurve.length - 1).map(([x, y]) => [x, y, achseZ(x) + SPUR * s]); g.rohr(p, 0.05, 4, seilF); }
}
/** Stütze mit Leiter, Querträger, Rollenbatterien und Podest. Ursprung am Boden, Seilhöhe h */
export function createStuetze(g, h, seed = 1) {
  const r = rng(seed), f = ziel('#9a969a'), dunkel = C.metallDunkel;
  g.zyl(0, -1.2, 0, 0.95, 0.85, 1.55, 8, { f: C.beton, art: ART.MAUER });
  const R = (y, a) => Array.from({ length: 8 }, (_, i) => { const w = -(i / 8) * 6.283 + 0.39; return [Math.cos(w) * a, y, Math.sin(w) * a]; });
  g.loft([R(0.3, 0.5), R(h * 0.5, 0.42), R(h - 0.1, 0.34)], { ...M(f), deckel: true, gleich: true });
  for (const z of [-0.16, 0.16]) g.box(-0.62, h / 2 + 0.2, z, 0.04, h - 0.6, 0.04, { ...M(f), ohne: 'uo' }); for (let y = 0.9; y < h - 0.3; y += 0.55) g.box(-0.62, y, 0, 0.03, 0.04, 0.32, { ...M(f), ohne: 'vhlr' });
  g.box(0, h + 0.05, 0, 0.42, 0.42, SPUR * 2 + 0.9, { ...M(f), seg: 2 });
  for (const s of [-1, 1]) {
    g.balken([0, h + 0.2, s * 0.5], [0, h + 1.55, s * 1.35], 0.16, 0.18, M(f)); g.balken([0, h + 0.25, s * (SPUR - 0.2)], [0, h + 1.55, s * 1.5], 0.09, 0.09, M(f));
    g.box(0, h - 0.27, s * SPUR, 2.9, 0.13, 0.1, M(dunkel));
    for (let k = 0; k < 6; k++) { const x = -1.25 + k * 0.5; g.push(Geo.T(x, h - 0.2, s * SPUR), Geo.RX(Math.PI / 2)); g.zyl(0, -0.08, 0, 0.17, 0.17, 0.16, 7, { ...M(dunkel), boden: true }); g.pop(); }
    g.box(0, h - 0.55, s * (SPUR - 0.62), 2.0, 0.05, 0.5, M(dunkel)); for (const x of [-0.95, 0.95]) g.box(x, h - 0.05, s * (SPUR - 0.4), 0.04, 1.0, 0.04, { ...M(f), ohne: 'uo' }); g.box(0, h + 0.44, s * (SPUR - 0.4), 1.95, 0.04, 0.04, M(f));
  }
  g.box(0, h + 1.62, 0, 0.3, 0.26, 3.5, M(f)); g.box(0, h + 1.8, 0, 0.34, 0.12, 3.4, { f: C.schnee, art: ART.SCHNEE });
}
/** Vierersessel. Ursprung am Seil, Sitz bei -HAENGER, Fahrt nach +x (Sitzbreite entlang z) */
export function createChair(g) {
  const f = ziel('#8b8a92'), o = { ...M(f), gleich: true }, H = HAENGER, B = 1.12, d = ziel('#2f2f36');
  g.box(0, 0.02, 0, 0.55, 0.16, 0.16, M(C.metallDunkel));
  g.rohr([[0, 0, 0.02], [0, -0.35, 0.16], [-0.42, -0.85, 0.2], [-0.52, -1.5, 0.1], [-0.42, -2.05, 0]], 0.055, 6, o);
  g.box(-0.42, -2.1, 0, 0.2, 0.22, 0.34, M(C.metallDunkel));
  for (const s of [-1, 1]) g.rohr([[-0.42, -2.1, 0], [-0.42, -2.12, s * B * 0.82], [-0.4, -2.3, s * B * 1.02], [-0.34, -3.2, s * (B + 0.02)], [-0.3, -H + 0.0, s * B], [0.0, -H - 0.12, s * B], [0.26, -H - 0.06, s * B]], 0.042, 5, o);
  const S = { f: d, art: ART.STOFF }; // Sitz und Lehne aus vier Polstern
  for (let k = 0; k < 4; k++) { const z = -B + 0.06 + ((2 * B - 0.12) * (k + 0.5)) / 4, w = (2 * B - 0.2) / 4; g.box(0, -H - 0.06, z, 0.52, 0.11, w, { ...S, f: d }); g.push(Geo.T(-0.30, -H + 0.27, z), Geo.RZ(0.16)); g.box(0, 0, 0, 0.08, 0.40, w, { ...S, f: d }); g.pop(); }
  g.box(-0.345, -H + 0.49, 0, 0.05, 0.05, 2 * B, M(f)); g.box(0.02, -H - 0.15, 0, 0.08, 0.08, 2 * B, M(f));
}
/** Schliessbügel: Drehpunkt oben hinten am Rahmen. Winkel 0 = geschlossen */
export const BUEGEL_PUNKT = [-0.38, -2.62, 0];
export function createBuegel(g) {
  const o = { ...M(ziel('#a3a2aa')), gleich: true }, y = -(HAENGER - 2.62), B = 1.0;
  for (const s of [-1, 1]) { g.rohr([[0, 0, s * B * 1.06], [0.45, y + 0.72, s * B * 1.04], [0.86, y + 0.36, s * B * 0.98]], 0.03, 5, o); g.rohr([[0.86, y + 0.36, s * 0.52], [0.98, y - 0.12, s * 0.52], [0.86, y - 0.52, s * 0.52]], 0.025, 5, o); }
  g.rohr([[0.86, y + 0.36, -B * 0.98], [0.86, y + 0.36, B * 0.98]], 0.04, 6, { ...M(ziel('#3d3d45')), gleich: true });
  for (const s of [-1, 1]) g.rohr([[0.86, y - 0.52, s * 0.86], [0.86, y - 0.52, s * 0.2]], 0.03, 5, o);
}

/** Station: weisse, gerundete Hülle mit schrägem Glasband, eine dicke Mittelstütze, Holzhäuschen.
 *  Ursprung Mitte am Boden, Seilachse entlang x. seite: wohin die Einfahrt zeigt */
export function createStation(g, { seed = 1, haus = [3.2, 6.4], hausDreh = 0, hausFarbe = ziel('#7f96ab'), schneeSeed = 4 } = {}) {
  const r = rng(seed), weiss = ziel('#efe8e2'), L = 6.35, y0 = 3.75, glas = ziel('#505164'), rahmen = ziel('#3c3d4c');
  // Querschnitt (z, y) von unten rechts im Uhrzeigersinn nach oben; Glasband zwischen Punkt 4 und 7
  const halb = [[1.5, 0], [2.9, 0.06], [3.36, 0.34], [3.5, 0.78], [3.4, 1.28], [3.12, 1.9], [2.7, 2.46], [2.2, 2.9], [1.6, 3.14], [0.8, 3.26]];
  const profil = [...halb, ...halb.slice().reverse().map(([z, y]) => [-z, y])].reverse(), n = profil.length;
  const ring = (x, k = 1, dy = 0) => profil.map(([z, y]) => [x, y0 + 1.6 + (y - 1.6) * k + dy, z * k]);
  const istGlas = (i) => (i >= 4 && i < 7) || (i >= n - 8 && i < n - 5);
  const xs = [-L + 0.75, ...Array.from({ length: 9 }, (_, i) => -L + 0.75 + ((2 * L - 1.5) * (i + 1)) / 10), L - 0.75];
  const ringe = [ring(-L - 0.12, 0.93), ring(-L + 0.1, 0.985), ring(-L + 0.75), ...xs.slice(1, -1).map((x) => ring(x)), ring(L - 0.75), ring(L - 0.1, 0.985), ring(L + 0.12, 0.93)];
  g.loft(ringe, { gleich: true, f: weiss, art: ART.METALL, seite: (i, k) => (istGlas(i) && k >= 2 && k < ringe.length - 3 ? { f: glas, art: ART.GLAS } : { f: vari(weiss, r, 0.012), art: ART.FARBE }) });
  // Sprossen im Glasband
  for (const s of [1, -1]) for (const x of xs) for (let i = 4; i < 7; i++) { const a = halb[i], b = halb[i + 1]; g.balken([x, y0 + a[1] + 0.02, s * (a[0] + 0.03)], [x, y0 + b[1] + 0.02, s * (b[0] + 0.03)], 0.075, 0.07, { f: rahmen, oben: [0, 0.5, s], ohne: 'lr' }); }
  for (const s of [1, -1]) for (const i of [4, 7]) g.box(0, y0 + halb[i][1], s * (halb[i][0] + 0.02), 2 * L - 1.4, 0.07, 0.07, { f: rahmen });
  // Stirnseiten mit dunklem Sprossenfenster
  for (const s of [-1, 1]) {
    const x = s * (L + 0.13), rand = ring(s * (L + 0.12), 0.93); g.faecher(s > 0 ? rand : rand.slice().reverse(), { f: weiss });
    g.push(Geo.T(x, y0 + 1.72, 0), Geo.RY((s * Math.PI) / 2)); g.box(0, 0, 0.02, 3.7, 1.75, 0.06, { f: rahmen }); g.quad([-1.78, -0.8, 0.06], [1.78, -0.8, 0.06], [1.78, 0.8, 0.06], [-1.78, 0.8, 0.06], { f: glas, art: ART.GLAS });
    for (let k = 1; k < 5; k++) g.box(-1.78 + (3.56 * k) / 5, 0, 0.08, 0.06, 1.6, 0.05, { f: rahmen }); g.box(0, 0.1, 0.08, 3.56, 0.05, 0.05, { f: rahmen }); g.pop();
  }
  // Boden der Hülle: Schlitz mit Laufschiene und Umlenkrad
  for (const s of [1, -1]) g.box(0, y0 - 0.06, s * SPUR, 2 * L - 0.6, 0.12, 0.34, { f: ziel('#34343c') });
  g.zyl(3.4, y0 - 0.12, 0, 2.45, 2.45, 0.14, 18, { f: ziel('#4a4950'), art: ART.METALL, boden: true });
  // Mittelstütze
  const S = (y, b, t) => [[b, t], [b, -t], [-b, -t], [-b, t]].map(([x, z]) => [x, y, z]);
  g.loft([S(-1, 1.05, 0.8), S(0.35, 1.05, 0.8), S(2.9, 0.82, 0.62), S(y0 + 0.1, 1.5, 1.15)], { f: C.beton, art: ART.MAUER, gleich: true });
  // Schneelast
  schneeFlaeche(g, { x0: -L + 0.15, x1: L - 0.15, z0: -2.15, z1: 2.15, y: (x, z) => y0 + 3.28 - 0.045 * z * z, dicke: 0.3, seed: schneeSeed, schritt: 1.5 });
  // Häuschen aus graublauem Holz
  if (haus) {
    const w = 3.3, t = 2.6, h = 2.45; g.push(Geo.T(haus[0], 0, haus[1]), Geo.RY(hausDreh));
    const wandB = (a, b, y1a, y1b) => { const LL = Math.hypot(b[0] - a[0], b[1] - a[1]); g.push(Geo.T(a[0], 0, a[1]), Geo.RY(Math.atan2(-(b[1] - a[1]), b[0] - a[0]))); g.quad([0, 0, 0], [LL, 0, 0], [LL, 2.55, 0], [0, 2.55, 0], { f: vari(hausFarbe, r, 0.05).map((v) => v * 0.45), art: ART.HOLZ }); for (let k = 0; k < 11; k++) { const y = k * 0.23; g.quad([0, y, 0], [LL, y, 0], [LL, y + 0.23, 0.03], [0, y + 0.23, 0.03], { f: vari(hausFarbe, r, 0.14), art: ART.HOLZ }); } g.quad([0, 2.5, 0.02], [LL, 2.5, 0.02], [LL, y1b, 0.02], [0, y1a, 0.02], { f: hausFarbe, art: ART.HOLZ }); return LL; };
    const X = w / 2, Z = t / 2;
    wandB([-X, Z], [X, Z], h + 0.35, h + 0.35); fenster(g, 2.35, 1.5, 1.0, 0.95, { r, laden: false, rahmen: ziel('#e8e4e0'), sy: 1 }); g.box(0.75, 1.0, 0.04, 0.9, 2.0, 0.06, { f: ziel('#5f7488'), art: ART.HOLZ }); g.pop();
    wandB([X, Z], [X, -Z], h + 0.35, h + 0.05); fenster(g, 1.3, 1.5, 1.25, 0.95, { r, laden: false, rahmen: ziel('#e8e4e0'), sy: 1 }); g.pop();
    wandB([X, -Z], [-X, -Z], h + 0.05, h + 0.05); g.pop(); wandB([-X, -Z], [-X, Z], h + 0.05, h + 0.35); fenster(g, 1.3, 1.5, 0.9, 0.9, { r, laden: false, rahmen: ziel('#e8e4e0'), sy: 1 }); g.pop();
    g.push(Geo.T(0, h + 0.24, 0), Geo.RX(-0.115)); g.box(0, 0, 0, w + 0.6, 0.14, t + 0.7, { f: ziel('#e2ddd8'), seg: 2 }); g.pop();
    schneeFlaeche(g, { x0: -X - 0.28, x1: X + 0.28, z0: -Z - 0.32, z1: Z + 0.32, y: (x, z) => h + 0.3 + z * 0.115, dicke: 0.26, seed: 8 + seed, schritt: 1.3 });
    g.pop();
  }
}
/** Drehkreuz am Einstieg */
export function createDrehkreuz(g, r) {
  const f = ziel('#a9a7ad'); g.box(0, 0.55, 0, 0.75, 1.1, 0.26, M(f, r)); g.box(0, 1.12, 0, 0.8, 0.08, 0.3, M(C.metallDunkel)); g.box(0.18, 1.0, 0.14, 0.22, 0.16, 0.03, { f: ziel('#4861D5') });
  for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.5; g.balken([0.1, 0.82, 0.15], [0.1 + Math.cos(a) * 0.16, 0.82 + Math.sin(a) * 0.5, 0.42], 0.04, 0.04, M(f)); }
}
