// Liechtensteiner Fahne: blau über rot, goldener Fürstenhut oben links. Weht im Vertex-Shader.
import { Mesh } from 'three';
import { alsGeometrie } from './lader.js';
import { Geo, ART } from './geo.js';
import { weltMaterial } from './materials.js';
import { ziel } from './farben.js';

export function createFlagge() {
  const g = new Geo(), W = 2.5, H = 1.5, n = 14;
  const blau = ziel('#24409f'), rot = ziel('#d3202c'), gold = ziel('#f0c23c');
  for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const x = (k) => (W * k) / n, y = (k) => -H / 2 + (H * k) / 6; g.quad([x(i), y(j), 0], [x(i + 1), y(j), 0], [x(i + 1), y(j + 1), 0], [x(i), y(j + 1), 0], { f: j < 3 ? rot : blau, art: ART.STOFF }); }
  // Fürstenhut, beidseitig aufgesetzt
  for (const s of [1, -1]) {
    const z = 0.012 * s, o = { f: gold, art: ART.STOFF }, Q = (x0, y0, x1, y1) => { const a = [x0, y0, z], b = [x1, y0, z], c = [x1, y1, z], d = [x0, y1, z]; if (s > 0) { g.tri(a, b, c, o); g.tri(a, c, d, o); } else { g.tri(a, c, b, o); g.tri(a, d, c, o); } };
    const cx = 0.62, cy = 0.27; Q(cx - 0.25, cy - 0.02, cx + 0.25, cy + 0.06);
    for (let k = -2; k <= 2; k++) { const x = cx + k * 0.105; Q(x - 0.035, cy + 0.06, x + 0.035, cy + 0.17 + (k === 0 ? 0.03 : 0)); }
    Q(cx - 0.2, cy + 0.19, cx + 0.2, cy + 0.225); Q(cx - 0.12, cy + 0.225, cx + 0.12, cy + 0.27); Q(cx - 0.02, cy + 0.27, cx + 0.02, cy + 0.38); Q(cx - 0.055, cy + 0.31, cx + 0.055, cy + 0.345);
  }
  const m = new Mesh(alsGeometrie(g.roh()), weltMaterial({ key: 'fahne', beidseitig: true, vertex: `
    { float k = transformed.x / 2.5, p = transformed.x * 2.6 - uZeit * 5.0;
      transformed.z += sin(p) * 0.17 * k + sin(p * 0.53 + transformed.y) * 0.10 * k; transformed.y += -0.16 * k * k + sin(p * 0.7) * 0.03 * k; }`,
    normal: `{ float k = position.x / 2.5, p = position.x * 2.6 - uZeit * 5.0; objectNormal = normalize(vec3(-(cos(p) * 0.44 * k + 0.08 * k), 0.0, objectNormal.z)); }` }));
  m.castShadow = true; m.userData.ohneAO = true; m.name = 'fahne';
  return m;
}
