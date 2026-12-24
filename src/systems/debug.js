// Entwicklerhilfe (?debug): Korridore, fps, Zeichenaufrufe, Dreiecke
import { BufferGeometry, BufferAttribute, LineSegments, LineBasicMaterial } from 'three';
import { korridorTal, korridorBerg } from '../scenes/wege.js';
import { TAL_Y } from '../world/terrain.js';
export class Debug {
  constructor(S, szene, renderer) {
    this.S = S; this.r = renderer; this.e = document.createElement('div'); this.e.id = 'debug'; document.querySelector('#ui').append(this.e); this.n = 0; this.z = 0;
    for (const [k, y] of [[korridorTal, TAL_Y], [korridorBerg, 0]]) { const p = [], li = (a, b, h = 0.12) => p.push(a[0], y + h, a[1], b[0], y + h, b[1]), rand = [];
      for (let i = 0; i < k.linie.length - 1; i++) { const a = k.linie[i], b = k.linie[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; for (const s of [-1, 1]) rand.push([[a[0] + nx * a[2] * s, a[1] + nz * a[2] * s], [b[0] + nx * b[2] * s, b[1] + nz * b[2] * s]]); } rand.forEach(([a, b]) => li(a, b)); for (const P of [k.polygon, ...k.loecher]) P?.forEach((a, i) => li(a, P[(i + 1) % P.length])); for (let i = 0; i < k.ziel.length - 1; i++) li(k.ziel[i], k.ziel[i + 1], 0.2);
      const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); const m = new LineSegments(g, new LineBasicMaterial({ color: 0xff00aa, toneMapped: false, depthTest: false })); m.renderOrder = 99; m.frustumCulled = false; szene.add(m); }
  }
  bild(dt) { this.n++; this.z += dt; if (this.z < 0.4) return; const i = this.r.info.render, s = this.S.spieler; this.e.textContent = `${(this.n / this.z).toFixed(0)} fps   Stufe ${this.S.qual.stufe}\n${i.calls} Zeichenaufrufe\n${i.triangles.toLocaleString('de-CH')} Dreiecke\n${this.S.zustand.name}  x ${s.x.toFixed(1)}  z ${s.z.toFixed(1)}`; this.n = this.z = 0; }
}
