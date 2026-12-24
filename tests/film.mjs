// Bildfolge durch das ganze Spiel in vorgespulter Zeit: node tests/film.mjs breite höhe ordner
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const [w = 960, h = 600, O = 'screenshots/film'] = [+process.argv[2] || 960, +process.argv[3] || 600, process.argv[4]]; mkdirSync(O, { recursive: true });
const br = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
const c = await br.newContext({ viewport: { width: w, height: h }, hasTouch: w < 700, isMobile: w < 700 }), s = await c.newPage(); s.on('pageerror', (e) => console.log('FEHLER', e.message, e.stack?.split('\n')[1])); s.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log(m.type(), m.text().slice(0, 500)); });
await s.goto('http://localhost:5173/?test&fest'); await s.waitForFunction(() => window.__bereit && window.__spiel, null, { timeout: 40000 });
await s.evaluate(() => { const g = window.__spiel; g.halt(true); window.vor = (sek, geh) => { const w = g.S.wunsch; if (geh) g.S.wunsch = () => { const k = g.S.korridor; if (!k) return [0, 0]; const r = k.richtung(g.S.spieler.x, g.S.spieler.z, 1.5); return r[2] < 0.3 ? [0, 0] : [r[0], r[1]]; }; for (let i = 0; i < Math.round(sek * 60); i++) g.schritt(1 / 60); g.S.wunsch = w; g.zeichne(); }; window.stand = () => { const s = g.S.spieler, L = g.S.zustand.liste.LIFT; return `${g.S.zustand.zeit.toFixed(1)}s ${g.S.zustand.name} ${L.phase || ''} fahrt ${(L.fahrt || 0).toFixed(1)} T ${(L.T || 0).toFixed(1)} d ${(L.d || 0).toFixed(1)} v ${g.S.lift.v.toFixed(2)} x ${s.x.toFixed(2)} y ${s.y.toFixed(2)} z ${s.z.toFixed(2)} sitz ${s.sitz.toFixed(2)}`; }; });
let n = 0; const bild = async (name) => { await s.waitForTimeout(380); await s.evaluate(() => __spiel.zeichne()); await s.screenshot({ path: `${O}/${String(++n).padStart(2, '0')}.png` }); console.log(n, name, await s.evaluate(() => stand())); };
const vor = (t, geh) => s.evaluate(([t, geh]) => vor(t, geh), [t, geh]);
await s.click('text=Los geht'); await vor(2.5); await bild('tal'); let tl = 0; while (tl < 14 && !(await s.locator('button:has-text("Mit dem Lift")').isVisible())) { await vor(0.25, 1); tl += 0.25; } console.log("Laufzeit Tal", tl, await s.evaluate(() => __spiel.knopfZeit)); await bild('knopf');
await s.click('button:has-text("Mit dem Lift")'); for (const t of [1.2, 1.2, 1.0, 0.6, 0.5, 0.6, 1.2]) { await vor(t); await bild('einstieg'); }
await vor(6); await bild('fahrt'); await vor(3); await bild('fahrt'); for (const t of [1.6, 1, 0.6, 0.5, 0.6, 1]) { await vor(t); await bild('ausstieg'); }
await vor(1.5); await bild('berg'); let bl = 0; while (bl < 20 && (await s.evaluate(() => __spiel.S.zustand.name)) !== 'PARTY') { await vor(0.25, 1); bl += 0.25; if (bl % 4 === 0) await bild('weg'); } console.log('Laufzeit Berg', bl); await vor(1); await bild('party'); await vor(3); await bild('karte');
await br.close();
