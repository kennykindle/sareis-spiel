// Geometrie-Baukasten: sammelt Dreiecke mit Farbe, Struktur-Koordinaten und Materialart.
// Bewusst ohne Three.js, damit der Bau in einem Hintergrund-Worker laufen kann.

// Materialarten im gemeinsamen Shader (siehe materials.js)
export const ART = { FARBE: 0, HOLZ: 1, FELS: 2, SCHNEE: 3, MAUER: 4, DIELEN: 5, PISTE: 6, GLAS: 7, NADEL: 8, STOFF: 9, METALL: 10 };

// --- Kleine Matrix- und Vektor-Helfer (4×4, spaltenweise wie Three.js) -----------------
const mal = (a, b) => {
  const o = new Array(16);
  for (let s = 0; s < 4; s++) for (let z = 0; z < 4; z++) o[s * 4 + z] = a[z] * b[s * 4] + a[4 + z] * b[s * 4 + 1] + a[8 + z] * b[s * 4 + 2] + a[12 + z] * b[s * 4 + 3];
  return o;
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const abst = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export class Geo {
  constructor() {
    this.k = 1024; this.v = 0; // Kapazität und Anzahl Eckpunkte
    this.p = new Float32Array(this.k * 3); this.n = new Int8Array(this.k * 4); this.c = new Uint8Array(this.k * 4); this.u = new Float32Array(this.k * 2); this.t = new Uint8Array(this.k * 4);
    this.m = Geo.T(0, 0, 0); this.stapel = [];
    this.teil = 0; this.reg = 0; // Körperteil- und Farbfeld-Nummer bei Figuren
    this._r = 1;
  }
  wachse() { this.k *= 2; for (const [n, T, s] of [['p', Float32Array, 3], ['n', Int8Array, 4], ['c', Uint8Array, 4], ['u', Float32Array, 2], ['t', Uint8Array, 4]]) { const a = new T(this.k * s); a.set(this[n]); this[n] = a; } }
  rnd() { this._r = (this._r * 16807) % 2147483647; return this._r / 2147483647; }
  push(...ms) { this.stapel.push(this.m); for (const m of ms) this.m = mal(this.m, m); return this; }
  pop() { this.m = this.stapel.pop(); return this; }
  static T(x, y, z) { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]; }
  static RY(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }
  static RX(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }
  static RZ(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
  static S(x, y = x, z = x) { return [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]; }

  get tris() { return this.v / 3; }

  /** Ein Dreieck. pts: 3×[x,y,z]; o: {f: Farbe, art, uv: 3×[u,v], n: 3×Normalen, z: Zufallswert 0..1, reg: Farbbereich} */
  tri(a, b, c, o) {
    if (this.v + 3 > this.k) this.wachse();
    const m = this.m, q = [a, b, c], P = this.p, j = this.v;
    for (let i = 0; i < 3; i++) { const [x, y, z] = q[i], k = (j + i) * 3; P[k] = m[0] * x + m[4] * y + m[8] * z + m[12]; P[k + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; P[k + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; }
    let nx, ny, nz;
    if (!o.n) {
      const k = j * 3, ax = P[k + 3] - P[k], ay = P[k + 4] - P[k + 1], az = P[k + 5] - P[k + 2], bx = P[k + 6] - P[k], by = P[k + 7] - P[k + 1], bz = P[k + 8] - P[k + 2];
      nx = ay * bz - az * by; ny = az * bx - ax * bz; nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    }
    const uv = o.uv, zz = Math.round((o.z ?? 0.5) * 255);
    for (let i = 0; i < 3; i++) {
      const e = (j + i) * 4;
      if (o.n) { const [x, y, z] = o.n[i]; nx = m[0] * x + m[4] * y + m[8] * z; ny = m[1] * x + m[5] * y + m[9] * z; nz = m[2] * x + m[6] * y + m[10] * z; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l; }
      this.n[e] = Math.round(nx * 127); this.n[e + 1] = Math.round(ny * 127); this.n[e + 2] = Math.round(nz * 127);
      const f = o.fs ? o.fs[i] : o.f; for (let k = 0; k < 3; k++) this.c[e + k] = Math.round(Math.sqrt(Math.min(1, Math.max(0, f[k]))) * 255);
      this.c[e + 3] = o.ao ? Math.round(o.ao[i] * 255) : 255;
      const w = (j + i) * 2; if (uv) { this.u[w] = uv[i][0]; this.u[w + 1] = uv[i][1]; } else { this.u[w] = i ? 1 : 0; this.u[w + 1] = i > 1 ? 1 : 0; }
      this.t[e] = o.art || 0; this.t[e + 1] = zz; this.t[e + 2] = this.teil; this.t[e + 3] = o.reg ?? this.reg;
    }
    this.v += 3;
  }
  /** Viereck a→b (u-Richtung) →c→d, unterteilt in nu×nv Felder, uv in Metern */
  quad(a, b, c, d, o) {
    const nu = o.nu || 1, nv = o.nv || 1, lu = abst(a, b), lv = abst(a, d), u0 = o.u0 ?? 0, v0 = o.v0 ?? 0;
    const P = (i, j) => { const s = i / nu, t = j / nv; return [0, 1, 2].map((k) => (a[k] * (1 - s) + b[k] * s) * (1 - t) + (d[k] * (1 - s) + c[k] * s) * t); };
    const Q = (i, j) => (o.dreh ? [v0 + (j / nv) * lv, u0 + (i / nu) * lu] : [u0 + (i / nu) * lu, v0 + (j / nv) * lv]);
    const oo = { ...o };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const p = P(i, j), q = P(i + 1, j), r = P(i + 1, j + 1), s = P(i, j + 1), A = Q(i, j), B = Q(i + 1, j), C = Q(i + 1, j + 1), D = Q(i, j + 1);
      oo.uv = [A, B, C]; this.tri(p, q, r, oo); oo.uv = [A, C, D]; this.tri(p, r, s, oo);
    }
  }
  /** Quader mit Mittelpunkt (x,y,z); Faserrichtung entlang der längsten Kante; ohne: Seiten weglassen ('u','o','l','r','v','h') */
  box(x, y, z, w, h, d, o) {
    const X = w / 2, Y = h / 2, Z = d / 2, ohne = o.ohne || '', s = o.seg || 1e9;
    const L = w >= h && w >= d ? 0 : h >= d ? 1 : 2;
    const u0 = this.rnd() * 40, v0 = this.rnd() * 7, z0 = o.z ?? this.rnd(), k = [w, h, d];
    const Q = (a, b, c, e, au, av) => this.quad(a, b, c, e, { ...o, nu: Math.max(1, Math.round(k[au] / s)), nv: Math.max(1, Math.round(k[av] / s)), u0, v0, z: z0, dreh: L === av });
    this.push(Geo.T(x, y, z));
    if (!ohne.includes('v')) Q([-X, -Y, Z], [X, -Y, Z], [X, Y, Z], [-X, Y, Z], 0, 1);
    if (!ohne.includes('h')) Q([X, -Y, -Z], [-X, -Y, -Z], [-X, Y, -Z], [X, Y, -Z], 0, 1);
    if (!ohne.includes('r')) Q([X, -Y, Z], [X, -Y, -Z], [X, Y, -Z], [X, Y, Z], 2, 1);
    if (!ohne.includes('l')) Q([-X, -Y, -Z], [-X, -Y, Z], [-X, Y, Z], [-X, Y, -Z], 2, 1);
    if (!ohne.includes('o')) Q([-X, Y, Z], [X, Y, Z], [X, Y, -Z], [-X, Y, -Z], 0, 2);
    if (!ohne.includes('u')) Q([-X, -Y, -Z], [X, -Y, -Z], [X, -Y, Z], [-X, -Y, Z], 0, 2);
    this.pop();
  }
  /** Balken von a nach b mit Breite w (quer) und Höhe h (Richtung oben) */
  balken(a, b, w, h, o) {
    const L = abst(a, b), x = norm(sub(b, a)), oben = o.oben || (Math.abs(x[1]) > 0.95 ? [0, 0, 1] : [0, 1, 0]);
    const z = norm(kreuz(x, oben)), y = kreuz(z, x);
    this.push([...x, 0, ...y, 0, ...z, 0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, 1]); this.box(0, 0, 0, L, h, w, o); this.pop();
  }
  /** Verbindet Ringe gleicher Punktzahl zu einer Hülle. ringe: Array von Array von [x,y,z] (gegen den Uhrzeigersinn von oben) */
  loft(ringe, o) {
    const n = ringe[0].length, ok = (p, q) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 1e-5;
    for (let r = 0; r < ringe.length - 1; r++) {
      const oo = o.ring ? { ...o, ...(o.ring(r) || {}) } : o;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, a = ringe[r][i], b = ringe[r][j], c = ringe[r + 1][j], d = ringe[r + 1][i];
        const u = i * 0.2, v = r * 0.3, e = { ...oo, ...(o.seite ? o.seite(i, r) || {} : {}) };
        if ((i + r) & 1 && !o.gleich) {
          if (ok(a, b)) { e.uv = [[u, v], [u + 0.2, v], [u, v + 0.3]]; this.tri(a, b, d, e); }
          if (ok(c, d)) { e.uv = [[u + 0.2, v], [u + 0.2, v + 0.3], [u, v + 0.3]]; this.tri(b, c, d, e); }
        } else {
          if (ok(a, b)) { e.uv = [[u, v], [u + 0.2, v], [u + 0.2, v + 0.3]]; this.tri(a, b, c, e); }
          if (ok(c, d)) { e.uv = [[u, v], [u + 0.2, v + 0.3], [u, v + 0.3]]; this.tri(a, c, d, e); }
        }
      }
    }
    if (o.boden) this.faecher(ringe[0].slice().reverse(), o);
    if (o.deckel) this.faecher(ringe[ringe.length - 1], { ...o, ...(typeof o.deckel === 'object' ? o.deckel : {}) });
  }
  /** Gefülltes Vieleck */
  faecher(r, o) { for (let i = 1; i < r.length - 1; i++) this.tri(r[0], r[i], r[i + 1], o); }
  /** Zylinder / Kegelstumpf senkrecht */
  zyl(x, y, z, r0, r1, h, n, o) {
    const R = (r, yy) => Array.from({ length: n }, (_, i) => { const a = (-i / n) * 6.28318 + (o.phase || 0); return [x + Math.cos(a) * r, yy, z + Math.sin(a) * r]; });
    this.loft([R(r0, y), R(r1, y + h)], { deckel: true, gleich: true, ...o });
  }
  /** Rohr entlang von Punkten */
  rohr(pts, r, n, o) {
    const ringe = pts.map((p, i) => {
      const t = norm(sub(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)])), s = norm(kreuz(t, Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), q = kreuz(s, t);
      return Array.from({ length: n }, (_, k) => { const w = (k / n) * 6.28318; return [0, 1, 2].map((j) => p[j] + (s[j] * Math.cos(w) + q[j] * Math.sin(w)) * r); });
    });
    this.loft(ringe, { gleich: true, boden: true, deckel: true, ...o });
  }
  /** Weiche Fläche: pos = [[x,y,z]], idx = [i,j,k,...]; weich 0 = kantig, 1 = glatt */
  netz(pos, idx, o) {
    const w = o.weich ?? 0.6, N = pos.map(() => [0, 0, 0]), F = [];
    for (let i = 0; i < idx.length; i += 3) {
      const a = pos[idx[i]], f = kreuz(sub(pos[idx[i + 1]], a), sub(pos[idx[i + 2]], a));
      F.push(norm(f)); for (let k = 0; k < 3; k++) { const q = N[idx[i + k]]; q[0] += f[0]; q[1] += f[1]; q[2] += f[2]; }
    }
    for (let i = 0; i < N.length; i++) N[i] = norm(N[i]);
    for (let i = 0; i < idx.length; i += 3) {
      const ids = [idx[i], idx[i + 1], idx[i + 2]], f = F[i / 3];
      const n = ids.map((k) => [f[0] + (N[k][0] - f[0]) * w, f[1] + (N[k][1] - f[1]) * w, f[2] + (N[k][2] - f[2]) * w]);
      const P = ids.map((k) => pos[k]), e = { ...o, ...(o.pro ? o.pro(i / 3, P, { x: f[0], y: f[1], z: f[2] }, ids) : {}) };
      e.n = n; e.uv = o.uvs ? ids.map((k) => o.uvs[k]) : P.map((q) => [q[0], q[2]]); this.tri(P[0], P[1], P[2], e);
    }
  }
  /** Fertige Rohdaten (übertragbar zwischen Worker und Seite). Farbe gamma-kodiert, A = Umgebungsschatten */
  roh() {
    const v = this.v, r = { v, p: this.p.slice(0, v * 3), n: this.n.slice(0, v * 4), c: this.c.slice(0, v * 4), u: this.u.slice(0, v * 2), t: this.t.slice(0, v * 4) };
    this.p = this.n = this.c = this.u = this.t = null; return r;
  }
}
/** Farbe leicht variieren */
export const vari = (f, r, s = 0.08) => { const k = 1 + (r() * 2 - 1) * s; return f.map((v) => Math.min(0.97, v * k)); };
export const misch = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
