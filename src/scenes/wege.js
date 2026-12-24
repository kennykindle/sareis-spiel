// Begehbare Flächen. Jede Grenze ist in der Welt sichtbar: Zaun, Schneewall, Absperrband, Geländer, Möbel, Haus.
import { Korridor } from '../systems/corridor.js';
import { TALWEG, WEG } from '../world/terrain.js';

export const START_TAL = [-218.4, 19.1], ENDE_TAL = [-209.4, 5.6], START_BERG = [-31.3, 0.95];
const mitte = TALWEG.filter((p) => p[1] < 27.5 && p[1] > 7);
export const korridorTal = new Korridor({ linie: [[-224.4, 28.6, 2.2], ...mitte.map((p) => [p[0], p[1], 2.55]), [-209.5, 6.2, 2.0], [-208.9, 5.2, 1.4]] });

/** Terrasse: Umriss innerhalb von Geländer, Hauswänden und Möbeln */
export const TERRASSE = [[-3.4, 0.5], [0.3, 0.5], [0.3, 2.25], [7.05, 2.25], [7.05, 1.6], [9.55, 1.6], [9.6, -2.15], [12.9, -2.15], [12.9, -1.3], [16.9, -1.3], [16.9, -2.15], [19.3, -2.15], [19.3, -12.7],
  [37.0, -12.7], [37.0, 3.45], [29.1, 3.45], [29.1, 4.35], [20.5, 4.35], [20.5, 5.35], [8.7, 5.35], [8.7, 3.5], [-1.35, 3.5], [-2.3, 2.0], [-3.4, 2.0]];
export const LOECHER = [
  [[11.35, -0.85], [12.15, -0.85], [12.15, 0.0], [11.35, 0.0]],       // Pfosten am Vordach
  [[21.4, -7.3], [27.1, -7.3], [27.1, -2.9], [26.55, -2.72], [25.55, -2.72], [25.45, -2.1], [21.4, -2.1]], // Bar mit Hockern, rechts frei bis an die Theke
  [[33.35, -9.75], [38, -9.75], [38, -2.25], [33.35, -2.25]],         // DJ-Pult und Boxen
];
const wegB = WEG.filter((p) => p[0] > -31 && p[0] < -4.5);
export const korridorBerg = new Korridor({
  linie: [[-31.5, 0.95, 1.5], ...wegB.map((p) => [p[0], p[1], p[0] < -29 ? 1.9 : 2.3]), [-3.4, 1.3, 0.8], [-2.4, 1.3, 0.75]], polygon: TERRASSE, loecher: LOECHER,
  ziel: [[-31.5, 0.95], ...wegB, [-3.4, 1.3], [-1.0, 1.7], [0.6, 2.9], [8.2, 2.9], [10.5, 2.6], [19.5, 0.9], [25.2, 0.0], [26.0, -1.6]],
});
/** Vom Eingang der Tanzfläche zur Theke: diese Gasse bleibt frei von Tanzenden */
export const GASSE = [[8.7, 3.4], [10.5, 2.6], [19.5, 0.9], [25.2, 0.0], [26.0, -1.6]];
/** Hier holt die Figur das Getränk, Blick zur Theke (−z) */
export const BAR = { x: 26.02, z: -2.62 };
export const DJ = { x: 34.7, z: -6 };
