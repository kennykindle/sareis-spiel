// Der House-Track des Spiels: Disco House, 32 Takte, 124 BPM, C-Dur. Funk-Gitarre, E-Piano, Oktavbass und Disco-Streicher; am Anfang geht das Filter auf, wie im French House.
// Komplett selbst erzeugt, keine Samples, kein fremder Song. node tools/track.mjs [spuren] schreibt assets/audio/house-track.mp3 (braucht ffmpeg); «spuren» zeigt die Lautheit jeder Spur
import { fileURLToPath } from 'node:url';
import { studio, clamp, mischen } from './studio.mjs';
const S = studio({ bpm: 124, swing: 0.16, saat: 1978 }), { merk, lege, wo, mensch, sek, S16, kicks, zufall } = S, zeige = process.argv.includes('spuren');
// Dm9, G13, Em7, Am9 (am Schluss A7 zurück nach Dm): Grundton, E-Piano, Gitarre
const DM = { b: 38, e: [53, 57, 60, 64], g: [65, 69, 72] }, G = { b: 31, e: [53, 57, 59, 64], g: [65, 69, 71] }, EM = { b: 40, e: [55, 59, 62, 67], g: [67, 71, 74] }, AM = { b: 33, e: [55, 60, 64, 71], g: [67, 72, 76] }, A7 = { b: 33, e: [55, 61, 64, 71], g: [67, 73, 76] };
const AKK = [DM, G, EM, AM], teil = (t) => Math.floor(t / 8);
const EP = [[[0, 1.6, 0.8], [3, 1, 0.7], [6, 2.4, 0.95], [10, 1, 0.65], [13, 1.8, 0.85]], [[0, 1.2, 0.75], [3, 1.4, 0.8], [7, 2, 0.95], [11, 1, 0.7], [14, 1.6, 0.85]]];
// Gitarre: 1 = Akkord, x = abgedämpft
const GIT = ['x.1xx.1x.x1.x1.x', 'x.1xx.1xx.11.x1x'];
const BASS = [[[0, 0, 1.4], [2, 12, 0.9], [3, 0, 0.7], [4, 0, 1.2], [6, 12, 1], [7, 7, 0.6], [8, 0, 1.4], [10, 12, 0.9], [11, 10, 0.7], [12, 7, 1.1]], [[0, 0, 1.4], [2, 12, 0.9], [4, 0, 0.8], [5, 0, 0.6], [6, 12, 1], [8, 0, 1.2], [10, 12, 0.9], [11, 12, 0.5], [12, 7, 0.9], [13, 10, 0.6]]];
// Streicher: eine Melodie zum Mitsummen
const STR = [[[0, 2.8, 77], [3, 2.8, 79], [6, 9, 81]], [[0, 2.8, 83], [3, 2.8, 81], [6, 5.5, 79], [12, 3.6, 76]], [[0, 2.8, 79], [3, 2.8, 76], [6, 9, 74]], [[0, 2.8, 76], [3, 2.8, 79], [6, 3.6, 81], [10, 1.8, 79], [12, 0.9, 81], [13, 0.9, 83], [14, 0.9, 85], [15, 0.9, 88]]];
const kick = S.kick({ ton: 54, lang: 11, klick: 0.28 }), auf = S.becken(0.22, 7200, 13, 0.6, 0.002), zu = [0, 1, 2].map(() => S.becken(0.06, 8000, 66, 0.55)), ras = [0, 1, 2, 3].map(S.rassel), sn = [0, 1].map(S.schnarre), crash = [S.becken(2.6, 3800, 1.9, 0.35, 0.002), S.becken(2.6, 3900, 1.9, 0.35, 0.002)], sch = [0, 1, 2].map(S.schellen), holz = S.holz(1500);
const CONGA = [[2, 230, 34, 0.5], [3, 230, 34, 0.55], [6, 207, 15, 0.8], [7, 207, 15, 0.65], [10, 156, 13, 0.8], [11, 230, 34, 0.5], [14, 207, 15, 0.85], [15, 156, 13, 0.55]];

for (let t = 0; t < 32; t++) {
  const T = teil(t), u = t % 8, k4 = t % 4, akk = AKK[k4], letzter = u === 7, ruhe = T === 2 && u < 4, aufbau = T === 2 && u >= 4, spitze = T === 3, stop = aufbau && letzter;
  for (let b = 0; b < 4; b++) { if (ruhe || (stop && b > 1) || (T === 1 && letzter && b === 3)) continue; const w = wo(t, b * 4); kicks.push(w); lege('kick', kick, w, aufbau ? 0.8 : 1); }
  if (!ruhe && !stop) for (const b of [4, 12]) { lege('klatschen', S.klatsch(1500, 20), wo(t, b) - 90, 1); if (T) lege('schnarre', sn[t % 2], wo(t, b), 1); }
  for (let i = 0; i < 16; i++) {
    if (i % 4 === 2 && !ruhe && (T || u >= 4)) lege('hut', auf, wo(t, i), spitze ? 1 : 0.85, 0.15); if (i % 4 !== 2 && (T || u >= 2)) lege('hut', zu[i % 3], wo(t, i) + mensch(1.5), [0.30, 0.42, 0, 0.60][i % 4] * (0.85 + 0.3 * zufall()) * (ruhe ? 0.6 : 1), -0.25);
    lege('rassel', ras[(i % 4 === 2 ? 0 : 1) + (i % 8 > 3 ? 2 : 0)], wo(t, i) + mensch(), [0.5, 0.36, 1, 0.5][i % 4] * (0.9 + 0.2 * zufall()) * (ruhe ? 0.7 : 1), 0.4);
    if ((spitze || (T === 1 && u >= 4)) && i % 2 === 0) lege('schellen', sch[i % 3], wo(t, i) + mensch(), i % 8 === 4 ? 1 : i % 4 === 2 ? 0.7 : 0.35, 0.3);
  }
  if (!stop) for (const [i, f, ab, v] of CONGA) if (T || u >= 4) lege('congas', merk('c' + f, () => S.fell(f, ab, 0.7)), wo(t, i) + mensch(), v * (0.9 + 0.2 * zufall()), f < 200 ? -0.5 : -0.3);
  if (T && !ruhe) for (const i of [3, 6, 10, 13]) lege('holz', holz, wo(t, i) + mensch(), 0.8, 0.55);
  // Bass mit chromatischem Anlauf zum nächsten Akkord
  const naechst = AKK[(t + 1) % 4].b; if (!ruhe && !stop) for (const [i, d, l] of [...BASS[t % 2], [14, naechst - akk.b - 2, 0.9], [15, naechst - akk.b - 1, 0.8]]) if (T || u >= 2 || i < 1) { const m = akk.b + (d === 10 && akk === G ? 10 : d); lege('bass', merk(`b${m}/${l}/${T > 0}`, () => S.bass(m, sek(l), { hell: d === 12 ? 0.75 : 0.5, ab: 17, puls: 1 })), wo(t, i) + mensch(1), d === 12 ? 0.85 : 1); }
  // E-Piano, Gitarre und Streicher laufen später zusammen durch das Filter
  for (const [i, l, v] of EP[t % 2]) { if (stop && i > 6) continue; const a = k4 === 3 && i >= 7 ? A7 : akk; for (const m of a.e) lege('epiano', merk(`e${m}/${l}/${v}`, () => S.epiano(m, sek(l) * (ruhe ? 1.6 : 1), v)), wo(t, i) + mensch(3), v, clamp((m - 60) / 22, -0.4, 0.4)); }
  if (T === 1 || spitze || (T === 0 && u >= 4) || aufbau) [...GIT[t % 2]].forEach((z, i) => { if (z === '.' || (stop && i > 7)) return; const a = k4 === 3 && i >= 7 ? A7 : akk, tot = z === 'x'; lege('gitarre', merk(`g${a.g}${tot}${i % 3}`, () => S.gitarre(a.g, sek(tot ? 0.5 : 1.1), { dumpf: tot, wah: 1300 + (i % 3) * 350 })), wo(t, i) + mensch(2), tot ? 0.38 : 1, 0); });
  if (T > 1 || (T === 1 && u >= 4)) for (const [i, l, m] of STR[k4]) { if (stop && i > 6) continue; for (const o of spitze || aufbau ? [0, -12] : [0]) lege('streicher', merk(`s${m + o}/${l}`, () => S.flaeche([m + o], sek(l), 5200, 6200, { an: 0.045, aus: 14, hp: 420, vib: 0.0035 })), wo(t, i) - 300, o ? 0.75 : 1, o ? -0.2 : 0.2); }
  lege('flaeche', merk('f' + akk.b, () => S.flaeche(akk === AM ? [55, 57, 64, 71] : akk.e, sek(16), 1500, 1700, { an: 0.2, aus: 7 })), wo(t, 0), ruhe || aufbau ? 1.7 : 0.8);
  // Übergänge
  if (T < 2 && letzter) for (const [i, f] of [[12, 330], [13, 262], [14, 207], [15, 156]]) lege('congas', S.fell(f, 16, 0.7), wo(t, i), 1.2, (i - 13.5) * 0.3);
  if (aufbau) for (let i = 0; i < (letzter ? 8 : 16); i += u < 6 ? 4 : u < 7 ? 2 : 1) lege('wirbel', sn[i % 2], (t * 16 + i) * S16, 0.35 + 0.16 * (u - 4) + 0.02 * i);
  if (t === 20 || t === 7) { const d = sek(t === 20 ? 60 : 15); lege('uebergang', S.fegen(d), wo(t, 0), t === 20 ? 1 : 0.7); }
  if (u === 0) { lege('uebergang', crash, wo(t, 0), T === 1 || spitze ? 0.9 : 0.45); if (T) lege('uebergang', S.wumm(), wo(t, 0), 0.9); }
}
// Das Filter: geht über acht Takte auf, in der Ruhe wieder zu und bis zum Höhepunkt ganz auf
const filter = (s) => { const t = s / 16; return t < 8 ? 420 * 12 ** (t / 8) : t < 16 ? 15000 : t < 24 ? (t < 16.5 ? mischen(9000, 1000, (t - 16) * 2) : 1000 * 14 ** ((t - 16.5) / 7.5)) : 16000; };
const aus = S.mische({
  kick: { laut: -16.5 }, bass: { laut: -18, tiefe: 0.75, weich: 0.6 }, klatschen: { laut: -24, hall: 0.25, weich: 0.5 }, schnarre: { laut: -27, hall: 0.12 }, hut: { laut: -27.5 }, rassel: { laut: -31 }, schellen: { laut: -31.5, hall: 0.08 }, congas: { laut: -28, hall: 0.12 }, holz: { laut: -36, hall: 0.3 },
  epiano: { laut: -21.5, tiefe: 0.45, hall: 0.14, tp: filter, reso: 1.3, weich: 0.5 }, gitarre: { laut: -24.5, tiefe: 0.25, hall: 0.10, echo: 0.10, tp: filter, reso: 1.3 }, streicher: { laut: -23, tiefe: 0.45, hall: 0.32, echo: 0.10, tp: filter, reso: 1.2 }, flaeche: { laut: -28, tiefe: 0.7, hall: 0.2, tp: filter }, wirbel: { laut: -34, hall: 0.3 }, uebergang: { laut: -30, tiefe: 0.4, hall: 0.25 },
}, { zeige, nachhall: 1.4, eq: { luft: 0.35, praesenz: 0.25, mulm: 0.2 } });
S.schreibe(aus, process.env.MP3 || fileURLToPath(new URL('../assets/audio/house-track.mp3', import.meta.url)));
