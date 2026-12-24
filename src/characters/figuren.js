// Zeichnet beliebig viele Figuren mit wenigen Zeichenaufrufen: Alle Gelenkstellungen und Farben stehen in einer
// kleinen Datentextur (eine Zeile pro Figur), der Shader setzt daraus die Körper zusammen.
import { DataTexture, RGBAFormat, FloatType, NearestFilter, InstancedBufferGeometry, InstancedBufferAttribute, DynamicDrawUsage, Mesh, ShaderMaterial, GreaterDepth, Sphere, Vector3 } from 'three';
import { alsGeometrie } from '../world/lader.js';
import { weltMaterial } from '../world/materials.js';
import { TEILE, GELENKE, ELTERN, FELD, ANZAHL_FELDER } from './figure.js';

const NT = TEILE.length, BREITE = NT * 3 + ANZAHL_FELDER;
const eltern = TEILE.map((t) => TEILE.indexOf(ELTERN[t])), versatz = TEILE.map((t, i) => { const g = GELENKE[t], e = eltern[i] >= 0 ? GELENKE[TEILE[eltern[i]]] : [0, 0, 0]; return g.map((v, k) => v - e[k]); });
const POSE_GLSL = `uniform highp sampler2D tPose; attribute float iZeile;
mat4 knochen(int t){ int z = int(iZeile + 0.5); vec4 a = texelFetch(tPose, ivec2(t * 3, z), 0), b = texelFetch(tPose, ivec2(t * 3 + 1, z), 0), c = texelFetch(tPose, ivec2(t * 3 + 2, z), 0);
  return mat4(a.x, b.x, c.x, 0.0, a.y, b.y, c.y, 0.0, a.z, b.z, c.z, 0.0, a.w, b.w, c.w, 1.0); }`;

/** Eine Körperhaltung: Verschiebung und Drehwinkel [rx, ry, rz] je Gelenk */
export class Pose {
  constructor() { this.w = new Float32Array(NT * 3); this.ort = new Float32Array(3); TEILE.forEach((t, i) => { this[t] = this.w.subarray(i * 3, i * 3 + 3); }); }
  leer() { this.w.fill(0); this.ort.fill(0); return this; }
  /** mischt eine zweite Haltung dazu */
  misch(p, k) { for (let i = 0; i < this.w.length; i++) this.w[i] += (p.w[i] - this.w[i]) * k; for (let i = 0; i < 3; i++) this.ort[i] += (p.ort[i] - this.ort[i]) * k; return this; }
}

export class Figuren {
  constructor(max) {
    this.max = max; this.d = new Float32Array(BREITE * 4 * max); this.netze = [];
    this.tex = new DataTexture(this.d, BREITE, max, RGBAFormat, FloatType); this.tex.minFilter = this.tex.magFilter = NearestFilter; this.tex.needsUpdate = true;
    const u = { tPose: { value: this.tex } };
    this.material = weltMaterial({ key: 'figur', uniforms: u, vertexPars: POSE_GLSL, normal: 'mat4 kn = knochen(int(art.z + 0.5)); objectNormal = mat3(kn) * objectNormal;',
      vertex: `transformed = (kn * vec4(transformed, 1.0)).xyz; { int f = int(art.w + 0.5); if (f > 0) vFarbe.rgb = farbe.rgb * farbe.rgb * texelFetch(tPose, ivec2(${NT * 3 - 1} + f, int(iZeile + 0.5)), 0).rgb; } vArt.z = 0.0;` });
    this.tiefe = new ShaderMaterial({ uniforms: u, colorWrite: false, vertexShader: `attribute vec4 art; ${POSE_GLSL} void main(){ gl_Position = projectionMatrix * viewMatrix * knochen(int(art.z + 0.5)) * vec4(position, 1.0); }`, fragmentShader: 'void main(){}' });
    this.M = Array.from({ length: NT }, () => new Float32Array(12)); this.wurzel = new Float32Array(12);
  }
  /** Netz für eine Liste von Zeilen (aufsteigend). Liefert Mesh und Schatten-Zwilling */
  netz(roh, zeilen, name, schatten) {
    const b = alsGeometrie(roh), g = new InstancedBufferGeometry(); for (const k in b.attributes) g.setAttribute(k, b.attributes[k]);
    g.setAttribute('iZeile', new InstancedBufferAttribute(Float32Array.from(zeilen), 1).setUsage(DynamicDrawUsage)); g.instanceCount = zeilen.length; g.boundingSphere = new Sphere(new Vector3(), 1e5);
    // schatten: gröbere Geometrie für den Schattenwurf, false = keiner
    let gs = g; if (schatten) { const c = alsGeometrie(schatten); gs = new InstancedBufferGeometry(); for (const k in c.attributes) gs.setAttribute(k, c.attributes[k]); gs.setAttribute('iZeile', g.attributes.iZeile); gs.instanceCount = zeilen.length; gs.boundingSphere = g.boundingSphere; }
    const m = new Mesh(g, this.material), z = new Mesh(gs, this.tiefe); z.userData.aus = schatten === false; z.visible = schatten !== false; m.name = name; m.receiveShadow = true; m.frustumCulled = z.frustumCulled = false; m.userData.zeilen = zeilen; m.renderOrder = 2;
    const e = { mesh: m, zwilling: z, zeilen, geo: g, geoS: gs }; this.netze.push(e); return e;
  }
  /** Umriss für Stellen, an denen Dach oder Bar die Figur verdeckt. Wird nach der Welt und vor den Figuren gezeichnet; knappe Verdeckung (unter 1 m) zählt nicht */
  silhouette(e, farbe) {
    const m = new Mesh(e.geo, new ShaderMaterial({ uniforms: { tPose: { value: this.tex } }, depthFunc: GreaterDepth, depthWrite: false,
      vertexShader: `attribute vec4 art; ${POSE_GLSL} void main(){ vec4 v = viewMatrix * knochen(int(art.z + 0.5)) * vec4(position, 1.0); gl_Position = projectionMatrix * v; vec4 q = projectionMatrix * vec4(v.xyz * (1.0 - 1.0 / length(v.xyz)), 1.0); gl_Position.z = q.z / q.w * gl_Position.w; }`,
      fragmentShader: `void main(){ gl_FragColor = vec4(${farbe.map((v) => v.toFixed(3)).join(', ')}, 1.0); }` }));
    m.frustumCulled = false; m.renderOrder = 1; m.name = e.mesh.name + '-umriss'; m.userData.ohneAO = true; return m;
  }
  farben(zeile, f) { for (const k in FELD) { const c = f[k] || [0.5, 0.5, 0.5]; this.d.set([...c, 1], (zeile * BREITE + NT * 3 + FELD[k] - 1) * 4); } this.tex.needsUpdate = true; }
  /** Setzt eine Figur. basis: optionale 3×4-Matrix (z. B. Sessel), sonst Ort und Drehung um y */
  setze(zeile, x, y, z, dreh, gr, P, basis) {
    const W = this.wurzel, c = Math.cos(dreh) * gr, s = Math.sin(dreh) * gr;
    W[0] = c; W[1] = 0; W[2] = s; W[3] = x; W[4] = 0; W[5] = gr; W[6] = 0; W[7] = y; W[8] = -s; W[9] = 0; W[10] = c; W[11] = z;
    if (basis) { const t = W.slice(); mul(basis, t, W); }
    for (let i = 0; i < NT; i++) {
      const v = versatz[i], w = P.w, a = w[i * 3], b = w[i * 3 + 1], d = w[i * 3 + 2], o = i === 0 ? P.ort : NULL, E = eltern[i] >= 0 ? this.M[eltern[i]] : W, M = this.M[i];
      const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b), cd = Math.cos(d), sd = Math.sin(d);
      // Rx * Ry * Rz: erst zur Seite, dann drehen, dann vor/zurück
      L[0] = cb * cd; L[1] = -cb * sd; L[2] = sb; L[3] = v[0] + o[0]; L[4] = sa * sb * cd + ca * sd; L[5] = ca * cd - sa * sb * sd; L[6] = -sa * cb; L[7] = v[1] + o[1]; L[8] = sa * sd - ca * sb * cd; L[9] = ca * sb * sd + sa * cd; L[10] = ca * cb; L[11] = v[2] + o[2];
      mul(E, L, M); this.d.set(M, (zeile * BREITE + i * 3) * 4);
    }
  }
  /** Weltposition eines Punktes am Körperteil der zuletzt gesetzten Figur */
  punkt(teil, x, y, z, aus) { const M = this.M[TEILE.indexOf(teil)]; aus.x = M[0] * x + M[1] * y + M[2] * z + M[3]; aus.y = M[4] * x + M[5] * y + M[6] * z + M[7]; aus.z = M[8] * x + M[9] * y + M[10] * z + M[11]; return aus; }
  fertig() { this.tex.needsUpdate = true; }
  /** Leeres Netz für eine Liste, die in jedem Bild neu gefüllt wird. nurSchatten: nur Schattenwurf */
  liste(roh, name, { nurSchatten = false } = {}) { const e = this.netz(roh, new Array(this.max).fill(0), name, nurSchatten ? undefined : false); e.geo.instanceCount = 0; e.n = 0; if (nurSchatten) { e.mesh.visible = false; e.nurSchatten = true; } return e; }
  static leere(e) { e.n = 0; }
  static nimm(e, zeile) { e.geo.attributes.iZeile.array[e.n++] = zeile; }
  static fertigeListe(e) { e.geo.instanceCount = e.n; const a = e.geo.attributes.iZeile; a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, e.n)); a.needsUpdate = true; if (e.nurSchatten) e.zwilling.visible = e.n > 0; else e.mesh.visible = e.n > 0; }
}
const L = new Float32Array(12), NULL = [0, 0, 0];
export function mul(a, b, o) {
  for (let r = 0; r < 3; r++) { const a0 = a[r * 4], a1 = a[r * 4 + 1], a2 = a[r * 4 + 2], a3 = a[r * 4 + 3]; for (let k = 0; k < 4; k++) o[r * 4 + k] = a0 * b[k] + a1 * b[4 + k] + a2 * b[8 + k] + (k === 3 ? a3 : 0); }
  return o;
}
