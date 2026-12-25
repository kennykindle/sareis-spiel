// Farben der Skikleider. Blau #4861D5 und Pink #D62976 tragen nur die beiden Spielfiguren, damit man sie in der Menge findet.
import { ziel } from '../world/farben.js';
import { rng } from '../world/util.js';
const Z = Object.fromEntries(Object.entries({ blau: '#4861D5', anthrazit: '#3a3a42', schwarz: '#2c2c33', weiss: '#f3ece4', creme: '#e9d9c0', rot: '#d5333b', orange: '#ec7327', gelb: '#f0b92c', gruen: '#3f9a57', tuerkis: '#25a7a0', mint: '#7fcdb8', pink: '#e2548f', violett: '#8f57b8', bordeaux: '#8d2f45', oliv: '#7c7a42', beige: '#c6a47c', petrol: '#1f6f7d', braun: '#7a5238', hell: '#e9b48c', mittel: '#c98a5f', dunkel: '#8a573a', blond: '#d9ab5f', dbraun: '#4a3226', rotb: '#a5562f', grau: '#8c8c94' }).map(([k, v]) => [k, ziel(v)]));
export const SPIELFIGUR = { rumpf: Z.blau, oberarm: Z.blau, unterarm: Z.blau, oberbein: Z.anthrazit, unterbein: Z.anthrazit, muetze: Z.weiss, haut: Z.hell, haar: Z.dbraun, schuh: Z.weiss, detail: Z.weiss, streifen: Z.weiss };
const PINK = ziel('#D62976');
export const SPIELERIN = { ...SPIELFIGUR, rumpf: PINK, oberarm: PINK, unterarm: PINK, oberbein: ziel('#97acce'), unterbein: ziel('#97acce'), haar: Z.blond, detail: Z.weiss };
export const DJ_KLEID = { rumpf: Z.anthrazit, oberarm: Z.anthrazit, unterarm: Z.anthrazit, oberbein: Z.schwarz, unterbein: Z.schwarz, muetze: Z.schwarz, haut: Z.hell, haar: Z.dbraun, schuh: Z.weiss, detail: Z.grau, streifen: Z.blau };
const FELL = ziel('#dbe7ff'), EIS = ziel('#79b3d6');
export const YETI = { rumpf: FELL, oberarm: FELL, unterarm: FELL, oberbein: FELL, unterbein: FELL, muetze: Z.orange, haut: EIS, haar: FELL, schuh: EIS, detail: Z.weiss, streifen: Z.orange };
const JACKEN = ['rot', 'orange', 'gelb', 'gruen', 'tuerkis', 'beige', 'weiss', 'mint', 'bordeaux', 'petrol', 'violett', 'orange', 'gelb', 'tuerkis', 'rot', 'creme'], HOSEN = ['anthrazit', 'schwarz', 'beige', 'creme', 'bordeaux', 'petrol', 'oliv', 'gelb', 'rot', 'violett', 'braun', 'anthrazit'], MUETZEN = ['rot', 'gelb', 'pink', 'tuerkis', 'orange', 'gruen', 'schwarz', 'creme', 'violett', 'mint'];
/** Kleidung für Gast i */
export function gastKleid(i) {
  const r = rng(900 + i * 7), w = (l) => l[(r() * l.length) | 0], retro = i % 7 === 3, j = w(JACKEN); let h = w(HOSEN), a = r() < 0.32 ? w(JACKEN) : j, s = r() < 0.55 ? w(['weiss', 'schwarz', 'gelb', 'pink', 'tuerkis', 'creme']) : j; while (h === j) h = w(HOSEN);
  if (retro) { h = j; const k = w(['gelb', 'mint', 'tuerkis', 'orange', 'weiss', 'violett']); a = k === j ? 'weiss' : k; s = w(['gelb', 'weiss', 'pink', 'tuerkis']); if (s === j) s = 'weiss'; }
  return { rumpf: Z[j], oberarm: Z[a], unterarm: Z[retro ? j : a], oberbein: Z[h], unterbein: Z[h], muetze: Z[w(MUETZEN)], haut: Z[w(['hell', 'hell', 'mittel', 'hell', 'dunkel', 'mittel'])], haar: Z[w(['blond', 'dbraun', 'schwarz', 'rotb', 'braun', 'blond'])], schuh: Z[w(['weiss', 'schwarz', 'grau', 'rot', 'gelb', 'anthrazit'])], detail: Z[r() < 0.5 ? 'schwarz' : 'weiss'], streifen: Z[s] };
}
