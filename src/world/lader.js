// Lädt die Welt: verteilt den Bau auf Hintergrund-Worker und macht aus Rohdaten Three.js-Geometrien.
import { BufferGeometry, BufferAttribute } from 'three';

export function alsGeometrie(r) {
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(r.p, 3)); g.setAttribute('normal', new BufferAttribute(r.n, 4, true));
  g.setAttribute('farbe', new BufferAttribute(r.c, 4, true)); g.setAttribute('uv', new BufferAttribute(r.u, 2)); g.setAttribute('art', new BufferAttribute(r.t, 4, false));
  g.computeBoundingSphere(); return g;
}
// grobe Bauzeit pro Teil, damit der Fortschrittsbalken gleichmässig läuft
const GEWICHT = { gelaende: 28, wald: 10, tal: 8, berg: 7, hang: 3, figuren: 1, dinge: 1 };
/** Baut alle Teile. fortschritt(0..1). Ergebnis: Map name → { roh, plaetze } */
export async function ladeWelt(fortschritt) {
  const offen = Object.keys(GEWICHT), summe = Object.values(GEWICHT).reduce((a, b) => a + b, 0), fertig = new Map(); let g = 0;
  const nimm = (name, teile) => { for (const t of teile) fertig.set(t.name, t); g += GEWICHT[name]; fortschritt(g / summe); };
  const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 2) - 1));
  try {
    if (new URLSearchParams(location.search).has('ohneworker')) throw new Error('Worker aus');
    const liste = [...offen];
    await Promise.all(Array.from({ length: n }, () => new Promise((ok, nein) => {
      const w = new Worker(new URL('./bau.worker.js', import.meta.url), { type: 'module' }), stop = setTimeout(() => ende(new Error('Worker antwortet nicht')), 20000);
      const ende = (f) => { clearTimeout(stop); w.terminate(); f ? nein(f) : ok(); };
      const weiter = () => { const t = liste.shift(); if (t) w.postMessage(t); else ende(); };
      w.onerror = (e) => { e.preventDefault?.(); ende(new Error(e.message || 'Worker-Fehler')); };
      w.onmessage = (e) => { if (e.data.fehler) return ende(new Error(e.data.fehler)); offen.splice(offen.indexOf(e.data.name), 1); nimm(e.data.name, e.data.teile); weiter(); };
      weiter();
    })));
  } catch (f) {
    // Manche eingebauten Browser erlauben keine Worker: dann hier bauen, mit Pausen für den Ladebalken
    console.info('Welt wird ohne Worker gebaut:', f.message);
    const { baue } = await import('./bau.js');
    for (const t of [...offen]) { await new Promise((r) => setTimeout(r, 16)); nimm(t, baue(t)); }
  }
  return fertig;
}
