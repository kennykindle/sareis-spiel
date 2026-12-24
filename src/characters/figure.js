// Baukasten-Figur nach dem Figurenblatt: erwachsene Proportionen (ca. 5,3 Köpfe), 1.78 m gross, Blickrichtung +z.
// Jeder Teil liegt um sein eigenes Gelenk. Die Farben kommen pro Person aus Farbfeldern (FELD),
// darum teilen sich alle Gäste dieselbe Geometrie.
import { Geo, ART, vari } from '../world/geo.js';
import { ziel } from '../world/farben.js';
import { rng } from '../world/util.js';

/** Farbfelder pro Person */
export const FELD = { rumpf: 1, oberarm: 2, unterarm: 3, oberbein: 4, unterbein: 5, muetze: 6, haut: 7, haar: 8, schuh: 9, detail: 10, streifen: 11 };
export const ANZAHL_FELDER = 11;
/** Gelenkpunkte in Metern (stehend) */
export const GELENKE = {
  becken: [0, 0.84, 0], rumpf: [0, 0.84, 0], kopf: [0, 1.41, 0],
  armL: [0.215, 1.335, 0], armR: [-0.215, 1.335, 0], unterarmL: [0.275, 1.075, 0], unterarmR: [-0.275, 1.075, 0],
  beinL: [0.098, 0.84, 0], beinR: [-0.098, 0.84, 0], unterbeinL: [0.108, 0.47, 0], unterbeinR: [-0.108, 0.47, 0],
};
export const ELTERN = { rumpf: 'becken', kopf: 'rumpf', armL: 'rumpf', armR: 'rumpf', unterarmL: 'armL', unterarmR: 'armR', beinL: 'becken', beinR: 'becken', unterbeinL: 'beinL', unterbeinR: 'beinR' };
export const TEILE = ['becken', 'rumpf', 'kopf', 'armL', 'armR', 'unterarmL', 'unterarmR', 'beinL', 'beinR', 'unterbeinL', 'unterbeinR'];

const W = [0.97, 0.97, 0.97], dunkler = (k) => W.map((v) => v * k);
const F = { schwarz: ziel('#2b2a30'), grau: [0.62, 0.62, 0.64], sohle: [0.86, 0.86, 0.86], glas: ziel('#5b9fc4'), auge: [0.016, 0.012, 0.012] };
let fein = true;
// Ring als abgerundetes Vieleck: w halbe Breite, d halbe Tiefe
const ring = (y, w, d, n = 10, x = 0, z = 0, eck = 0.62) => { if (!fein) n = Math.max(5, Math.round(n * 0.56)); return Array.from({ length: n }, (_, i) => { const a = -((i + 0.5) / n) * 6.28318, c = Math.cos(a), s = Math.sin(a), p = (v) => Math.sign(v) * Math.pow(Math.abs(v), eck); return [x + p(c) * w, y, z + p(s) * d]; }); };
const mit = (g, feld, f) => { const alt = g.reg; g.reg = FELD[feld] || 0; f(); g.reg = alt; };

/** Kopf mit Kopfbedeckung. art: muetze | helm | kurz | lang ; brille: ski | sonne ; hoerer */
export function kopfGeo(g, { art = 'muetze', brille, hoerer = false, langesHaar = false }, r) {
  const o = { f: W, art: ART.STOFF };
  mit(g, 'haut', () => {
    g.loft([ring(-0.06, 0.058, 0.056), ring(0.05, 0.06, 0.058)], { ...o, f: dunkler(0.86) });
    g.loft([ring(0.02, 0.07, 0.07, 12, 0, 0.012), ring(0.055, 0.108, 0.103, 12, 0, 0.008), ring(0.13, 0.124, 0.118, 12), ring(0.22, 0.126, 0.12, 12), ...(fein || art === 'x' ? [ring(0.29, 0.108, 0.106, 12), ring(0.325, 0.06, 0.06, 12)] : [ring(0.3, 0.09, 0.09, 12)])], { ...o, boden: true, deckel: true });
    if (fein) for (const s of [-1, 1]) g.loft([ring(-0.032, 0.016, 0.024, 6, 0, 0), ring(0, 0.026, 0.034, 6), ring(0.034, 0.016, 0.024, 6)].map((q) => q.map((p) => [p[0] + s * 0.132, p[1] + 0.155, p[2] - 0.005])), { ...o, f: dunkler(0.94), boden: true, deckel: true });
    if (fein) g.loft([ring(0.13, 0.016, 0.014, 6, 0, 0.122), ring(0.155, 0.012, 0.01, 6, 0, 0.12)], { ...o, boden: true, deckel: true }); // Nase
    else g.box(0, 0.145, 0.122, 0.026, 0.03, 0.02, { ...o, ohne: 'huo' });
  });
  if (brille === 'sonne') { const s = { f: F.schwarz, art: ART.METALL, ohne: fein ? '' : 'huo' }; for (const q of [-1, 1]) { g.box(q * 0.048, 0.178, 0.124, 0.082, 0.05, 0.022, s); if (fein) g.box(q * 0.126, 0.186, 0.05, 0.012, 0.016, 0.16, s); } g.box(0, 0.19, 0.126, 0.03, 0.016, 0.018, s); }
  else for (const s of [-1, 1]) { g.box(s * 0.048, 0.176, 0.1175, 0.022, 0.034, 0.012, { f: F.auge, ohne: fein ? 'h' : 'huolr' }); if (fein) mit(g, 'haar', () => g.box(s * 0.05, 0.213, 0.119, 0.044, 0.011, 0.012, { f: W, ohne: 'h' })); }
  if (langesHaar) mit(g, 'haar', () => { // fällt hinten über die Schultern, vorne zwei Strähnen
    g.loft([ring(-0.20, 0.105, 0.045, 10, 0, -0.135), ring(-0.09, 0.142, 0.062, 10, 0, -0.118), ring(0.05, 0.152, 0.078, 10, 0, -0.078), ring(0.17, 0.146, 0.098, 10, 0, -0.05), ring(0.255, 0.138, 0.118, 10, 0, -0.022)], { ...o, boden: true, seite: () => ({ f: vari(dunkler(0.93), r, 0.09) }) });
    for (const s of [-1, 1]) g.loft([ring(-0.13, 0.016, 0.018, 6, s * 0.122, 0.036), ring(-0.02, 0.03, 0.036, 6, s * 0.13, 0.034), ring(0.12, 0.026, 0.044, 6, s * 0.127, 0.04), ring(0.24, 0.018, 0.04, 6, s * 0.118, 0.045)], { ...o, boden: true });
  });
  if (art === 'muetze') {
    mit(g, 'haar', () => g.loft([ring(0.205, 0.112, 0.112, 12, 0, -0.012), ring(0.25, 0.128, 0.124, 12, 0, -0.005)], o));
    mit(g, 'muetze', () => {
      g.loft(fein ? [ring(0.222, 0.139, 0.135, 12), ring(0.226, 0.146, 0.141, 12), ring(0.282, 0.146, 0.141, 12), ring(0.288, 0.138, 0.133, 12)] : [ring(0.222, 0.15, 0.145, 12), ring(0.286, 0.15, 0.145, 12)], { ...o, f: dunkler(0.93) });
      g.loft(fein ? [ring(0.286, 0.137, 0.132, 12), ring(0.345, 0.122, 0.118, 12), ring(0.392, 0.075, 0.073, 12), ring(0.408, 0.03, 0.03, 12)] : [ring(0.284, 0.146, 0.141, 12), ring(0.35, 0.122, 0.118, 12), ring(0.405, 0.055, 0.055, 12)], { ...o, deckel: true });
      g.loft(fein ? [ring(0.398, 0.024, 0.024, 8), ring(0.418, 0.045, 0.045, 8), ring(0.447, 0.045, 0.045, 8), ring(0.468, 0.02, 0.02, 8)] : [ring(0.395, 0.045, 0.045, 7), ring(0.46, 0.04, 0.04, 7)], { ...o, deckel: true, boden: fein });
    });
  } else if (art === 'helm') mit(g, 'muetze', () => g.loft([ring(0.12, 0.148, 0.118, 12, 0, -0.045), ring(0.215, 0.158, 0.15, 12, 0, -0.012), ring(0.3, 0.15, 0.146, 12), ring(0.365, 0.105, 0.105, 12), ring(0.392, 0.045, 0.045, 12)], { f: W, art: ART.METALL, deckel: true }));
  else mit(g, 'haar', () => {
    g.loft([ring(0.19, 0.134, 0.122, 10, 0, -0.022), ring(0.265, 0.142, 0.134, 10, 0, -0.006), ring(0.325, 0.126, 0.122, 10, 0.006, 0.006), ring(0.356, 0.07, 0.066, 10, 0.012, 0.004)], { ...o, deckel: true });
    if (art === 'lang') g.loft([ring(-0.03, 0.15, 0.07, 10, 0, -0.07), ring(0.05, 0.158, 0.082, 10, 0, -0.062), ring(0.2, 0.146, 0.1, 10, 0, -0.045), ring(0.27, 0.14, 0.12, 10, 0, -0.02)], { ...o, boden: true });
  });
  if (brille === 'ski') { // auf der Stirn
    const y = 0.292, b = { f: F.schwarz, art: ART.STOFF }, m = fein ? 5 : 3;
    g.loft([ring(y - 0.022, 0.156, 0.151, 12), ring(y + 0.022, 0.154, 0.149, 12)], b);
    const bogen = (q, yy, z) => Array.from({ length: m + 1 }, (_, i) => { const t = i / m - 0.5; return [t * 0.245 * q, yy, z - Math.abs(t) ** 2 * 0.2]; });
    const band = (y0, y1, q, z, oo) => { const a = bogen(q, y0, z), c = bogen(q, y1, z - 0.006); for (let i = 0; i < m; i++) { g.tri(a[i], a[i + 1], c[i + 1], oo); g.tri(a[i], c[i + 1], c[i], oo); } };
    const kante = (yy, q, z, unten) => { const a = bogen(q, yy, z), c = bogen(q, yy, z - 0.045); for (let i = 0; i < m; i++) unten ? (g.tri(c[i], c[i + 1], a[i + 1], b), g.tri(c[i], a[i + 1], a[i], b)) : (g.tri(a[i], a[i + 1], c[i + 1], b), g.tri(a[i], c[i + 1], c[i], b)); };
    band(y - 0.05, y + 0.052, 1, 0.187, b); if (fein) { kante(y - 0.05, 1, 0.187, true); kante(y + 0.052, 1, 0.181, false); }
    band(y - 0.036, y + 0.039, 0.87, 0.1935, { f: F.glas, art: ART.GLAS });
  }
  if (hoerer) { // Kopfhörer
    const k = { f: ziel('#6d6c74'), art: ART.METALL }, s = { f: F.schwarz, art: ART.STOFF }, p = Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 0.165, 0.19 + Math.sin(a) * 0.2, -0.01]; });
    g.rohr(p, 0.016, 6, s); for (const q of [-1, 1]) { g.push(Geo.T(q * 0.15, 0.17, -0.005), Geo.RZ(-q * Math.PI / 2)); g.zyl(0, -0.012, 0, 0.062, 0.062, 0.034, 10, { ...s, boden: true }); g.zyl(0, 0.02, 0, 0.05, 0.04, 0.022, 10, k); g.pop(); }
  }
}
function rumpfFrau(g, r) {
  const j = { art: ART.STOFF, f: W, seite: () => ({ f: vari(dunkler(0.93), r, 0.07) }) };
  mit(g, 'rumpf', () => {
    g.loft([ring(-0.035, 0.172, 0.122, 12), ring(0.05, 0.166, 0.118, 12), ring(0.19, 0.134, 0.1, 12), ring(0.35, 0.163, 0.128, 12, 0, 0.008), ring(0.455, 0.17, 0.112, 12), ring(0.535, 0.138, 0.092, 12), ring(0.572, 0.08, 0.07, 12)], { ...j, boden: true });
    g.loft([ring(0.545, 0.1, 0.09, 10, 0, -0.008), ring(0.6, 0.103, 0.095, 10, 0, -0.01), ring(0.632, 0.097, 0.092, 10, 0, -0.008)], j);
    g.loft([ring(0.632, 0.097, 0.092, 10, 0, -0.008), ring(0.58, 0.078, 0.072, 10, 0, -0.004)], { ...j, seite: undefined, f: dunkler(0.45) });
  });
  mit(g, 'detail', () => { const rv = { f: W, oben: [1, 0, 0] }; g.balken([0, -0.02, 0.123], [0, 0.19, 0.103], 0.011, 0.016, rv); g.balken([0, 0.19, 0.103], [0, 0.35, 0.137], 0.011, 0.016, rv); g.balken([0, 0.35, 0.137], [0, 0.535, 0.098], 0.011, 0.016, rv); g.balken([0, 0.535, 0.096], [0, 0.615, 0.088], 0.012, 0.018, rv); });
  mit(g, 'streifen', () => { for (const s of [-1, 1]) g.box(s * 0.073, 0.395, 0.125, 0.112, 0.028, 0.014, { f: W, ohne: 'h' }); });
  mit(g, 'detail', () => g.loft([ring(0.172, 0.139, 0.105, 12), ring(0.206, 0.139, 0.105, 12)], { f: W, art: ART.STOFF })); // Gurt
}
function rumpf(g, r) {
  const j = { art: ART.STOFF, f: W, seite: () => ({ f: vari(dunkler(0.93), r, 0.07) }) };
  mit(g, 'rumpf', () => {
    g.loft(fein ? [ring(0.02, 0.172, 0.118, 12), ring(0.05, 0.178, 0.124, 12), ring(0.2, 0.165, 0.118, 12), ring(0.36, 0.188, 0.126, 12), ring(0.46, 0.196, 0.122, 12), ring(0.535, 0.162, 0.1, 12), ring(0.572, 0.088, 0.074, 12)]
      : [ring(0.02, 0.178, 0.124, 12), ring(0.2, 0.167, 0.12, 12), ring(0.42, 0.196, 0.126, 12), ring(0.545, 0.15, 0.096, 12)], { ...j, boden: true });
    g.loft(fein ? [ring(0.545, 0.112, 0.098, 10, 0, -0.012), ring(0.6, 0.116, 0.104, 10, 0, -0.014), ring(0.642, 0.108, 0.1, 10, 0, -0.012)] : [ring(0.52, 0.12, 0.104, 10, 0, -0.012), ring(0.642, 0.11, 0.1, 10, 0, -0.012)], j); // Kragen
    if (fein) g.loft([ring(0.642, 0.108, 0.1, 10, 0, -0.012), ring(0.58, 0.084, 0.076, 10, 0, -0.006)], { ...j, seite: undefined, f: dunkler(0.45) });
    g.loft(fein ? [ring(0.49, 0.11, 0.03, 8, 0, -0.118), ring(0.56, 0.135, 0.05, 8, 0, -0.12), ring(0.625, 0.112, 0.04, 8, 0, -0.112)] : [ring(0.48, 0.12, 0.04, 8, 0, -0.112), ring(0.62, 0.118, 0.05, 8, 0, -0.112)], { ...j, boden: true, deckel: true }); // Kapuze hinten
  });
  mit(g, 'detail', () => {
    const rv = { f: W, ohne: fein ? '' : 'huolr', oben: [1, 0, 0] };
    if (fein) { g.balken([0, 0.03, 0.125], [0, 0.36, 0.129], 0.011, 0.016, rv); g.balken([0, 0.36, 0.129], [0, 0.53, 0.106], 0.011, 0.016, rv); g.balken([0, 0.53, 0.104], [0, 0.625, 0.093], 0.012, 0.018, rv); for (const s of [-1, 1]) g.balken([s * 0.058, 0.09, 0.1255], [s * 0.098, 0.175, 0.121], 0.008, 0.011, rv); }
    else g.box(0, 0.28, 0.128, 0.018, 0.5, 0.012, { f: W, ohne: 'huolr' });
  });
  mit(g, 'streifen', () => { for (const s of [-1, 1]) g.box(s * 0.085, 0.392, 0.124, 0.128, 0.03, 0.012, { f: W, ohne: 'h' }); if (!fein) g.box(0, 0.392, -0.127, 0.25, 0.03, 0.01, { f: W, ohne: 'vuolr' }); });
}
function oberarm(g, r, s) {
  const o = { f: W, art: ART.STOFF, seite: () => ({ f: vari(dunkler(0.93), r, 0.07) }) };
  mit(g, 'oberarm', () => g.loft(fein ? [ring(-0.275, 0.054, 0.058, 8, s * 0.06), ring(-0.14, 0.064, 0.068, 8, s * 0.034), ring(-0.02, 0.07, 0.076, 8, s * 0.004), ring(0.035, 0.05, 0.058, 8, -s * 0.024)] : [ring(-0.275, 0.056, 0.06, 8, s * 0.06), ring(-0.02, 0.072, 0.078, 8, s * 0.004), ring(0.035, 0.05, 0.058, 8, -s * 0.024)], { ...o, boden: fein, deckel: true }));
  if (fein) mit(g, 'streifen', () => g.loft([ring(-0.115, 0.0675, 0.072, 8, s * 0.029), ring(-0.09, 0.0685, 0.073, 8, s * 0.023)], { f: W }));
}
function unterarm(g, r, s) {
  const o = { f: W, art: ART.STOFF, seite: () => ({ f: vari(dunkler(0.93), r, 0.07) }) };
  mit(g, 'unterarm', () => { g.loft(fein ? [ring(-0.225, 0.052, 0.056, 8, s * 0.022), ring(-0.1, 0.055, 0.058, 8, s * 0.012), ring(0.015, 0.053, 0.057, 8, 0)] : [ring(-0.225, 0.053, 0.057, 8, s * 0.022), ring(0.015, 0.055, 0.059, 8, 0)], { ...o, boden: true, deckel: fein });
    if (fein) g.loft([ring(-0.232, 0.055, 0.059, 8, s * 0.023), ring(-0.198, 0.055, 0.059, 8, s * 0.021)], { f: dunkler(0.55), boden: true }); });
  mit(g, 'haut', () => { g.loft(fein ? [ring(-0.335, 0.02, 0.026, 7, s * 0.016, 0.012), ring(-0.3, 0.034, 0.044, 7, s * 0.024, 0.006), ring(-0.25, 0.036, 0.044, 7, s * 0.026), ring(-0.215, 0.028, 0.032, 7, s * 0.024)] : [ring(-0.33, 0.026, 0.034, 7, s * 0.02, 0.008), ring(-0.215, 0.036, 0.042, 7, s * 0.024)], { f: W, art: ART.STOFF, boden: true });
    if (fein) g.loft([ring(-0.3, 0.012, 0.014, 5, -s * 0.004, 0.046), ring(-0.255, 0.015, 0.017, 5, s * 0.006, 0.04)], { f: W, art: ART.STOFF, boden: true, deckel: true }); }); // Daumen
}
const beckenT = (g) => mit(g, 'oberbein', () => g.loft([ring(-0.09, 0.14, 0.1, 10), ...(fein ? [ring(0.0, 0.16, 0.112, 10)] : []), ring(0.06, 0.165, 0.114, 10)], { f: W, art: ART.STOFF, boden: true }));
const oberbein = (g, r) => mit(g, 'oberbein', () => g.loft([ring(-0.385, 0.076, 0.084, 8, 0.008), ...(fein ? [ring(-0.2, 0.08, 0.09, 8, 0.004)] : []), ring(0.02, 0.084, 0.106, 8, -0.006)], { f: W, art: ART.STOFF, seite: () => ({ f: vari(dunkler(0.9), r, 0.1) }), boden: fein, deckel: fein }));
function unterbein(g, r, weit) {
  mit(g, 'unterbein', () => g.loft(weit ? [ring(-0.375, 0.098, 0.112, 8, 0, 0.004), ring(-0.26, 0.09, 0.1, 8), ring(-0.1, 0.08, 0.088, 8), ring(0.02, 0.076, 0.084, 8)] : [ring(-0.24, 0.088, 0.096, 8), ...(fein ? [ring(-0.12, 0.08, 0.088, 8)] : []), ring(0.02, 0.076, 0.084, 8)], { f: W, art: ART.STOFF, seite: () => ({ f: vari(dunkler(0.9), r, 0.1) }), boden: true }));
  const o = { f: W, art: ART.STOFF }, y = -0.47;
  mit(g, 'schuh', () => {
    g.loft(fein ? [ring(y + 0.075, 0.066, 0.075, 8, 0, 0), ring(y + 0.2, 0.074, 0.08, 8, 0, -0.004), ring(y + 0.285, 0.08, 0.086, 8, 0, -0.004)] : [ring(y + 0.075, 0.068, 0.077, 8), ring(y + 0.285, 0.082, 0.088, 8)], { ...o, deckel: true });
    g.loft(fein ? [ring(y + 0.035, 0.068, 0.142, 10, 0, 0.052), ring(y + 0.085, 0.066, 0.136, 10, 0, 0.05), ring(y + 0.135, 0.054, 0.088, 10, 0, 0.022)] : [ring(y + 0.03, 0.07, 0.146, 10, 0, 0.052), ring(y + 0.125, 0.056, 0.1, 10, 0, 0.026)], { ...o, deckel: true });
  });
  g.loft([ring(y, 0.066, 0.142, 10, 0, 0.052), ring(y + 0.036, 0.072, 0.15, 10, 0, 0.052)], { f: F.sohle, boden: fein, deckel: fein }); // Sohle
  for (const [yy, z, w] of [[y + 0.118, 0.115, 0.1], [y + 0.146, 0.088, 0.104], [y + 0.21, 0.077, 0.12]].slice(0, weit ? 1 : 3)) { g.push(Geo.T(0, yy, z), Geo.RX(-0.5)); g.box(0, 0, 0, w, 0.014, 0.02, { f: F.grau, ohne: fein ? 'u' : 'uhlr' }); g.pop(); }
}
const BAU = { rumpf, becken: beckenT, armL: (g, r) => oberarm(g, r, 1), armR: (g, r) => oberarm(g, r, -1), unterarmL: (g, r) => unterarm(g, r, 1), unterarmR: (g, r) => unterarm(g, r, -1), beinL: oberbein, beinR: oberbein, unterbeinL: unterbein, unterbeinR: unterbein };

/** Körper ohne Kopf als ein Netz; die Nummer des Körperteils steckt in den Eckpunkten */
export function koerper({ detail = true, weit = false, seed = 1, frau = false } = {}) {
  fein = detail; const g = new Geo();
  // Frau: schmalere Schultern, Taille und schlankere Arme und Beine, gleiche Gelenke
  const schlank = { rumpf: null, becken: Geo.S(0.95, 1, 0.95), armL: [Geo.T(-0.026, 0, 0), Geo.S(0.86, 1, 0.86)], armR: [Geo.T(0.026, 0, 0), Geo.S(0.86, 1, 0.86)], unterarmL: [Geo.T(-0.032, 0, 0), Geo.S(0.86, 1, 0.86)], unterarmR: [Geo.T(0.032, 0, 0), Geo.S(0.86, 1, 0.86)], beinL: Geo.S(0.95, 1, 0.94), beinR: Geo.S(0.95, 1, 0.94), unterbeinL: Geo.S(0.86, 1, 0.92), unterbeinR: Geo.S(0.86, 1, 0.92) };
  TEILE.forEach((t, i) => { if (t === 'kopf') return; g.teil = i; const m = frau && schlank[t]; if (m) g.push(...(Array.isArray(m[0]) ? m : [m])); (frau && t === 'rumpf' ? rumpfFrau : BAU[t])(g, rng(seed * 31 + i), weit); if (m) g.pop(); });
  return g;
}
export function kopf(art, detail = true, seed = 1) { fein = detail; const g = new Geo(); g.teil = TEILE.indexOf('kopf'); kopfGeo(g, art, rng(seed * 31 + 2)); return g; }

/** Kopfvarianten für die Gäste */
export const KOEPFE = [{ art: 'muetze', brille: 'ski' }, { art: 'muetze' }, { art: 'helm', brille: 'ski' }, { art: 'kurz' }, { art: 'kurz', brille: 'sonne' }, { art: 'lang' }];

/** Grobe Hülle für den Schattenwurf der Gäste: ein Sechstel der Flächen */
export function schattenkoerper() { // nur für den Schattenwurf: dreikantige Glieder, keine Deckel ausser am Kopf
  const g = new Geo(), ring = (n, a0) => (y, w, d, x = 0, z = 0) => Array.from({ length: n }, (_, i) => { const a = a0 - (i / n) * 6.28318; return [x + Math.cos(a) * w, y, z + Math.sin(a) * d]; }), V = ring(4, 0.785), D = ring(3, 0.5), T = (t, f) => { g.teil = TEILE.indexOf(t); f(); }, o = { f: [0.5, 0.5, 0.5] };
  T('rumpf', () => g.loft([V(-0.08, 0.21, 0.145), V(0.42, 0.25, 0.155), V(0.62, 0.13, 0.12)], o)); T('kopf', () => g.loft([V(0.0, 0.15, 0.15), V(0.24, 0.2, 0.2), V(0.44, 0.08, 0.08)], { ...o, deckel: true }));
  for (const s of [1, -1]) { const e = s > 0 ? 'L' : 'R'; T('arm' + e, () => g.loft([D(-0.29, 0.07, 0.075, s * 0.06), D(0.03, 0.075, 0.08)], o)); T('unterarm' + e, () => g.loft([D(-0.33, 0.05, 0.055, s * 0.022), D(0.02, 0.07, 0.075)], o)); T('bein' + e, () => g.loft([D(-0.42, 0.095, 0.1), D(0.02, 0.1, 0.12)], o)); T('unterbein' + e, () => g.loft([D(-0.47, 0.09, 0.15, 0, 0.03), D(0.02, 0.095, 0.1)], o)); }
  return g;
}

// --- Grobe Fassung für die Menge: rund ein Drittel der Flächen, gleiche Umrisse und Farbfelder --------------------
const R6 = (y, w, d, n = 6, x = 0, z = 0) => Array.from({ length: n }, (_, i) => { const a = -((i + 0.5) / n) * 6.28318; return [x + Math.cos(a) * w * 1.08, y, z + Math.sin(a) * d * 1.08]; });
export function koerperFern(seed = 5) {
  const g = new Geo(), r = rng(seed), o = { f: W, art: ART.STOFF }, k = { ...o, seite: () => ({ f: vari(dunkler(0.93), r, 0.09) }) }, T = (t, feld, f) => { g.teil = TEILE.indexOf(t); mit(g, feld, f); };
  T('rumpf', 'rumpf', () => g.loft([R6(0, 0.172, 0.122), R6(0.46, 0.194, 0.122), R6(0.63, 0.112, 0.098)], k));
  T('rumpf', 'detail', () => g.quad([-0.013, 0.03, 0.142], [0.013, 0.03, 0.142], [0.013, 0.5, 0.142], [-0.013, 0.5, 0.142], { f: W }));
  T('rumpf', 'streifen', () => { g.quad([-0.145, 0.375, 0.139], [0.145, 0.375, 0.139], [0.145, 0.412, 0.14], [-0.145, 0.412, 0.14], { f: W }); g.quad([0.14, 0.375, -0.139], [-0.14, 0.375, -0.139], [-0.14, 0.412, -0.14], [0.14, 0.412, -0.14], { f: W }); });
  T('becken', 'oberbein', () => g.loft([R6(-0.09, 0.142, 0.102), R6(0.05, 0.166, 0.114)], o));
  for (const s of [1, -1]) { const e = s > 0 ? 'L' : 'R';
    T('arm' + e, 'oberarm', () => g.loft([R6(-0.28, 0.06, 0.063, 4, s * 0.06), R6(0.045, 0.066, 0.07, 4, 0)], k));
    T('unterarm' + e, 'unterarm', () => g.loft([R6(-0.225, 0.057, 0.061, 4, s * 0.022), R6(0.02, 0.059, 0.063, 4)], k));
    T('unterarm' + e, 'haut', () => g.loft([R6(-0.34, 0.032, 0.041, 3, s * 0.02), R6(-0.215, 0.043, 0.05, 3, s * 0.024)], o));
    T('bein' + e, 'oberbein', () => g.loft([R6(-0.385, 0.081, 0.09, 4, 0.006), R6(0.02, 0.089, 0.111, 4, -0.006)], k));
    T('unterbein' + e, 'unterbein', () => g.loft([R6(-0.27, 0.091, 0.1, 4), R6(0.02, 0.081, 0.09, 4)], k));
    T('unterbein' + e, 'schuh', () => g.loft([R6(-0.47, 0.078, 0.156, 4, 0, 0.05), R6(-0.25, 0.074, 0.09, 4)], o)); }
  return g;
}
export function kopfFern({ art = 'muetze', brille }) {
  const g = new Geo(), o = { f: W, art: ART.STOFF }, m = art === 'muetze', helm = art === 'helm'; g.teil = TEILE.indexOf('kopf');
  mit(g, 'haut', () => g.loft([R6(0, 0.07, 0.068), R6(0.06, 0.112, 0.106), R6(0.25, 0.122, 0.116)], o));
  if (brille === 'sonne') g.quad([-0.095, 0.155, 0.128], [0.095, 0.155, 0.128], [0.095, 0.202, 0.128], [-0.095, 0.202, 0.128], { f: F.schwarz }); else for (const s of [-1, 1]) g.quad([s * 0.048 - 0.012, 0.158, 0.124], [s * 0.048 + 0.012, 0.158, 0.124], [s * 0.048 + 0.012, 0.194, 0.124], [s * 0.048 - 0.012, 0.194, 0.124], { f: F.auge });
  if (m || helm) mit(g, 'muetze', () => { g.loft(m ? [R6(0.218, 0.148, 0.143, 7), R6(0.29, 0.148, 0.143, 7), R6(0.41, 0.05, 0.05, 7)] : [R6(0.15, 0.15, 0.128, 7, 0, -0.03), R6(0.29, 0.154, 0.148, 7), R6(0.385, 0.06, 0.06, 7)], { ...o, art: helm ? ART.METALL : ART.STOFF, deckel: true }); if (m) g.loft([R6(0.4, 0.046, 0.046, 5), R6(0.468, 0.038, 0.038, 5)], { ...o, deckel: true }); });
  else mit(g, 'haar', () => { g.loft([R6(0.17, 0.136, 0.12, 7, 0, -0.024), R6(0.27, 0.142, 0.134, 7), R6(0.355, 0.075, 0.07, 7)], { ...o, deckel: true }); if (art === 'lang') g.loft([R6(-0.03, 0.148, 0.07, 6, 0, -0.068), R6(0.2, 0.146, 0.1, 6, 0, -0.045)], { ...o, boden: true }); });
  if (brille === 'ski') { const b = R6(0.268, 0.158, 0.153, 7), c = R6(0.302, 0.156, 0.151, 7); g.loft([b, c], { f: F.schwarz, art: ART.STOFF }); g.quad([-0.105, 0.255, 0.172], [0.105, 0.255, 0.172], [0.1, 0.335, 0.17], [-0.1, 0.335, 0.17], { f: F.glas, art: ART.GLAS }); }
  return g;
}
