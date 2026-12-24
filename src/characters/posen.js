// Haltungen und Bewegungen. Winkel in Bogenmass: rx < 0 hebt Arme und Beine nach vorne, Knie rx > 0, Ellbogen rx < 0.
const { sin, cos, abs, max, min, PI } = Math;
const weich = (t) => t * t * (3 - 2 * t);
/** Federung im Takt: b in Schlägen, tiefster Punkt auf dem Schlag */
const wippe = (b) => 0.5 + 0.5 * cos(b * 2 * PI);
function beuge(P, k) { P.ort[1] -= 0.10 * k; for (const s of ['L', 'R']) { P['bein' + s][0] -= 0.42 * k; P['unterbein' + s][0] += 0.84 * k; } P.rumpf[0] += 0.06 * k; }
export const ruhe = (P, t, v = 0) => { P.armL[2] = 0.14; P.armR[2] = -0.14; P.unterarmL[0] = P.unterarmR[0] = -0.22; P.rumpf[0] = 0.02 + 0.012 * sin(t * 1.7 + v); P.kopf[1] = 0.22 * sin(t * 0.55 + v * 3); P.armL[0] = 0.03 * sin(t * 1.7 + v); P.armR[0] = -P.armL[0]; };
/** ph: Schrittphase (2π = zwei Schritte), k: Tempo 0..1 */
export const gehen = (P, ph, k) => {
  const s = sin(ph), c = cos(ph), a = 0.62 * k;
  P.beinL[0] = -s * a - 0.06 * k; P.beinR[0] = s * a - 0.06 * k; P.unterbeinL[0] = (0.12 + 0.75 * max(0, c) ** 1.3) * k; P.unterbeinR[0] = (0.12 + 0.75 * max(0, -c) ** 1.3) * k;
  P.armL[0] = s * a * 0.95; P.armR[0] = -s * a * 0.95; P.armL[2] = 0.13; P.armR[2] = -0.13; P.unterarmL[0] = -0.35 - 0.35 * k + 0.2 * s * k; P.unterarmR[0] = -0.35 - 0.35 * k - 0.2 * s * k;
  P.rumpf[0] = 0.10 * k; P.rumpf[1] = 0.10 * s * k; P.becken[1] = -0.06 * s * k; P.becken[2] = 0.035 * c * k; P.ort[1] = (0.035 * abs(c) - 0.03) * k; P.kopf[0] = -0.07 * k;
};
export const sitzen = (P, t = 0) => { P.beinL[0] = P.beinR[0] = -1.42; P.beinL[2] = 0.07; P.beinR[2] = -0.07; P.unterbeinL[0] = 1.12 + 0.10 * sin(t * 1.9); P.unterbeinR[0] = 1.16 + 0.10 * sin(t * 1.9 + 1.4); P.rumpf[0] = -0.05; P.armL[0] = P.armR[0] = -0.62; P.armL[2] = 0.18; P.armR[2] = -0.18; P.unterarmL[0] = P.unterarmR[0] = -0.75; P.kopf[1] = 0.35 * sin(t * 0.5); P.kopf[0] = 0.02; };

/** Tänze. b: Taktzeit in Schlägen (mit persönlichem Versatz), e: Energie 0.5..1.2, v: persönliche Zufallszahl 0..1 */
export const TAENZE = [
  function huepfen(P, b, e, v) { const h = abs(sin(b * PI)), l = 1 - h; P.ort[1] = 0.17 * e * h; beuge(P, 0.75 * l * e); const p = 0.35 * sin(b * PI * 2); P.armL[0] = -2.2 - 0.35 * e + p * 0.6; P.armR[0] = -2.3 - 0.3 * e - p * 0.5 * v; P.armL[2] = 0.35; P.armR[2] = -0.35; P.unterarmL[0] = -0.75 + p; P.unterarmR[0] = -0.7 + p; P.kopf[0] = 0.10 * l; },
  function armeHoch(P, b, e, v) { const w = wippe(b), s = sin((b * PI) / 2); beuge(P, 0.55 * w * e); P.armL[0] = P.armR[0] = -2.85; P.armL[2] = 0.22 + 0.30 * s * e; P.armR[2] = -0.22 + 0.30 * s * e; P.unterarmL[0] = -0.25 - 0.2 * w; P.unterarmR[0] = -0.2 - 0.2 * w; P.rumpf[2] = -0.10 * s * e; P.becken[2] = 0.07 * s; P.ort[0] = 0.05 * s; P.kopf[0] = -0.10 + 0.1 * w; P.kopf[2] = -0.08 * s * v; },
  function zweischritt(P, b, e, v) { const s = sin((b * PI) / 2), z = Math.sign(s) * weich(min(1, abs(s) * 1.25)), w = wippe(b); P.ort[0] = 0.17 * z * e; beuge(P, 0.45 * w * e); P.beinL[2] = -0.13 * z * e + 0.09; P.beinR[2] = -0.13 * z * e - 0.09; P.rumpf[1] = 0.28 * z * e; P.rumpf[2] = 0.05 * z; P.armL[0] = -0.75 - 0.35 * z; P.armR[0] = -0.75 + 0.35 * z; P.armL[2] = 0.28; P.armR[2] = -0.28; P.unterarmL[0] = P.unterarmR[0] = -1.45 - 0.2 * w; P.kopf[0] = 0.10 * w; P.kopf[1] = -0.15 * z * v; },
  function nicken(P, b, e, v) { const w = wippe(b); beuge(P, 0.26 * w * e); P.kopf[0] = 0.26 * w * e; P.rumpf[0] += 0.05 * w; P.rumpf[1] = 0.10 * sin((b * PI) / 2); P.armL[0] = -0.35; P.armL[2] = 0.16; P.unterarmL[0] = v > 0.5 ? -1.55 : -0.7; P.armR[0] = -0.25; P.armR[2] = -0.16; P.unterarmR[0] = -0.5 - 0.35 * w; },
  function drehen(P, b, e) { const p = ((b % 8) + 8) % 8, t = p < 3 ? weich(p / 3) : 1, w = wippe(b); P.becken[1] = t * 2 * PI; beuge(P, 0.45 * w * e); P.ort[1] += p < 3 ? 0.05 * abs(sin(b * PI)) : 0; const o = p < 3 ? 1 : 0.35 + 0.25 * w; P.armL[2] = 0.25 + 1.0 * o; P.armR[2] = -0.25 - 1.0 * o; P.armL[0] = P.armR[0] = -0.45; P.unterarmL[0] = P.unterarmR[0] = -0.75 - 0.3 * w; P.beinL[0] += p < 3 ? 0.25 * sin(b * PI * 2) : 0; P.beinR[0] -= p < 3 ? 0.25 * sin(b * PI * 2) : 0; },
  function faust(P, b, e, v) { const w = wippe(b), s = sin((b * PI) / 2); beuge(P, 0.5 * w * e); const A = v > 0.5 ? 'L' : 'R', B = v > 0.5 ? 'R' : 'L', q = A === 'L' ? 1 : -1; P['arm' + A][0] = -2.55 + 0.45 * w * e; P['arm' + A][2] = 0.18 * q; P['unterarm' + A][0] = -0.35 - 0.95 * w; P['arm' + B][0] = -0.4; P['arm' + B][2] = -0.22 * q; P['unterarm' + B][0] = -1.1; P.rumpf[1] = 0.16 * s * q; P.rumpf[2] = -0.06 * q * (1 - w); P.kopf[0] = 0.12 * w; P.ort[0] = 0.04 * s; },
  function schwung(P, b, e, v) { const s = sin(b * PI), z = sin((b * PI) / 2), w = wippe(b); beuge(P, 0.6 * w * e); P.becken[1] = 0.32 * z * e; P.rumpf[1] = -0.45 * z * e; P.armL[0] = -0.85 - 0.5 * s; P.armR[0] = -0.85 + 0.5 * s; P.armL[2] = 0.45 + 0.2 * v; P.armR[2] = -0.45 - 0.2 * v; P.unterarmL[0] = -1.1; P.unterarmR[0] = -1.1; P.ort[0] = 0.09 * z * e; P.beinL[0] -= 0.22 * max(0, z); P.beinR[0] -= 0.22 * max(0, -z); P.unterbeinL[0] += 0.4 * max(0, z); P.unterbeinR[0] += 0.4 * max(0, -z); P.kopf[1] = 0.2 * z; },
];
/** An der Bar: ein Arm auf der Theke, Gespräch mit kleinen Gesten */
export const anDerBar = (P, t, b, v) => { ruhe(P, t, v * 9); const g = max(0, sin(t * 0.9 + v * 20)); P.rumpf[0] = 0.09; P.armL[0] = -0.75; P.armL[2] = 0.25; P.unterarmL[0] = -0.95; P.armR[0] = -0.3 - 0.7 * g; P.unterarmR[0] = -0.6 - 0.9 * g - 0.1 * sin(t * 5) * g; P.beinR[0] = 0.10; P.unterbeinR[0] = 0.18; P.kopf[0] = 0.09 * wippe(b); P.kopf[1] = 0.45 * sin(t * 0.6 + v * 11); };
/** Am Geländer: angelehnt, beide Unterarme auf dem Handlauf */
export const amGelaender = (P, t, b, v) => { P.rumpf[0] = 0.30; P.becken[0] = 0.05; P.ort[2] = -0.10; P.armL[0] = P.armR[0] = -0.95; P.armL[2] = 0.2; P.armR[2] = -0.2; P.unterarmL[0] = P.unterarmR[0] = -0.95; P.kopf[0] = -0.2 + 0.07 * wippe(b); P.kopf[1] = 0.6 * sin(t * 0.35 + v * 9); P.beinL[0] = 0.02; P.beinR[0] = -0.28; P.unterbeinR[0] = 0.5; };
export const djPose = (P, t, b) => {
  const w = wippe(b), T = ((b % 32) + 32) % 32, hoch = T > 24 ? min(1, (T - 24) * 1.4) * min(1, (32 - T) * 1.4) : 0, z = sin((b * PI) / 4);
  beuge(P, 0.28 * w); P.kopf[0] = 0.16 + 0.20 * w; P.kopf[1] = 0.28 * z; P.rumpf[0] = 0.16; P.rumpf[1] = 0.10 * z;
  P.armL[0] = -0.72 - 0.10 * sin(t * 2.3); P.armL[2] = 0.24 + 0.10 * z; P.unterarmL[0] = -0.78 + 0.08 * sin(t * 5.1); P.unterarmL[1] = 0.25 * sin(t * 3.7);
  P.armR[0] = (-0.70 + 0.10 * sin(t * 1.9 + 1)) * (1 - hoch) + (-2.75 + 0.35 * w) * hoch; P.armR[2] = -0.26 + 0.08 * z; P.unterarmR[0] = (-0.80 + 0.08 * cos(t * 4.3)) * (1 - hoch) - (0.2 + 0.45 * w) * hoch;
};
/** Einzelne Glieder überlagern: k blendet ein */
const ueber = (a, w, k) => { for (let i = 0; i < 3; i++) a[i] += (w[i] - a[i]) * k; };
/** Tasse in der rechten Hand vor der Brust, beim Tanzen etwas höher */
export const halten = (P, t, k, tanz = 0) => { const s = 0.05 * sin(t * 1.3); ueber(P.armR, [-0.62 - 0.75 * tanz + s, 0.1, -0.24 - 0.12 * tanz], k); ueber(P.unterarmR, [-1.28 + 0.35 * tanz - s, 0.22, 0], k); };
/** Beide Hände zur Theke */
export const greifen = (P, k) => { ueber(P.armR, [-1.12, 0, -0.06], k); ueber(P.unterarmR, [-0.42, 0, 0], k); ueber(P.armL, [-0.7, 0, 0.16], k); ueber(P.unterarmL, [-0.85, 0, 0], k); P.rumpf[0] += 0.14 * k; };
export const winken = (P, t, k) => { ueber(P.armL, [-0.25, 0, 2.55], k); ueber(P.unterarmL, [0, 0, 0.35 + 0.45 * sin(t * 7.5)], k); };
/** Hinter der Theke: poliert, schaut in die Runde */
export const barkeeper = (P, t, b) => { ruhe(P, t, 4); const s = sin(t * 3.2); P.armL[0] = -0.75; P.unterarmL[0] = -1.05; P.armR[0] = -0.85 + 0.08 * s; P.unterarmR[0] = -1.0 + 0.14 * cos(t * 3.2); P.armR[2] = -0.1 + 0.08 * s; P.kopf[1] = 0.5 * sin(t * 0.45); P.kopf[0] = 0.08 + 0.07 * wippe(b); };
