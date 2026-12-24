// Setzt die Rohdaten zur sichtbaren Welt zusammen. Eine einzige Szene, drei Bereiche: Tal, Hang, Berg.
// Nicht sichtbare Bereiche werden ausgeblendet und ihr Grafikspeicher freigegeben.
import { Scene, Mesh, InstancedMesh, Group, Matrix4, Quaternion, Vector3, Euler } from 'three';
import { welt, weltMaterial, erzeugeLicht, himmelsKuppel } from './materials.js';
import { alsGeometrie } from './lader.js';
import { createFlagge } from './flagge.js';
import { backeUmgebungsschatten } from '../systems/ao.js';

/** In welchem Bereich ein Teil sichtbar ist: t Tal, l Lift, b Berg, p Party */
const SICHT = {
  'boden-berg': 'tlbp', 'boden-tal': 'tlb', 'tal-station': 'tl', dorf: 'tl', 'tal-wege': 'tl', 'tal-deko': 'tl', stuetzen: 'tlb', seile: 'tlb', 'hang-deko': 'tlb',
  'hang-wald-0': 'tl', 'hang-wald-1': 'tl', 'hang-wald-2': 'tlb', 'hang-wald-3': 'tlb', 'dorf-tannen': 'tl',
  restaurant: 'lbp', mast: 'bp', 'berg-station': 'tlb', 'berg-wege': 'lbp', 'latschen-0': 'lb', 'latschen-1': 'lbp', 'latschen-2': 'lbp', 'hang-wald-weit': 'tlb', 'berg-deko': 'lbp', 'latschen-fern-0': 'lb', 'latschen-fern-1': 'lbp', 'latschen-fern-2': 'lbp', 'latschen-fern-3': 'lbp',
};
const OHNE_SCHATTEN = /^(fern|wald|seile|.*-wege|boden-tal)/;
/** Schattenbereiche der Sonne: Mitte und Radius */
const SONNE = { t: [-213, -76, 4, 50, 110], l: [-118, -38, 0, 108, 190], b: [2, 0, 1, 46, 90], p: [16, 0, 2, 34, 80] };

export class Welt {
  constructor(renderer, daten, { schatten = 4096, richtungen = 72 } = {}) {
    this.r = renderer; this.szene = new Scene(); this.szene.add(himmelsKuppel()); this.statisch = []; this.bereich = '';
    this.licht = erzeugeLicht({ aufloesung: schatten }); this.szene.add(this.licht.sonne, this.licht.sonne.target);
    this.wurzel = new Group(); this.szene.add(this.wurzel);
    for (const [name, t] of daten) {
      if (/^(koerper|kopf|schattenkoerper|sessel|buegel|pult|box|schranke|becher)/.test(name)) continue;
      const g = alsGeometrie(t.roh), m = t.plaetze ? instanzen(g, t.plaetze) : new Mesh(g, welt());
      m.name = name; m.castShadow = !OHNE_SCHATTEN.test(name); m.receiveShadow = !/^(wald)/.test(name); m.userData.sicht = SICHT[name] || 'tlbp'; if (name.startsWith('wald')) m.userData.ohneAO = true;
      m.matrixAutoUpdate = false; this.wurzel.add(m); this.statisch.push(m);
    }
    const f = this.fahne = createFlagge(); f.position.set(37.1, 5.45, 3.55); f.rotation.y = -0.1; f.userData.sicht = 'bp'; f.castShadow = false; this.wurzel.add(f); this.statisch.push(f);
    this.richtungen = richtungen;
  }
  finde(name) { return this.statisch.find((m) => m.name === name); }
  /** Umgebungsschatten für einen Spielbereich in die Eckpunkte rechnen */
  backe(wo, zusatz = []) {
    const [namen, mitte, radius] = wo === 'berg' ? [['boden-berg', 'restaurant', 'berg-station', 'berg-wege', 'latschen-0', 'latschen-1', 'latschen-2', 'berg-deko', 'mast'], [2, 0, 3], 56] : [['boden-tal', 'tal-station', 'dorf', 'tal-wege', 'tal-deko'], [-216, -74, 0], 58];
    const an = new Map(); for (const m of this.statisch) { an.set(m, m.visible); m.visible = m.userData.sicht.includes(wo === 'berg' ? 'b' : 't'); }
    backeUmgebungsschatten(this.r, this.szene, [...namen.map((n) => this.finde(n)), ...zusatz], { mitte, radius, tiefe: 2048, richtungen: this.richtungen });
    for (const [m, v] of an) m.visible = v;
  }
  /** Bereich wechseln: t, l, b oder p */
  zeige(b) {
    if (b === this.bereich) return; this.bereich = b;
    for (const m of this.statisch) { const an = m.userData.sicht.includes(b); if (m.visible && !an) m.geometry.dispose(); m.visible = an; }
    this.licht.setze(...SONNE[b]);
  }
  schattenNeu() { this.licht.sonne.shadow.needsUpdate = true; }
}
const M = new Matrix4(), Q = new Quaternion(), E = new Euler(), P = new Vector3(), S = new Vector3();
function instanzen(g, d) {
  const n = d.length / 6, m = new InstancedMesh(g, welt(), n);
  for (let i = 0; i < n; i++) { const [x, y, z, s, dreh, hoch] = d.subarray(i * 6, i * 6 + 6); m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(0, dreh, 0)), S.set(s, s * hoch, s))); }
  m.computeBoundingSphere(); return m;
}
export { weltMaterial };
