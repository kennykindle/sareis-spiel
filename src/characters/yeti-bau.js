// Der Yeti (Easter Egg): zottelig, breit, zu kleine Mütze. Gleiche Gelenke wie die anderen Figuren, darum kann er alle Tänze.
// Läuft im Hintergrund-Worker, darum ohne Three.js.
import { Geo, ART, vari } from '../world/geo.js';
import { ziel } from '../world/farben.js';
import { rng } from '../world/util.js';
import { FELD, TEILE } from './figure.js';

const W = [0.97, 0.97, 0.97], grau = (k) => W.map((v) => v * k), DUNKEL = ziel('#24303f'), WEISS = [0.95, 0.95, 0.95], TAU = 6.28318;
const ring = (y, w, d, n = 10, x = 0, z = 0) => Array.from({ length: n }, (_, i) => { const a = -((i + 0.5) / n) * TAU; return [x + Math.cos(a) * w, y, z + Math.sin(a) * d]; });
const mit = (g, feld, f) => { const alt = g.reg; g.reg = FELD[feld]; f(); g.reg = alt; };
const teil = (g, t, f) => { g.teil = TEILE.indexOf(t); f(); };
/** Ein Kranz spitzer Fellzotteln rund um einen Ring. nur(winkel): einzelne weglassen */
function zotteln(g, r, [y, w, d, x = 0, z = 0], n, lang, { aus = 0.035, ph = 0, nur } = {}) {
  const P = (a, k, yy) => [x + Math.cos(a) * (w + k), yy, z + Math.sin(a) * (d + k)];
  for (let i = 0; i < n; i++) {
    const a = -((i + ph) / n) * TAU, b = -((i + 1 + ph) / n) * TAU, m = (a + b) / 2; if (nur && !nur(Math.sin(m), Math.cos(m))) continue;
    const s = P(m + (r() - 0.5) * 0.25, aus * (0.8 + r() * 0.5), y - lang * (0.8 + r() * 0.4)), M = P(m, aus * 0.9, y), A = P(a, 0.004, y + 0.012), B = P(b, 0.004, y + 0.012), f = vari(grau(0.96), r, 0.05), o = { f, art: ART.STOFF };
    g.tri(s, M, A, o); g.tri(s, B, M, { ...o, f: f.map((v) => v * 0.94) }); g.tri(A, M, B, o);
  }
}
/** Fell: glatte Hülle darunter etwas dunkler, darüber die Zotteln */
const fell = (g, ringe, r, o = {}) => g.loft(ringe, { f: grau(0.9), art: ART.STOFF, seite: () => ({ f: vari(grau(0.92), r, 0.04) }), ...o });

export function yetiKoerper() {
  const g = new Geo(), r = rng(4711), H = { f: W, art: ART.STOFF };
  teil(g, 'rumpf', () => {
    mit(g, 'rumpf', () => {
      fell(g, [ring(-0.1, 0.25, 0.21, 12), ring(0.05, 0.3, 0.255, 12), ring(0.22, 0.31, 0.265, 12), ring(0.4, 0.29, 0.235, 12), ring(0.54, 0.22, 0.18, 12), ring(0.62, 0.12, 0.11, 12)], r, { boden: true });
      [[0.03, 0.302, 0.258], [0.17, 0.312, 0.267], [0.31, 0.306, 0.256], [0.45, 0.272, 0.222]].forEach((q, i) => zotteln(g, r, q, 13, 0.18, { ph: i * 0.5 }));
    });
    mit(g, 'streifen', () => { // Schal
      g.loft([ring(0.5, 0.225, 0.2, 12, 0, 0.01), ring(0.515, 0.262, 0.236, 12, 0, 0.012), ring(0.585, 0.258, 0.232, 12, 0, 0.012), ring(0.605, 0.21, 0.19, 12, 0, 0.01)], { ...H, seite: (i) => ({ f: grau(i % 2 ? 1 : 0.9) }) });
      g.push(Geo.T(0.11, 0.4, 0.262), Geo.RZ(0.12), Geo.RX(-0.08)); g.box(0, 0, 0, 0.1, 0.3, 0.035, { f: W, art: ART.STOFF }); for (let k = 0; k < 4; k++) g.box(-0.037 + k * 0.025, -0.17, 0, 0.015, 0.05, 0.02, { f: grau(0.86), art: ART.STOFF }); g.pop();
    });
  });
  teil(g, 'becken', () => mit(g, 'oberbein', () => { fell(g, [ring(-0.12, 0.2, 0.17), ring(0.0, 0.27, 0.225), ring(0.08, 0.28, 0.235)], r, { boden: true }); zotteln(g, r, [0.0, 0.275, 0.23], 12, 0.17, { ph: 0.3 }); }));
  for (const s of [1, -1]) {
    const e = s > 0 ? 'L' : 'R';
    teil(g, 'arm' + e, () => mit(g, 'oberarm', () => { fell(g, [ring(-0.29, 0.08, 0.085, 8, s * 0.13), ring(-0.1, 0.098, 0.105, 8, s * 0.1), ring(0.05, 0.09, 0.1, 8, s * 0.05), ring(0.1, 0.05, 0.06, 8, s * 0.03)], r, { deckel: true }); zotteln(g, r, [0.0, 0.096, 0.104, s * 0.075], 8, 0.16); zotteln(g, r, [-0.13, 0.096, 0.102, s * 0.105], 8, 0.16, { ph: 0.5 }); }));
    teil(g, 'unterarm' + e, () => {
      mit(g, 'unterarm', () => { fell(g, [ring(-0.32, 0.078, 0.082, 8, s * 0.07), ring(-0.1, 0.09, 0.095, 8, s * 0.07), ring(0.05, 0.084, 0.09, 8, s * 0.07)], r, { boden: true, deckel: true }); zotteln(g, r, [0.0, 0.088, 0.093, s * 0.07], 8, 0.17); zotteln(g, r, [-0.14, 0.092, 0.097, s * 0.07], 8, 0.19, { ph: 0.5 }); });
      mit(g, 'haut', () => { g.loft([ring(-0.49, 0.045, 0.045, 8, s * 0.07), ring(-0.45, 0.082, 0.07, 8, s * 0.07), ring(-0.37, 0.088, 0.075, 8, s * 0.07), ring(-0.3, 0.06, 0.06, 8, s * 0.07)], { ...H, boden: true }); g.loft([ring(-0.45, 0.022, 0.026, 6, s * -0.02, 0.05), ring(-0.38, 0.03, 0.034, 6, s * 0.01, 0.045)], { ...H, boden: true, deckel: true }); });
    });
    teil(g, 'bein' + e, () => mit(g, 'oberbein', () => { fell(g, [ring(-0.385, 0.12, 0.13, 9, s * 0.045), ring(-0.12, 0.145, 0.155, 9, s * 0.04), ring(0.03, 0.14, 0.15, 9, s * 0.03)], r); zotteln(g, r, [-0.16, 0.145, 0.155, s * 0.042], 9, 0.19); }));
    teil(g, 'unterbein' + e, () => {
      mit(g, 'unterbein', () => { fell(g, [ring(-0.37, 0.135, 0.145, 9, s * 0.045), ring(-0.12, 0.126, 0.135, 9, s * 0.045), ring(0.04, 0.12, 0.13, 9, s * 0.045)], r, { boden: true }); zotteln(g, r, [-0.02, 0.124, 0.134, s * 0.045], 9, 0.18); zotteln(g, r, [-0.2, 0.134, 0.144, s * 0.045], 9, 0.18, { ph: 0.5 }); });
      mit(g, 'schuh', () => { g.loft([ring(-0.47, 0.125, 0.2, 10, s * 0.05, 0.08), ring(-0.42, 0.132, 0.205, 10, s * 0.05, 0.08), ring(-0.35, 0.09, 0.12, 10, s * 0.05, 0.03)], { ...H, boden: true, deckel: true }); for (const k of [-1, 0, 1]) g.loft([ring(-0.47, 0.034, 0.05, 6, s * 0.05 + k * 0.074, 0.27 - Math.abs(k) * 0.03), ring(-0.4, 0.036, 0.05, 6, s * 0.05 + k * 0.074, 0.26 - Math.abs(k) * 0.03)], { ...H, f: grau(0.9), deckel: true }); });
    });
  }
  return g;
}
/** Kopf mit breitem Lachen und zu kleiner Mütze; an der Party mit Sonnenbrille */
export function yetiKopf({ brille = false } = {}) {
  const g = new Geo(), r = rng(1312), H = { f: W, art: ART.STOFF };
  teil(g, 'kopf', () => {
    mit(g, 'rumpf', () => {
      fell(g, [ring(-0.09, 0.16, 0.15, 12), ring(0.0, 0.21, 0.19, 12), ring(0.14, 0.222, 0.2, 12), ring(0.27, 0.188, 0.175, 12), ring(0.35, 0.1, 0.1, 12)], r, { boden: true, deckel: true });
      const seite = (z) => z < 0.45; zotteln(g, r, [0.29, 0.182, 0.17], 12, 0.15, { nur: (z) => z < 0.5 }); zotteln(g, r, [0.17, 0.222, 0.202], 12, 0.17, { ph: 0.5, nur: seite }); zotteln(g, r, [0.04, 0.216, 0.196], 12, 0.17, { nur: seite });
      zotteln(g, r, [0.005, 0.15, 0.15, 0, 0.075], 12, 0.14, { ph: 0.5, aus: 0.02, nur: (z) => z > 0.3 }); // Bart
      for (const s of [-1, 1]) { g.push(Geo.T(s * 0.066, 0.252, 0.2), Geo.RZ(s * -0.22)); g.box(0, 0, 0, 0.086, 0.03, 0.04, { f: grau(0.92), art: ART.STOFF, ohne: 'h' }); g.pop(); } // Augenbrauen
    });
    mit(g, 'haut', () => {
      g.loft([ring(-0.005, 0.09, 0.085, 12, 0, 0.112), ring(0.055, 0.142, 0.118, 12, 0, 0.103), ring(0.15, 0.152, 0.122, 12, 0, 0.1), ring(0.235, 0.124, 0.104, 12, 0, 0.092), ring(0.265, 0.07, 0.07, 12, 0, 0.09)], { ...H, boden: true, deckel: true });
      g.loft([ring(0.115, 0.034, 0.022, 7, 0, 0.226), ring(0.14, 0.03, 0.02, 7, 0, 0.224), ring(0.158, 0.014, 0.012, 7, 0, 0.22)], { ...H, f: grau(0.72), boden: true, deckel: true }); // Nase
      for (const s of [-1, 1]) g.loft([ring(0.09, 0.02, 0.03, 6, s * 0.222, 0.02), ring(0.13, 0.036, 0.045, 6, s * 0.226, 0.02), ring(0.18, 0.022, 0.03, 6, s * 0.22, 0.02)], { ...H, boden: true, deckel: true }); // Ohren
    });
    if (brille) { const s = { f: ziel('#2b2a30'), art: ART.METALL }; for (const q of [-1, 1]) { g.box(q * 0.07, 0.19, 0.226, 0.115, 0.075, 0.03, s); g.box(q * 0.176, 0.205, 0.13, 0.016, 0.02, 0.2, s); g.push(Geo.T(q * 0.055, 0.2, 0.2425), Geo.RZ(0.7)); g.box(0, 0, 0, 0.05, 0.01, 0.002, { f: [0.75, 0.8, 0.9], ohne: 'h' }); g.pop(); } g.box(0, 0.212, 0.23, 0.05, 0.018, 0.022, s); }
    else for (const s of [-1, 1]) { g.box(s * 0.062, 0.19, 0.209, 0.066, 0.078, 0.02, { f: WEISS, ohne: 'h' }); g.box(s * 0.056, 0.186, 0.219, 0.032, 0.044, 0.008, { f: DUNKEL, ohne: 'h' }); g.box(s * 0.056 + 0.007, 0.198, 0.2235, 0.01, 0.012, 0.002, { f: WEISS, ohne: 'h' }); }
    // offenes Lachen mit zwei Zähnen
    g.quad([-0.04, 0.022, 0.216], [0.04, 0.022, 0.216], [0.078, 0.088, 0.222], [-0.078, 0.088, 0.222], { f: DUNKEL }); g.quad([-0.025, 0.026, 0.2185], [0.025, 0.026, 0.2185], [0.034, 0.045, 0.221], [-0.034, 0.045, 0.221], { f: ziel('#e0656a') });
    for (const s of [-1, 1]) g.quad([s * 0.034 - 0.011, 0.062, 0.2245], [s * 0.034 + 0.011, 0.062, 0.2245], [s * 0.034 + 0.013, 0.087, 0.2255], [s * 0.034 - 0.013, 0.087, 0.2255], { f: WEISS });
    g.push(Geo.T(0.03, 0.335, -0.015), Geo.RZ(-0.16)); // Mütze sitzt schief
    mit(g, 'muetze', () => { g.loft([ring(-0.03, 0.15, 0.142, 12), ring(-0.026, 0.162, 0.154, 12), ring(0.032, 0.16, 0.152, 12), ring(0.038, 0.146, 0.138, 12)], { ...H, f: grau(0.88) }); g.loft([ring(0.034, 0.148, 0.14, 12), ring(0.1, 0.118, 0.112, 12), ring(0.145, 0.06, 0.058, 12)], { ...H, deckel: true }); });
    mit(g, 'detail', () => g.loft([ring(0.13, 0.035, 0.035, 8), ring(0.155, 0.066, 0.066, 8), ring(0.2, 0.066, 0.066, 8), ring(0.232, 0.03, 0.03, 8)], { ...H, boden: true, deckel: true })); g.pop();
  });
  return g;
}
