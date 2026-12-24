// Wie voll ist die Terrasse? Soll: zwischen dem ersten Stand (54 Gäste, 17 %) und dem vollen Stand (215 Gäste, 64 %).
// Anteil der begehbaren Fläche, auf dem jemand steht oder tanzt (Tanzplatz: 60 cm um jede Person)
import { planeGaeste } from '../src/characters/crowd.js';
import { korridorBerg } from '../src/scenes/wege.js';
import { CONFIG } from '../src/config.js';
const n = +process.argv[2] || CONFIG.gaeste, G = planeGaeste(n), R = 0.6, s = 0.1; let frei = 0, voll = 0, freiT = 0, vollT = 0; const reihen = [];
for (let z = -12.7; z < 5.4; z += s) for (let x = -3.4; x < 37; x += s) { if (!korridorBerg.inPolygon(x, z)) continue; const b = G.some((g) => (g.x - x) ** 2 + (g.z - z) ** 2 < R * R); frei++; if (b) voll++; if (x > 8.9) { freiT++; if (b) vollT++; } }
let naechster = 1e9; for (const a of G) for (const b of G) if (a !== b) naechster = Math.min(naechster, Math.hypot(a.x - b.x, a.z - b.z));
const tanzt = G.filter((g) => g.art === 'tanz' && !g.ruhig).length, q = voll / frei, qT = vollT / freiT;
for (let z = -12.5; z < 5.5; z += 1) { let l = ''; for (let x = -3.5; x < 37.5; x += 0.5) { const p = G.find((g) => Math.abs(g.x - x - 0.25) <= 0.25 && Math.abs(g.z - z - 0.5) <= 0.5); l += p ? (p.art === 'tanz' ? 'o' : 'x') : korridorBerg.inPolygon(x + 0.25, z + 0.5) ? '.' : ' '; } reihen.push(l); }
if (process.argv.includes('karte')) console.log(reihen.join('\n'));
const gut = q >= 0.35 && q <= 0.5; console.log(`${gut ? '✓' : '✗'} ${G.length} Gäste auf ${(frei * s * s).toFixed(0)} m²: Terrasse zu ${(q * 100).toFixed(0)} % voll (Hauptteil ohne Eingang ${(qT * 100).toFixed(0)} %), ${tanzt} tanzen (${((tanzt / G.length) * 100).toFixed(0)} %), kleinster Abstand ${naechster.toFixed(2)} m`); process.exit(gut ? 0 : 1);
