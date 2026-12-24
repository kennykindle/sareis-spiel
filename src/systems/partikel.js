// Kleine Effekte mit wenigen Zeichenaufrufen: Bodenzeichen (Kontaktschatten, Fussspuren, Pfeile), Schneewölkchen, Atem, Konfetti, Schneefall.
import { ConeGeometry, InstancedBufferGeometry, InstancedBufferAttribute, BufferGeometry, BufferAttribute, Mesh, Points, ShaderMaterial, DynamicDrawUsage, Sphere, Vector3 } from 'three';
import { ZEIT_U } from '../world/materials.js';
const GROSS = new Sphere(new Vector3(), 1e6);
export const ZEICHEN = { schatten: 0, spur: 1, pfeil: 2, ring: 3 };
export class Bodenzeichen {
  constructor(max) {
    this.max = max; const g = new InstancedBufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, -1, 0, -1]), 3));
    this.a = new InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(DynamicDrawUsage); this.b = new InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(DynamicDrawUsage); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b); g.boundingSphere = GROSS; g.instanceCount = 0; this.g = g;
    this.mesh = new Mesh(g, new ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: ZEIT_U,
      vertexShader: 'attribute vec4 iA, iB; varying vec2 vU; varying vec2 vD; void main(){ vU = position.xz; vD = iB.zw; float c = cos(iB.y), s = sin(iB.y); vec2 p = position.xz * vec2(iA.w, iB.x); p = vec2(p.x * c + p.y * s, -p.x * s + p.y * c); gl_Position = projectionMatrix * viewMatrix * vec4(iA.x + p.x, iA.y, iA.z + p.y, 1.0); }',
      fragmentShader: `varying vec2 vU; varying vec2 vD; uniform float uZeit;
        float pfeil(vec2 p, float w){ float d = abs(abs(p.x) * 0.72 + p.y * 0.72 - 0.30); return smoothstep(w, w - 0.08, d) * step(abs(p.x), 0.78) * step(-0.75, p.y); }
        void main(){ int t = int(vD.x + 0.5); float a = 0.0; vec3 c = vec3(0.0); float r = length(vU);
          if (t == 0) { a = smoothstep(1.0, 0.1, r); a *= a; c = vec3(0.16, 0.18, 0.34); }
          else if (t == 1) { vec2 p = vU * vec2(1.0, 1.0); float s = smoothstep(1.0, 0.7, length(p * vec2(1.25, 1.0))); s *= 1.0 - 0.45 * smoothstep(0.10, 0.0, abs(p.y + 0.18)); a = s * 0.55; c = vec3(0.46, 0.53, 0.76); }
          else if (t == 2) { a = pfeil(vU, 0.24); c = mix(vec3(0.282, 0.380, 0.835), vec3(1.0), smoothstep(0.7, 1.0, vD.y) * 0.25); a = max(a, 0.30 * smoothstep(1.0, 0.0, r) * vD.y); }
          else { float d = abs(r - 0.80); a = smoothstep(0.13, 0.05, d) * 0.9 + 0.16 * smoothstep(0.85, 0.2, r); c = t == 4 ? vec3(0.95, 0.36, 0.65) : vec3(0.36, 0.47, 0.95); } // Ring: 3 blau, 4 pink
          a *= vD.y; if (a < 0.004) discard; gl_FragColor = vec4(c, a); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.n = 0; this.spuren = []; this.si = 0;
  }
  start() { this.n = 0; }
  /** x,y,z, halbe Breite, halbe Länge, Drehung, Art, Deckkraft */
  zeichne(x, y, z, b, l, dreh, art, alpha) { if (this.n >= this.max || alpha <= 0.004) return; const i = this.n++ * 4; this.a.array.set([x, y, z, b], i); this.b.array.set([l, dreh, art, alpha], i); }
  spur(x, y, z, dreh, t) { const s = { x, y, z, dreh, t }; if (this.spuren.length < 70) this.spuren.push(s); else this.spuren[this.si++ % 70] = s; }
  ende(t) { for (const s of this.spuren) this.zeichne(s.x, s.y, s.z, 0.085, 0.17, s.dreh, 1, Math.min(1, (26 - (t - s.t)) / 8)); this.g.instanceCount = this.n; this.a.needsUpdate = this.b.needsUpdate = true; }
}
export class Funken {
  constructor(max = 320) {
    this.max = max; this.i = 0; const g = new BufferGeometry(), A = (n) => { const a = new BufferAttribute(new Float32Array(max * n), n).setUsage(DynamicDrawUsage); return a; };
    g.setAttribute('position', this.p = A(3)); g.setAttribute('v', this.v = A(3)); g.setAttribute('d', this.d = A(4)); g.setAttribute('f', this.f = A(3)); g.boundingSphere = GROSS; this.d.array.fill(-99);
    this.u = { ...ZEIT_U, uPx: { value: 800 } };
    this.mesh = new Points(g, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: `attribute vec3 v, f; attribute vec4 d; uniform float uZeit, uPx; varying vec3 vF; varying vec3 vK; void main(){ float t = uZeit - d.x, k = t / d.y; vF = f; if (t < 0.0 || k > 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; return; }
        vec3 p = position; float g = d.z; if (d.w < 0.5) { p += v * (1.0 - exp(-t * 3.0)) / 3.0; p.y -= 0.5 * t * t; g *= 0.6 + 1.1 * k; } else if (d.w < 1.5) { p += v * (1.0 - exp(-t * 1.6)) / 1.6; p.y += 0.10 * t; g *= 0.5 + 1.6 * k; } else { p += v * (1.0 - exp(-t * 1.5)) / 1.5; p.y -= 0.85 * t * smoothstep(0.0, 1.2, t); p.x += sin(t * 3.0 + d.x * 40.0) * 0.14; p.z += cos(t * 2.4 + v.x * 9.0) * 0.14; }
        vK = vec3(k, d.w, t * (5.0 + fract(v.x * 7.0) * 6.0) + v.z * 9.0); vec4 q = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * q; gl_PointSize = clamp(g * uPx * projectionMatrix[1][1] / -q.z, 1.0, 90.0); }`,
      fragmentShader: `varying vec3 vF; varying vec3 vK; void main(){ vec2 u = gl_PointCoord * 2.0 - 1.0; float a; if (vK.y > 1.5) { float w = vK.z, c = cos(w), s = sin(w); u = vec2(u.x * c - u.y * s, u.x * s + u.y * c); float kipp = 0.25 + 0.75 * abs(sin(w * 0.7)); if (abs(u.x) > 0.62 || abs(u.y) > 0.40 * kipp) discard; a = smoothstep(1.0, 0.85, vK.x); } else { a = smoothstep(1.0, 0.15, length(u)); a *= a * (1.0 - vK.x) * (vK.y < 0.5 ? 0.85 : 0.42); } if (a < 0.01) discard; gl_FragColor = vec4(vF, a); }` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 6;
  }
  neu(x, y, z, vx, vy, vz, dauer, groesse, art, farbe = [0.97, 0.97, 1]) { const i = this.i++ % this.max; this.p.setXYZ(i, x, y, z); this.v.setXYZ(i, vx, vy, vz); this.d.setXYZW(i, ZEIT_U.uZeit.value, dauer, groesse, art); this.f.setXYZ(i, ...farbe); this.p.needsUpdate = this.v.needsUpdate = this.d.needsUpdate = this.f.needsUpdate = true; }
  schnee(x, y, z, n = 5, k = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = (0.4 + Math.random() * 0.7) * k; this.neu(x, y + 0.05, z, Math.cos(a) * s, 0.7 + Math.random() * 0.9 * k, Math.sin(a) * s, 0.45 + Math.random() * 0.3, 0.13 + Math.random() * 0.12, 0); } }
  atem(p, dreh) { for (let i = 0; i < 2; i++) this.neu(p.x, p.y, p.z, Math.sin(dreh) * 0.45 + (Math.random() - 0.5) * 0.1, 0.12, Math.cos(dreh) * 0.45 + (Math.random() - 0.5) * 0.1, 1.5 + Math.random() * 0.5, 0.17, 1); }
  konfetti(n) { const F = [[0.28, 0.38, 0.84], [1, 1, 1], [0.96, 0.76, 0.2], [0.89, 0.33, 0.56], [0.15, 0.66, 0.63], [0.93, 0.45, 0.16]]; for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1; this.neu(33.8, 2.7, -6 + s * 2.6, -4 - Math.random() * 9, 4.0 + Math.random() * 4.5, -s * 1.5 + (Math.random() - 0.5) * 9, 4 + Math.random() * 2, 0.12, 2, F[(Math.random() * F.length) | 0]); } }
}
/** Schwebende blaue Spitze: zeigt auf das Ziel der Mission, klein auch über der Spielfigur */
export function zeiger(groesse, immer = false, farbe = [0.300, 0.405, 0.880]) {
  const g = new ConeGeometry(0.62 * groesse, 0.95 * groesse, 4).toNonIndexed(); g.rotateX(Math.PI); g.computeVertexNormals(); g.translate(0, 0.475 * groesse, 0);
  const m = new Mesh(g, new ShaderMaterial({ depthTest: !immer, transparent: true, uniforms: { uA: { value: 1 }, uF: { value: farbe } }, vertexShader: 'varying vec3 vN; void main(){ vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 vN; uniform float uA; uniform vec3 uF; void main(){ float l = 0.80 + 0.26 * dot(normalize(vN), normalize(vec3(-0.45, 0.65, 0.6))); vec3 c = uF * l; c = mix(c, vec3(1.0), step(0.9, vN.y) * 0.92); gl_FragColor = vec4(c, uA); }' }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = immer ? 9 : 4; return m;
}
export function schneefall(n = 240) {
  const g = new BufferGeometry(), p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) p[i] = Math.random(); g.setAttribute('position', new BufferAttribute(p, 3)); g.boundingSphere = GROSS; const u = { ...ZEIT_U, uPx: { value: 800 } };
  const m = new Points(g, new ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `uniform float uZeit, uPx; varying float vA; void main(){ vec3 B = vec3(44.0, 26.0, 44.0), q = position * B; q.y -= uZeit * (0.75 + position.x * 0.5); q.x += uZeit * 0.45 + sin(uZeit * 0.6 + position.z * 30.0) * 0.6; vec3 m = cameraPosition + vec3(-viewMatrix[0][2], -viewMatrix[1][2], -viewMatrix[2][2]) * 20.0; vec3 w = mod(q - m, B) - B * 0.5; vec4 v = viewMatrix * vec4(m + w, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = clamp((0.045 + position.y * 0.03) * uPx * projectionMatrix[1][1] / -v.z, 1.0, 9.0); vA = smoothstep(3.0, 7.0, -v.z) * (1.0 - smoothstep(30.0, 42.0, -v.z)); }`,
    fragmentShader: 'varying float vA; void main(){ float a = smoothstep(0.5, 0.15, length(gl_PointCoord - 0.5)) * vA * 0.75; if (a < 0.01) discard; gl_FragColor = vec4(1.0, 1.0, 1.0, a); }' }));
  m.frustumCulled = false; m.renderOrder = 7; m.userData.u = u; return m;
}
