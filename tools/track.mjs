// Produziert den House-Track des Spiels: 32 Takte, 122 BPM, a-Moll, komplett selbst erzeugt (keine Samples, kein fremder Song).
// node tools/track.mjs [spuren]   schreibt assets/audio/house-track.mp3 (braucht ffmpeg); «spuren» zeigt die Lautheit jeder Spur
import { writeFileSync, rmSync } from 'node:fs'; import { execFileSync } from 'node:child_process'; import { tmpdir } from 'node:os'; import { join } from 'node:path'; import { fileURLToPath } from 'node:url';
const SR = 44100, BPM = 122, TAKTE = 32, S16 = (60 / BPM / 4) * SR, L = Math.round(TAKTE * 16 * S16), RAND = SR / 4; // RAND: Viertelsekunde Überlappung vorn und hinten, damit der Loop auch als MP3 nahtlos ist
const { sin, cos, tan, exp, min, max, PI, tanh, abs, sqrt, floor, round } = Math, ZP = 2 * PI, hz = (m) => 440 * 2 ** ((m - 69) / 12), clamp = (v, a, b) => min(b, max(a, v)), mischen = (a, b, t) => a + (b - a) * t;
let saat = 20270227; const zufall = () => { saat = (Math.imul(saat, 1664525) + 1013904223) >>> 0; return saat / 4294967296; }, rausch = () => zufall() * 2 - 1;

// --- Bausteine ---------------------------------------------------------------
class Filter { constructor() { this.a = this.b = 0; } stell(f, q) { const g = tan(PI * min(f, 20000) / SR); this.k = 1 / q; this.g = g; this.n = 1 / (1 + g * (g + this.k)); return this; } lauf(x) { const v3 = x - this.b, v1 = this.n * (this.a + this.g * v3), v2 = this.b + this.g * v1; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; this.band = v1; this.tief = v2; this.hoch = x - this.k * v1 - v2; return this; } }
class Saege { constructor(p = zufall()) { this.p = p; } lauf(f) { const d = f / SR; let p = this.p, y = 2 * p - 1; if (p < d) { const t = p / d; y -= t + t - t * t - 1; } else if (p > 1 - d) { const t = (p - 1) / d; y -= t * t + t + t + 1; } this.p = (p + d) % 1; return y; } }
const mono = (sek, f) => { const k = new Float32Array(floor(sek * SR)); for (let i = 0; i < k.length; i++) k[i] = f(i / SR, i); const e = min(200, k.length); for (let i = 0; i < e; i++) k[k.length - 1 - i] *= i / e; return k; };
const spuren = {}, spur = (n) => (spuren[n] ??= [new Float32Array(L), new Float32Array(L)]), hall = [new Float32Array(L), new Float32Array(L)], echo = new Float32Array(L);
/** Klang in eine Spur legen; was hinten übersteht, klingt am Anfang weiter */
const lege = (n, k, wo, h, pan = 0, zuHall = 0, zuEcho = 0) => { const [A, B] = spur(n), stereo = Array.isArray(k), l = stereo ? k[0] : k, r = stereo ? k[1] : k, gl = h * cos((pan + 1) * PI / 4) * 1.414, gr = h * sin((pan + 1) * PI / 4) * 1.414, o = round(wo) + L; for (let i = 0; i < l.length; i++) { const j = (o + i) % L, a = l[i] * gl, b = r[i] * gr; A[j] += a; B[j] += b; if (zuHall) { hall[0][j] += a * zuHall; hall[1][j] += b * zuHall; } if (zuEcho) echo[j] += (a + b) * 0.5 * zuEcho; } };
const wo = (takt, s) => (takt * 16 + s + (floor(s) % 2 ? 0.13 : 0)) * S16, mensch = () => rausch() * 0.0025 * SR; // Swing und kleine Ungenauigkeiten

// --- Schlagzeug ----------------------------------------------------------------
const metall = () => { const p = [1, 1.483, 1.8, 2.546, 2.63, 3.897].map((v) => [v * 523, zufall()]); return () => { let s = 0; for (const q of p) { q[1] = (q[1] + q[0] * 2.1 / SR) % 1; s += q[1] < 0.5 ? 1 : -1; } return s / 6; }; };
const becken = (sek, f, ab, anteil, an = 0.0008) => { const m = metall(), h = new Filter().stell(f, 0.8), h2 = new Filter().stell(f * 0.9, 0.7); return mono(sek, (t) => h2.lauf(h.lauf(mischen(rausch(), m() * 1.3, anteil)).hoch).hoch * min(1, t / an) * exp(-t * ab)); };
const kick = (() => { let p = 0; const h = new Filter().stell(3200, 0.7); return mono(0.42, (t) => { p += ZP * (53 + 120 * exp(-t * 48) + 520 * exp(-t * 330)) / SR; const a = t < 0.055 ? 1 : exp(-(t - 0.055) * 10.5); return tanh(1.9 * sin(p) * a) * 0.98 + h.lauf(rausch()).hoch * exp(-t * 420) * 0.30; }); })();
const klatsch = () => [0, 1].map(() => { const b = new Filter().stell(1450, 0.75), h = new Filter().stell(620, 0.7), z = [0, 0.0095, 0.0205, 0.031]; return mono(0.34, (t) => { let e = 0; for (let i = 0; i < 4; i++) if (t >= z[i]) e = max(e, exp(-(t - z[i]) * (i === 3 ? 19 : 190)) * (i === 3 ? 1 : 0.8)); const x = rausch(); return h.lauf(b.lauf(x).band * 1.5 + x * 0.12).hoch * e; }); });
const fell = (f, ab, hand) => { let p = 0, p2 = 0; const b = new Filter().stell(f * 5.5, 1); return mono(min(0.5, 5.5 / ab), (t) => { const y = f * (1 + 0.40 * exp(-t * 90)); p += ZP * y / SR; p2 += ZP * y * 1.594 / SR; return min(1, t * 900) * (sin(p) * exp(-t * ab) + 0.28 * sin(p2) * exp(-t * ab * 2.4)) + b.lauf(rausch()).band * exp(-t * 180) * hand; }); };
const holz = mono(0.08, (t) => (sin(ZP * 1720 * t) + 0.6 * sin(ZP * 2480 * t)) * exp(-t * 85) * min(1, t * 3000));
const shaker = [0, 1, 2, 3].map((i) => { const b = new Filter().stell(5600 + i * 500, 0.8), h = new Filter().stell(3400, 0.7); return mono(0.11, (t) => h.lauf(b.lauf(rausch()).band * 1.6).hoch * min(1, (t / 0.013) ** 1.5) * exp(-max(0, t - 0.013) * (i % 2 ? 60 : 38))); });
const hutZu = [0, 1, 2].map(() => becken(0.07, 7600, 62, 0.55)), hutAuf = becken(0.24, 7000, 13, 0.6, 0.002), ride = becken(0.5, 5200, 8, 0.8), crash = [becken(2.6, 3800, 1.9, 0.35, 0.002), becken(2.6, 3900, 1.9, 0.35, 0.002)];

// --- Töne ----------------------------------------------------------------------
const huelle = (t, d, an, aus) => min(1, t / an) * clamp((d - t) / aus, 0, 1);
const bass = (m, d, hart) => { const f = hz(m), o = new Saege(0.5), o2 = new Saege(0.2), a = new Filter(), b = new Filter(); let p = 0; return mono(d + 0.01, (t) => { const c = 150 + (520 + 900 * hart) * exp(-t * 15); p += ZP * f / SR; const s = b.stell(c * 1.4, 0.7).lauf(a.stell(c, 1.15).lauf(o.lauf(f * 1.002) * 0.7 + o2.lauf(f * 0.998) * 0.5).tief).tief; return tanh(1.5 * (sin(p) * 0.72 + s * 0.85)) * huelle(t, d, 0.004, 0.035); }); };
/** gestimmter Akkordschlag: vier leicht verstimmte Sägezähne pro Ton, das Filter klappt nach dem Anschlag zu */
const schlag = (toene, d, hell) => { const seiten = [0, 1].map((s) => { const O = toene.flatMap((m) => (s ? [5, -11] : [-6, 12]).map((c) => [new Saege(), hz(m) * 2 ** (c / 1200)])), a = new Filter(), b = new Filter(), h = new Filter().stell(190, 0.7); return mono(d + 0.14, (t) => { let x = 0; for (const [o, f] of O) x += o.lauf(f); const c = 260 + hell * (0.35 + 1.0 * exp(-t * 10)); return h.lauf(b.stell(c * 1.25, 0.6).lauf(a.stell(c, 1.5).lauf(x / O.length * 1.8).tief).tief).hoch * min(1, t / 0.003) * (t < d ? exp(-t * 2.2) : exp(-d * 2.2) * exp(-(t - d) * 32)); }); }); return seiten; };
const flaeche = (toene, d, von, bis) => [0, 1].map((s) => { const O = toene.flatMap((m) => [-13, -4, 6, 15].map((c) => [new Saege(), hz(m) * 2 ** ((s ? c : -c) / 1200)])), a = new Filter(), b = new Filter(), h = new Filter().stell(230, 0.7); return mono(d + 0.5, (t) => { let x = 0; for (const [o, f] of O) x += o.lauf(f); const c = mischen(von, bis, min(1, t / d)); return h.lauf(b.stell(c * 1.5, 0.6).lauf(a.stell(c, 0.8).lauf(x / O.length * 2.2).tief).tief).hoch * min(1, t / 0.12) * (t < d ? 1 : exp(-(t - d) * 9)); }); });
/** House-Piano: Obertöne mit leichter Spreizung, je zwei Saiten, die hohen verklingen schneller */
const piano = (m, d, v) => [0, 1].map((s) => { const f = hz(m), P = []; for (let n = 1; n <= 14 && f * n < 15000; n++) P.push([ZP * f * n * sqrt(1 + 0.00035 * n * n) * 2 ** ((s ? 1.6 : -1.6) / 1200), [1, 0.62, 0.55, 0.42, 0.26, 0.20, 0.10, 0.11, 0.08, 0.06, 0.05, 0.04, 0.03, 0.02][n - 1] * v ** (n * 0.10), 1.7 + n * 0.85, zufall() * ZP]); const b = new Filter().stell(2300, 1); return mono(d + 0.12, (t) => { let x = 0; for (const [w, a, ab, ph] of P) x += a * exp(-t * ab) * sin(w * t + ph) * (0.8 + 0.2 * cos(w * t * 0.0011)); return (x * 0.5 + b.lauf(rausch()).band * exp(-t * 130) * 0.35) * min(1, t / 0.0016) * (t < d ? 1 : exp(-(t - d) * 30)); }); });
/** Zupfton für die Melodie: Kalimba-Anschlag mit weichem Synth darunter */
const zupf = (m, d) => { const f = hz(m), o = new Saege(), o2 = new Saege(), a = new Filter(); return mono(d, (t) => { const k = sin(ZP * f * t + 1.9 * exp(-t * 26) * sin(ZP * f * 3.01 * t) + 0.5 * exp(-t * 60) * sin(ZP * f * 7.1 * t)) * exp(-t * 5.2), s = a.stell(500 + 3800 * exp(-t * 13), 1).lauf(o.lauf(f * 1.004) + o2.lauf(f * 0.996)).tief * exp(-t * 6.5); return (k * 0.75 + s * 0.30) * min(1, t * 900); }); };

// --- Komposition -----------------------------------------------------------------
const AM = [33, [55, 60, 64, 71]], F = [29, [57, 60, 64, 67]], DM = [38, [53, 57, 60, 64]], EM = [28, [55, 59, 62, 69]], C = [36, [55, 59, 62, 64]], G = [31, [59, 62, 64, 69]];
const DUNKEL = [AM, F, DM, EM], HELL = [AM, C, F, G], teil = (t) => floor(t / 8); // 0 Groove, 1 voller Groove, 2 Ruhe und Aufbau, 3 Höhepunkt
const BASS = [[[2, 0, 1.6], [3, 0, 0.8], [6, 0, 1.9], [10, 0, 1.4], [11, 7, 0.8], [14, 12, 1.4]], [[2, 0, 1.6], [3, 0, 0.8], [6, 0, 1.4], [7, 12, 0.8], [10, 0, 1.6], [13, 10, 0.8], [14, 12, 1.2], [15, 7, 0.7]]];
const MELODIE = [[[0, 76, 1], [3, 79, 0.8], [6, 81, 1], [10, 79, 0.75], [12, 76, 0.85], [14, 74, 0.7]], [[0, 72, 0.9], [3, 74, 0.75], [6, 76, 1], [11, 74, 0.7], [14, 72, 0.7]], [[0, 76, 1], [3, 79, 0.8], [6, 81, 1], [10, 84, 0.95], [12, 81, 0.8], [14, 79, 0.75]], [[2, 76, 0.85], [6, 74, 0.9], [8, 76, 1], [11, 69, 0.7]]];
const ANTWORT = [[[8, 88, 0.6], [9, 86, 0.5], [11, 84, 0.55]], [], [[8, 84, 0.6], [9, 86, 0.5], [11, 88, 0.6], [13, 91, 0.5]], []];
const KLAVIER = [[[0, 1, 2.4], [3, 0.8, 1.6], [6, 0.95, 2.6], [10, 0.85, 1.4], [12, 0.65, 1.2], [14, 0.85, 1.4]], [[0, 0.95, 2.4], [3, 0.8, 1.6], [6, 0.95, 2.6], [11, 0.9, 1.6], [14, 0.8, 1.4]]];
const CONGA = [[1, 'g', 0.5], [3, 'g', 0.6], [4, 's', 0.7], [6, 'o', 0.9], [7, 'o', 0.75], [9, 'g', 0.5], [10, 't', 0.9], [12, 's', 0.7], [14, 'o', 0.95], [15, 't', 0.8]], TON = { o: [207, 15, 0.5], t: [156, 13, 0.4], s: [330, 42, 1.6], g: [230, 60, 0.8] };
const kicks = [], fellLager = {}, trommel = (k) => (fellLager[k] ??= fell(...TON[k]));

for (let t = 0; t < TAKTE; t++) {
  const T = teil(t), u = t % 8, akk = (T === 0 || T === 2 ? DUNKEL : HELL)[t % 4], ruhe = T === 2 && u < 4, aufbau = T === 2 && u >= 4, spitze = T === 3, auf = (T === 0 ? u / 8 : 1), letzter = u === 7;
  for (let b = 0; b < 4; b++) { if (ruhe || (letzter && b === 3 && T > 0) || (aufbau && letzter && b > 1)) continue; const w = wo(t, b * 4); kicks.push(w); lege('kick', kick, w, aufbau ? 0.72 : 0.92); }
  if (!ruhe) for (const b of [1, 3]) if (!(aufbau && letzter)) lege('klatschen', klatsch(), wo(t, b * 4) - 0.004 * SR, T === 0 && u < 4 ? 0.26 : 0.36, 0, 0.30);
  for (let b = 0; b < 4; b++) if (T === 1 || spitze || (T === 0 && u >= 4) || (aufbau && u < 7)) lege('hut', hutAuf, wo(t, b * 4 + 2), spitze ? 0.40 : 0.33, 0.12, 0.05);
  for (let i = 0; i < 16; i++) {
    lege('shaker', shaker[(i % 4 === 2 ? 0 : 1) + (i % 8 > 3 ? 2 : 0)], wo(t, i) + mensch(), [0.55, 0.36, 1, 0.46][i % 4] * (0.9 + 0.2 * zufall()) * (ruhe ? 0.34 : 0.46), 0.35);
    if (T && !ruhe && i % 4 !== 2) lege('hut', hutZu[i % 3], wo(t, i) + mensch(), [0.12, 0.20, 0, 0.26][i % 4] * (0.85 + 0.3 * zufall()), -0.30);
    if (spitze && i % 4 === 0) lege('hut', ride, wo(t, i), 0.15, 0.4);
  }
  if (!(aufbau && letzter)) for (const [i, k, v] of CONGA) lege('congas', trommel(k), wo(t, i) + mensch(), v * (0.9 + 0.2 * zufall()) * (ruhe ? 0.30 : 0.36), k === 't' ? -0.45 : -0.25, 0.14);
  for (const i of [0, 3, 6, 10, 12]) if (T !== 0 || u >= 2) lege('holz', holz, wo(t, i) + mensch(), (i ? 0.17 : 0.12), 0.5, 0.35, 0.15);
  // Bass schweigt in der Ruhe, im Aufbau hält er sich zurück
  if (!ruhe && !(aufbau && letzter)) for (const [i, st, l] of BASS[t % 2]) lege('bass', bass(akk[0] + (st === 10 && akk !== AM && akk !== DM && akk !== EM && akk !== G ? 9 : st === 7 || st === 12 || st === 0 ? st : 10), (l * S16) / SR, aufbau ? 0.1 : spitze ? 1 : 0.55), wo(t, i), aufbau ? 0.40 : 0.56);
  // Flächen: im Aufbau öffnet sich das Filter
  const [von, bis] = ruhe ? [500 + u * 200, 700 + u * 200] : aufbau ? [1300 + (u - 4) * 900, 2200 + (u - 4) * 900] : spitze ? [1900, 2300] : [650 + auf * 350, 800 + auf * 350]; lege('flaechen', flaeche([...akk[1], akk[1][0] + 12], (16 * S16) / SR, von, bis), wo(t, 0), ruhe || aufbau ? 0.21 : spitze ? 0.17 : 0.14, 0, 0.35);
  // Akkordschläge: Filter öffnet sich über die ersten acht Takte
  if (T < 2 || aufbau) for (const [i, v] of t % 2 ? [[3, 0.8], [6, 1], [11, 0.75], [14, 0.85]] : [[0, 0.7], [3, 0.8], [6, 1], [10, 0.7], [14, 0.85]]) if (!(aufbau && letzter && i > 6)) lege('schlaege', schlag(akk[1], 0.12, (T === 0 ? 700 + 2300 * auf : T === 1 ? 3200 : 900 + 1300 * (u - 4)) * v), wo(t, i), 0.40 * v, 0, 0.28, 0.42);
  // Klavier: leise in der Ruhe, voll im Höhepunkt
  if (spitze || ruhe) for (const [i, v, l] of ruhe ? [[0, 0.8, 7], [6, 0.65, 4], [11, 0.6, 5]] : KLAVIER[t % 2]) for (const m of [...akk[1], akk[1][0] + 12, ...(spitze ? [akk[0] + (akk === C ? 12 : 24)] : [])]) lege('klavier', piano(m, (l * S16) / SR, v), wo(t, i) + mensch() * 0.5, (ruhe ? 0.17 : 0.20) * v, clamp((m - 63) / 22, -0.5, 0.5), ruhe ? 0.5 : 0.20, ruhe ? 0.35 : 0.06);
  if (T || u >= 4) if (!(aufbau && letzter)) for (const [i, m, v] of MELODIE[t % 4]) lege('melodie', zupf(m, 0.75), wo(t, i) + mensch() * 0.6, v * (T === 0 ? 0.20 : ruhe ? 0.22 : 0.29), i % 4 ? 0.14 : -0.14, 0.32, 0.45);
  if (T === 1 || spitze) for (const [i, m, v] of ANTWORT[t % 4]) lege('melodie', zupf(m, 0.5), wo(t, i), v * 0.20, 0.5, 0.5, 0.6);
  // Übergänge: Wirbel, Rauschen, das hochzieht, und Becken auf die Eins
  if (letzter && T < 2) for (const [i, f] of [[12, 330], [13, 262], [14, 262], [14.5, 207], [15, 207], [15.5, 156]]) lege('congas', fell(f, f < 200 ? 14 : 20, 0.7), (t * 16 + i) * S16, 0.40, (i - 13.5) * 0.25, 0.3);
  if (aufbau) { const dichte = u < 6 ? 4 : u < 7 ? 2 : 1; for (let i = 0; i < 14; i += dichte) lege('klatschen', klatsch(), (t * 16 + i) * S16, (0.10 + 0.05 * (u - 4) + 0.006 * i), 0, 0.35); }
  if (t === 20 || t === 6 || t === 14 || t === 30) { const d = ((t === 20 ? 63 : 31) * S16) / SR, st = t === 20 ? 0.20 : 0.09; lege('uebergang', [0, 1].map(() => { const b = new Filter(), h = new Filter().stell(300, 0.7); return mono(d, (s) => { const p = s / d; return h.lauf(b.stell(350 * 28 ** p, 1.3).lauf(rausch()).band).hoch * p ** 1.8; }); }), wo(t, 0), st, 0, 0.25); }
  if (u === 0) { lege('uebergang', crash, wo(t, 0), T === 2 || spitze ? 0.30 : 0.20, 0, 0.25); if (T >= 2) { let p = 0; lege('uebergang', mono(1.4, (s) => { p += ZP * (38 + 60 * exp(-s * 9)) / SR; return sin(p) * exp(-s * 3); }), wo(t, 0), 0.32); } }
}

// --- Mischung ----------------------------------------------------------------------
// Alles ausser Schlagzeug weicht dem Kick aus: das typische Pumpen
const pump = new Float32Array(L).fill(1); for (const w of kicks) for (let i = 0; i < 0.30 * SR; i++) { const p = i / (0.30 * SR), g = p < 0.02 ? 1 - p / 0.02 : (p * p * (3 - 2 * p)); const j = (round(w) + i) % L; pump[j] = min(pump[j], g); }
const PEGEL = { kick: 0.80, bass: 0.72, klatschen: 2.7, shaker: 1.25, hut: 2.1, congas: 1.15, holz: 1.5, flaechen: 1.9, schlaege: 1.9, klavier: 1.75, melodie: 1.35, uebergang: 1.5 };
const WEICH = { congas: 0.55, schlaege: 0.60, klavier: 0.65, klatschen: 0.60, uebergang: 0.6 }; // Spitzen weich abfangen, gibt Wärme
const TIEFE = { bass: 0.92, flaechen: 0.80, schlaege: 0.55, klavier: 0.45, melodie: 0.28, uebergang: 0.4 }, summe = [new Float32Array(L), new Float32Array(L)], zeige = process.argv.includes('spuren');
/** K-bewertete Lautheit (vereinfacht) einer Spur */
const laut = ([a, b]) => { let e = 0; for (const k of [a, b]) { const h = new Filter().stell(60, 0.5), s = new Filter().stell(1500, 0.7); for (let i = 0; i < L; i++) { const x = h.lauf(k[i]).hoch, y = x + s.lauf(x).hoch * 0.58; e += y * y; } } return 10 * Math.log10(e / L + 1e-12) - 0.7; };
const dazu = (k, d, h = 1) => { for (let c = 0; c < 2; c++) for (let i = 0; i < L; i++) summe[c][i] += k[c][i] * h * (1 - d * (1 - pump[i])); };
for (const [n, k] of Object.entries(spuren)) { const h = PEGEL[n], w = WEICH[n]; if (w) for (const q of k) for (let i = 0; i < L; i++) q[i] = (tanh((q[i] * h) / w) * w) / h; if (zeige) { let sp = 0; for (const x of k[0]) sp = max(sp, abs(x)); console.log(n.padEnd(11), (laut(k) + 20 * Math.log10(h)).toFixed(1), 'LUFS, Spitze', (sp * h).toFixed(2)); } dazu(k, TIEFE[n] || 0, h); }
// Echo in punktierten Achteln, abwechselnd links und rechts; zwei Durchgänge, damit der Nachklang nahtlos in den Anfang läuft
{ const D = round(3 * S16), E = [new Float32Array(L), new Float32Array(L)], h = [0, 1].map(() => [new Filter().stell(420, 0.7), new Filter().stell(4200, 0.7)]); for (let n = 0; n < 2; n++) for (let i = 0; i < L; i++) { const j = (i - D + L) % L, a = h[0][1].lauf(h[0][0].lauf(echo[j] + E[1][j] * 0.46).hoch).tief, b = h[1][1].lauf(h[1][0].lauf(E[0][j] * 0.62).hoch).tief; E[0][i] = a; E[1][i] = b; } dazu(E, 0.45, 1.0); for (let c = 0; c < 2; c++) for (let i = 0; i < L; i++) hall[c][i] += E[c][i] * 0.18; if (zeige) console.log('Echo       ', laut(E).toFixed(1), 'LUFS'); }
// Raum: acht verschränkte Verzögerungen
{ const Z = [1433, 1601, 1867, 2053, 2251, 2399, 2617, 2797].map((n) => ({ k: new Float32Array(n), n, i: 0, d: 0, g: 10 ** ((-3 * n) / (1.7 * SR)) })), R = [new Float32Array(L), new Float32Array(L)], V = round(0.018 * SR), H = [new Filter().stell(260, 0.7), new Filter().stell(260, 0.7)], a = new Float32Array(8);
  for (let n = 0; n < 2; n++) for (let i = 0; i < L; i++) { const j = (i - V + L) % L, l = H[0].lauf(hall[0][j]).hoch, r = H[1].lauf(hall[1][j]).hoch; let s = 0; for (let q = 0; q < 8; q++) { const z = Z[q], x = z.k[z.i]; z.d += (x - z.d) * 0.52; a[q] = z.d * z.g; s += a[q]; } s *= 0.25; for (let q = 0; q < 8; q++) { const z = Z[q]; z.k[z.i] = a[q] - s + (q % 2 ? r : l) * 0.5; z.i = (z.i + 1) % z.n; } R[0][i] = a[0] + a[2] - a[4] + a[6]; R[1][i] = a[1] - a[3] + a[5] + a[7]; }
  if (zeige) console.log('Raum       ', laut(R).toFixed(1), 'LUFS'); dazu(R, 0.55, 1.35); }
// Summe: Kompressor, etwas mehr Luft, Tiefen mono, auf Lautheit bringen, weich begrenzen
const aus = [new Float32Array(L), new Float32Array(L)];
{ let h = 0, g = 1; const F2 = [0, 1].map(() => ({ s: new Filter().stell(6500, 0.6), m: new Filter().stell(300, 0.7), p: new Filter().stell(3100, 0.6), t: new Filter().stell(28, 0.7) })), an = 1 - exp(-1 / (0.018 * SR)), ab = 1 - exp(-1 / (0.13 * SR)), seite = new Filter().stell(140, 0.7);
  for (let n = 0; n < 2; n++) for (let i = 0; i < L; i++) { let l = F2[0].t.lauf(summe[0][i]).hoch, r = F2[1].t.lauf(summe[1][i]).hoch; const m = (l + r) / 2, s = seite.lauf((l - r) / 2).hoch; l = m + s; r = m - s; const p = max(abs(l), abs(r)); h += (p - h) * (p > h ? an : ab); const z = h > 0.45 ? (0.45 / h) ** 0.40 : 1; g = z; const y = [l, r]; for (let c = 0; c < 2; c++) { const x = y[c] * g; aus[c][i] = x + F2[c].s.lauf(x).hoch * 0.45 - F2[c].m.lauf(x).band * 0.14 + F2[c].p.lauf(x).band * 0.62; } } }
const ZIEL = -13.1; for (let n = 0; n < 4; n++) { const f = 10 ** ((ZIEL - laut(aus)) / 20); for (const k of aus) for (let i = 0; i < L; i++) k[i] *= f; for (const k of aus) for (let i = 0; i < L; i++) { const x = k[i], a = abs(x); if (a > 0.6) k[i] = Math.sign(x) * (0.6 + 0.28 * tanh((a - 0.6) / 0.28)); } }

// --- Datei -----------------------------------------------------------------------------
const N = L + 2 * RAND, d = Buffer.alloc(44 + N * 4); d.write('RIFF', 0); d.writeUInt32LE(36 + N * 4, 4); d.write('WAVEfmt ', 8); d.writeUInt32LE(16, 16); d.writeUInt16LE(1, 20); d.writeUInt16LE(2, 22); d.writeUInt32LE(SR, 24); d.writeUInt32LE(SR * 4, 28); d.writeUInt16LE(4, 32); d.writeUInt16LE(16, 34); d.write('data', 36); d.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) for (let c = 0; c < 2; c++) d.writeInt16LE(round(clamp(aus[c][(i - RAND + L) % L], -1, 1) * 32767), 44 + i * 4 + c * 2);
const wav = process.env.WAV || join(tmpdir(), 'house-track.wav'), mp3 = process.env.MP3 || fileURLToPath(new URL('../assets/audio/house-track.mp3', import.meta.url)); writeFileSync(wav, d);
execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', wav, '-c:a', 'libmp3lame', '-b:a', '144k', '-abr', '1', mp3]); if (!process.env.WAV) rmSync(wav); console.log('fertig:', (L / SR).toFixed(3), 's Loop,', TAKTE * 4, 'Schläge');
