// START und TAL: Malbun mit Talstation
import { CONFIG } from '../config.js';
import { TAL_Y } from '../world/terrain.js';
import { korridorTal, START_TAL, ENDE_TAL } from './wege.js';
import { lerp } from '../world/util.js';
const T = CONFIG.texte;
const F = [0.545, -0.838]; // Blickrichtung im Tal: zur Station und den Lifthang hinauf

/** Startbild: langsame Fahrt über den Vorplatz */
export const kameraStart = (S) => (o, h) => { const t = S.ruhig ? 0 : S.t, a = Math.sin(t * 0.07), b = Math.cos(t * 0.05); o.ort.set(lerp(-243, -240, h) + a * 5, TAL_Y + lerp(13.0, 15.5, h) + b * 0.9, lerp(57, 61, h) - a * 3.5); o.blick.set(lerp(-215.5, -210.5, h) + a * 1.2, TAL_Y + lerp(7.6, 6.0, h), lerp(2, 2, h)); o.fov = 35; };
export const kameraTal = (S) => (o, h) => { const s = S.spieler.welt, d = lerp(15.5, 21, h), H = lerp(6.6, 10.5, h); o.ort.set(s.x - F[0] * d, TAL_Y + H, s.z - F[1] * d); o.blick.set(s.x + F[0] * lerp(7, 7.5, h) + 0.6, TAL_Y + lerp(1.9, 2.0, h), s.z + F[1] * lerp(7, 7.5, h)); o.fov = lerp(32, 34, h); };

/** Figurenwahl: beide stehen nebeneinander und schauen in die Kamera, dahinter die Talstation */
const QUER = [-F[1], F[0]], HALB = 0.62, ZUM_LIFT = Math.atan2(F[0], F[1]), ZUR_KAMERA = Math.atan2(-F[0], -F[1]);
export const kameraWahl = (S) => (o, h) => { const d = lerp(7.4, 9.6, h), [x, z] = START_TAL, t = S.ruhig ? 0 : S.t, a = 0.10 * Math.sin(t * 0.4); o.ort.set(x - F[0] * d + QUER[0] * a, TAL_Y + lerp(2.1, 2.7, h), z - F[1] * d + QUER[1] * a); o.blick.set(x, TAL_Y + lerp(0.98, 0.95, h), z); o.fov = lerp(30, 32, h); };
const stelleAuf = (S) => { for (const [w, q] of [['w', -HALB], ['m', HALB]]) { const f = S.figuren[w]; f.setze(START_TAL[0] + QUER[0] * q, TAL_Y + 0.02, START_TAL[1] + QUER[1] * q, ZUR_KAMERA); f.becher = f.tanzt = f.greift = f.winkt = false; f.tanzNr = -1; f.becherK = f.tanzK = 0; } S.zeigeFiguren(true, true); };

export const start = (S) => ({
  beginn() { S.bereich('t'); S.lift.v = 1.9; S.lift.mein = -1; S.lift.phi = 0; S.lift.besetze(); stelleAuf(S); S.missionen.setze(0); S.missionen.sei(null); S.kamera.wechsle(kameraStart(S), 0); S.ui.start(true); S.eingabe.schalte(false); S.ton.wind = 0.8; },
  update(dt) { for (const f of Object.values(S.figuren)) { f.laufe(dt, 0, 0, 1); f.still = 0; } },
  ende() { S.ui.start(false); },
});
export const wahl = (S) => ({
  beginn(sofort) { if (sofort) { S.bereich('t'); S.lift.v = 1.9; S.lift.besetze(); stelleAuf(S); S.missionen.setze(0); S.missionen.sei(null); S.eingabe.schalte(false); } S.kamera.wechsle(kameraWahl(S), sofort ? 0 : S.ruhig ? 0.8 : 1.9); S.ui.wahl(true); this.schau = null; this.t = 0; this.fertig = 0; },
  /** w oder m: Zeiger oder Fokus liegt auf diesem Knopf */
  schaue(w) { if (!this.fertig) this.schau = w; },
  waehle(w) { if (this.fertig) return; this.fertig = 0.0001; S.spieler = S.figuren[w]; S.partner = S.figuren[w === 'w' ? 'm' : 'w']; S.ui.wahl(false); S.spieler.winkt = S.partner.winkt = false; S.spieler.tanze(); S.funken.schnee(S.spieler.x, TAL_Y, S.spieler.z, 12, 1.1); },
  update(dt) {
    this.t += dt; if (this.fertig) this.fertig += dt; const P = S.figuren, abwechselnd = this.t % 7 < 2 ? 'w' : this.t % 7 > 3.5 && this.t % 7 < 5.5 ? 'm' : null;
    for (const w of ['w', 'm']) { const f = P[w]; f.laufe(dt, 0, 0, 1); f.still = 0; if (!this.fertig) f.winkt = this.t > 1.2 && (this.schau || abwechselnd) === w; }
    if (this.fertig > 0.95) S.zustand.wechsle('TAL');
  },
  ende() { S.ui.wahl(false); },
});
export const tal = (S) => ({
  beginn(sofort) { S.bereich('t'); if (sofort) { S.spieler.setze(START_TAL[0], TAL_Y, START_TAL[1], ZUM_LIFT); S.zeigeFiguren(true, false); S.lift.besetze(); } else { S.spieler.tanzt = false; S.partner.winkt = true; } this.x0 = S.spieler.x; this.z0 = S.spieler.z; S.missionen.sei(T.ortTal); S.kamera.wechsle(kameraTal(S), sofort ? 0 : S.ruhig ? 0.9 : 2.4); S.eingabe.schalte(true); S.korridor = korridorTal; S.ui.hinweis('lift'); this.knopf = false; this.bewegt = false; },
  update(dt) {
    const s = S.spieler, [wx, wz] = S.wunsch(); s.laufe(dt, wx, wz, CONFIG.tempo.laufenTal, korridorTal); s.y = TAL_Y + 0.02; S.partner.laufe(dt, 0, 0, 1);
    if (!this.bewegt && s.tempo < 0.1) s.dreheZu(ZUM_LIFT, dt, 5);
    if (!this.bewegt && Math.hypot(s.x - this.x0, s.z - this.z0) > 0.6) { this.bewegt = true; S.ui.hinweis(false); }
    const nah = Math.hypot(s.x - ENDE_TAL[0], s.z - ENDE_TAL[1]) < 3.4; if (nah !== this.knopf) { this.knopf = nah; if (nah) S.ui.hinweis(false); S.ui.aktion(nah ? T.liftKnopf : null, () => S.zustand.wechsle('LIFT')); }
  },
  zeigePfeil: true,
  ende() { S.ui.hinweis(false); S.ui.aktion(null); S.korridor = null; S.zeigeFiguren(true, false); },
});
