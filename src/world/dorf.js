// Häuser von Malbun: frei gestaltete Chalets nach der Talszene, ohne echte Namen oder Schilder.
import { Geo, ART, vari } from './geo.js';
import { C } from './palette.js';
import { ziel } from './farben.js';
import { satteldach, schneeKante, wand, tuer, warm } from './buildings.js';
import { rng } from './util.js';

const HOLZ = ART.HOLZ;
/** Sprossenfenster mit Läden, sparsamer als am Restaurant */
function fensterE(g, x, y, w, h, r, { laden = C.laden, rahmen = C.putz, kreuz = true } = {}) {
  g.push(Geo.T(x, y, 0.03)); const R = 0.08, ort = g.m[12] + g.m[13] * 3 + g.m[14] * 7, o = { f: rahmen, art: HOLZ, ohne: 'h' };
  g.quad([-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], { f: C.glas, art: ART.GLAS, z: warm(ort) > 0.935 ? warm(ort + 1) : 0.5 }); // in den meisten Stuben brennt Licht
  g.box(0, h / 2 + R / 2, 0.03, w + 2 * R, R, 0.12, o); g.box(0, -h / 2 - R / 2, 0.06, w + 2 * R + 0.1, R, 0.2, o); for (const s of [-1, 1]) g.box(s * (w / 2 + R / 2), 0, 0.03, R, h, 0.12, { ...o, ohne: 'huo' });
  if (kreuz) { g.box(0, 0, 0.02, 0.05, h, 0.03, { ...o, ohne: 'huo' }); g.box(0, h * 0.12, 0.02, w, 0.045, 0.03, { ...o, ohne: 'hlr' }); }
  if (laden) for (const s of [-1, 1]) g.box(s * (w / 2 + R + w * 0.27), 0, 0.04, w * 0.5, h + 2 * R, 0.06, { f: vari(laden, r, 0.14), art: HOLZ, ohne: 'h' });
  g.pop();
}
/** Balkon vor der Wand mit Stäben, Blumenkisten-Brett und Schneekante */
function balkon(g, x0, x1, y, tief, r, farbe = C.holzDunkel) {
  const o = () => ({ f: vari(farbe, r, 0.14), art: HOLZ }), L = x1 - x0, m = (x0 + x1) / 2;
  g.box(m, y - 0.08, tief / 2, L, 0.16, tief, { ...o(), seg: 4 }); g.box(m, y + 0.98, tief - 0.05, L + 0.1, 0.1, 0.14, { ...o(), seg: 4 }); g.box(m, y + 0.1, tief - 0.05, L, 0.1, 0.08, o());
  const n = Math.round(L / 0.27); for (let i = 0; i < n; i++) g.box(x0 + (L * (i + 0.5)) / n, y + 0.54, tief - 0.05, 0.17, 0.84, 0.04, { ...o(), ohne: 'uolr' });
  for (const x of [x0, x1]) { g.box(x, y + 0.98, tief / 2, 0.12, 0.1, tief, o()); for (let k = 0; k < 4; k++) g.box(x, y + 0.5, (tief * (k + 0.5)) / 4, 0.04, 0.9, 0.17, { ...o(), ohne: 'uovh' }); g.box(x, y + 0.45, tief - 0.05, 0.14, 1.1, 0.14, { ...o(), ohne: 'u' }); }
  for (let i = 0; i <= Math.round(L / 3.4); i++) { const x = x0 + 0.3 + ((L - 0.6) * i) / Math.round(L / 3.4); g.balken([x, y - 0.75, 0.02], [x, y - 0.16, tief - 0.3], 0.14, 0.14, o()); }
  schneeKante(g, [[x0, y + 1.03, tief - 0.05], [x1, y + 1.03, tief - 0.05]], 0.11, 0.12, 5, 1.6, 4);
}
/**
 * Haus mit Giebel nach +z. Ursprung: Mitte der Vorderwand am Boden.
 * w Breite, t Tiefe, traufe/first Höhen, putz: verputzt bis zu dieser Höhe, darüber Holz
 */
export function createHaus(g, { w = 9, t = 9, traufe = 5, first = 7.6, putz = 0, holz = C.holz, reihen = [], seite = [], balkone = [], tuerX, laden, kamin, ueV = 1.1, ueS = 0.9, seed = 1, fein = true, dicke = 0.5, breit = 0.34 }) {
  const r = rng(seed), X = w / 2, m = (first - traufe) / X;
  const mauer = (a, b, y0, y1, giebel) => { const L = wand(g, a, b); g.quad([0, y0, 0], [L, y0, 0], [L, y1, 0], [0, y1, 0], { f: C.putz, art: ART.MAUER, nu: Math.max(1, Math.round(L / 3)), nv: Math.max(1, Math.round((y1 - y0) / 2.5)) }); if (giebel) g.tri([0, y1, 0], [L, y1, 0], [L / 2, first, 0], { f: C.putz, art: ART.MAUER }); g.pop(); };
  const latten = (a, b, y0, giebel) => { const L = wand(g, a, b), n = Math.max(2, Math.round(L / (fein ? breit : 1.1))); for (let i = 0; i < n; i++) { const xa = (L * i) / n, xb = (L * (i + 1)) / n, ob = (x) => (giebel ? Math.max(traufe, first - Math.abs(x - X) * m) : traufe), z = r() * 0.03, o = { f: vari(holz, r, 0.24), art: HOLZ, uv: [[y0, xa], [y0, xb], [ob(xb), xb]] }; g.tri([xa, y0, z], [xb, y0, z], [xb, ob(xb), z], o); g.tri([xa, y0, z], [xb, ob(xb), z], [xa, ob(xa), z], { ...o, uv: [[y0, xa], [ob(xb), xb], [ob(xa), xa]] }); } g.pop(); };
  const E = [[[-X, 0], [X, 0], true], [[X, 0], [X, -t], false], [[X, -t], [-X, -t], true], [[-X, -t], [-X, 0], false]];
  E.forEach(([a, b, gb]) => { if (putz > 0) mauer(a, b, -1.5, Math.min(putz, traufe), putz >= first && gb); if (putz < traufe) latten(a, b, Math.max(putz, -0.1), gb); else if (putz < first && gb) { const L = wand(g, a, b), n = Math.round(L / breit); for (let i = 0; i < n; i++) { const xa = (L * i) / n, xb = (L * (i + 1)) / n, ob = (x) => first - Math.abs(x - X) * m, o = { f: vari(holz, r, 0.24), art: HOLZ }; if (Math.max(ob(xa), ob(xb)) <= traufe + 0.02) continue; g.tri([xa, traufe, 0.04], [xb, traufe, 0.04], [xb, ob(xb), 0.04], o); g.tri([xa, traufe, 0.04], [xb, ob(xb), 0.04], [xa, ob(xa), 0.04], o); } g.pop(); } });
  if (putz > 0 && putz < traufe) for (const [a, b] of E) { const L = wand(g, a, b); g.box(L / 2, putz, 0.04, L + 0.1, 0.2, 0.12, { f: C.holzDunkel, art: HOLZ, seg: 5, ohne: 'h' }); g.pop(); }
  for (const R of reihen) for (const x of R.xs) fensterE(g, x, R.y, R.w || 0.95, R.h || 1.2, r, { laden: R.laden === false ? null : laden || C.laden, rahmen: R.y > putz ? C.rahmen : C.putz, kreuz: fein });
  for (const s of [-1, 1]) { const L = s > 0 ? wand(g, [X, 0], [X, -t]) : wand(g, [-X, -t], [-X, 0]); for (const R of seite) for (const q of R.xs) fensterE(g, s > 0 ? q : L - q, R.y, R.w || 0.95, R.h || 1.2, r, { laden: laden || C.laden, rahmen: R.y > putz ? C.rahmen : C.putz, kreuz: fein }); g.pop(); }
  if (tuerX !== undefined) tuer(g, tuerX, 1.2, 2.2, { r, fenster: true });
  for (const b of balkone) balkon(g, b.x0, b.x1, b.y, b.tief || 1.2, r, b.f || C.holzDunkel);
  satteldach(g, { hw: X, traufe, first, z0: -t, z1: 0, ueS, ueV, ueH: ueV * 0.7, r, dicke, seed, pfetten: fein, schlicht: !fein });
  if (kamin) { const [kx, kz] = kamin, y = first - Math.abs(kx) * m; g.box(kx, y + 0.75, kz, 0.75, 1.7, 0.75, { f: C.beton, art: ART.MAUER }); g.box(kx, y + 1.68, kz, 0.95, 0.12, 0.95, { f: C.metallDunkel }); g.box(kx, y + 1.8, kz, 0.8, 0.14, 0.8, { f: C.schnee, art: ART.SCHNEE }); }
}

/** Dorf rund um die Talstation. stelle(x, z, dreh, bau) setzt ein Haus auf den Boden */
export function createDorf(g, stelle) {
  const dunkel = ziel('#8a5436'), hell = ziel('#c98a57');
  // Grosses Hotel: heller Sockel, dunkler Giebel, drei Balkonreihen
  stelle(-227, -24, 0.42, () => {
    createHaus(g, { w: 17, t: 15, traufe: 8.1, first: 12.6, putz: 8.1, holz: C.holzTief, seed: 11, dicke: 0.62, ueV: 1.7, ueS: 1.4, kamin: [3.5, -7],
      reihen: [{ y: 1.5, xs: [-6.4, -3.6, 3.6, 6.4], w: 1.15 }, { y: 4.4, xs: [-6.7, -4.0, -1.3, 1.4, 4.1, 6.8] }, { y: 7.15, xs: [-6.7, -4.0, -1.3, 1.4, 4.1, 6.8] }, { y: 9.85, xs: [-2.3, 0, 2.3] }],
      seite: [{ y: 1.6, xs: [3, 6.5, 10, 13] }, { y: 4.4, xs: [3, 6.5, 10, 13] }, { y: 7.0, xs: [3, 6.5, 10, 13] }], tuerX: 0,
      balkone: [{ x0: -8.3, x1: -2.6, y: 3.15 }, { x0: 0.4, x1: 8.3, y: 3.15 }, { x0: -8.3, x1: 8.3, y: 5.9 }, { x0: -5.4, x1: 5.4, y: 8.65, tief: 1.35 }] });
    g.push(Geo.T(8.4, 0, -4.5), Geo.RY(Math.PI / 2)); createHaus(g, { w: 8, t: 6.5, traufe: 6.6, first: 9.2, putz: 5.4, holz: dunkel, seed: 14, reihen: [{ y: 1.5, xs: [-2, 2] }, { y: 4.3, xs: [-2.2, 0, 2.2] }, { y: 6.9, xs: [0] }], balkone: [{ x0: -3.6, x1: 3.6, y: 5.6 }], ueV: 1.3 }); g.pop();
  });
  // Weisses Haus vorne links
  stelle(-231, 3, 0.5, () => {
    createHaus(g, { w: 12, t: 10, traufe: 3.5, first: 6.4, putz: 7, holz: dunkel, seed: 21, dicke: 0.62, ueV: 1.5, ueS: 1.3, kamin: [2.4, -5], tuerX: 4.2, reihen: [{ y: 1.7, xs: [-3.9, -0.9], w: 1.35 }, { y: 4.4, xs: [-1.4, 1.4], h: 1.0 }], seite: [{ y: 1.7, xs: [2.4, 5, 7.6], w: 1.2 }], laden: dunkel });
    g.push(Geo.T(6.1, 0, -3.2), Geo.RY(Math.PI / 2)); createHaus(g, { w: 5.4, t: 5, traufe: 2.7, first: 4.3, putz: 5, seed: 23, reihen: [{ y: 1.5, xs: [-1.1, 1.1] }], ueV: 1.0, ueS: 0.8, laden: dunkel }); g.pop();
  });
  // Zwei schlanke Holzhäuser hinter der Station
  stelle(-195, -31, 0.15, () => createHaus(g, { w: 9.2, t: 9, traufe: 6.4, first: 8.8, putz: 0.9, holz: hell, seed: 31, reihen: [{ y: 2.2, xs: [-2.6, 2.2] }, { y: 5.0, xs: [-2.6, 0.2, 2.9] }], seite: [{ y: 2.2, xs: [2.5, 6.2] }, { y: 5, xs: [2.5, 6.2] }], breit: 0.42 }));
  stelle(-181.5, -28, -0.12, () => createHaus(g, { w: 8.4, t: 8.4, traufe: 5.6, first: 7.8, putz: 0.9, holz: hell, seed: 34, reihen: [{ y: 2.1, xs: [-2.3, 2.3] }, { y: 4.6, xs: [-1.6, 1.6] }], seite: [{ y: 2.2, xs: [2.5, 6] }, { y: 4.6, xs: [2.5, 6] }], breit: 0.42 }));
  // Dorf dahinter, schlichter
  const fern = [[-210, -62, 0.4, 11, 5.6, 1], [-190, -58, -0.2, 12, 6.8, 2], [-171, -54, 0.2, 9, 5.2, 3], [-231, -62, 0.3, 10, 5.4, 4], [-250, -40, 0.7, 10, 5.0, 5], [-199, -84, 0.1, 11, 5.6, 6], [-222, -94, 0.5, 10, 5.2, 7], [-176, -82, -0.3, 9, 4.8, 8], [-258, -8, 0.9, 9, 4.4, 9], [-159, -76, 0.1, 9, 4.8, 10], [-242, -98, 0.4, 9, 4.6, 11], [-196, -112, 0.2, 10, 5, 12]];
  for (const [x, z, d, w, h, k] of fern) stelle(x, z, d, () => createHaus(g, { w, t: w * 0.95, traufe: h, first: h + w * 0.26, putz: k % 3 ? 2.4 : 0.6, holz: k % 2 ? dunkel : C.holz, seed: 40 + k, fein: false, reihen: [{ y: 1.5, xs: [-w * 0.27, w * 0.27], laden: k % 2 === 0 }, { y: h - 0.7, xs: [-w * 0.27, 0, w * 0.27], laden: false }], seite: k < 5 ? [{ y: h - 0.9, xs: [2.5, 6.5] }] : [], balkone: k < 7 ? [{ x0: -w * 0.42, x1: w * 0.42, y: h - 2.1, tief: 1.0 }] : [] }));
}
