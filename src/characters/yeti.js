// Easter Egg: Während der Liftfahrt steht links zwischen den Tannen ein Yeti und winkt. Oben kommt er nach 45 Sekunden
// von selbst über die Kuppe hinter dem DJ, stapft den Hang herunter, springt übers Geländer und tanzt mit. Punkte gibt es dafür keine.
import { CONFIG } from '../config.js';
import { hoehe } from '../world/terrain.js';
import { YETI_ORT } from '../world/versteck.js';
import { korridorBerg, GASSE, BAR } from '../scenes/wege.js';
import { Pose } from './figuren.js';
import { TAENZE, ruhe, winken, gehen } from './posen.js';
import { smooth, lerp } from '../world/util.js';

const T = CONFIG.texte, winkel = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const GR_LIFT = 1.24, GR_KUPPE = 1.75, GR = 1.38; // Grösse am Lift, auf der Kuppe und auf der Terrasse
const TEMPO_HANG = 4.6, TEMPO_DECK = 2.3, SPRUNG = 0.8;
/** Vom Berg bis vor das Geländer; dahinter Landung und Weg durch die Menge */
const HANG = [[57, -46], [56, -40], [54, -32], [50.5, -25], [45.5, -19], [40.5, -15.8], [37.2, -14.3]], LANDUNG = [35.6, -11.5], DECK = [LANDUNG, [32.6, -10.6], [31.3, -7.6]];

/** Weiche Linie durch Punkte (Catmull-Rom), als dichte Punktliste mit Bogenlänge */
function linie(P) {
  const L = []; let s = 0;
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < 12; k++) { const t = k / 12, [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]], q = (j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); L.push([q(0), q(1), 0]); }
  L.push([...P.at(-1), 0]); for (let i = 1; i < L.length; i++) L[i][2] = s += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]);
  return { laenge: s, bei(w, o) { let i = 1; while (i < L.length - 1 && L[i][2] < w) i++; const a = L[i - 1], b = L[i], t = Math.min(1, Math.max(0, (w - a[2]) / (b[2] - a[2] || 1))); o.x = lerp(a[0], b[0], t); o.z = lerp(a[1], b[1], t); o.dreh = Math.atan2(b[0] - a[0], b[1] - a[1]); return o; } };
}
/** Lücke in der Menge zwischen Bar und DJ: möglichst viel Platz, aber nicht auf dem Weg zur Bar */
function luecke(gaeste) {
  let beste = -1, ort = [30, -3.6];
  for (let x = 28.6; x <= 31.6; x += 0.1) for (let z = -6.5; z <= -1.5; z += 0.1) {
    if (!korridorBerg.inPolygon(x, z) || Math.hypot(x - BAR.x, z - BAR.z) < 2.2 || GASSE.some(([a, b]) => Math.hypot(x - a, z - b) < 2)) continue;
    let d = 9; for (const g of gaeste) d = Math.min(d, Math.hypot(g.x - x, g.z - z)); d = Math.min(d, 1.5) - 0.1 * Math.hypot(x - 30, z + 3.6); if (d > beste) { beste = d; ort = [x, z]; }
  }
  return ort;
}

export class Yeti {
  constructor(S, F, zeile) {
    this.S = S; this.f = F; this.zeile = zeile; this.P = new Pose(); this.Q = new Pose(); this.ort = { x: 0, y: 0, z: 0, dreh: 0 }; this.ziel = luecke(S.gaeste.g); this.hang = linie(HANG); this.deck = linie([...DECK, this.ziel]);
    this.gast = { x: 0, z: 0, zeile, dreh: 0, art: 'tanz', yeti: this, breit: 1.45, r: 0.3, v: 0.62, e: 1.05, gr: GR, off: 0, ox: 0, oz: 0, tanz: 0, wechsel: 8 }; this.neu();
  }
  /** neue Fahrt: alles auf Anfang */
  neu() { this.uhr = this.s = this.ph = this.v = 0; this.phase = ''; this.wo = ''; this.spricht = this.rief = false; Object.assign(this.gast, { x: LANDUNG[0], z: LANDUNG[1], ox: 0, oz: 0, geht: true, unsichtbar: true }); this.S.gaeste.yeti = null; }
  /** wo: 'lift' zwischen den Tannen, 'hang' auf dem Weg herunter, 'party' auf der Terrasse, sonst '' */
  update(dt, t) {
    const S = this.S, Z = S.zustand.name;
    if (Z === 'LIFT') { this.wo = 'lift'; this.amLift(t); return; }
    if (Z !== 'BERG' && Z !== 'PARTY') { this.wo = ''; S.gaeste.yeti = null; return; }
    this.uhr += dt; if (!this.phase) { this.wo = ''; if (this.uhr < CONFIG.tempo.yetiNach) return; this.phase = 'hang'; }
    if (this.phase === 'hang') this.amHang(dt); else if (this.phase === 'sprung') this.springe(dt, t); else this.aufDerTerrasse(dt, t);
  }
  /** Zwischen den Tannen: winkt ab und zu, ohne Ruf und ohne Meldung. Kommst du näher, verzieht er sich in den Wald */
  amLift(t) {
    const O = this.ort, P = this.P.leer(), s = this.S.spieler.welt, k = smooth(-0.1, 0.35, Math.sin(t * 1.5)); [O.x, O.z] = YETI_ORT; const scheu = smooth(27, 18, Math.hypot(s.x - O.x, s.z - O.z)); O.x += 0.5 * scheu; O.z -= 2.4 * scheu; O.y = hoehe(O.x, O.z) - 0.12; O.dreh = Math.atan2(s.x - O.x, s.z - O.z);
    ruhe(P, t); winken(P, t * 0.8, k); P.kopf[1] = 0; P.rumpf[2] = 0.05 * Math.sin(t * 2); this.arme(P); this.f.setze(this.zeile, O.x, O.y, O.z, O.dreh, GR_LIFT, P);
  }
  amHang(dt) {
    const O = this.ort, L = this.hang; this.wo = 'hang'; this.s += TEMPO_HANG * dt; L.bei(this.s, O); O.y = hoehe(O.x, O.z) - 0.1; const u = Math.min(1, this.s / L.laenge), gr = lerp(GR_KUPPE, GR, u);
    if (!this.rief && u > 0.22) { this.rief = true; this.S.ton.yeti(false); }
    if (L.laenge - this.s < TEMPO_HANG * 1.2) this.S.gaeste.yeti = this.gast; // die Gäste machen an der Landestelle rechtzeitig Platz
    const P = this.stapfe(this.P, dt, TEMPO_HANG, gr); this.f.setze(this.zeile, O.x, O.y + 0.1 * Math.abs(Math.cos(this.ph)), O.z, O.dreh, gr, P); if (this.s >= L.laenge) { this.phase = 'sprung'; this.t0 = 0; this.von = { ...O }; }
  }
  /** Mit Schwung übers Geländer */
  springe(dt, t) {
    const O = this.ort, v = this.von; this.t0 += dt; const u = Math.min(1, this.t0 / SPRUNG), [x, z] = LANDUNG; O.x = lerp(v.x, x, u); O.z = lerp(v.z, z, u); O.y = lerp(v.y, 0, u) + 4 * 1.45 * u * (1 - u); O.dreh = Math.atan2(x - v.x, z - v.z);
    const P = this.P.leer(); P.armL[0] = P.armR[0] = -2.7; P.armL[2] = 0.35; P.armR[2] = -0.35; P.beinL[0] = -0.55; P.beinR[0] = -0.3; P.unterbeinL[0] = 0.6; P.unterbeinR[0] = 0.5; this.arme(P); this.f.setze(this.zeile, O.x, O.y, O.z, O.dreh, GR, P);
    if (u < 1) return; const S = this.S, g = this.gast; this.phase = 'deck'; this.s = 0; this.wo = 'party'; g.unsichtbar = false; g.dreh = O.dreh; S.funken.schnee(O.x, 0.05, O.z, 16, 2.2); S.ton.yeti(true); S.gaeste.jubel = t; this.spricht = true;
  }
  /** Durch die Menge zur Lücke, dann tanzen. Schaut dabei immer zu dir */
  aufDerTerrasse(dt, t) {
    const S = this.S, g = this.gast, s = S.spieler.welt; this.wo = 'party'; S.gaeste.yeti = g; let ziel;
    if (this.spricht && S.ui.lobFrei()) { this.spricht = false; S.ui.lob(T.yetiSpruch, T.yeti); } // erst, wenn keine Punkte-Meldung mehr steht
    if (g.geht) { const rest = this.deck.laenge - this.s; this.v += (Math.min(TEMPO_DECK, 0.4 + rest * 2) - this.v) * (1 - Math.exp(-dt * 5)); this.s += this.v * dt; const o = this.deck.bei(this.s, this.ort); g.x = o.x; g.z = o.z; g.vx = Math.sin(o.dreh) * this.v; g.vz = Math.cos(o.dreh) * this.v; this.stapfe(this.Q, dt, this.v, GR); if (rest < 0.03) { g.geht = false; this.da = t; } ziel = o.dreh; } else ziel = Math.atan2(s.x - g.x - g.ox, s.z - g.z - g.oz);
    g.dreh += winkel(ziel - g.dreh) * (1 - Math.exp(-dt * (g.geht ? 7 : 2)));
  }
  /** Schwerer Gang mit weit schwingenden Armen */
  stapfe(P, dt, v, gr) { this.ph += (v * dt * 2.4) / gr; gehen(P.leer(), this.ph, 1); P.rumpf[2] = 0.12 * Math.sin(this.ph); P.armL[0] *= 1.4; P.armR[0] *= 1.4; this.arme(P); return P; }
  /** Haltung auf der Terrasse: erst gehen, nach der Ankunft kurz winken, dann tanzen */
  tanzt(P, t) { if (this.gast.geht) { P.misch(this.Q, 1); return; } const a = t - this.da, k = Math.min(1, a * 2, Math.max(0, (3.2 - a) * 1.5)); if (k > 0) winken(P, t, k); this.arme(P); if (a < 0.5) P.misch(this.Q, 1 - a * 2); }
  /** breiter Bauch: Arme und Beine etwas nach aussen */
  arme(P) { P.armL[2] += 0.2; P.armR[2] -= 0.2; P.beinL[2] += 0.05; P.beinR[2] -= 0.05; }
}
