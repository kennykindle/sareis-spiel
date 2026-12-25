// Schatten der bewegten Dinge (Figuren, Sessel). Die grosse Schattenkarte der Landschaft wird nur beim
// Wechsel des Bereichs neu gezeichnet, diese kleine hier in jedem Bild.
import { WebGLRenderTarget, DepthTexture, UnsignedIntType, OrthographicCamera, Scene, LessEqualCompare, LinearFilter, NearestFilter, ShaderMaterial, InstancedMesh, Vector3 } from 'three';
import { DYN_U, TIEFENVERGLEICH } from '../world/materials.js';
import { SONNE } from '../world/farben.js';

export class BewegteSchatten {
  constructor(groesse = 1024) {
    this.szene = new Scene(); this.szene.matrixWorldAutoUpdate = true; this.kamera = new OrthographicCamera(-10, 10, 10, -10, 1, 120); this.an = true;
    this.tiefe = new ShaderMaterial({ colorWrite: false, vertexShader: `void main(){ vec4 p = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        p = instanceMatrix * p;
      #endif
      gl_Position = projectionMatrix * modelViewMatrix * p; }`, fragmentShader: 'void main(){}' });
    this.baue(groesse);
  }
  baue(n) {
    this.ziel?.depthTexture.dispose(); this.ziel?.dispose(); this.ziel = new WebGLRenderTarget(n, n, { depthBuffer: true });
    const t = this.ziel.depthTexture = new DepthTexture(n, n, UnsignedIntType); t.compareFunction = TIEFENVERGLEICH ? LessEqualCompare : null; t.minFilter = t.magFilter = TIEFENVERGLEICH ? LinearFilter : NearestFilter;
    DYN_U.tDyn.value = t; DYN_U.uDynT.value = 1 / n;
  }
  /** Zwilling eines InstancedMesh, teilt Geometrie und Plätze */
  instanz(m) { const z = new InstancedMesh(m.geometry, this.tiefe, m.count); z.instanceMatrix = m.instanceMatrix; z.frustumCulled = false; this.szene.add(z); return z; }
  zeichne(renderer, x, y, z, r) {
    DYN_U.uDynAn.value = this.an ? 1 : 0; if (!this.an) return;
    const k = this.kamera; k.left = k.bottom = -r; k.right = k.top = r; k.near = 1; k.far = 60 + r * 2.4; k.updateProjectionMatrix();
    k.position.set(x, y, z).addScaledVector(S, 30 + r * 1.2); k.lookAt(x, y, z); k.updateMatrixWorld();
    // auf ganze Texel einrasten, damit die Kanten nicht flimmern
    DYN_U.uDynM.value.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse);
    const alt = renderer.getRenderTarget(); renderer.setRenderTarget(this.ziel); renderer.clear(); renderer.render(this.szene, k); renderer.setRenderTarget(alt);
  }
}
const S = new Vector3(...SONNE);
