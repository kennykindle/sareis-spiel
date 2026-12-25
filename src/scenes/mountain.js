// BERG und PARTY: von der Bergstation zur Terrasse und durch die Menge bis zum DJ
import { CONFIG } from '../config.js';
import { korridorBerg, START_BERG, DJ, BAR } from './wege.js';
import { WEG } from '../world/terrain.js';
import { lerp, smooth, clamp } from '../world/util.js';
const T = CONFIG.texte;

/** Eine gemeinsame Kamera für Weg und Terrasse; k blendet zur weiten Partyansicht */
export const kameraBerg = (S) => (o, h) => {
  const s = S.spieler.welt, x = s.x, k = S.partyK, e = k * k * (3 - 2 * k), w = smooth(-37, -26, x);
  const bx = x - lerp(lerp(12.5, 13.5, w), lerp(15, 17.5, w), h), by = lerp(lerp(5.4, 6.4, w), lerp(7.6, 9.4, w), h), bz = s.z + lerp(3.9, 3.0, h) + 1.3 * (1 - w), tx = x + lerp(8, 9.5, h), ty = lerp(2.3, 1.9, h), tz = lerp(s.z, 0.6, 0.5) - lerp(0.7, 0.2, h);
  if (e <= 0) { o.ort.set(bx, by, bz); o.blick.set(tx, ty, tz); o.fov = lerp(32, 34.5, h); return; }
  const q = clamp((x + 2.6) / 32), z2 = clamp((3.5 - s.z) / 15), g = q * q * (3 - 2 * q); // Partyansicht: höher und weiter, DJ am rechten Rand
  const px = lerp(lerp(-9.5, 10.5, g), lerp(-26, 7.0, g), h), py = lerp(lerp(12.4, 10.2, g), lerp(17.5, 14.6, g), h) + z2 * 0.8, pz = lerp(lerp(21.0, 19.5, g), lerp(8.0, 16.5, g), h) - z2 * 1.2;
  const ux = lerp(lerp(12.6, 28.2, g), lerp(16, 29.8, g), h), uz = lerp(lerp(-3.2, -4.2, g), lerp(-0.6, -5.0, g), h) - z2 * 0.8, uy = lerp(lerp(1.2, 4.0, g), lerp(-3.2, 2.4, g), h);
  o.ort.set(lerp(bx, px, e), lerp(by, py, e), lerp(bz, pz, e)); o.blick.set(lerp(tx, ux, e), lerp(ty, uy, e), lerp(tz, uz, e)); o.fov = lerp(lerp(32, 34.5, h), lerp(33, 35, h), e);
  imBild(o, s, S.kamera.form, e);
};
/** dreht die Kamera so weit mit, dass die Figur nie seitlich aus dem (schmalen) Bild läuft */
function imBild(o, s, form, e) {
  const halb = Math.tan((o.fov * Math.PI) / 360) * form, rand = 0.6; let weg = 0;
  for (let i = 0; i < 4; i++) {
    const dx = o.blick.x - o.ort.x, dy = o.blick.y - o.ort.y, dz = o.blick.z - o.ort.z, l = Math.hypot(dx, dz), L = Math.hypot(l, dy), fx = s.x - o.ort.x, fy = s.y + 0.9 - o.ort.y, fz = s.z - o.ort.z;
    const quer = (fz * dx - fx * dz) / l, tief = (fx * dx + fy * dy + fz * dz) / L, n = quer / (Math.max(1, tief) * halb), zuviel = Math.abs(n) - rand; if (zuviel <= 0) break;
    const w = Math.sign(n) * zuviel * halb * e * (L / l) * 0.8, c = Math.cos(w), q = Math.sin(w); weg += zuviel; o.blick.x = o.ort.x + dx * c - dz * q; o.blick.z = o.ort.z + dx * q + dz * c;
  }
}
/** kurzer Schwenk zur Terrasse */
const kameraZiel = (S) => (o, h) => { const x = S.spieler.x; o.ort.set(lerp(x - 6, x - 9, h), lerp(9.5, 12, h), lerp(8.5, 7, h)); o.blick.set(lerp(9, 7, h), 1.8, lerp(0, 0.6, h)); o.fov = lerp(30, 32, h); };

export const berg = (S) => ({
  beginn(sofort) {
    S.bereich('b'); S.missionen.sei(T.ortBerg); if (sofort) S.missionen.setze(1); else S.missionen.geschafft('lift'); S.partyK = 0; S.korridor = korridorBerg; if (sofort) { S.zeigeFiguren(true, false); S.spieler.setze(START_BERG[0], 0.02, START_BERG[1], Math.PI / 2); S.kameraBerg(0); S.lift.gaeste = []; }
    S.eingabe.schalte(true); this.schwenk = 0; S.marken = 0; S.ui.aktion(T.zurParty, () => { S.ui.aktion(null); this.schwenk = S.ruhig ? 1.1 : 1.5; S.markenAn = S.t; S.kamera.wechsle(kameraZiel(S), S.ruhig ? 0.4 : 0.75); this.zurueck = false; }); this.weg = false;
  },
  update(dt) {
    const s = S.spieler; let [wx, wz] = S.wunsch();
    if (this.schwenk > 0) { this.schwenk -= dt; if (this.schwenk < 0.6 && !this.zurueck) { this.zurueck = true; S.kameraBerg(S.ruhig ? 0.5 : 0.9); } }
    s.laufe(dt, wx, wz, CONFIG.tempo.laufenBerg, korridorBerg); s.y = 0.02;
    if (!this.weg && s.x > START_BERG[0] + 9) { this.weg = true; S.ui.aktion(null); }
    if (s.x > -2.2) S.zustand.wechsle('PARTY');
  },
  zeigePfeil: true,
  ende() { S.ui.aktion(null); },
});
export const party = (S) => ({
  beginn(sofort) {
    S.missionen.sei(T.ortParty); if (sofort) S.missionen.setze(2); else S.missionen.geschafft('party');
    S.korridor = korridorBerg; if (sofort) { S.zeigeFiguren(true, false); S.spieler.setze(-1.2, 0.02, 1.6, Math.PI / 2); S.kameraBerg(0); S.partyK = 1; } S.bereich('p'); S.eingabe.schalte(true); this.t = 0; this.konfetti = false; this.holt = 0; this.knopf = this.tafel = ''; this.tanzZeit = 0; this.schluss = 0;
  },
  update(dt) {
    const s = S.spieler, [wx, wz] = this.holt ? [0, 0] : S.wunsch(); this.t += dt;
    if (this.holt) this.hole(dt); else s.laufe(dt, wx, wz, CONFIG.tempo.laufenBerg, korridorBerg); s.y = 0.02;
    this.tanze(dt, Math.hypot(wx, wz) > 0.05); this.zeigeKnopf(); this.zeigeAufgabe();
    const ziel = smooth(-9, -3, s.x); S.partyK += clamp(ziel - S.partyK, -dt / 1.6, dt / (S.ruhig ? 1.2 : 2.6));
    if (!this.konfetti && this.t > 0.7) { this.konfetti = true; S.funken.konfetti(S.ruhig ? 30 : 110); }
    if (this.schluss > 0 && (this.schluss -= dt) <= 0) S.ui.karte(true); // das Ticket gibt es erst, wenn alle Aufgaben geschafft sind
    // läuft jemand zurück zum Weg, ist die Bergstation wieder da
    if (S.bereichJetzt === 'p' && s.x < -7) S.bereich('b'); else if (S.bereichJetzt === 'b' && s.x > -5) S.bereich('p');
  },
  /** Getränk holen: an die Theke treten, zugreifen, Tasse nehmen */
  hole(dt) {
    const s = S.spieler; if (!this.da) { this.da = s.folge(dt, 2.73); if (!this.da) return; }
    this.holt += dt; const t = this.holt; s.gang(dt, 0, 0, 0); s.dreheZu(Math.PI, dt, 9); s.greift = t > 0.25 && t < 1.05; if (t > 0.8) s.becher = true;
    if (t > 1.35) { this.holt = 0; s.vx = s.vz = 0; S.missionen.geschafft('bar'); }
  },
  /** Tanzen läuft weiter, bis man losläuft. Nach gut einem Takt ist die Mission geschafft */
  tanze(dt, laeuft) {
    const s = S.spieler; if (!s.tanzt) return; if (laeuft || this.holt) { s.tanzt = false; return; }
    const [vx, vz] = S.kamera.vor; s.dreheZu(Math.atan2(-vx, -vz), dt, 4); s.still = 0; this.tanzZeit += dt;
    if (this.tanzZeit > 2.2 && S.missionen.geschafft('tanz')) { S.gaeste.jubel = S.t; S.funken.konfetti(S.ruhig ? 40 : 150); this.schluss = CONFIG.tempo.karteNach; }
  },
  zeigeKnopf() {
    const s = S.spieler, M = S.missionen, k = this.holt ? '' : M.dran === 'bar' ? (Math.hypot(s.x - BAR.x, s.z - BAR.z) < 3.1 ? 'bar' : '') : M.nr >= 3 && s.x > -1.5 ? (s.tanzt ? 'move' : 'tanz') : ''; if (k === this.knopf) return; this.knopf = k;
    if (!k) S.ui.aktion(null); else if (k === 'bar') S.ui.aktion(T.getraenk, () => { if (this.holt) return; this.holt = 0.001; this.da = false; s.weg = [...(s.x < 25.5 && s.z < -1.4 ? [[25.95, -1.75]] : []), [BAR.x, BAR.z]]; s.vF = 1; s.tanzt = false; }); else S.ui.aktion(k === 'move' ? T.naechsterMove : T.tanzen, () => s.tanze());
  },
  /** Die nächste Aufgabe gross unten im Bild: bis man an der Bar steht, danach bis man tanzt */
  zeigeAufgabe() {
    const d = S.missionen.dran, a = this.t < 0.8 || this.holt ? '' : d === 'bar' && !this.knopf ? 'bar' : d === 'tanz' && this.knopf === 'tanz' ? 'tanz' : ''; if (a !== this.tafel) S.ui.hinweis(this.tafel = a);
  },
  zeigePfeil: true, beimDJ: () => Math.hypot(S.spieler.x - DJ.x, S.spieler.z - DJ.z) < 4,
  ende() { S.ui.karte(false); S.ui.hinweis(''); S.ui.aktion(null); S.spieler.tanzt = S.spieler.greift = false; },
});
/** Leuchtende Wegmarkierungen: Punkte entlang des Wegs */
export const MARKEN = (() => { const p = []; for (let x = -28.3; x < -2; x += 3.05) { const i = WEG.findIndex((w) => w[0] > x), a = WEG[Math.max(0, i - 1)], b = WEG[i < 0 ? WEG.length - 1 : i], t = (x - a[0]) / (b[0] - a[0] || 1), z = a[1] + (b[1] - a[1]) * t; p.push([x, z, Math.atan2(b[0] - a[0], b[1] - a[1])]); } return p; })();
