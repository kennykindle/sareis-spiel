// LIFT: selbständig einsteigen, 14 Sekunden Fahrt, oben aussteigen. Kein harter Schnitt.
import { CONFIG } from '../config.js';
import { TAL_Y } from '../world/terrain.js';
import { Lift, LEERLAUF, SITZ } from './lift-betrieb.js';
import { S_EINSTIEG, S_AUSSTIEG, EINSTIEG_X, SPUR, seil, HAENGER } from '../world/lift.js';
import { START_BERG } from './wege.js';
import { kameraTal } from './valley.js';
import { lerp, smooth } from '../world/util.js';
const STRECKE = S_AUSSTIEG - S_EINSTIEG, V0 = 1.0, SEKUNDEN = CONFIG.tempo.liftSekunden;

const o1 = {}, o2 = {};
/** Kamera schräg hinter und über dem Sessel, geglättet entlang des Seils */
export const kameraLift = (S) => (o, h) => { const s = S.lift.sFahrt; seil(s, o1); seil(Math.min(S_AUSSTIEG + 4, s + 9), o2); const y = o1.y - HAENGER, st = (o2.y - o1.y) / Math.max(1, o2.x - o1.x), d = lerp(9.6, 14.6, h), q = lerp(5.4, 4.3, h);
  o.ort.set(o1.x - d, y - d * st * 0.62 + lerp(3.5, 5.0, h), o1.z + q); o.blick.set(o1.x + 12, y + 12 * st * lerp(0.60, 0.55, h) + lerp(0.9, 1.7, h), o1.z + lerp(-3.6, -2.5, h)); o.fov = lerp(33, 35, h); };

export const lift = (S) => ({
  beginn(sofort) {
    S.missionen.sei(CONFIG.texte.ortLift); S.eingabe.schalte(false); const L = S.lift, s = S.spieler; this.phase = 'gehen'; this.t = 0; this.fahrt = 0; this.schnell = false; L.meinZu = 0; L.sFahrt = S_EINSTIEG; this.ueber = false; this.berg = false; S.yeti.neu();
    if (sofort) { S.bereich('t'); s.setze(EINSTIEG_X, TAL_Y, SPUR + SITZ.z, Math.PI / 2); s.weg = []; S.kamera.wechsle(kameraTal(S), 0); }
    else s.weg = [[-207.8, 4.72], [-206.2, 4.72], [-203.2, 3.5], [EINSTIEG_X, SPUR + SITZ.z]].filter(([x]) => x > s.x + 0.4 || x > -207);
    let l = 0, x = s.x, z = s.z; for (const p of s.weg) { l += Math.hypot(p[0] - x, p[1] - z); [x, z] = p; }
    this.T = l / 3.89 + 0.85; this.d = L.waehle(Math.max(4, this.T * 0.9)); this.T = Math.max(this.T, this.d / 6.2); this.v0 = L.v; S.ton.klack();
  },
  update(dt) {
    const L = S.lift, s = S.spieler; this.t += dt;
    if (this.phase === 'gehen') {
      if (s.folge(dt, 4.1)) s.dreheZu(Math.PI / 2, dt, 7);
      // Der Sessel kommt genau dann von hinten, wenn die Figur bereit steht (Hermite-Kurve)
      const u = Math.min(1, this.t / this.T), h = (q) => { const q2 = q * q, q3 = q2 * q; return (q3 - 2 * q2 + q) * this.v0 * this.T + (-2 * q3 + 3 * q2) * this.d + (q3 - q2) * V0 * this.T; }; L.v = dt > 0 ? (h(u) - (this.gef || 0)) / dt : 0; this.gef = h(u);
      if (this.t > this.T - 1.2 && !this.kam) { this.kam = true; S.kamera.wechsle(kameraLift(S), S.ruhig ? 1.6 : 3.4); }
      if (u >= 1) { this.phase = 'fahrt'; this.gef = 0; this.kam = false; L.v = V0; this.x0 = s.x; S.ton.klack(); }
      return;
    }
    if (this.phase === 'fahrt') {
      const v = Lift.profil(this.fahrt, SEKUNDEN, STRECKE, V0, V0), k = this.schnell ? this.faktor : 1; this.fahrt = Math.min(SEKUNDEN, this.fahrt + dt * k); L.v = v * k;
      L.sFahrt = L.ort(L.mein); // Abweichungen durch Rundung ausgleichen
      L.phi = -L.abstand * 5 * smooth(1.5, SEKUNDEN - 1.5, this.fahrt); // Gegenverkehr läuft fürs Auge ruhiger
      const zu = smooth(0, 0.55, this.fahrt); if (s.sitz < 1 && !this.steht) { s.sitz = zu; if (!s.basis) s.basis = L.basen[L.mein]; const st = 1 - zu; s.x = SITZ.x + 0.10 * st; s.y = lerp(-HAENGER - (S.sBoden ?? 0.56), SITZ.y, zu); s.z = SITZ.z; s.dreh = Math.PI / 2; s.tempo = 0; }
      L.meinZu = this.fahrt > 0.5 && this.fahrt < SEKUNDEN - 2.0 ? 1 : 0; if (L.meinZu && !this.zu) { this.zu = true; S.ton.klack(); } if (!L.meinZu && this.zu) { this.zu = false; S.ton.klack(); }
      if (!this.ueber && this.fahrt > CONFIG.tempo.ueberspringenAb && this.fahrt < SEKUNDEN - 3) { this.ueber = true; S.ui.ueber(true); } if (this.ueber && this.fahrt > SEKUNDEN - 2.6) { this.ueber = false; S.ui.ueber(false); }
      if (S.bereichJetzt === 't' && this.fahrt > 2.4) S.bereich('l'); if (S.bereichJetzt === 'l' && this.fahrt > SEKUNDEN - 3.6) S.bereich('b');
      const zi = S.eingabe.zieh, W2 = 25 * Math.PI / 180; S.kamera.schauZiel = zi.aktiv ? Math.max(-W2, Math.min(W2, zi.x * 0.0075)) : 0; S.kamera.schauYZiel = zi.aktiv ? Math.max(-0.16, Math.min(0.16, -zi.y * 0.0022)) : 0;
      const q = S.eingabe.gedrueckt; if (!zi.aktiv) { if (q.has('ArrowLeft') || q.has('KeyA')) S.kamera.schauZiel = -W2; if (q.has('ArrowRight') || q.has('KeyD')) S.kamera.schauZiel = W2; }
      if (this.schnell && this.fahrt > SEKUNDEN - 1.2) { this.schnell = false; S.ui.blende(false); }
      if (this.fahrt >= SEKUNDEN) { this.phase = 'raus'; this.tr = 0; S.kamera.schauZiel = S.kamera.schauYZiel = 0; const b = L.basen[L.mein]; this.von = [b[3] + 0.05, b[11] + SITZ.z]; s.basis = null; s.x = this.von[0]; s.z = this.von[1]; s.y = SITZ.y + b[7]; s.dreh = Math.PI / 2; s.weg = [[this.von[0] + 1.6, this.von[1] - 0.05], START_BERG.slice()]; }
      return;
    }
    // aufstehen und weglaufen, der Sessel fährt unter der Hülle weiter
    this.tr += dt; const a = smooth(0, 0.5, this.tr); s.sitz = 1 - a; s.y = lerp(s.y, 0.02, Math.min(1, dt * 9 + a * 0.2)); L.v = lerp(L.v, LEERLAUF, 1 - Math.exp(-dt * 1.4));
    if (!this.berg) { this.berg = true; S.kameraBerg(S.ruhig ? 1.2 : 2.6); }
    if (s.folge(dt, this.tr < 0.25 ? 1.47 : 3.89)) S.zustand.wechsle('BERG');
  },
  /** Schnelldurchlauf unter einer kurzen Dunstblende */
  ueberspringen() { if (this.phase !== 'fahrt' || this.schnell || this.fahrt > SEKUNDEN - 3) return; this.schnell = true; this.ueber = false; S.ui.ueber(false); S.ui.blende(true); this.faktor = (SEKUNDEN - 1.2 - this.fahrt) / 0.75; },
  ende() { S.ui.ueber(false); S.ui.blende(false); S.lift.mein = -1; S.lift.phi = 0; S.lift.gaeste = []; S.spieler.sitz = 0; S.spieler.y = 0.02; S.spieler.weg = null; this.gef = 0; this.zu = false; S.kamera.schauZiel = 0; },
});
