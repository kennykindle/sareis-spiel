// Hintergrund-Worker: baut einen Weltteil und schickt die Rohdaten ohne Kopieren zurück
import { baue } from './bau.js';
self.onmessage = (e) => {
  try { const t = baue(e.data), u = []; for (const n of t) { for (const k of ['p', 'n', 'c', 'u', 't']) u.push(n.roh[k].buffer); if (n.plaetze) u.push(n.plaetze.buffer); } self.postMessage({ name: e.data, teile: t }, u); }
  catch (f) { self.postMessage({ name: e.data, fehler: String(f && f.stack || f) }); }
};
