// Ein gemeinsames Material für fast alles: spart Draw Calls und hält den Look einheitlich.
import {
  DataTexture, RepeatWrapping, LinearMipmapLinearFilter, LinearFilter, RGBAFormat, UnsignedByteType,
  MeshLambertMaterial, ShaderChunk, Vector3, Color, ShaderMaterial, BackSide, Mesh, SphereGeometry,
  DirectionalLight, DoubleSide, FrontSide, Matrix4,
} from 'three';
import * as F from './farben.js';

const vec = (a) => new Vector3(...a);

// ---------------------------------------------------------------------------
// Strukturtextur, im Code erzeugt: R Holzmaserung, G Fels, B Wolken, A Schneekorn
// ---------------------------------------------------------------------------
let _detail, _normal;
export function detailTextur() {
  if (_detail) return _detail;
  const S = 512, d = new Uint8Array(S * S * 4);
  const h = (x, y, s) => { let k = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177); k = Math.imul(k ^ (k >>> 13), 1274126177); return ((k ^ (k >>> 16)) >>> 0) / 4294967296; };
  // kachelbares Rauschen: Gitter px × py
  const feld = (px, py, s) => {
    const o = new Float32Array(S * S);
    for (let y = 0; y < S; y++) {
      const fy = (y / S) * py, yi = fy | 0; let v = fy - yi; v = v * v * (3 - 2 * v); const y1 = (yi + 1) % py;
      for (let x = 0; x < S; x++) {
        const fx = (x / S) * px, xi = fx | 0; let u = fx - xi; u = u * u * (3 - 2 * u); const x1 = (xi + 1) % px;
        const a = h(xi, yi, s), b = h(x1, yi, s), c = h(xi, y1, s), e = h(x1, y1, s);
        o[y * S + x] = a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v;
      }
    }
    return o;
  };
  const g1 = feld(4, 64, 1), g2 = feld(10, 170, 2), g3 = feld(3, 14, 3), g4 = feld(40, 256, 9);
  const r1 = feld(6, 6, 4), r2 = feld(17, 17, 5), r3 = feld(48, 48, 6), r4 = feld(140, 140, 7);
  const w1 = feld(5, 5, 10), w2 = feld(13, 13, 11), w3 = feld(37, 37, 12), k1 = feld(180, 180, 13), k2 = feld(70, 70, 14);
  const B = (v) => Math.max(0, Math.min(255, v * 255));
  for (let i = 0; i < S * S; i++) {
    const m = g1[i] * 0.4 + g2[i] * 0.3 + g3[i] * 0.2 + g4[i] * 0.1;
    d[i * 4] = B((m - 0.5) * 1.9 + 0.5);
    const riss = 1 - Math.pow(1 - Math.abs(r1[i] * 0.6 + r2[i] * 0.4 - 0.5) * 2, 14) * 0.5;
    d[i * 4 + 1] = B(((r1[i] * 0.35 + r2[i] * 0.3 + r3[i] * 0.22 + r4[i] * 0.13 - 0.5) * 1.8 + 0.5) * riss);
    d[i * 4 + 2] = B((w1[i] * 0.5 + w2[i] * 0.32 + w3[i] * 0.18 - 0.5) * 1.8 + 0.5);
    d[i * 4 + 3] = B(((k1[i] * 0.6 + k2[i] * 0.4) - 0.5) * 1.5 + 0.5);
  }
  // Neigungen für feines Relief: RG Schnee, BA Fels
  const nd = new Uint8Array(S * S * 4), hs = new Float32Array(S * S), hf = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) { hs[i] = w2[i] * 5 + w3[i] * 2.2 + k2[i] * 0.8 + k1[i] * 0.35; hf[i] = r1[i] * 7 + r2[i] * 4.5 + r3[i] * 2.2 + r4[i] * 0.7; }
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, xp = y * S + ((x + 1) % S), xm = y * S + ((x + S - 1) % S), yp = ((y + 1) % S) * S + x, ym = ((y + S - 1) % S) * S + x, q = (v) => Math.max(0, Math.min(255, v * 127 + 128));
    nd[i * 4] = q((hs[xp] - hs[xm]) * 1.6); nd[i * 4 + 1] = q((hs[yp] - hs[ym]) * 1.6); nd[i * 4 + 2] = q((hf[xp] - hf[xm]) * 1.3); nd[i * 4 + 3] = q((hf[yp] - hf[ym]) * 1.3);
  }
  _normal = new DataTexture(nd, S, S, RGBAFormat, UnsignedByteType);
  _normal.wrapS = _normal.wrapT = RepeatWrapping; _normal.minFilter = LinearMipmapLinearFilter; _normal.magFilter = LinearFilter; _normal.generateMipmaps = true; _normal.anisotropy = 4; _normal.needsUpdate = true;
  const t = new DataTexture(d, S, S, RGBAFormat, UnsignedByteType);
  t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return (_detail = t);
}

// ---------------------------------------------------------------------------
// Himmel: dieselbe Funktion färbt Himmelskuppel UND Dunst, darum gibt es nie eine Weltkante
// ---------------------------------------------------------------------------
export const HIMMEL_U = {
  uZenit: { value: vec(F.invAces(F.LUFT.zenit)) },
  uMitte: { value: vec(F.invAces(F.LUFT.mitte)) },
  uHorizont: { value: vec(F.invAces(F.LUFT.horizont)) },
  uDunst: { value: vec(F.invAces(F.LUFT.dunst)) },
  uSonne: { value: vec(F.SONNE) },
  uDunstWeite: { value: 1500 },
};
export const HIMMEL_GLSL = /* glsl */`
uniform vec3 uZenit, uMitte, uHorizont, uDunst, uSonne; uniform float uDunstWeite;
vec3 himmel(vec3 d){
  float y = d.y;
  vec3 c = mix(uHorizont, uMitte, smoothstep(0.0, 0.24, y));
  c = mix(c, uZenit, smoothstep(0.20, 0.95, y));
  c = mix(c, uDunst, smoothstep(0.035, -0.05, y));
  float s = max(0.0, dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(uSonne.x, 0.0, uSonne.z))));
  c += vec3(1.10, 0.42, 0.08) * pow(s, 4.0) * exp(-abs(y) * 5.0);
  return c;
}`;

export function himmelsKuppel() {
  const m = new ShaderMaterial({
    side: BackSide, depthWrite: false, uniforms: HIMMEL_U,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `${HIMMEL_GLSL} varying vec3 vD;
      void main(){ vec3 d = normalize(vD); float s = max(0.0, dot(d, uSonne)); gl_FragColor = vec4(himmel(d) + vec3(9.0, 4.6, 1.5) * smoothstep(0.99955, 0.99975, s) + vec3(1.6, 0.62, 0.14) * pow(s, 260.0), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
  });
  const k = new Mesh(new SphereGeometry(10, 32, 24), m);
  k.frustumCulled = false; k.renderOrder = 1000; k.name = 'himmel'; k.userData.ohneAO = true;
  return k;
}

// ---------------------------------------------------------------------------
export const ZEIT_U = { uZeit: { value: 0 } };
/** Bewegte Schatten (Figuren, Sessel): eigene kleine Schattenkarte, siehe systems/schatten.js */
export const DYN_U = { tDyn: { value: null }, uDynM: { value: new Matrix4() }, uDynAn: { value: 0 }, uDynT: { value: 1 / 1024 } };
/** Ab dieser Distanz beginnt der Dunst */
export const DUNST_U = { uDunstAb: { value: 230 } };
const SCHATTEN_PROBEN = 12;

/** Kann die Grafik Tiefen direkt beim Lesen vergleichen? Der iPhone-Simulator kann es nicht und meldet überall Schatten. Dann vergleicht der Shader selbst */
export const TIEFENVERGLEICH = (() => {
  if (typeof location === 'undefined') return true; // in Tests ohne Browser
  if (new URLSearchParams(location.search).get('schatten') === 'hand') return false;
  try {
    const c = document.createElement('canvas'); c.width = c.height = 2; const g = c.getContext('webgl2'); if (!g) return true;
    const teil = (typ, text) => { const s = g.createShader(typ); g.shaderSource(s, '#version 300 es\n' + text); g.compileShader(s); return s; }, p = g.createProgram();
    g.attachShader(p, teil(g.VERTEX_SHADER, 'void main(){ gl_Position = vec4(vec2((gl_VertexID << 1) & 2, gl_VertexID & 2) * 2.0 - 1.0, 0.0, 1.0); }')); g.attachShader(p, teil(g.FRAGMENT_SHADER, 'precision highp float; uniform highp sampler2DShadow t; out vec4 o; void main(){ o = vec4(texture(t, vec3(0.5, 0.5, 0.25)), 0.0, 0.0, 1.0); }')); g.linkProgram(p);
    g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.DEPTH_COMPONENT24, 2, 2, 0, g.DEPTH_COMPONENT, g.UNSIGNED_INT, new Uint32Array(4).fill(0xffffffff)); for (const [k, v] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE], [g.TEXTURE_COMPARE_FUNC, g.LEQUAL]]) g.texParameteri(g.TEXTURE_2D, k, v);
    g.useProgram(p); g.drawArrays(g.TRIANGLES, 0, 3); const q = new Uint8Array(4); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, q); const gut = q[0] > 127 || g.isContextLost() || g.getError() !== 0; g.getExtension('WEBGL_lose_context')?.loseContext(); return gut;
  } catch { return true; }
})();

// weichere Schatten: mehr Proben auf der Vogel-Scheibe als Three.js standardmässig nimmt
const schattenChunk = TIEFENVERGLEICH ? ShaderChunk.shadowmap_pars_fragment.replace(
  /shadow = \(\s*texture\( shadowMap[\s\S]*?\) \* 0\.2;/,
  `shadow = 0.0; for (int q = 0; q < ${SCHATTEN_PROBEN}; q++) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( q, ${SCHATTEN_PROBEN}, phi ) * radius, shadowCoord.z ) ); shadow /= ${SCHATTEN_PROBEN}.0;`,
) : ShaderChunk.shadowmap_pars_fragment.replace(
  /float depth = textureLod\( shadowMap, shadowCoord\.xy, 0\.0 \)\.r;[\s\S]*?#endif/,
  `float phi = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) * 6.2831853; shadow = 0.0;
   for (int q = 0; q < 16; q++) { float w = float( q ) * 2.3999632 + phi; shadow += step( shadowCoord.z, textureLod( shadowMap, shadowCoord.xy + vec2( cos( w ), sin( w ) ) * sqrt( ( float( q ) + 0.5 ) / 16.0 ) * ( shadowRadius + 0.5 ) / shadowMapSize, 0.0 ).r ); } shadow /= 16.0;`,
);

const FRAG_PARS = /* glsl */`
uniform sampler2D tDetail, tRelief; uniform vec3 uSchneeSonne, uSchneeHimmel, uHimmelL, uBodenL, uWarmL, uKaltL; uniform float uZeit, uDunstAb, uDynAn, uDynT; uniform highp ${TIEFENVERGLEICH ? 'sampler2DShadow' : 'sampler2D'} tDyn; uniform mat4 uDynM;
varying vec4 vFarbe; varying vec2 vUvT; varying vec3 vWp; varying vec3 vArt;
${HIMMEL_GLSL}
float dynSchatten(vec3 p, vec3 n){
  if (uDynAn < 0.5) return 1.0;
  vec4 c = uDynM * vec4(p + n * 0.02, 1.0); vec3 s = c.xyz * 0.5 + 0.5; s.z -= 0.0012;
  if (any(lessThan(s.xy, vec2(0.0))) || any(greaterThan(s.xy, vec2(1.0))) || s.z > 1.0) return 1.0;
  float v = 0.0; for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) v += ${TIEFENVERGLEICH ? 'texture(tDyn, vec3(s.xy + vec2(float(i), float(j)) * uDynT * 1.15, s.z))' : 'step(s.z, textureLod(tDyn, s.xy + vec2(float(i), float(j)) * uDynT * 1.15, 0.0).r)'};
  return v / 9.0;
}
float hash1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
// Relief aus der Neigungstextur, auf die dominante Weltebene projiziert
vec3 relief(vec3 N, vec3 an, vec2 g){
  vec3 w = an.y > max(an.x, an.z) ? vec3(-g.x, 0.0, -g.y) : (an.x > an.z ? vec3(0.0, -g.y, -g.x) : vec3(-g.x, -g.y, 0.0));
  return normalize(N + (viewMatrix * vec4(w, 0.0)).xyz);
}`;

const FRAG_DETAIL = /* glsl */`
  int art = int(vArt.x + 0.5);
  vec3 alb = vFarbe.rgb; float ao = vFarbe.a, glas = 0.0, glanz = 0.0;
  vec3 gn = normalize(cross(dFdx(vWp), dFdy(vWp))); vec3 an = abs(gn);
  vec2 pw = an.y > max(an.x, an.z) ? vWp.xz : (an.x > an.z ? vWp.zy : vWp.xy);
  vec2 q1 = pw * 0.12, q2 = pw * 0.9;
  if (art == 1) { q1 = vUvT * vec2(0.14, 0.62) + vArt.y * vec2(3.1, 7.7); q2 = vUvT * vec2(0.5, 2.3) + vArt.y; }
  else if (art == 5) { float b = floor(vUvT.y / 0.145); q1 = vUvT * vec2(0.13, 0.7) + vec2(hash1(b) * 9.0, 0.0); q2 = vUvT * vec2(0.5, 2.6) + hash1(b + 3.0); }
  else if (art == 2) { q1 = pw * 0.055 + vArt.y; q2 = pw * 0.23; }
  else if (art == 4) { q1 = pw * vec2(0.22, 0.05); q2 = pw * 0.31; }
  vec4 d1 = texture2D(tDetail, q1), d2 = texture2D(tDetail, q2);
  float nah = 1.0 - smoothstep(30.0, 160.0, length(vViewPosition));
  if (art == 1) {
    float f = d1.r * 0.65 + d2.r * 0.35; alb *= mix(0.55, 1.50, f); alb = mix(alb, alb * vec3(1.05, 0.95, 0.84), d1.b);
  } else if (art == 5) {
    float v = vUvT.y / 0.145, b = floor(v), e = fract(v), w = fwidth(v);
    float fuge = 1.0 - smoothstep(0.03, 0.05 + w, min(e, 1.0 - e)); fuge *= clamp(0.35 / max(w, 0.001), 0.0, 1.0);
    float z = mix(hash1(b), 0.5, smoothstep(0.35, 1.1, w)); alb *= mix(0.82, 1.16, z) * mix(0.72, 1.28, d1.r * 0.6 + d2.r * 0.4); alb *= 1.28 - 0.58 * fuge;
  } else if (art == 2) {
    float f = d1.g * 0.6 + d2.g * 0.4; alb *= mix(0.74, 1.28, f); alb = mix(alb, alb * vec3(1.10, 0.97, 0.84), d1.b * 0.8);
    normal = relief(normal, an, ((texture2D(tRelief, pw * 0.05).ba - 0.5) * 0.9 + (texture2D(tRelief, pw * 0.21).ba - 0.5) * 0.7) * mix(0.35, 1.0, nah));
  } else if (art == 3) {
    alb *= mix(vec3(1.02, 1.0, 0.975), vec3(0.85, 0.90, 1.02), smoothstep(0.36, 0.80, d1.b) * 0.85);
    normal = relief(normal, an, ((texture2D(tRelief, pw * 0.045).rg - 0.5) * 0.16 + (texture2D(tRelief, pw * 0.30).rg - 0.5) * 0.07) * nah); // bei flacher Sonne genügt wenig Relief
  } else if (art == 4) {
    float f = d1.b * 0.6 + d2.b * 0.4; alb *= mix(0.86, 1.10, f);
  } else if (art == 6) {
    // Fahrspuren längs der Bahn, feine Rillen nur in der Nähe
    float v = vUvT.y / 0.17, w = fwidth(v), st = clamp(0.5 / max(w, 0.001) - 0.6, 0.0, 1.0) * vArt.y;
    float spur = texture2D(tDetail, vUvT * vec2(0.010, 0.17)).r * 0.6 + texture2D(tDetail, vUvT * vec2(0.022, 0.43) + 0.3).r * 0.4;
    float fahr = smoothstep(0.38, 0.70, spur); alb *= mix(vec3(0.95, 0.96, 0.99), vec3(0.72, 0.795, 0.97), clamp(fahr * 0.85 + smoothstep(0.45, 0.85, d1.b) * 0.35, 0.0, 1.0));
    vec3 px = dFdx(vWp), py = dFdy(vWp); vec2 du = dFdx(vUvT), dv = dFdy(vUvT); float dt = du.x * dv.y - du.y * dv.x;
    vec3 quer = abs(dt) > 1e-12 ? normalize((py * du.x - px * dv.x) / dt) : vec3(0.0);
    float gr = cos(v * 6.28318) * 0.09 * st + (texture2D(tDetail, vUvT * vec2(0.010, 0.17) + vec2(0.0, 0.006)).r - texture2D(tDetail, vUvT * vec2(0.010, 0.17) - vec2(0.0, 0.006)).r) * 0.85;
    normal = normalize(normal - (viewMatrix * vec4(quer, 0.0)).xyz * gr * mix(0.25, 0.42, nah));
    normal = relief(normal, an, ((texture2D(tRelief, pw * 0.10).rg - 0.5) * 0.18 + (texture2D(tRelief, pw * 0.42).rg - 0.5) * mix(0.24, 0.09, vArt.y)) * nah);
  } else if (art == 7) { glas = 1.0; }
  else if (art == 8) { alb *= mix(0.75, 1.25, d2.g); }
  else if (art == 9) { alb *= mix(0.95, 1.05, d2.b); }
  else if (art == 10) { alb *= mix(0.9, 1.1, d1.b); glanz = 0.25; }
  diffuseColor.rgb = alb;
`;
const FRAG_LICHT = /* glsl */`
  {
    float a = clamp(ao, 0.0, 1.0); bool istSchnee = art == 3 || art == 6;
    vec3 wn = inverseTransformDirection(normal, viewMatrix);
    float w = 0.5 + 0.5 * dot(wn.xz, normalize(uSonne.xz)), o = max(0.0, wn.y), u = max(0.0, -wn.y);
    vec3 seite = mix(uKaltL, uWarmL, w); if (istSchnee) seite = mix(vec3(0.42, 0.51, 0.92), vec3(0.72, 0.70, 0.74), w);
    vec3 amb = seite * (1.0 - o * o - u * u) + uHimmelL * (istSchnee ? uSchneeHimmel : vec3(1.0)) * o * o + (istSchnee ? vec3(0.58, 0.60, 0.78) : uBodenL) * u * u;
    vec3 aoF = pow(vec3(max(a, 0.04)), istSchnee ? vec3(0.75, 0.68, 0.55) : 1.35 - 0.5 * clamp(alb, 0.0, 1.0));
    reflectedLight.indirectDiffuse = alb * amb * aoF; reflectedLight.directDiffuse *= mix(1.0, a, 0.25) * dynSchatten(vWp, wn);
    if (istSchnee) { float nl = max(0.001, dot(wn, uSonne)); reflectedLight.directDiffuse *= uSchneeSonne * (0.50 * (1.0 - exp(-nl * ${F.SCHNEE_STREU.toFixed(1)})) / nl);
      // wo die Sonne hinkommt, überstrahlt sie das Blau des Himmels: Schnee bleibt weiss mit einem Hauch Wärme
      reflectedLight.indirectDiffuse *= mix(vec3(1.0), vec3(1.0, 1.0, 0.94), clamp(reflectedLight.directDiffuse.r * 2.2, 0.0, 1.0)); }
  }`;
const FRAG_ENDE = /* glsl */`
  {
    vec3 vd = normalize(vWp - cameraPosition); float dist = length(vWp - cameraPosition);
    if (glas > 0.5 || glanz > 0.0) {
      vec3 wn = inverseTransformDirection(normal, viewMatrix); vec3 r = reflect(vd, wn);
      float fr = 0.03 + 0.80 * pow(1.0 - max(0.0, dot(-vd, wn)), 4.0);
      vec3 sp = r.y > 0.0 ? himmel(r) : mix(uHorizont, vec3(0.5, 0.45, 0.42), 0.6);
      outgoingLight += sp * fr * mix(glanz, 0.85, glas) * ao;
      // in den Stuben brennt schon Licht (Fenster mit Wert über 0.7)
      if (glas > 0.5) outgoingLight += vec3(2.40, 0.62, 0.02) * smoothstep(0.7, 1.0, vArt.y) * (0.72 + 0.35 * d1.b);
    }
    float f = 1.0 - exp(-pow(max(0.0, dist - uDunstAb) / uDunstWeite, 1.0)); f = max(f, smoothstep(2900.0, 4300.0, dist));
    vec3 hv = vd; hv.y = max(hv.y, -0.02); outgoingLight = mix(outgoingLight, himmel(hv), f);
  }`;

export const WELT_U = {
  tDetail: { get value() { return detailTextur(); } }, tRelief: { get value() { detailTextur(); return _normal; } },
  uSchneeSonne: { value: vec(F.SCHNEE_SONNE) }, uSchneeHimmel: { value: vec(F.SCHNEE_HIMMEL) },
  uHimmelL: { value: vec(F.HIMMEL) }, uBodenL: { value: vec(F.BODENLICHT) }, uWarmL: { value: vec(F.SEITE_WARM) }, uKaltL: { value: vec(F.SEITE_KALT) },
  ...ZEIT_U, ...HIMMEL_U, ...DYN_U, ...DUNST_U,
};

/** Gemeinsames Material. opt.vertex: zusätzlicher GLSL-Code (Wind, Tanz) nach begin_vertex */
export function weltMaterial(opt = {}) {
  const m = new MeshLambertMaterial({ color: 0xffffff, side: opt.beidseitig ? DoubleSide : FrontSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, WELT_U, opt.uniforms || {});
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nattribute vec4 farbe; attribute vec4 art; varying vec4 vFarbe; varying vec2 vUvT; varying vec3 vWp; varying vec3 vArt; uniform float uZeit;\n${opt.vertexPars || ''}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${opt.normal || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vFarbe = vec4(farbe.rgb * farbe.rgb, farbe.a); vUvT = uv; vArt = vec3(art.x, art.y / 255.0, art.z);
        ${opt.vertex || ''}
        vec4 wpT = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wpT = instanceMatrix * wpT;
        #endif
        vWp = (modelMatrix * wpT).xyz;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
      .replace('#include <shadowmap_pars_fragment>', schattenChunk)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${FRAG_DETAIL}`)
      .replace('#include <aomap_fragment>', FRAG_LICHT)
      .replace('#include <opaque_fragment>', `${FRAG_ENDE}\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'welt' + (opt.key || '');
  return m;
}
let _welt;
export const welt = () => (_welt ||= weltMaterial());

/** Sonne + Himmelslicht. ziel: Mittelpunkt des Schattenbereichs, r: Radius in Metern */
export function erzeugeLicht({ aufloesung = 2048 } = {}) {
  const sonne = new DirectionalLight(new Color().setRGB(...F.SONNENLICHT), Math.PI);
  sonne.castShadow = true; sonne.shadow.mapSize.set(aufloesung, aufloesung);
  sonne.shadow.bias = -0.00006; sonne.shadow.normalBias = 0.004; sonne.shadow.radius = 2.2; sonne.shadow.autoUpdate = false;
  const setze = (x, y, z, r, tiefe = 90) => {
    sonne.target.position.set(x, y, z); sonne.position.set(x, y, z).addScaledVector(vec(F.SONNE), tiefe);
    const c = sonne.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = tiefe * 2; c.updateProjectionMatrix();
    sonne.target.updateMatrixWorld(); sonne.shadow.needsUpdate = true;
  };
  return { sonne, setze };
}
