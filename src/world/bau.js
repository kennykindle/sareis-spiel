// Baut die ganze Welt als Rohdaten. Läuft im Hintergrund-Worker, darum ohne Three.js und ohne DOM.
import { Geo, ART, vari } from './geo.js';
import { C } from './palette.js';
import { ziel } from './farben.js';
import { rng, noise, distPoly } from './util.js';
import { createTerrain, createWege, hoehe, FELSBAENDER, PISTE, HANGPISTE, TALWEG, DORFWEG, TAL, TAL_Y, TAL_X, BERG_X, BERG_Z } from './terrain.js';
import { createRestaurant } from './buildings.js';
import * as P from './props.js';
import * as L from './lift.js';
import { createDorf } from './dorf.js';
import { koerper, kopf, schattenkoerper, KOEPFE, koerperFern, kopfFern } from '../characters/figure.js';
import { yetiKoerper, yetiKopf } from '../characters/yeti-bau.js';
import { YETI_ORT, YETI_TANNEN } from './versteck.js';

const T = Geo.T, RY = Geo.RY;
const setz = (g, x, z, dy, f, dreh = 0) => { g.push(T(x, hoehe(x, z) + dy, z), RY(dreh)); f(); g.pop(); };
const netz = (name, f) => { const g = new Geo(); f(g); return { name, roh: g.roh() }; };
/** plaetze: [{x,y,z,s,dreh,hoch}] → kompakte Zahlen */
const inst = (name, f, plaetze) => { const o = netz(name, f), p = new Float32Array(plaetze.length * 6); plaetze.forEach((q, i) => p.set([q.x, q.y, q.z, q.s ?? 1, q.dreh ?? 0, q.hoch ?? 1], i * 6)); o.plaetze = p; return o; };
const linksRechts = (pts, d) => pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [p[0] - ((b[1] - a[1]) / l) * d, p[1] + ((b[0] - a[0]) / l) * d]; });

const GRAS = [[-27, -2.8, 0.7], [-22.5, -2.1, 0.9], [-17.5, -2.0, 0.6], [-13.5, -2.3, 0.85], [-9, -2.7, 0.7], [-5.8, -3.3, 0.6], [-20, -3.6, 0.6], [-11.4, -3.7, 0.7]];
const BAU = {
  gelaende() { const t = createTerrain(); return [{ name: 'boden-berg', roh: t.berg.roh() }, { name: 'boden-tal', roh: t.tal.roh() }, ...t.fern.map((g, i) => ({ name: 'fern-' + i, roh: g.roh() }))]; },

  tal() {
    return [
      netz('tal-station', (g) => { g.push(T(TAL_X, TAL_Y, 0)); L.createStation(g, { seed: 2, haus: [4.6, 6.9], hausDreh: 0, hausFarbe: ziel('#8b9298'), schneeSeed: 7 }); g.pop(); const r = rng(5); for (const z of [3.0, 4.15, 5.3, 6.45]) { g.push(T(-207.3, TAL_Y, z)); L.createDrehkreuz(g, r); g.pop(); }
        g.push(T(-205.4, TAL_Y, 8.75), RY(-0.35)); g.box(0, 1.15, 0, 1.9, 1.3, 0.1, { f: ziel('#e8e4de') }); g.box(0, 1.15, 0.06, 1.7, 1.1, 0.02, { f: ziel('#9fb6d0') }); for (const [x, y, w] of [[-0.4, 0.2, 0.7], [0.3, -0.1, 0.5], [-0.2, -0.25, 0.9]]) g.box(x, 1.15 + y, 0.08, w, 0.05, 0.02, { f: ziel('#f0f0f4') }); for (const x of [-0.85, 0.85]) g.box(x, 0.75, 0, 0.1, 1.7, 0.1, { f: C.metallDunkel, art: ART.METALL }); g.box(0, 1.86, 0, 2.0, 0.12, 0.2, { f: C.schnee, art: ART.SCHNEE }); g.pop(); }),
      netz('dorf', (g) => createDorf(g, (x, z, d, f) => { g.push(T(x, hoehe(x, z), z), RY(d)); f(); g.pop(); })),
      netz('tal-wege', (g) => createWege(g, 'tal')),
      netz('tal-deko', (g) => {
        const rechts = linksRechts(TALWEG, 4.7).filter((_, i) => i % 3 === 0 && i > 2 && i < 25), links = linksRechts(TALWEG, -4.7);
        P.createFence(g, [...rechts.slice(0, -1), [-207.8, 10.2], [-203.4, 9.4], [-198.5, 9.6]], { boden: hoehe, seed: 7 });
        P.createFence(g, links.filter((_, i) => i % 3 === 0 && i > 2 && i <= 13), { boden: hoehe, seed: 8 });
        P.createFence(g, [[-216.0, 9.6], [-213.3, 5.6], [-210.6, 1.9], [-207.8, 0.4]], { boden: hoehe, seed: 9 });
        P.createAbsperrband(g, [[-224.0, 16.8], [-221.6, 13.4], [-218.8, 11.2], [-216.0, 9.9]], { boden: hoehe });
        P.createAbsperrband(g, [[-229.2, 28.6], [-226.0, 30.7], [-222.8, 32.6], [-219.6, 34.6]].map(([x, z]) => [x + 0.4, z - 0.4]), { boden: hoehe });
        // Tannen vorne, wie in der Vorlage
        for (const [x, z, h, k] of [[-207, 21, 5.4, 1], [-203.4, 16.4, 4.6, 2], [-228.5, 14.5, 5.0, 3], [-233.5, 21, 5.8, 4], [-238.5, 13, 5.2, 5], [-211.5, -11, 4.8, 6]]) setz(g, x, z, 0, () => P.createFir(g, { h, seed: k, fein: 3 }));
        for (const [x, z, s, h, k] of [[-211, 27, 1.5, 1.2, 3], [-198, 19, 1.9, 1.5, 6], [-240, 27, 1.7, 1.3, 9]]) setz(g, x, z, 0, () => P.createRock(g, { s, h, seed: k }));
        // Schneehaufen am Weg
        const r = rng(77); for (let i = 0; i < 16; i++) { const s = r() < 0.5 ? 1 : -1, q = linksRechts(TALWEG, s * (3.9 + r() * 0.5))[6 + ((r() * 20) | 0)]; if (distPoly(q[0], q[1], DORFWEG).d < 4) continue; const k = 0.35 + r() * 0.55, ph = r() * 6; g.push(T(q[0], TAL_Y - 0.1, q[1])); const R = (a, y) => Array.from({ length: 7 }, (_, j) => { const w = ph - (j / 7) * 6.283, m = k * a * (0.75 + r() * 0.5); return [Math.cos(w) * m * 1.5, y * k, Math.sin(w) * m]; }); g.loft([R(1.4, 0), R(1.0, 0.7), R(0.4, 1.05)], { f: C.schnee, art: ART.SCHNEE, deckel: true, seite: () => ({ f: vari(C.schnee, r, 0.02) }) }); g.pop(); }
      }),
    ];
  },

  hang() {
    const r = rng(311), bahn = (x, z) => Math.min(distPoly(x, z, HANGPISTE).d - 4.2, distPoly(x, z, TALWEG).d - 5, distPoly(x, z, DORFWEG).d - 3.5, distPoly(x, z, PISTE).d - 4), achse = (x) => (x - TAL_X) / (BERG_X - TAL_X) * BERG_Z;
    // Bergwald am Lifthang in drei Abschnitten, damit nur Sichtbares gezeichnet wird
    const W = [[], [], [], []], weit = [];
    for (let i = 0; i < 6500 && W.flat().length + weit.length < 235; i++) {
      const x = -196 + r() * 140, z = -75 + r() * 160; if (Math.abs(z - achse(x)) < 12.5 || bahn(x, z) < 3 || (x < -170 && Math.abs(z + 4) < 34)) continue;
      if (noise(x * 0.028, z * 0.028, 95) + 0.6 * noise(x * 0.09, z * 0.09, 96) < 0.02 + 0.5 * Math.max(0, (x + 90) / 60)) continue;
      const q = Math.abs(z - achse(x)) > 31 ? weit : W[Math.min(3, Math.floor((x + 196) / 35))]; if (q.some((p) => Math.hypot(p.x - x, p.z - z) < 3.4)) continue; q.push({ x, y: hoehe(x, z), z, s: 0.75 + r() * 0.6, dreh: r() * 6.28, hoch: 0.9 + r() * 0.3 });
    }
    // Talseite des Lifts: lockere Gruppen, damit es während der Fahrt links und rechts etwas zu sehen gibt
    for (let i = 0, n = 0; i < 900 && n < 34; i++) { const x = -188 + r() * 128, z = achse(x) + 10.5 + r() * r() * 26; if (bahn(x, z) < 2.4 || x < -176 && z < 24 || noise(x * 0.06, z * 0.05, 97) < -0.05) continue; const q = W[Math.min(3, Math.floor((x + 196) / 35))]; if (q.some((p) => Math.hypot(p.x - x, p.z - z) < 3.1)) continue; n++; q.push({ x, y: hoehe(x, z), z, s: 0.6 + r() * 0.5, dreh: r() * 6.28, hoch: 0.95 + r() * 0.25 }); }
    // Baumgruppe um das Versteck des Yetis
    YETI_TANNEN.forEach(([dx, dz, s], i) => { const x = YETI_ORT[0] + dx, z = YETI_ORT[1] + dz; W[Math.min(3, Math.floor((x + 196) / 35))].push({ x, y: hoehe(x, z), z, s, dreh: i * 1.9, hoch: 1.05 }); });
    // einzelne Tannen im Dorf
    const D = []; for (const [x, z, s] of [[-212, -46, 0.9], [-186, -44, 1.1], [-203, -71, 1], [-240, -52, 1], [-222, -76, 0.9], [-247, -22, 0.8], [-245, -14, 0.65], [-176, -40, 1.2], [-172, -34, 1], [-166, -40, 1.1], [-182, -70, 1], [-236, -84, 1.1], [-252, 6, 0.8], [-262, -28, 1], [-254, 18, 0.9]]) D.push({ x, y: hoehe(x, z), z, s, dreh: r() * 6 });
    return [
      netz('stuetzen', (g) => L.STUETZEN.forEach((s, i) => { g.push(T(s.x, s.y, s.z)); L.createStuetze(g, s.h, i + 1); g.pop(); })),
      netz('seile', (g) => L.createSeile(g)),
      netz('hang-deko', (g) => { createWege(g, 'hang'); const q = rng(19); for (let i = 0, n = 0; i < 600 && n < 36; i++) { const x = -182 + q() * 126, z = n % 3 === 2 ? 7 + q() * 20 : -34 + q() * 74; if (Math.abs(z - achse(x)) < 6 || bahn(x, z) < 2.4) continue; n++; const s = 1.0 + q() * q() * 2.9; setz(g, x, z, 0, () => P.createRock(g, { s, h: s * (0.7 + q() * 0.25), seed: 100 + i }), q() * 6); } }),
      ...W.map((q, i) => inst('hang-wald-' + i, (g) => P.createFirMittel(g, { seed: 50 + i, n: 10 }), q)),
      inst('hang-wald-weit', (g) => P.createFirMittel(g, { seed: 57, etagen: 3, n: 8, h: 6.6 }), weit),
      inst('dorf-tannen', (g) => P.createFirMittel(g, { seed: 58 }), D),
    ];
  },

  berg() {
    const latschen = [], r = rng(41), Q = [[], [], [], []];
    for (let i = 0; i < 26; i++) { const t = (i * 0.618) % 1, x = -30 + 28.5 * t, z = -5.6 - ((i * 0.37) % 1) * 11 - (x > -6 ? 1.2 : 0); if (x < -29 && z > -7) continue; latschen.push([x, z, 2.8 + ((i * 0.71) % 1) * 1.6, 1.15 + ((i * 0.53) % 1) * 0.7]); }
    for (let i = 0; i < 2600 && Q.flat().length < 230; i++) { const x = -70 + r() * 190, z = -15 - r() * 95; if (noise(x * 0.045, z * 0.045, 60) + noise(x * 0.12, z * 0.12, 61) * 0.5 < 0.12 || (x > -4 && x < 42 && z > -22) || (x < -30 && z > -22)) continue; Q[x < -10 ? 0 : x < 30 ? 1 : x < 75 ? 2 : 3].push({ x, y: hoehe(x, z) - 0.15, z, s: 0.95 + r() * 0.85, dreh: r() * 6.28 }); }
    for (let i = 0; i < 300 && Q[1].length < 90; i++) { const x = -30 + r() * 50, z = 24 + r() * 30; if (distPoly(x, z, PISTE).d < 8 || FELSBAENDER.some((b) => distPoly(x, z, b.linie).d < 7) || noise(x * 0.09, z * 0.09, 63) < 0.15) continue; Q[1].push({ x, y: hoehe(x, z) - 0.15, z, s: 0.8 + r() * 0.6, dreh: r() * 6.28 }); }
    return [
      netz('restaurant', (g) => createRestaurant(g)),
      netz('mast', (g) => P.createFahnenmast(g, 37.05, -0.2, 3.55, 6.5)),
      netz('berg-station', (g) => { g.push(T(BERG_X, 0, BERG_Z)); L.createStation(g, { seed: 1, haus: [-1.0, -8.3] }); g.pop();
        // Schranken nach dem Umlenkrad der Sessel, Zäune schliessen seitlich an
        for (const z of [-2.0, 3.75]) { g.push(T(-33.0, 0, z)); g.box(0, 0.45, 0, 0.14, 0.95, 0.14, { f: C.metallDunkel, art: ART.METALL }); g.pop(); }
        P.createFence(g, [[-33.3, -6.6], [-33.0, -2.25], [-30.6, -2.3]], { boden: hoehe, seed: 15 }); P.createFence(g, [[-39.2, 4.4], [-35.6, 4.9], [-31.5, 5.2]], { boden: hoehe, seed: 13 }); P.createFence(g, [[-33.0, 3.95], [-33.1, 5.1], [-33.12, 5.3]], { boden: hoehe, seed: 14, abstand: 1.1 }); }),
      netz('berg-wege', (g) => createWege(g, 'berg')),
      ...[[-99, -19], [-19, -9], [-9, 99]].map(([a, c], k) => netz('latschen-' + k, (g) => { latschen.forEach(([x, z, b, h], i) => { if (x >= a && x < c && !(x < -37.5 && Math.abs(z + 9.8) < 3.2 + b * 0.5)) setz(g, x, z, -0.05, () => P.createMugoPine(g, { b, h, seed: i + 5, anzahl: Math.round(10 + b * 5), fein: z > -8.5 && i % 3 === 0 })); }); GRAS.forEach(([x, z, s], i) => { if (x >= a && x < c) setz(g, x, z, -0.02, () => P.createGrasfleck(g, { s, seed: 31 + i * 7 })); }); })),
      netz('berg-deko', (g) => {
        for (const [x, z, h, k] of [[35.5, 13, 5.2, 1], [44.5, -3, 5.4, 2], [43.5, 5.5, 5.0, 3], [-49.5, 9.5, 4.8, 4]]) setz(g, x, z, 0, () => P.createFir(g, { h, seed: k, fein: 3 }));
        for (const [x, z, b, h, k] of [[31.2, 10.6, 4.2, 1.9, 5], [38.6, 10.4, 2.4, 1.2, 6], [28.6, 12.2, 2.2, 1.0, 7]]) setz(g, x, z, -0.05, () => P.createMugoPine(g, { b, h, seed: k, anzahl: Math.round(10 + b * 5), fein: false }));
        FELSBAENDER.forEach((b, i) => P.createCrag(g, b.linie, { hoehe: b.h, seed: 3 + i * 5, boden: hoehe }));
        for (const [x, z, s, h, k] of [[26, 15.5, 1.5, 1.2, 4], [-11, 27, 2.0, 1.5, 6], [47, 14, 1.6, 1.4, 9], [14, 44, 2.3, 1.9, 12], [-8.2, 28.4, 1.1, 0.9, 7], [28.1, 16.8, 0.8, 0.7, 5], [17.4, 45.6, 1.3, 1.1, 13], [11.6, 46.2, 0.8, 0.7, 14]]) setz(g, x, z, 0, () => P.createRock(g, { s, h, seed: k }), k * 1.3);
        P.createFence(g, [[-31.5, 5.2], [-28, 5.4], [-18, 6.3], [-9, 6.0], [-4.4, 4.45]], { boden: hoehe });
        P.createAbsperrband(g, [[-4.42, 4.30], [-4.35, 2.68], [-2.72, 2.62]], { boden: () => 0, h: 0.85 });
        const aussen = linksRechts(PISTE, 5.4).filter((_, i) => i > 5 && i < 46); P.createFence(g, aussen, { boden: hoehe, seed: 9 });
        P.createFangnetz(g, linksRechts(PISTE, 4.9).filter((_, i) => i >= 0 && i < 7), { boden: hoehe });
        for (let i = 2; i < 40; i += 5) { const [x, z] = linksRechts(PISTE, -4.3)[i]; setz(g, x, z, 0, () => P.createPistenstange(g)); }
{ const l = linksRechts(PISTE, 10.5); for (let i = 0; i < 9; i++) { const q = l[4 + i * 4]; setz(g, q[0], q[1] + Math.sin(i * 1.7) * 0.9, 0.1, () => P.createLawinenverbauung(g, { seed: i + 1 }), 0.12 * Math.sin(i * 3)); } }
        setz(g, -13.5, -19, 0, () => P.createAntenne(g, 14)); setz(g, -30, -17, 0, () => P.createAntenne(g, 6.5));
      }),
      ...Q.map((q, i) => inst('latschen-fern-' + i, (g) => P.createMugoPineFern(g, { seed: 70 + i }), q)),
    ];
  },

  /** Bergwald in der Ferne, nach Himmelsrichtung aufgeteilt */
  wald() {
    const r = rng(77), S = 10, W = Array.from({ length: S }, () => []); let n = 0;
    for (let i = 0; i < 40000 && n < 2600; i++) {
      const a = r() * 6.283, d = 95 + Math.pow(r(), 1.35) * 900, x = Math.cos(a) * d * 1.15 - 90, z = Math.sin(a) * d - 15, y = hoehe(x, z);
      if (y > 45 || y < TAL + 5 || noise(x * 0.006, z * 0.006, 90) + 0.6 * noise(x * 0.02, z * 0.02, 91) < 0.14 || (x > -60 && Math.hypot(x, z) < 130)) continue;
      const st = Math.hypot(hoehe(x + 6, z) - y, hoehe(x, z + 6) - y) / 6; if (st > 0.95) continue; n++;
      W[Math.min(S - 1, Math.floor(((Math.atan2(z, x + 80) + Math.PI) / (2 * Math.PI)) * S))].push({ x, y: y - 1, z, s: 0.8 + r() * 0.75, dreh: r() * 6 });
    }
    return W.map((q, i) => inst('wald-' + i, (g) => P.createFirFern(g, { seed: 80 + i }), q));
  },

  figuren() {
    const o = [netz('koerper-spieler', (g) => Object.assign(g, koerper({ detail: true, weit: true, seed: 1 }))), netz('koerper-spielerin', (g) => Object.assign(g, koerper({ detail: true, weit: true, seed: 4, frau: true }))), netz('koerper-dj', (g) => Object.assign(g, koerper({ detail: true, seed: 2 }))), netz('koerper-gast', (g) => Object.assign(g, koerper({ detail: false, seed: 3 })))];
    o.push({ name: 'schattenkoerper', roh: schattenkoerper().roh() }, { name: 'koerper-fern', roh: koerperFern().roh() }, { name: 'kopf-spielerin', roh: kopf({ art: 'muetze', brille: 'ski', langesHaar: true }).roh() });
    o.push({ name: 'kopf-spieler', roh: kopf({ art: 'muetze', brille: 'ski' }).roh() }, { name: 'kopf-dj', roh: kopf({ art: 'kurz', brille: 'sonne', hoerer: true }).roh() });
    o.push({ name: 'koerper-yeti', roh: yetiKoerper().roh() }, { name: 'kopf-yeti', roh: yetiKopf().roh() }, { name: 'kopf-yeti-party', roh: yetiKopf({ brille: true }).roh() });
    KOEPFE.forEach((k, i) => o.push({ name: 'kopf-' + i, roh: kopf(k, false, i + 1).roh() }, { name: 'kopf-fern-' + i, roh: kopfFern(k).roh() })); return o;
  },

  /** DJ-Pult mit zwei Decks und Mixer, Boxensäulen, Sessel und Bügel, Schranke */
  dinge() {
    const r = rng(61), s = ziel('#2b2b31'), h = ziel('#3a3a42');
    return [
      netz('pult', (g) => { // Ursprung: Mitte am Boden, Pult zeigt nach +z zur Menge, DJ steht dahinter
        const w = 3.0; for (let k = 0; k < 15; k++) g.box(-w / 2 + (w * (k + 0.5)) / 15, 0.5, 0.42, w / 15 - 0.012, 1.0, 0.06, { f: vari(C.holz, r, 0.2), art: ART.HOLZ, ohne: 'u' });
        for (const q of [-1, 1]) for (let k = 0; k < 4; k++) g.box(q * w / 2, 0.5, -0.32 + k * 0.21, 0.06, 1.0, 0.198, { f: vari(C.holz, r, 0.2), art: ART.HOLZ, ohne: 'u' });
        g.box(0, 1.03, 0.06, w + 0.24, 0.08, 0.98, { f: C.holzHell, art: ART.HOLZ, seg: 1 }); for (const q of [-1.42, 0, 1.42]) g.box(q, 0.5, 0.47, 0.12, 1.0, 0.06, { f: C.holzDunkel, art: ART.HOLZ });
        g.box(0, 1.13, 0.08, 0.5, 0.12, 0.62, { f: s, art: ART.METALL }); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.zyl(-0.17 + i * 0.113, 1.19, -0.12 + j * 0.09, 0.02, 0.016, 0.035, 6, { f: j === 0 ? ziel('#4861D5') : [0.55, 0.55, 0.58], deckel: true }); for (let i = 0; i < 4; i++) { g.box(-0.17 + i * 0.113, 1.195, 0.29, 0.012, 0.01, 0.13, { f: [0.4, 0.4, 0.42] }); g.box(-0.17 + i * 0.113, 1.21, 0.27 + (i % 2) * 0.04, 0.05, 0.03, 0.03, { f: [0.7, 0.7, 0.72] }); }
        for (const q of [-1, 1]) { g.box(q * 0.78, 1.12, 0.08, 0.84, 0.1, 0.66, { f: h, art: ART.METALL }); g.zyl(q * 0.78 - 0.08, 1.17, 0.08, 0.28, 0.28, 0.03, 18, { f: ziel('#1f1f24'), art: ART.METALL }); g.zyl(q * 0.78 - 0.08, 1.2, 0.08, 0.1, 0.1, 0.012, 12, { f: ziel('#4861D5') }); g.box(q * 0.78 + 0.31, 1.18, 0.0, 0.03, 0.03, 0.42, { f: [0.7, 0.7, 0.72], art: ART.METALL }); g.box(q * 0.78 + 0.33, 1.18, 0.3, 0.05, 0.03, 0.1, { f: ziel('#e0564a') }); }
        g.push(T(0, 1.2, -0.28), Geo.RX(-0.3)); g.box(0, 0.12, 0, 0.42, 0.26, 0.03, { f: s, art: ART.METALL }); g.pop();
      }),
      netz('box', (g) => { // Boxensäule, Membranen (teil 1) pulsieren im Shader
        for (const [y, hh] of [[0.68, 1.3], [1.98, 1.24]]) { g.box(0, y, 0, 1.02, hh, 0.86, { f: s, art: ART.METALL }); g.box(0, y + hh / 2 - 0.01, 0.42, 1.0, 0.03, 0.06, { f: h }); }
        for (const [y, q] of [[0.42, 0.33], [1.0, 0.2], [1.72, 0.33], [2.32, 0.2]]) { g.push(T(0, y, 0.43), Geo.RX(Math.PI / 2)); g.zyl(0, 0, 0, q + 0.05, q + 0.05, 0.035, 18, { f: h, art: ART.METALL }); g.teil = 1; const R = (a, yy) => Array.from({ length: 18 }, (_, i) => { const w = -(i / 18) * 6.283; return [Math.cos(w) * a, yy, Math.sin(w) * a]; }); g.loft([R(q, 0.045), R(q * 0.42, 0.012), R(q * 0.3, 0.05), R(q * 0.1, 0.075)], { f: ziel('#55555f'), art: ART.STOFF, deckel: true, gleich: true, ring: (k) => (k === 0 ? { f: ziel('#4a4a54') } : { f: ziel('#77777f') }) }); g.teil = 0; g.pop(); }
        for (const q of [-0.44, 0.44]) g.box(q, 1.33, 0.44, 0.06, 0.1, 0.05, { f: h });
      }),
      netz('sessel', (g) => L.createChair(g)), netz('buegel', (g) => L.createBuegel(g)),
      netz('becher', (g) => { // Tasse in der Hand, Ursprung: Mitte der Tasse
        const w = [0.86, 0.86, 0.87]; g.zyl(0, -0.075, 0, 0.05, 0.058, 0.15, 12, { f: w, art: ART.METALL, deckel: false, boden: true }); g.zyl(0, 0.045, 0, 0.05, 0.05, 0.004, 12, { f: ziel('#7a4a2c'), art: ART.METALL }); g.zyl(0, -0.02, 0, 0.0565, 0.0585, 0.035, 12, { f: ziel('#4861D5'), art: ART.METALL, deckel: false });
        g.rohr([[0.05, 0.045, 0], [0.095, 0.035, 0], [0.1, -0.02, 0], [0.05, -0.045, 0]], 0.011, 5, { f: w, art: ART.METALL });
      }),
      netz('schranke', (g) => { for (let k = 0; k < 6; k++) g.box(0.2 + k * 0.44, 0, 0, 0.44, 0.1, 0.05, { f: k % 2 ? [0.85, 0.85, 0.85] : P.ROT, art: ART.METALL }); g.box(-0.05, -0.02, 0, 0.24, 0.24, 0.2, { f: C.metallDunkel, art: ART.METALL }); }),
    ];
  },
};
export const TEILE_WELT = Object.keys(BAU);
export const baue = (name) => BAU[name]();
