// Eigener Afro-House-Loop über 16 Takte, komplett im Browser berechnet und nahtlos wiederholbar.
// Tiefer Kick, Shaker mit Swing, Clave, Congas und Djembe, rollender Bass, zwei Marimbas im Wechselspiel, warme Flächen, Flöte.
// Jeder Klang wird einmal berechnet und dann nur noch in die Spuren gemischt. Das geht auch auf dem Handy schnell.
const RATE = 44100, TAKTE = 16, VOR = 2; // zwei Takte Vorlauf: ihr Nachhall gehört an den Anfang des Loops
const { sin, exp, min, max, PI, round, abs, tanh } = Math, ZP = 2 * PI, hz = (m) => 440 * 2 ** ((m - 69) / 12);
// d-Moll: Dm9, Dm9, Bbmaj9, Am7, dann mit C6/9 statt Am7. GRUND: Basstöne dazu
const AKKORDE = [[62, 65, 69, 72, 76], [62, 65, 69, 72, 76], [58, 62, 65, 69, 72], [57, 60, 64, 67, 72], [62, 65, 69, 72, 76], [62, 65, 69, 72, 76], [58, 62, 65, 69, 72], [60, 64, 67, 69, 74]], GRUND = [38, 38, 34, 33, 38, 38, 34, 36];
// Muster in Sechzehnteln
const CLAVE = [0, 3, 6, 10, 12], SHAKER = [0.62, 0.32, 1, 0.44], CONGA = { 1: 'g', 3: 'g', 4: 's', 6: 'o', 7: 'o', 9: 'g', 10: 't', 12: 's', 14: 'o', 15: 't' }, DJEMBE = [[2, 5, 8, 11, 13], [2, 5, 7, 10, 13, 15]];
const BASS = [[[3, 0, 0.30], [6, 0, 0.42], [10, 7, 0.24], [11, 0, 0.36], [14, 12, 0.24]], [[3, 0, 0.30], [6, 0, 0.36], [7, 12, 0.18], [10, 0, 0.30], [13, 7, 0.22], [14, 10, 0.30]]];
const MARIMBA = [[[0, 0], [3, 2], [6, 3], [9, 1], [12, 4], [14, 2]], [[1, 3], [4, 1], [7, 2], [10, 4], [13, 1], [15, 0]]]; // greifen ineinander
const FLOETE = [[[0, 81, 3], [3, 84, 3], [6, 81, 6]], [[0, 79, 3], [3, 77, 3], [6, 74, 8]], [[2, 77, 2], [4, 79, 2], [6, 81, 7]], [[0, 79, 3], [3, 76, 3], [6, 74, 9]]];

/** nur: Liste von Instrumenten, zum Messen einzelner Spuren (tests/loop.mjs) */
export async function erzeugeLoop(bpm, nur) {
  const s = 60 / bpm, x = s / 4, swing = x * 0.17, takt = 4 * s, L = round(TAKTE * takt * RATE), V = round(VOR * takt * RATE), N = V + L, OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  let zahl = 7331; const zufall = () => { zahl = (Math.imul(zahl, 1103515245) + 12345) & 0x7fffffff; return zahl / 0x7fffffff; }, rausch = () => zufall() * 2 - 1;
  const spur = () => [new Float32Array(N), new Float32Array(N)], fest = spur(), weich = spur(), raum = spur(), hall = new Float32Array(N); // fest: Schlagzeug, weich: weicht dem Kick aus
  const lager = new Map(), klang = (name, sek, f) => { let k = lager.get(name); if (!k) { k = new Float32Array((sek * RATE) | 0); f(k); const n = k.length, e = min(n, 220); for (let i = 0; i < e; i++) k[n - 1 - i] *= i / e; lager.set(name, k); } return k; };
  const misch = (instr, k, t, h, pan, ziel, r = 0, e = 0) => { if (nur && !nur.includes(instr)) return; const o = round(t * RATE), n = min(k.length, N - o), l = h * Math.cos((pan + 1) * PI / 4) * 1.19, q = h * sin((pan + 1) * PI / 4) * 1.19, [A, B] = ziel, [C, D] = raum; for (let i = 0; i < n; i++) { const v = k[i], j = o + i; A[j] += v * l; B[j] += v * q; if (r) { C[j] += v * l * r; D[j] += v * q * r; } if (e) hall[j] += v * h * e; } };
  /** Filter über einen fertigen Klang: tief, band oder hoch */
  const filter = (k, art, f, q) => { let a = 0, b = 0; const g = Math.tan(PI * min(f, 19000) / RATE), c = 1 / q, n = 1 / (1 + g * (g + c)); for (let i = 0; i < k.length; i++) { const v3 = k[i] - b, v1 = n * a + g * n * v3, v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; k[i] = art === 'tief' ? v2 : art === 'band' ? v1 * c : k[i] - c * v1 - v2; } return k; };
  const zisch = (name, sek, art, f, q, an, ab) => klang(name, sek, (k) => { for (let i = 0; i < k.length; i++) k[i] = rausch(); filter(k, art, f, q); for (let i = 0; i < k.length; i++) { const t = i / RATE; k[i] *= min(1, t / an) * exp(-t * ab); } });
  /** gestimmtes Fell: der Ton fällt kurz ab, dazu der Anschlag der Hand */
  const fell = (f, ab, hand) => klang(`fell${f}/${ab}`, min(0.5, 5.5 / ab), (k) => { const h = new Float32Array(k.length); for (let i = 0; i < h.length; i++) h[i] = rausch() * exp(-i / RATE * 170); filter(h, 'band', f * 5, 1.1); let p = 0, p2 = 0; for (let i = 0; i < k.length; i++) { const t = i / RATE, y = f * (1 + 0.42 * exp(-t * 95)); p += ZP * y / RATE; p2 += ZP * y * 1.594 / RATE; k[i] = min(1, t * 900) * (sin(p) * exp(-t * ab) + 0.30 * sin(p2) * exp(-t * ab * 2.3)) + h[i] * hand; } });
  const kick = klang('kick', 0.42, (k) => { const h = zisch('klick', 0.03, 'band', 2600, 0.8, 0.0003, 260); let p = 0; for (let i = 0; i < k.length; i++) { const t = i / RATE; p += ZP * (48 + 92 * exp(-t * 42) + 210 * exp(-t * 320)) / RATE; k[i] = tanh(1.5 * sin(p) * exp(-t * 8.2)) * min(1, t * 1500) + (h[i] || 0) * 0.35; } });
  const bass = (m, r) => klang(`bass${m}/${r}`, r + 0.05, (k) => { const f = hz(m); let p = 0, a = 0, b = 0; for (let i = 0; i < k.length; i++) { const t = i / RATE; p += f * (1 + 0.5 * exp(-t * 130)) / RATE; const u = p % 1, dreieck = 4 * abs(u - 0.5) - 1, saege = 2 * u - 1, g = Math.tan(PI * (170 + 1150 * exp(-t * 11)) / RATE), c = 0.55, n = 1 / (1 + g * (g + c)), v3 = dreieck + 0.42 * saege - b, v1 = n * a + g * n * v3, v2 = b + g * v1; a = 2 * v1 - a; b = 2 * v2 - b; k[i] = tanh(1.25 * (v2 + 0.55 * sin(ZP * p))) * min(1, t * 260) * min(1, max(0, (r - t) * 28)) * exp(-t * 3.2); } });
  const marimba = (m) => klang('marimba' + m, 0.5, (k) => { const f = ZP * hz(m); for (let i = 0; i < k.length; i++) { const t = i / RATE; k[i] = min(1, t * 700) * (sin(f * t) * exp(-t * 9.5) + 0.32 * sin(f * 3.93 * t) * exp(-t * 34) + 0.10 * sin(f * 9.2 * t) * exp(-t * 80)); } });
  const floete = (m, r) => klang(`floete${m}/${r}`, r * x * 1.1, (k) => { const luft = new Float32Array(k.length), d = k.length / RATE; for (let i = 0; i < luft.length; i++) luft[i] = rausch(); filter(luft, 'band', hz(m) * 2, 4); let p = 0; for (let i = 0; i < k.length; i++) { const t = i / RATE; p += ZP * hz(m - 2 * exp(-t * 34) + 0.10 * sin(ZP * 5.1 * t) * min(1, t * 3)) / RATE; k[i] = min(1, t * 22) * min(1, (d - t) * 11) * (sin(p) + 0.20 * sin(2 * p) + 0.08 * sin(3 * p) + luft[i] * 0.22); } });
  const conga = { o: [fell(196, 15, 0.5), 0.40], t: [fell(147, 13, 0.4), 0.42], s: [fell(318, 42, 1.6), 0.30], g: [fell(224, 60, 0.9), 0.12] }, clave = klang('clave', 0.09, (k) => { for (let i = 0; i < k.length; i++) { const t = i / RATE; k[i] = (sin(ZP * 1240 * t) + 0.5 * sin(ZP * 1985 * t)) * exp(-t * 75) * min(1, t * 2500); } });
  const shaker = [0, 1, 2].map((i) => zisch('shaker' + i, 0.10, 'band', 6400 + i * 700, 0.75, 0.009, i === 2 ? 42 : 66)), hut = zisch('hut', 0.22, 'hoch', 7800, 0.7, 0.001, 24), hand = zisch('hand', 0.2, 'band', 1650, 0.9, 0.001, 32);

  for (let n = 0; n < VOR + TAKTE; n++) {
    const k = (n - VOR + TAKTE) % TAKTE, T = n * takt, teil = k >> 2, akk = AKKORDE[k % 8], z = (i) => T + i * x + (i % 2 ? swing : 0), ende = k === 7 || k === 15;
    for (let b = 0; b < 4; b++) { const t = T + b * s; if (!(ende && b === 3)) misch('kick', kick, t, 0.80, 0, fest); misch('hut', hut, t + s / 2, 0.40, 0.22, fest); if (b % 2) for (const [v, h] of [[0, 0.5], [0.012, 0.6], [0.024, 1]]) misch('klatschen', hand, t + v, 0.72 * h, -0.2, fest, 0.35); }
    for (let i = 0; i < 16; i++) {
      misch('shaker', shaker[i % 4 === 2 ? 2 : i % 2], z(i), 1.05 * SHAKER[i % 4] * (0.88 + 0.24 * zufall()), 0.25, fest);
      const c = conga[CONGA[i]]; if (c) misch('congas', c[0], z(i), c[1] * (0.9 + 0.2 * zufall()), -0.22, fest, 0.22);
    }
    for (const i of CLAVE) misch('clave', clave, z(i), i ? 0.25 : 0.18, -0.4, fest, 0.35);
    if (teil) for (const i of DJEMBE[k % 2]) misch('djembe', fell([262, 349, 294, 392, 330, 262][(i + k) % 6], 26, 1.1), z(i), 0.46, 0.42, fest, 0.30);
    for (const [i, st, r] of BASS[k % 2]) misch('bass', bass(GRUND[k % 8] + (st === 10 && k % 8 === 7 ? 9 : st), r), z(i), 0.40, 0, weich);
    MARIMBA.forEach((reihe, b) => { if (b === 0 || teil) for (const [i, note] of reihe) misch('marimba', marimba(akk[(note + (k % 4 === 3 ? 1 : 0)) % 5] + 12), z(i), b ? 0.17 : 0.225, b ? 0.45 : -0.45, weich, 0.35, 0.36); });
    // Flächen: je vier Töne, links und rechts leicht verstimmt
    for (const seite of [-1, 1]) { const kl = klang(`flaeche${akk}/${seite}`, takt * 1.08, (o) => { akk.slice(0, 4).forEach((m, i) => { const f = hz(m) * 2 ** (seite * (i % 2 ? 7 : -7) / 1200) / RATE; let p = i * 0.27; for (let j = 0; j < o.length; j++) { p += f; if (p >= 1) p -= 1; o[j] += 2 * p - 1; } }); filter(o, 'tief', 950, 0.6); for (let j = 0; j < o.length; j++) { const t = j / RATE / takt; o[j] *= min(1, t / 0.28) * min(1, max(0, (1.08 - t) / 0.28)); } }); misch('flaechen', kl, T, teil ? 0.040 : 0.029, seite * 0.75, weich, 0.4); }
    if (teil === 2 || k >= 14) for (const [i, m, l] of FLOETE[k % 4]) misch('floete', floete(m, l), z(i), 0.105, 0.12, weich, 0.6, 0.45);
    if (ende) for (const [i, f] of [[12, 392], [13, 330], [14, 262], [14.5, 262], [15, 196], [15.5, 147]]) misch('congas', fell(f, f < 200 ? 15 : 22, 0.7), T + i * x, 0.34, -0.1, fest, 0.3); // Trommelwirbel
    await new Promise((r) => setTimeout(r, 0)); // dem Spiel zwischendurch Luft lassen
  }
  // Echo in punktierten Achteln, danach Ausweichen vor dem Kick
  const D = round(x * 3 * RATE), g = 1 - exp(-ZP * 2600 / RATE); let lp = 0; for (let i = D; i < N; i++) { lp += (hall[i - D] - lp) * g; hall[i] += lp * 0.38; weich[0][i] += lp * 0.55; weich[1][i] += lp * 0.85; }
  await new Promise((r) => setTimeout(r, 0));
  for (let i = 0; i < N; i++) { const t = i / RATE, b = t / s, takt4 = (b >> 2) % TAKTE, still = (takt4 + TAKTE - VOR) % TAKTE % 8 === 7 && (b & 3) === 3, p = still ? 1 : min(1, 0.36 + 1.28 * (b % 1)); fest[0][i] += weich[0][i] * p; fest[1][i] += weich[1][i] * p; }
  // Raumklang und Summe übernimmt der Browser
  const C = new OAC(2, N, RATE), aus = C.createDynamicsCompressor(); aus.threshold.value = -12; aus.ratio.value = 2.6; aus.attack.value = 0.012; aus.release.value = 0.14; aus.connect(C.destination);
  const quelle = (a) => { const b = C.createBuffer(2, N, RATE); b.copyToChannel(a[0], 0); b.copyToChannel(a[1], 1); const q = C.createBufferSource(); q.buffer = b; q.start(); return q; };
  const ir = C.createBuffer(2, RATE * 1.3, RATE); for (let c = 0; c < 2; c++) { const k = ir.getChannelData(c); let tief = 0; for (let i = 0; i < k.length; i++) { const t = i / RATE; tief += (rausch() - tief) * (0.6 - 0.35 * min(1, t)); k[i] = tief * exp(-t * 5.2) * min(1, t * 120); } }
  const faltung = C.createConvolver(), hoch = C.createBiquadFilter(), hg = C.createGain(); faltung.buffer = ir; hoch.type = 'highpass'; hoch.frequency.value = 260; hg.gain.value = 0.7; quelle(fest).connect(aus); quelle(raum).connect(faltung); faltung.connect(hoch); hoch.connect(hg); hg.connect(aus);
  const alles = await C.startRendering(), o = C.createBuffer(2, L, RATE); let q = 0; for (const v of alles.getChannelData(0)) q += v * v; const f = nur ? 1 : 0.215 / Math.sqrt(q / N); // laut, aber weich begrenzt statt übersteuert
  for (let c = 0; c < 2; c++) { const k = alles.getChannelData(c).subarray(V, V + L), r = new Float32Array(L); for (let i = 0; i < L; i++) r[i] = 0.92 * tanh((k[i] * f) / 0.92); o.copyToChannel(r, c); } return o;
}
