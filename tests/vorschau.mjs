// Erzeugt public/vorschau.jpg (1200×630, Partyszene aus dem Spiel) und public/icon-180.png. Der Dev-Server muss laufen.
import { chromium } from 'playwright';
import { readFileSync } from 'node:fs';
const br = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const s = await br.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
const cam = process.argv[2] || '[[13.5,9.2,14.5],[28.2,2.7,-4.6],35]';
await s.goto(`http://localhost:5173/?test&fest&pr=2&szene=party&cam=${encodeURIComponent(cam)}`); await s.waitForFunction(() => window.__bereit && window.__spiel, null, { timeout: 40000 });
await s.addStyleTag({ content: '#ui{display:none!important}' }); await s.evaluate(() => { const g = __spiel; g.halt(true); g.S.missionen.setze(3); for (let i = 0; i < 60 * 1.7; i++) g.schritt(1 / 60); const p = g.S.spieler; p.x = 26.4; p.z = -1.2; p.dreh = 2.0; for (let i = 0; i < 30; i++) g.schritt(1 / 60); g.zeichne(); }); await s.waitForTimeout(900); await s.evaluate(() => __spiel.zeichne());
await s.screenshot({ path: 'public/vorschau.jpg', type: 'jpeg', quality: 86 });
const i = await br.newPage({ viewport: { width: 180, height: 180 } }); await i.setContent(`<style>*{margin:0}svg{width:180px;height:180px;display:block}</style>${readFileSync('public/favicon.svg', 'utf8').replace('rx="14"', 'rx="0"')}`); await i.screenshot({ path: 'public/icon-180.png' });
await br.close();
