// Kamera: jede Ansicht liefert Ort, Blickpunkt und Brennweite. Beim Wechsel wird weich übergeblendet.
import { PerspectiveCamera, Vector3 } from 'three';
import { clamp, lerp } from '../world/util.js';
export class Kamera {
  constructor() { this.k = new PerspectiveCamera(30, 1, 0.5, 9000); this.a = this.b = null; this.t = 1; this.dauer = 1; this.ort = new Vector3(); this.blick = new Vector3(); this.fov = 30; this.hoch = 0; this.schau = 0; this.schauZiel = 0; this.schauY = 0; this.schauYZiel = 0; this.ruhig = false; this.A = neu(); this.B = neu(); }
  passe(w, h) { this.k.aspect = this.form = w / h; if (this.k.view) this.schiebe(); this.hoch = clamp((1.25 - w / h) / 0.72); this.k.updateProjectionMatrix(); }
  schiebe() { this.k.setViewOffset(1000 * this.form, 1000, 0, this.versatz * 1000, 1000 * this.form, 1000); }
  /** ansicht(o, hoch): füllt o.ort, o.blick, o.fov. hoch: 0 Querformat, 1 Hochformat */
  wechsle(ansicht, dauer = 1.5) { this.a = dauer > 0 ? this.b : null; this.b = ansicht; this.t = dauer > 0 && this.a ? 0 : 1; this.dauer = dauer; if (this.a) { const f = { ort: this.ort.clone(), blick: this.blick.clone(), fov: this.fov }; if (this.t0 < 1) this.a = (o) => { o.ort.copy(f.ort); o.blick.copy(f.blick); o.fov = f.fov; }; } }
  update(dt) {
    this.t = Math.min(1, this.t + dt / this.dauer); this.t0 = this.t; const e = this.t * this.t * this.t * (this.t * (this.t * 6 - 15) + 10); this.b(this.B, this.hoch);
    if (e < 1 && this.a) { this.a(this.A, this.hoch); this.ort.lerpVectors(this.A.ort, this.B.ort, e); this.blick.lerpVectors(this.A.blick, this.B.blick, e); this.fov = lerp(this.A.fov, this.B.fov, e); } else { this.ort.copy(this.B.ort); this.blick.copy(this.B.blick); this.fov = this.B.fov; }
    const f = 1 - Math.exp(-dt * (this.schauZiel === 0 ? 3.2 : 9)); this.schau += (this.schauZiel - this.schau) * f; this.schauY += (this.schauYZiel - this.schauY) * f;
    const vz = (this.versatzZiel || 0) - (this.versatz ||= 0); if (Math.abs(vz) > 1e-4) { this.versatz += vz * (1 - Math.exp(-dt * 3.5)); this.schiebe(); }
    this.k.position.copy(this.ort); const P = this.drehpunkt; if (Math.abs(this.k.fov - this.fov) > 0.01) { this.k.fov = this.fov; this.k.updateProjectionMatrix(); }
    D.subVectors(this.blick, this.ort); if (this.schau || this.schauY) { const c = Math.cos(this.schau), s = Math.sin(this.schau), x = D.x * c + D.z * s, z = -D.x * s + D.z * c; D.x = x; D.z = z; D.y += this.schauY * Math.hypot(x, z);
      if (P) { const ox = this.ort.x - P.x, oz = this.ort.z - P.z; this.k.position.x = P.x + ox * c + oz * s; this.k.position.z = P.z - ox * s + oz * c; } }
    this.k.lookAt(D.add(this.k.position)); this.k.updateMatrixWorld();
  }
  /** Blickrichtung in der Ebene */
  get vor() { D.subVectors(this.blick, this.ort); const l = Math.hypot(D.x, D.z) || 1; return [D.x / l, D.z / l]; }
}
const neu = () => ({ ort: new Vector3(), blick: new Vector3(), fov: 30 }), D = new Vector3();
