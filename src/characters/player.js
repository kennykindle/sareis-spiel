// Spielfigur: weiches Anlaufen, Abbremsen und Drehen, bleibt immer im Laufkorridor.
import { Pose } from './figuren.js';
import { gehen, ruhe, sitzen, halten, greifen, winken, TAENZE } from './posen.js';
const TANZFOLGE = [1, 0, 5, 6, 2, 4];
const winkel = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class Spieler {
  constructor(figuren, zeile = 0, groesse = 1) { this.f = figuren; this.zeile = zeile; this.groesse = groesse; this.tanzt = false; this.tanzNr = -1; this.tanzK = this.wechselK = this.becherK = this.greifK = this.winkK = 0; this.becher = this.greift = this.winkt = false; this.R = new Pose(); this.x = 0; this.y = 0; this.z = 0; this.dreh = 0; this.vx = this.vz = 0; this.ph = 0; this.tempo = 0; this.P = new Pose(); this.Q = new Pose(); this.sitz = 0; this.basis = null; this.still = 0; this.beiSchritt = null; this.weg = null; this.sichtbar = true; }
  setze(x, y, z, dreh) { Object.assign(this, { x, y, z, dreh, vx: 0, vz: 0, tempo: 0, sitz: 0, basis: null, still: 0, weg: null }); }
  /** Tanzen beginnen oder zum nächsten Move wechseln */
  tanze() { this.altNr = this.tanzNr; this.tanzNr = (this.tanzNr + 1) % TANZFOLGE.length; this.wechselK = this.tanzt ? 0 : 1; this.tanzt = true; }
  /** wx, wz: Wunschrichtung (Länge 0..1), max: Meter pro Sekunde */
  laufe(dt, wx, wz, max, korridor) {
    const w = Math.hypot(wx, wz), f = 1 - Math.exp(-dt * (w > 0.05 ? 7.5 : 10)); this.vx += (wx * max - this.vx) * f; this.vz += (wz * max - this.vz) * f;
    let dx = this.vx * dt, dz = this.vz * dt; if (Math.hypot(dx, dz) < 1e-5) dx = dz = 0;
    const p = korridor ? korridor.bewege(this.x, this.z, dx, dz) : [this.x + dx, this.z + dz], mx = p[0] - this.x, mz = p[1] - this.z, v = dt > 0 ? Math.hypot(mx, mz) / dt : 0; this.x = p[0]; this.z = p[1];
    this.gang(dt, mx, mz, v, max); if (w < 0.05) this.still += dt; else this.still = 0;
  }
  gang(dt, mx, mz, v, max = 3.4) {
    this.tempo += (Math.min(1, v / max) - this.tempo) * (1 - Math.exp(-dt * 9)); if (v > 0.25) { const z = Math.atan2(mx, mz); this.dreh += winkel(z - this.dreh) * (1 - Math.exp(-dt * 10)); }
    const alt = Math.floor(this.ph / Math.PI); this.ph += v * dt * 2.75; if (Math.floor(this.ph / Math.PI) !== alt && this.tempo > 0.25) this.beiSchritt?.(Math.floor(this.ph / Math.PI) % 2 ? 1 : -1);
  }
  /** Selbständig einer Punktliste folgen. Liefert true, wenn angekommen */
  folge(dt, max) {
    if (!this.weg?.length) { this.gang(dt, 0, 0, 0, max); return true; } const [x, z] = this.weg[0], dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz); let rest = d; for (let i = 1; i < this.weg.length; i++) rest += Math.hypot(this.weg[i][0] - this.weg[i - 1][0], this.weg[i][1] - this.weg[i - 1][1]);
    this.vF = Math.min(max, (this.vF || 0) + dt * 9, 0.5 + rest * 2.4); const s = Math.min(d, this.vF * dt); if (d > 1e-6) { this.x += (dx / d) * s; this.z += (dz / d) * s; } this.gang(dt, dx, dz, dt > 0 ? s / dt : 0, max); if (d - s < 0.03) { this.weg.shift(); if (!this.weg.length) this.vF = 0; } return !this.weg.length;
  }
  /** Ort in der Welt, auch im Sessel */
  get welt() { const b = this.basis, o = this.o ??= { x: 0, y: 0, z: 0 }; if (b) { const { x, y, z } = this; o.x = b[0] * x + b[1] * y + b[2] * z + b[3]; o.y = b[4] * x + b[5] * y + b[6] * z + b[7]; o.z = b[8] * x + b[9] * y + b[10] * z + b[11]; } else { o.x = this.x; o.y = this.y; o.z = this.z; } return o; }
  dreheZu(w, dt, k = 6) { this.dreh += winkel(w - this.dreh) * (1 - Math.exp(-dt * k)); }
  zeichne(t, takt = 0, dt = 0) {
    const zu = (k, an, tempo) => { this[k] += ((an ? 1 : 0) - this[k]) * (1 - Math.exp(-dt * tempo)); if (Math.abs((an ? 1 : 0) - this[k]) < 0.004) this[k] = an ? 1 : 0; };
    zu('tanzK', this.tanzt, 7); zu('wechselK', true, 6); zu('becherK', this.becher, 6); zu('greifK', this.greift, 7); zu('winkK', this.winkt, 7);
    const P = this.P.leer(); ruhe(P, t); if (this.tempo > 0.01) { gehen(this.Q.leer(), this.ph, this.tempo); P.misch(this.Q, Math.min(1, this.tempo * 1.6)); } if (this.sitz > 0) { sitzen(this.Q.leer(), t); P.misch(this.Q, this.sitz); }
    if (this.tanzK > 0 && this.tanzNr >= 0) { const T = TAENZE[TANZFOLGE[this.tanzNr]]; T(this.Q.leer(), takt, 1.05, 0.7); this.Q.becken[1] %= Math.PI * 2; if (this.wechselK < 1) { TAENZE[TANZFOLGE[Math.max(0, this.altNr)]](this.R.leer(), takt, 1.05, 0.7); this.R.becken[1] %= Math.PI * 2; this.Q.misch(this.R, 1 - this.wechselK); } P.misch(this.Q, this.tanzK); }
    if (this.winkK > 0) winken(P, t, this.winkK); if (this.greifK > 0) greifen(P, this.greifK); if (this.becherK > 0) halten(P, t, this.becherK, this.tanzK);
    this.f.setze(this.zeile, this.x, this.y, this.z, this.dreh, this.groesse, P, this.basis);
  }
}
