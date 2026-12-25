// Gäste auf der Terrasse: feste Plätze, zum DJ hin dichter, eigene Tänze mit Versatz. Wer im Weg steht, weicht aus.
import { rng, clamp } from '../world/util.js';
import { Pose } from './figuren.js';
import { TAENZE, anDerBar, amGelaender, barkeeper, ruhe } from './posen.js';
import { KOEPFE } from './figure.js';
import { korridorBerg, DJ, BAR, GASSE } from '../scenes/wege.js';

/** Verteilt n Gäste über die ganze Terrasse: gleichmässig locker, vor dem DJ etwas dichter. Je weniger Gäste, desto grösser die Abstände, damit keine Ecke leer bleibt */
export function planeGaeste(n) {
  const r = rng(2027), G = [], frei = (x, z, d) => G.every((g) => Math.hypot(g.x - x, g.z - z) > d);
  const zu = (x, z) => Math.atan2(DJ.x - x, DJ.z - z);
  const neu = (o) => G.push({ r: r(), v: r(), e: 0.65 + 0.5 * r(), gr: 0.93 + 0.12 * r(), off: (r() - 0.5) * 0.22, ox: 0, oz: 0, tanz: (r() * TAENZE.length) | 0, wechsel: 8 + r() * 24, ...o });
  neu({ x: 24.0, z: -4.05, dreh: 0.12, art: 'bedienung', fest: true });
  // an der Bar, der Platz rechts an der Theke bleibt frei
  for (const [x, z, d] of [[22.35, -1.98, 2.75], [23.15, -1.9, -2.6], [24.35, -1.95, 2.95]]) neu({ x, z, dreh: d, art: 'bar', fest: true });
  // am Geländer
  for (const [x, z, d] of [[18.6, 5.15, 0.2], [17.7, 5.2, 0.5], [11.4, 5.15, -0.3], [27.2, 4.2, 0.2], [31.4, 3.35, -0.15], [36.75, 0.6, 1.4]]) neu({ x, z, dreh: d, art: 'gelaender', fest: true });
  const gasse = (x, z) => { let m = 1e9; for (let i = 1; i < GASSE.length; i++) { const [ax, az] = GASSE[i - 1], [bx, bz] = GASSE[i], k = clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1); m = Math.min(m, Math.hypot(x - ax - k * (bx - ax), z - az - k * (bz - az))); } return m; };
  const vorn = Math.round(n * 0.104), rundum = n - vorn, weit = clamp(Math.sqrt(180 / rundum), 1, 1.6), fest = G.length, auf = (x, z) => korridorBerg.inPolygon(x, z) && x > 8.95 && z > -12.35 && x < 36.7 && Math.hypot(x - BAR.x, z - BAR.z) > 1.15 && !(x > 33 && z > -10 && z < -2);
  for (let i = 0; i < 60000 && G.length < rundum; i++) {
    const x = 8.9 + r() * 28, z = -12.5 + r() * 17.8, d = Math.hypot(x - 31.6, z - DJ.z); if (!auf(x, z)) continue;
    if (x < 28.3 && z < -7.2 && r() > 0.35) continue; // hinter der Bar sieht man kaum hin
    const g = gasse(x, z); if (g < 1.55 || (g < 2.6 && r() > 0.3)) continue; // Weg zur Bar: frei, am Rand locker
    if (!frei(x, z, clamp(0.80 + d * 0.010, 0.82, 1.0) * weit * (i > 30000 ? 0.9 : 1))) continue;
    const gesellig = r() < 0.16; neu({ x, z, dreh: zu(x, z) + (r() - 0.5) * (gesellig ? 5 : d > 9 ? 1.5 : 0.9), art: 'tanz', ruhig: r() < 0.05 });
  }
  // jeder Zehnte kommt zusätzlich auf die Tanzfläche zwischen Bar und DJ
  for (let i = 0; i < 40000 && G.length < n; i++) {
    const x = 27.6 + r() * 6.2, z = -10.6 + r() * 10.4; if (!auf(x, z) || gasse(x, z) < 1.9 || !frei(x, z, i > 20000 ? 0.74 : 0.84)) continue;
    neu({ x, z, dreh: zu(x, z) + (r() - 0.5) * 0.9, art: 'tanz' });
  }
  // gut gemischte Reihenfolge, damit bei weniger Gästen nicht nur eine Ecke leer wird; Bedienung und Bargäste bleiben immer
  return G.map((g, i) => [i < 4 ? -1 : i < fest ? r() * 0.7 : r(), g]).sort((a, b) => a[0] - b[0]).map((a) => a[1]);
}
export class Gaeste {
  constructor(figuren, ersteZeile, n) { this.f = figuren; this.z0 = ersteZeile; this.g = planeGaeste(n); this.g.forEach((g, i) => { g.zeile = ersteZeile + i; }); this.yeti = null; this.anzahl = this.g.length; this.P = new Pose(); this.Q = new Pose(); this.jubel = -9; }
  /** Kopfvariante pro Gast */
  static kopf(i) { const l = [0, 1, 0, 2, 1, 5, 0, 3, 1, 4, 0, 2, 5, 1]; return l[i % l.length] % KOEPFE.length; }
  update(dt, t, takt, spieler) {
    const y = this.yeti, Y = y?.geht ? { x: y.x + y.ox, z: y.z + y.oz, vx: y.vx || 0, vz: y.vz || 0 } : null, n0 = this.anzahl, n = n0 + (this.yeti ? 1 : 0), wer = (i) => (i < n0 ? this.g[i] : this.yeti); // der Yeti tanzt mit und braucht mehr Platz
    for (let i = 0; i < n; i++) { const g = wer(i), breit = g.breit || 1; if (g.art === 'bedienung') continue; let fx = 0, fz = 0;
      for (const w of [spieler, Y]) { if (!w || (w === Y && g === this.yeti)) continue; const dx = g.x + g.ox - w.x, dz = g.z + g.oz - w.z, d = Math.hypot(dx, dz) || 0.01, R = 1.12 * (w === Y ? 1.45 : breit); if (d < R) { const k = (R - d) / R; // seitlich aus der Laufrichtung treten
        const s = Math.sign(dx * w.vz - dz * w.vx) || 1, l = Math.hypot(w.vx, w.vz); fx += (dx / d) * k * 9; fz += (dz / d) * k * 9; if (l > 0.4) { fx += ((w.vz / l) * s) * k * 7; fz += ((-w.vx / l) * s) * k * 7; } } }
      // nur wer gerade ausweicht, muss auf Nachbarn achten; wer dabei bedrängt wird, weicht im nächsten Bild mit aus
      if (g.geht) { g.ox += (fx - g.ox * 2) * dt; g.oz += (fz - g.oz * 2) * dt; continue; } // der Yeti geht durch, die anderen treten zur Seite
      const wach = fx || fz || g.eng || Math.abs(g.ox) + Math.abs(g.oz) > 0.004; g.eng = false; if (!wach) continue;
      for (let j = 0; j < n; j++) if (j !== i) { const h = wer(j), dx = g.x + g.ox - h.x - h.ox, dz = g.z + g.oz - h.z - h.oz, d2 = dx * dx + dz * dz, D = 0.6 * breit * (h.breit || 1); if (d2 < D * D) { const d = Math.sqrt(d2) || 0.01, k = (D - d) * 4; fx += (dx / d) * k; fz += (dz / d) * k; if (d < D - 0.1) h.eng = true; } }
      const zurueck = fx || fz ? 0.2 : 1.1; g.ox += (fx - g.ox * zurueck) * dt; g.oz += (fz - g.oz * zurueck) * dt;
      if ((fx || fz) && g.art !== 'gelaender') { const p = korridorBerg.naechste(g.x + g.ox, g.z + g.oz); g.ox = p[0] - g.x; g.oz = p[1] - g.z; }
    }
    for (let i = 0; i < n; i++) if (!wer(i).unsichtbar) this.zeichne(wer(i), dt, t, takt);
  }
  zeichne(g, dt, t, takt) {
    const P = this.P.leer(), b = takt + g.off, y = 0;
    if (g.art === 'bedienung') barkeeper(P, t, b); else if (g.art === 'bar') anDerBar(P, t, b, g.v); else if (g.art === 'gelaender') amGelaender(P, t, b, g.v);
    else {
      const nr = Math.floor((b + g.r * 64) / g.wechsel), rest = (b + g.r * 64) % g.wechsel, wahl = (k) => (g.yeti ? [1, 0, 5, 4, 6, 2][((k % 6) + 6) % 6] : g.ruhig ? [3, 2, 3, 5][(((k * 3 + g.tanz) % 4) + 4) % 4] : (((k * 5 + g.tanz) % TAENZE.length) + TAENZE.length) % TAENZE.length), e = g.e * (g.ruhig ? 0.75 : 1);
      ruhe(P, t, g.v); TAENZE[wahl(nr)](P.leer(), b, e, g.v);
      if (rest < 1.5) { TAENZE[wahl(nr - 1)](this.Q.leer(), b, e, g.v); this.Q.becken[1] %= Math.PI * 2; P.misch(this.Q, 1 - rest / 1.5); }
      const a = t - this.jubel - g.v * 0.5, k = a > 0 && a < 5.5 ? Math.min(1, a * 3, (5.5 - a) * 1.5) : 0; if (k > 0) { TAENZE[1](this.Q.leer(), b, 1.1, g.v); P.misch(this.Q, k); } // alle Arme hoch
      g.yeti?.tanzt(P, t);
    }
    this.f.setze(g.zeile, g.x + g.ox, y, g.z + g.oz, g.dreh + 0.12 * Math.sin(t * 0.3 + g.v * 9), g.gr, P);
  }
}
