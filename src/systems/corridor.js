// Laufkorridor: erlaubte Fläche aus einer Mittellinie mit Breite pro Punkt und (oben) einem Terrassen-Polygon mit Aussparungen.
// Verlässt die Figur die Fläche, kommt sie auf die nächste erlaubte Stelle zurück und gleitet am Rand weiter.
const seg = (x, z, a, b) => { const bx = b[0] - a[0], bz = b[1] - a[1], l2 = bx * bx + bz * bz, t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * bx + (z - a[1]) * bz) / l2)) : 0; return [a[0] + bx * t, a[1] + bz * t, t]; };
const imPolygon = (x, z, P) => { let in_ = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < ((P[j][0] - P[i][0]) * (z - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) in_ = !in_; return in_; };
const amRand = (x, z, P) => { let b = 1e9, o = null; for (let i = 0; i < P.length; i++) { const q = seg(x, z, P[i], P[(i + 1) % P.length]), d = Math.hypot(x - q[0], z - q[1]); if (d < b) { b = d; o = q; } } return [o[0], o[1], b]; };

export class Korridor {
  /** linie: [[x, z, halbeBreite]], polygon: [[x,z]], loecher: [[[x,z]]], ziel: Wegpunkte zum Ziel */
  constructor({ linie = [], polygon = null, loecher = [], ziel }) { this.linie = linie; this.polygon = polygon; this.loecher = loecher; this.ziel = ziel || linie; }
  inLinie(x, z) { const L = this.linie; for (let i = 0; i < L.length - 1; i++) { const q = seg(x, z, L[i], L[i + 1]), r = L[i][2] + (L[i + 1][2] - L[i][2]) * q[2]; if (Math.hypot(x - q[0], z - q[1]) <= r + 1e-6) return true; } return false; }
  inPolygon(x, z) { return !!this.polygon && imPolygon(x, z, this.polygon) && !this.loecher.some((l) => imPolygon(x, z, l)); }
  drin(x, z) { return this.inLinie(x, z) || this.inPolygon(x, z); }
  /** nächste erlaubte Stelle */
  naechste(x, z) {
    if (this.drin(x, z)) return [x, z]; let b = 1e9, o = [x, z]; const nimm = (a, c) => { const d = Math.hypot(a - x, c - z); if (d < b && this.drin(a, c)) { b = d; o = [a, c]; } }, E = 0.002, L = this.linie;
    for (let i = 0; i < L.length - 1; i++) { const q = seg(x, z, L[i], L[i + 1]), r = L[i][2] + (L[i + 1][2] - L[i][2]) * q[2] - E, d = Math.hypot(x - q[0], z - q[1]) || 1; nimm(q[0] + ((x - q[0]) / d) * r, q[1] + ((z - q[1]) / d) * r); }
    if (this.polygon) for (const P of [this.polygon, ...this.loecher]) for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length], q = seg(x, z, a, c), l = Math.hypot(c[0] - a[0], c[1] - a[1]), nx = (-(c[1] - a[1]) / l) * E, nz = ((c[0] - a[0]) / l) * E; nimm(q[0] + nx, q[1] + nz); nimm(q[0] - nx, q[1] - nz); for (const s of [-E, E]) for (const t of [-E, E]) nimm(q[0] + s, q[1] + t); }
    return o;
  }
  /** Schritt mit Gleiten. Liefert neue Position [x, z] */
  bewege(x, z, dx, dz) {
    const L = Math.hypot(dx, dz); if (L < 1e-7) return [x, z];
    if (this.drin(x + dx, z + dz)) return [x + dx, z + dz];
    let p = this.naechste(x + dx, z + dz); const kam = Math.hypot(p[0] - x, p[1] - z);
    if (kam > L * 1.02) { const k = L / kam, q = [x + (p[0] - x) * k, z + (p[1] - z) * k]; p = this.drin(...q) ? q : [x, z]; }
    // Frontal gegen die Wand oder in einer Ecke: wer ungefähr zum Ziel drückt, wird dem Weg entlang weitergeführt
    if (Math.hypot(p[0] - x, p[1] - z) < L * 0.55) for (const v of [2.5, 1.2, 4]) {
      const [ax, az, rest] = this.richtung(x, z, v), m = (dx * ax + dz * az) / L; if (m < 0.12 || rest < 0.4) continue; const k = L * Math.min(0.75, m * 1.6);
      for (const w of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4]) { const c = Math.cos(w), n = Math.sin(w), q = [x + (ax * c - az * n) * k, z + (ax * n + az * c) * k]; if (this.drin(...q)) return q; }
    }
    return p;
  }
  /** Einheitsvektor Richtung Ziel entlang der Wegpunkte */
  richtung(x, z, vor = 2.5) { const p = this.voraus(x, z, vor), d = Math.hypot(p[0] - x, p[1] - z) || 1; return [(p[0] - x) / d, (p[1] - z) / d, d]; }
  /** Punkt auf dem Weg, «vor» Meter weiter */
  voraus(x, z, vor) {
    const Z = this.ziel; let b = 1e9, bi = 0, bt = 0; for (let i = 0; i < Z.length - 1; i++) { const q = seg(x, z, Z[i], Z[i + 1]), d = Math.hypot(x - q[0], z - q[1]); if (d < b - 1e-4) { b = d; bi = i; bt = q[2]; } }
    for (let i = bi, t = bt; i < Z.length - 1; i++, t = 0) { const l = Math.hypot(Z[i + 1][0] - Z[i][0], Z[i + 1][1] - Z[i][1]), rest = l * (1 - t); if (vor <= rest) { const k = t + vor / l; return [Z[i][0] + (Z[i + 1][0] - Z[i][0]) * k, Z[i][1] + (Z[i + 1][1] - Z[i][1]) * k]; } vor -= rest; }
    return [Z[Z.length - 1][0], Z[Z.length - 1][1]];
  }
}
