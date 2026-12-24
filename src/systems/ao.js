// Umgebungsschatten: Die Grafikkarte prüft beim Laden aus vielen Himmelsrichtungen,
// welche Eckpunkte den Himmel sehen. Das Ergebnis landet fest in den Eckpunkten und kostet beim Spielen nichts.
import {
  WebGLRenderTarget, DepthTexture, OrthographicCamera, MeshBasicMaterial, DoubleSide, DataTexture, RGBAFormat, FloatType,
  HalfFloatType, NearestFilter, ShaderMaterial, Scene, Mesh, PlaneGeometry, AdditiveBlending, NoBlending, Matrix4, Vector3, UnsignedByteType, UnsignedIntType, GLSL3,
} from 'three';

/**
 * @param szene   Szene mit allen verdeckenden Objekten (wird gerendert)
 * @param ziele   Meshes (nicht instanziert), deren Eckpunkte berechnet werden
 * @param mitte,radius  Bereich in Metern
 */
export function backeUmgebungsschatten(renderer, szene, ziele, { mitte, radius, richtungen = 72, tiefe = 1024, versatz = 0.06, staerke = 1 }) {
  const gl = renderer.getContext();
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return false;
  const B = 1024; let N = 0; for (const z of ziele) N += z.geometry.attributes.position.count;
  const H = Math.ceil(N / B); if (!N || H > gl.getParameter(gl.MAX_TEXTURE_SIZE)) return false;
  const P = new Float32Array(B * H * 4), Q = new Float32Array(B * H * 4), v = new Vector3(), n = new Vector3();
  let i = 0;
  for (const z of ziele) {
    z.updateMatrixWorld(true); const p = z.geometry.attributes.position, no = z.geometry.attributes.normal;
    for (let k = 0; k < p.count; k++, i++) {
      v.fromBufferAttribute(p, k).applyMatrix4(z.matrixWorld); n.fromBufferAttribute(no, k).transformDirection(z.matrixWorld);
      P.set([v.x + n.x * versatz, v.y + n.y * versatz, v.z + n.z * versatz, 1], i * 4); Q.set([n.x, n.y, n.z, 0], i * 4);
    }
  }
  const tex = (d) => { const t = new DataTexture(d, B, H, RGBAFormat, FloatType); t.minFilter = t.magFilter = NearestFilter; t.needsUpdate = true; return t; };
  const tP = tex(P), tN = tex(Q);
  const summe = new WebGLRenderTarget(B, H, { type: HalfFloatType, format: RGBAFormat, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false });
  const karte = new WebGLRenderTarget(tiefe, tiefe, { minFilter: NearestFilter, magFilter: NearestFilter });
  karte.depthTexture = new DepthTexture(tiefe, tiefe, UnsignedIntType);
  const cam = new OrthographicCamera(-radius, radius, radius, -radius, 1, radius * 6);
  const vs = 'out vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const sammeln = new ShaderMaterial({
    glslVersion: GLSL3, blending: AdditiveBlending, depthTest: false, depthWrite: false, transparent: true, toneMapped: false,
    uniforms: { tP: { value: tP }, tN: { value: tN }, tD: { value: karte.depthTexture }, uM: { value: new Matrix4() }, uR: { value: new Vector3() } },
    vertexShader: vs,
    fragmentShader: `precision highp float; in vec2 vU; out vec4 o; uniform highp sampler2D tP, tN; uniform highp sampler2D tD; uniform mat4 uM; uniform vec3 uR;
      void main(){ vec3 p = texture(tP, vU).xyz, n = texture(tN, vU).xyz; float w = max(0.0, dot(n, uR)); w = n.y < -0.3 ? 0.0 : w;
        vec4 c = uM * vec4(p, 1.0); vec3 s = c.xyz * 0.5 + 0.5; float sicht = 1.0;
        if (all(greaterThan(s.xy, vec2(0.0))) && all(lessThan(s.xy, vec2(1.0)))) sicht = s.z - 0.0006 <= texture(tD, s.xy).r ? 1.0 : 0.0;
        o = vec4(w * sicht, w, 0.0, 1.0); }`,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), sammeln); quad.frustumCulled = false; const qs = new Scene(); qs.add(quad);
  const alt = { t: renderer.getRenderTarget(), ac: renderer.autoClear, sh: renderer.shadowMap.autoUpdate, ov: szene.overrideMaterial, bg: szene.background, tm: renderer.toneMapping };
  renderer.shadowMap.autoUpdate = false; renderer.toneMapping = 0;
  const tief = new MeshBasicMaterial({ side: DoubleSide, colorWrite: false });
  const versteckt = []; szene.traverse((o) => { if (o.userData.ohneAO && o.visible) { o.visible = false; versteckt.push(o); } });
  renderer.setRenderTarget(summe); renderer.setClearColor(0x000000, 0); renderer.clear();
  const M = new Vector3(...mitte), rot = 2.399963;
  for (let k = 0; k < richtungen; k++) {
    // gleichmässig über die Halbkugel, flache Richtungen leicht angehoben
    const y = 0.06 + 0.94 * ((k + 0.5) / richtungen), r = Math.sqrt(1 - y * y), a = k * rot;
    const d = new Vector3(Math.cos(a) * r, y, Math.sin(a) * r).normalize();
    cam.position.copy(M).addScaledVector(d, radius * 3); cam.up.set(Math.abs(y) > 0.95 ? 1 : 0, Math.abs(y) > 0.95 ? 0 : 1, 0); cam.lookAt(M); cam.updateMatrixWorld();
    szene.overrideMaterial = tief; renderer.setRenderTarget(karte); renderer.autoClear = true; renderer.render(szene, cam);
    szene.overrideMaterial = alt.ov; renderer.autoClear = false;
    sammeln.uniforms.uM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); sammeln.uniforms.uR.value.copy(d);
    renderer.setRenderTarget(summe); renderer.render(qs, cam);
  }
  const fertig = new WebGLRenderTarget(B, H, { type: UnsignedByteType, format: RGBAFormat, minFilter: NearestFilter, magFilter: NearestFilter, depthBuffer: false });
  quad.material = new ShaderMaterial({ glslVersion: GLSL3, blending: NoBlending, depthTest: false, toneMapped: false, uniforms: { t: { value: summe.texture } }, vertexShader: vs,
    fragmentShader: 'precision highp float; in vec2 vU; out vec4 o; uniform highp sampler2D t; void main(){ vec4 s = texture(t, vU); o = vec4(s.g < 0.01 ? 0.5 : s.r / s.g, 0.0, 0.0, 1.0); }' });
  renderer.setRenderTarget(fertig); renderer.render(qs, cam);
  const px = new Uint8Array(B * H * 4); renderer.readRenderTargetPixels(fertig, 0, 0, B, H, px);
  i = 0;
  for (const z of ziele) {
    const c = z.geometry.attributes.farbe, p = z.geometry.attributes.position;
    for (let k = 0; k < p.count; k++, i++) {
      v.fromBufferAttribute(p, k).applyMatrix4(z.matrixWorld);
      const rand = Math.min(1, Math.max(0, (radius * 0.95 - v.distanceTo(M)) / (radius * 0.2)));
      const vorher = c.array[k * 4 + 3] / 255, neu = 1 - (1 - px[i * 4] / 255) * rand * staerke;
      c.array[k * 4 + 3] = Math.round(vorher * neu * 255);
    }
    c.needsUpdate = true;
  }
  for (const o of versteckt) o.visible = true;
  renderer.setRenderTarget(alt.t); renderer.autoClear = alt.ac; renderer.shadowMap.autoUpdate = alt.sh; renderer.toneMapping = alt.tm; szene.overrideMaterial = alt.ov;
  for (const o of [tP, tN, summe, karte, karte.depthTexture, fertig, sammeln, quad.material, tief, quad.geometry]) o.dispose();
  return true;
}
