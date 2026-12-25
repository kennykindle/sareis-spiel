// Farbrechnung: Die Zielfarben im Auftrag sind Farben im FERTIGEN Bild.
// Hier rechnen wir sie rückwärts durch ACES-Tonemapping und Licht in Materialfarben um.

const M_IN = [[0.59719, 0.35458, 0.04823], [0.076, 0.90834, 0.01566], [0.0284, 0.13383, 0.83777]];
const M_OUT = [[1.60475, -0.53108, -0.07367], [-0.10208, 1.10813, -0.00605], [-0.00327, -0.07276, 1.07602]];

const mul = (m, v) => m.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
function inv3(m) {
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
  const det = a * A + b * B + c * C;
  return [
    [A / det, (c * h - b * i) / det, (b * f - c * e) / det],
    [B / det, (a * i - c * g) / det, (c * d - a * f) / det],
    [C / det, (b * g - a * h) / det, (a * e - b * d) / det],
  ];
}
const IN_INV = inv3(M_IN), OUT_INV = inv3(M_OUT);

export const hexToSrgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
export const s2l = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const l2s = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
export const lin = (h) => hexToSrgb(h).map(s2l);

/** Bildfarbe (sRGB-Hex) -> benötigte Szenenhelligkeit (linear, Belichtung 0.6) */
export function invAces(hex) {
  const y = mul(OUT_INV, lin(hex)).map((v) => Math.min(Math.max(v, 1e-5), 0.985));
  const x = y.map((k) => {
    // k = (v(v+a)-b) / (v(cv+d)+e)
    const a = 0.0245786, b = 0.000090537, c = 0.983729, d = 0.432951, e = 0.238081;
    const A = 1 - k * c, B = a - k * d, C = -b - k * e;
    return (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A);
  });
  return mul(IN_INV, x).map((v) => Math.max(v, 0));
}
export function aces(rgb) {
  let v = mul(M_IN, rgb);
  v = v.map((x) => (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.432951) + 0.238081));
  v = mul(M_OUT, v).map((x) => l2s(Math.min(Math.max(x, 0), 1)));
  return '#' + v.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
}

// --- Licht -----------------------------------------------------------------
const einheit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
// Tageslicht: Dafür sind alle Materialfarben bestimmt (Ergebnis von tools/licht-fit.mjs). Es legt nur fest, welche Farbe Holz, Putz oder Fels haben
export const TAG = { sonne: einheit([-0.72, 0.42, 0.56]), licht: [2.45, 1.78, 0.90], himmel: [0.93, 0.936, 1.203], boden: [0.80, 0.66, 0.55], warm: [0.90, 0.78, 0.72], kalt: [0.29, 0.42, 0.82] };

// Licht im Spiel: kurz vor Sonnenuntergang. Hier lässt sich die Tageszeit ändern, ohne dass sich Materialfarben verschieben
/** Richtung zur Sonne: gut 9 Grad über dem Horizont, von der Talseite */
export const SONNE = einheit([-0.40, 0.165, 0.90]);
export const SONNENLICHT = [2.75, 1.16, 0.34], HIMMEL = [0.86, 0.70, 0.94], BODENLICHT = [0.80, 0.52, 0.42];
/** Seitliches Umgebungslicht: zur Sonne hin warm (Schnee strahlt zurück), abgewandt kühl */
export const SEITE_WARM = [0.92, 0.58, 0.42], SEITE_KALT = [0.40, 0.40, 0.76];
/** Himmel und Dunst, als Farben im fertigen Bild */
export const LUFT = { zenit: '#5f83c6', mitte: '#f2b592', horizont: '#ffb668', dunst: '#ecd3cb' };
/** Ebener Schnee in der Sonne und im Schatten, als Farben im fertigen Bild */
const SCHNEE = { hell: '#f0eceb', dunkel: '#8f9fd2' };

/** Umgebungslicht am Tag für eine Normale; gleiche Formel wie im Shader (materials.js) */
export const umgebung = (n) => {
  const S = TAG.sonne, l = Math.hypot(S[0], S[2]), w = 0.5 + 0.5 * ((n[0] * S[0] + n[2] * S[2]) / l), o = Math.max(0, n[1]), u = Math.max(0, -n[1]);
  return TAG.himmel.map((h, i) => (TAG.kalt[i] + (TAG.warm[i] - TAG.kalt[i]) * w) * (1 - o * o - u * u) + h * o * o + TAG.boden[i] * u * u);
};

/**
 * Materialfarbe, damit die Fläche bei Tageslicht in der Sonne die Zielfarbe zeigt.
 * lage: 'boden' (waagrecht), 'front' (Talseite), 'west' (linke Seite)
 */
export function ziel(hex, lage = 'front') {
  const n = { boden: [0, 1, 0], front: [0, 0, 1], west: [-1, 0, 0] }[lage];
  const nl = Math.max(0, n[0] * TAG.sonne[0] + n[1] * TAG.sonne[1] + n[2] * TAG.sonne[2]);
  const a = umgebung(n), t = invAces(hex);
  const f = t.map((v, i) => v / (a[i] + TAG.licht[i] * nl)), m = Math.max(...f);
  if (m <= 0.95) return f;
  // Ziel heller als möglich: die Materialfarbe suchen, die dem Farbton im fertigen Bild am nächsten kommt
  const soll = hexToSrgb(hex), fehler = (x) => hexToSrgb(aces(x.map((v, i) => v * (a[i] + TAG.licht[i] * nl)))).reduce((s, v, i) => s + (v - soll[i]) ** 2, 0) + 1.6 * farbstich(x);
  const farbstich = (x) => { const y = hexToSrgb(aces(x.map((v, i) => v * (a[i] + TAG.licht[i] * nl)))); return ((y[0] - y[1]) - (soll[0] - soll[1])) ** 2 + ((y[1] - y[2]) - (soll[1] - soll[2])) ** 2; };
  let x = f.map((v) => Math.min(0.97, v)), e = fehler(x);
  for (let s = 0.16; s > 0.004; s /= 2) for (let k = 0; k < 12; k++) for (let i = 0; i < 3; i++) for (const d of [-s, s]) { const y = [...x]; y[i] = Math.min(0.97, Math.max(0.02, y[i] + d)); const q = fehler(y); if (q < e) { e = q; x = y; } }
  return x;
}

export const ALBEDO_SCHNEE = [0.90, 0.905, 0.92];
const hell = invAces(SCHNEE.hell), dunkel = invAces(SCHNEE.dunkel);
/** Schnee streut Licht im Inneren: eigene Faktoren für Sonne und Himmel. streu: wie viel Licht auch bei flachem Einfall ankommt */
export const SCHNEE_STREU = 8, streu = (nl) => 0.5 * (1 - Math.exp(-nl * SCHNEE_STREU));
export const SCHNEE_SONNE = hell.map((v, i) => Math.max(0, (v - dunkel[i]) / (ALBEDO_SCHNEE[i] * SONNENLICHT[i] * streu(SONNE[1]))));
export const SCHNEE_HIMMEL = dunkel.map((v, i) => v / (ALBEDO_SCHNEE[i] * HIMMEL[i]));
