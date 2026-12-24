// Bewegt alle Sessel auf dem Umlauf und steuert Fahrt, Ein- und Ausstieg.
import { InstancedMesh, Matrix4 } from 'three';
import { alsGeometrie } from '../world/lader.js';
import { welt } from '../world/materials.js';
import { seil, UMLAUF, STRECKE, BOGEN, S_EINSTIEG, S_AUSSTIEG, HAENGER, BUEGEL_PUNKT } from '../world/lift.js';
import { Pose, mul } from '../characters/figuren.js';
import { sitzen } from '../characters/posen.js';

export const N = 22, ABSTAND = UMLAUF / N, LEERLAUF = 1.9;
const o = {}, M = new Matrix4(), mod = (a, b) => ((a % b) + b) % b;
export class Lift {
  constructor(daten, szene, schatten, figuren, zeile) {
    this.s = 3; this.v = LEERLAUF; this.phi = 0; this.f = figuren; this.z0 = zeile; this.buegelZu = new Float32Array(N); this.mein = -1; this.pendel = 0; this.pv = 0;
    const m = (n) => { const i = new InstancedMesh(alsGeometrie(daten.get(n).roh), welt(), N); i.frustumCulled = false; i.receiveShadow = true; i.name = n; szene.add(i); return i; };
    this.sessel = m('sessel'); this.buegel = m('buegel'); this.zw = [schatten.instanz(this.sessel), schatten.instanz(this.buegel)]; this.basen = Array.from({ length: N }, () => new Float32Array(12)); this.P = new Pose();
    this.gaeste = []; // Mitfahrende: { sessel, platz, zeile }
  }
  sichtbar(an) { for (const m of [this.sessel, this.buegel, ...this.zw]) m.visible = an; }
  /** Bogenlänge des Sessels i */
  ort(i) { return mod(this.s + i * ABSTAND, UMLAUF); }
  /** nächster freier Sessel, der mindestens «min» Meter vor dem Einstieg ist */
  waehle(min) { let b = 1e9, w = 0; for (let i = 0; i < N; i++) { const d = mod(S_EINSTIEG - this.ort(i), UMLAUF); if (d >= min && d < b) { b = d; w = i; } } this.mein = w; return b; }
  /** Mitfahrende auf Sessel weit vor uns verteilen (max. 12 Figuren) */
  besetze() { this.gaeste = []; const s = Array.from({ length: N }, (_, i) => [i, this.ort(i)]).filter(([, q]) => q > S_EINSTIEG + 40 && q < S_AUSSTIEG - 6).sort((a, b) => a[1] - b[1]); const muster = [[0.28, -0.28], [], [-0.82, -0.28, 0.28], [0.28], [], [0.82, 0.28], [-0.28, 0.28]]; s.forEach(([i], k) => { for (const p of muster[k % muster.length]) if (this.gaeste.length < 12) this.gaeste.push({ sessel: i, platz: p, zeile: this.z0 + this.gaeste.length, v: k * 1.7 + p }); }); }
  update(dt, t) {
    this.s = mod(this.s + this.v * dt, UMLAUF); const a = dt > 0 ? (this.v - (this.va ?? this.v)) / dt : 0; this.va = this.v; this.pv += (-this.pendel * 7 - this.pv * 1.8 - a * 0.045) * dt; this.pendel += this.pv * dt;
    for (let i = 0; i < N; i++) {
      let s = this.ort(i); const r0 = STRECKE + BOGEN, q = s - r0; if (q > 0 && q < STRECKE && this.phi) { const q0 = q % ABSTAND; s = r0 + q + mod(q0 + this.phi, ABSTAND) - q0; }
      seil(s, o); const c = Math.cos(o.gier), n = Math.sin(o.gier), w = this.pendel * (i === this.mein ? 1 : 0.6) + 0.012 * Math.sin(t * 1.3 + i * 2.1), cw = Math.cos(w), sw = Math.sin(w), b = this.basen[i];
      // Drehung um y (Fahrtrichtung), dann Pendeln um die Sitzachse
      b[0] = c * cw; b[1] = -c * sw; b[2] = n; b[3] = o.x; b[4] = sw; b[5] = cw; b[6] = 0; b[7] = o.y; b[8] = -n * cw; b[9] = n * sw; b[10] = c; b[11] = o.z;
      M.set(b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], b[8], b[9], b[10], b[11], 0, 0, 0, 1); this.sessel.setMatrixAt(i, M);
      const besetzt = this.gaeste.some((g) => g.sessel === i), ziel = i === this.mein ? this.meinZu ?? 0 : besetzt && this.ort(i) < S_AUSSTIEG ? 1 : 0; this.buegelZu[i] += (ziel - this.buegelZu[i]) * (1 - Math.exp(-dt * 5)); const k = this.buegelZu[i], e = 1.75 * (1 - k * k * (3 - 2 * k)), ce = Math.cos(e), se = Math.sin(e), B = [ce, -se, 0, BUEGEL_PUNKT[0], se, ce, 0, BUEGEL_PUNKT[1], 0, 0, 1, 0], R = mul(b, B, H);
      M.set(R[0], R[1], R[2], R[3], R[4], R[5], R[6], R[7], R[8], R[9], R[10], R[11], 0, 0, 0, 1); this.buegel.setMatrixAt(i, M);
    }
    this.sessel.instanceMatrix.needsUpdate = this.buegel.instanceMatrix.needsUpdate = true;
    for (const g of this.gaeste) { const weg = this.ort(g.sessel) > S_AUSSTIEG + 1 || this.ort(g.sessel) < S_EINSTIEG; sitzen(this.P.leer(), t + g.v); this.f.setze(g.zeile, SITZ.x, SITZ.y, g.platz, Math.PI / 2, weg ? 0.0001 : 0.97, this.P, this.basen[g.sessel]); }
  }
  /** Fahrprofil: Weg nach t Sekunden, weich an- und abfahren */
  static profil(t, T, weg, v0, v1, auf = 2.6, ab = 3.0) { const V = (weg - v0 * (auf / 2) - v1 * (ab / 2)) / (T - auf / 2 - ab / 2), r = (q) => q * q * q * (q * (q * 6 - 15) + 10); return t < auf ? v0 + (V - v0) * r(t / auf) : t > T - ab ? V + (v1 - V) * r((t - (T - ab)) / ab) : V; }
}
const H = new Float32Array(12);
/** Sitzende Figur im Sessel: Ursprung der Figur relativ zum Seil */
export const SITZ = { x: -0.06, y: -HAENGER + 0.10 - 0.84, z: 0.28 };
