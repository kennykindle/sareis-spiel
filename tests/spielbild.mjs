// Bilder aus dem laufenden Spiel: node tests/spielbild.mjs '{"name":["query",breite,höhe,"js zum Vorbereiten"]}' [ordner]
import { chromium } from 'playwright';
const A = JSON.parse(process.argv[2]), O = process.argv[3] || 'screenshots/arbeit'; import('node:fs').then((f) => f.mkdirSync(O, { recursive: true }));
const br = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
await Promise.all(Object.entries(A).map(async ([n, [frage, w = 1200, h = 750, js = '']]) => {
  const c = await br.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: w < 700, isMobile: w < 700 }), s = await c.newPage(); s.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(n, m.type(), m.text().slice(0, 900)); });
  const fehl = new Promise((r) => s.on('pageerror', (e) => { console.log(n, 'FEHLER', e.message, e.stack?.split('\n').slice(1, 3).join(' ')); r(); }));
  await s.goto(`http://localhost:5173/?test&fest&${frage}`); await Promise.race([s.waitForFunction(() => window.__bereit && window.__spiel, null, { timeout: 40000 }).then(async () => {
    // Spielzeit unabhängig von der echten Zeit vorspulen: vor(sekunden, [wunschX, wunschZ])
    await s.evaluate(() => { const g = window.__spiel; g.halt(true); window.vor = (sek, ziel) => { for (let i = 0; i < sek * 60; i++) { if (ziel) { const w = g.S.wunsch; g.S.wunsch = () => { const k = g.S.korridor; if (!k) return [0, 0]; const r = k.richtung(g.S.spieler.x, g.S.spieler.z, 1.5); return r[2] < 0.3 ? [0, 0] : [r[0], r[1]]; }; g.schritt(1 / 60); g.S.wunsch = w; } else g.schritt(1 / 60); } g.zeichne(); }; });
    const r = await s.evaluate(`(async () => { ${js || 'vor(1)'}; await new Promise((r) => setTimeout(r, 900)); __spiel.zeichne(); const i = __spiel.renderer.info.render; return { rufe: i.calls, dreiecke: i.triangles, z: __spiel.S.zustand.name, x: +__spiel.S.spieler.x.toFixed(1), y: +__spiel.S.spieler.z.toFixed(1) }; })()`); console.log(n, JSON.stringify(r)); }, () => console.log(n, 'nicht bereit')), fehl]);
  await s.screenshot({ path: `${O}/${n}.png` }); await c.close(); }));
await br.close();
