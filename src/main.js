// Einstieg: Renderer, Ladevorgang, Spielschleife
import { WebGLRenderer, ACESFilmicToneMapping, SRGBColorSpace, PCFShadowMap, BasicShadowMap, Mesh, Vector3 } from 'three';
import { CONFIG } from './config.js';
import { baueUI, laden, ladenFertig, ersatzseite } from './ui/ui.js';
import { ladeWelt, alsGeometrie } from './world/lader.js';
import { Welt } from './world/welt.js';
import { welt, weltMaterial, ZEIT_U, DUNST_U, TIEFENVERGLEICH } from './world/materials.js';
import { TAL_Y } from './world/terrain.js';
import { BewegteSchatten } from './systems/schatten.js';
import { Eingabe } from './systems/input.js';
import { Kamera } from './systems/camera.js';
import { Ton } from './systems/audio.js';
import { Qualitaet, handy } from './systems/quality.js';
import { Bodenzeichen, Funken, schneefall, zeiger } from './systems/partikel.js';
import { Figuren } from './characters/figuren.js';
import { Spieler } from './characters/player.js';
import { Gaeste } from './characters/crowd.js';
import { zeichneDJ } from './characters/dj.js';
import { KOEPFE } from './characters/figure.js';
import { SPIELFIGUR, SPIELERIN, DJ_KLEID, YETI, gastKleid } from './characters/kleider.js';
import { Yeti } from './characters/yeti.js';
import { Lift, ABSTAND } from './scenes/lift-betrieb.js';
import { Zustaende } from './state.js';
import { Missionen } from './missionen.js';
import { start, wahl, tal } from './scenes/valley.js';
import { lift } from './scenes/ride.js';
import { berg, party, kameraBerg, MARKEN } from './scenes/mountain.js';
import { DJ, ENDE_TAL } from './scenes/wege.js';
import { smooth, clamp } from './world/util.js';

const q = new URLSearchParams(location.search), canvas = document.querySelector('#welt'), warte = (ms = 0) => new Promise((r) => setTimeout(r, ms));

function erzeugeRenderer() {
  if (q.has('ohnewebgl')) return null;
  try { const r = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false }); const g = r.getContext(); if (!g || g.getParameter(g.MAX_VERTEX_TEXTURE_IMAGE_UNITS) < 1) return null; return r; } catch { return null; }
}
const renderer = erzeugeRenderer();
if (!renderer) ersatzseite(); else spiele().catch((f) => { console.error(f); ersatzseite(); });

async function spiele() {
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 0.6; renderer.outputColorSpace = SRGBColorSpace; // Belichtung: siehe world/farben.js
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = TIEFENVERGLEICH ? PCFShadowMap : BasicShadowMap; renderer.info.autoReset = false;
  laden(0.03); const daten = await ladeWelt((p) => laden(0.03 + p * 0.67)); laden(0.72); await warte(20);

  const S = { t: 0, ruhig: matchMedia('(prefers-reduced-motion: reduce)').matches, partyK: 0, markenAn: -99, bereichJetzt: '' };
  const W = new Welt(renderer, daten, { schatten: handy ? 2048 : 4096, richtungen: handy ? 40 : 72 }), szene = W.szene, schatten = S.schatten = new BewegteSchatten(1024);

  // DJ-Pult und Boxen
  const bass = { value: 0 }, boxMat = weltMaterial({ key: 'box', uniforms: { uBass: bass }, vertexPars: 'uniform float uBass;', vertex: 'if (art.z > 0.5) { transformed.z += uBass * 0.055; } vArt.z = 0.0;' });
  const ding = (n, x, z, mat = welt()) => { const m = new Mesh(alsGeometrie(daten.get(n).roh), mat); m.position.set(x, 0, z); m.rotation.y = -Math.PI / 2; m.castShadow = m.receiveShadow = true; m.name = n; m.userData.sicht = 'bp'; m.updateMatrixWorld(true); W.wurzel.add(m); W.statisch.push(m); return m; };
  const pult = ding('pult', DJ.x, DJ.z), b1 = ding('box', DJ.x + 0.25, DJ.z - 2.75, boxMat), b2 = ding('box', DJ.x + 0.25, DJ.z + 2.75, boxMat); b2.geometry = b2.geometry.clone();
  // Schranken schliessen hinter der Figur
  const schranken = [[-33.0, 1.02, -2.0, -Math.PI / 2], [-33.0, 1.02, 3.75, Math.PI / 2]].map(([x, y, z, r]) => { const m = new Mesh(alsGeometrie(daten.get('schranke').roh), welt()); m.position.set(x, y, z); m.rotation.order = 'YXZ'; m.rotation.y = r; m.receiveShadow = true; m.userData.sicht = 'lb'; W.wurzel.add(m); W.statisch.push(m); return m; });

  // Figuren: Zeile 0 Spieler, 1 DJ, ab 2 Gäste (im Lift dieselben Zeilen für Mitfahrende), dann Spielerin, letzte Zeile Yeti
  const N = clamp(Math.round(CONFIG.gaeste), 10, 240), F = new Figuren(N + 4), roh = (n) => daten.get(n).roh;
  F.farben(0, SPIELFIGUR); F.farben(1, DJ_KLEID); for (let z = 2; z < N + 2; z++) F.farben(z, gastKleid(z)); F.farben(N + 2, SPIELERIN); F.farben(N + 3, YETI);
  const nFigur = { m: [F.netz(roh('koerper-spieler'), [0], 'spieler'), F.netz(roh('kopf-spieler'), [0], 'spieler-kopf')], w: [F.netz(roh('koerper-spielerin'), [N + 2], 'spielerin'), F.netz(roh('kopf-spielerin'), [N + 2], 'spielerin-kopf')] }, nDJ = [F.netz(roh('koerper-dj'), [1], 'dj'), F.netz(roh('kopf-dj'), [1], 'dj-kopf')], nYeti = [F.netz(roh('koerper-yeti'), [N + 3], 'yeti'), F.netz(roh('kopf-yeti'), [N + 3], 'yeti-kopf'), F.netz(roh('kopf-yeti-party'), [N + 3], 'yeti-kopf-party')];
  // Gäste: die vordersten fein, der Rest grob. Wer in welcher Liste steht, entscheidet sich in jedem Bild neu
  const nah = { koerper: F.liste(roh('koerper-gast'), 'gaeste-nah'), kopf: KOEPFE.map((_, k) => F.liste(roh('kopf-' + k), 'gast-kopf-' + k)) }, fern = { koerper: F.liste(roh('koerper-fern'), 'gaeste-fern'), kopf: KOEPFE.map((_, k) => F.liste(roh('kopf-fern-' + k), 'gast-kopf-fern-' + k)) }, wurf = F.liste(roh('schattenkoerper'), 'gaeste-schatten', { nurSchatten: true }), listen = [nah.koerper, ...nah.kopf, fern.koerper, ...fern.kopf, wurf];
  for (const n of [...nFigur.m, ...nFigur.w, ...nDJ, ...nYeti, ...listen]) { if (!n.nurSchatten) szene.add(n.mesh); if (n.zwilling && !n.zwilling.userData.aus) schatten.szene.add(n.zwilling); }
  const umriss = Object.fromEntries(['m', 'w'].map((w) => [w, nFigur[w].map((n) => { const m = F.silhouette(n, w === 'w' ? [0.95, 0.46, 0.70] : [0.46, 0.55, 0.92]); szene.add(m); return m; })]));
  const zeige = (l, an) => { for (const n of l) { n.mesh.visible = an; n.zwilling.visible = an && !n.zwilling.userData.aus; } };
  S.figuren = { m: new Spieler(F, 0), w: new Spieler(F, N + 2, 0.955) }; S.spieler = S.figuren[q.get('figur') === 'w' ? 'w' : 'm']; S.partner = S.figuren[q.get('figur') === 'w' ? 'm' : 'w'];
  S.zeigeFiguren = (ich, partner) => { S.partnerDa = partner; for (const w of ['m', 'w']) zeige(nFigur[w], S.figuren[w] === S.spieler ? ich : partner); };
  const gaeste = S.gaeste = new Gaeste(F, 2, N); const yeti = S.yeti = new Yeti(S, F, N + 3); S.lift = new Lift(daten, szene, schatten, F, 2); S.lift.abstand = ABSTAND;
  const becher = new Mesh(alsGeometrie(roh('becher')), welt()); becher.name = 'becher'; becher.visible = false; becher.receiveShadow = true; becher.userData.ohneAO = true; const ziel = zeiger(1), ich = zeiger(0.24, true); szene.add(becher, ziel, ich);
  const zeichen = new Bodenzeichen(N + 120), funken = S.funken = new Funken(handy ? 260 : 340), flocken = schneefall(handy ? 170 : 260); szene.add(zeichen.mesh, funken.mesh, flocken);

  laden(0.78); await warte(20); W.backe('tal'); laden(0.86); await warte(20); W.backe('berg', [pult, b1, b2]); laden(0.93); await warte(20);

  // --- Spielobjekt ---------------------------------------------------------------
  const kamera = S.kamera = new Kamera(), ton = S.ton = new Ton(), eingabe = S.eingabe = new Eingabe(document.querySelector('#flaeche'), document.querySelector('#knueppel'));
  kamera.ruhig = S.ruhig; S.kameraBerg = (d) => kamera.wechsle(kameraBerg(S), d);
  /** Gäste im Bild nach Entfernung sortieren und auf die Listen verteilen. Wer ausserhalb steht, kostet nichts */
  const reihe = [], NAH = handy ? 20 : 24;
  function verteile() {
    listen.forEach(Figuren.leere); const b = S.bereichJetzt; if (b === 't' || b === 'l') { for (let z = 2; z < Math.min(14, N + 2); z++) { Figuren.nimm(nah.koerper, z); Figuren.nimm(nah.kopf[Gaeste.kopf(z)], z); Figuren.nimm(wurf, z); } listen.forEach(Figuren.fertigeListe); return; }
    reihe.length = 0; const p = kamera.k.position; for (let i = 0; i < gaeste.anzahl; i++) { const g = gaeste.g[i], x = g.x + g.ox, z = g.z + g.oz; V.set(x, 0.9, z).project(kamera.k); if (V.z > 1) continue; const d = Math.hypot(x - p.x, p.y - 1, z - p.z), m = 1.2 * kamera.k.projectionMatrix.elements[5] / d, mx = m / kamera.form; if (Math.abs(V.x) < 1.25 + mx && Math.abs(V.y) < 1.25 + m) Figuren.nimm(wurf, i + 2); if (Math.abs(V.x) < 1 + mx && Math.abs(V.y) < 1 + m) { g.fern = d - (g.war ? 0.8 : 0); g.nr = i + 2; reihe.push(g); } }
    reihe.sort((a, c) => a.fern - c.fern); reihe.forEach((g, i) => { g.war = i < NAH && g.fern < 27; const l = g.war ? nah : fern; Figuren.nimm(l.koerper, g.nr); Figuren.nimm(l.kopf[Gaeste.kopf(g.nr)], g.nr); }); listen.forEach(Figuren.fertigeListe);
  }
  S.bereich = (b) => { if (b === S.bereichJetzt) return; S.bereichJetzt = b; W.zeige(b); S.lift.sichtbar(b !== 'p'); zeige(nDJ, b === 'b' || b === 'p'); qual?.schone(0.8); };
  const hilf = { yaw: null, wx: 0, wy: 0 };
  /** Wunschrichtung in der Welt, relativ zur Kamera. Schwenkt die Kamera während des Laufens, bleibt die Richtung ruhig */
  S.wunsch = () => { const e = eingabe.lies(), m = Math.hypot(e.x, e.y); if (m < 0.05) { hilf.yaw = null; return [0, 0]; } const w = Math.atan2(e.x, e.y); if (!hilf.yaw || Math.abs(Math.atan2(Math.sin(w - hilf.w), Math.cos(w - hilf.w))) > 0.45) { hilf.yaw = kamera.vor; hilf.w = w; } const [fx, fz] = hilf.yaw; return [fx * e.y - fz * e.x, fz * e.y + fx * e.x]; };
  const Z = S.zustand = new Zustaende({}); Z.liste = { START: start(S), WAHL: wahl(S), TAL: tal(S), LIFT: lift(S), BERG: berg(S), PARTY: party(S) };
  S.missionen = new Missionen(S);
  const ui = S.ui = baueUI({
    start() { if (Z.name !== 'START') return; ton.entsperre(); Z.wechsle('WAHL'); }, waehle(w) { if (Z.name === 'WAHL') { ton.entsperre(); Z.jetzt.waehle(w); } }, schau(w) { if (Z.name === 'WAHL') Z.jetzt.schaue(w); }, ueberspringen() { Z.liste.LIFT.ueberspringen(); }, ton(an) { ton.entsperre(); ton.schalte(an); },
    nochmals() { ui.blende(true); setTimeout(() => { S.markenAn = -99; S.partyK = 0; zeichen.spuren.length = 0; Z.wechsle('WAHL', true); ui.blende(false); }, 320); },
  });
  eingabe.beiEnter = (e) => ui.enter(e);
  for (const n of ['pointerdown', 'pointerup', 'keydown']) addEventListener(n, () => { if (Z.name && Z.name !== 'START') ton.entsperre(); }, { capture: true }); // iOS lässt Ton erst beim Loslassen des Fingers zu
  const P0 = { x: 0, y: 0, z: 0 }, V = new Vector3();
  for (const f of Object.values(S.figuren)) f.beiSchritt = (seite) => { const s = f, holz = s.x > -2.7 && s.y > -1, c = Math.cos(s.dreh), n = Math.sin(s.dreh); ton.schritt(holz); if (holz) return; const x = s.x + c * 0.1 * seite, z = s.z - n * 0.1 * seite; zeichen.spur(x, s.y + 0.045, z, s.dreh, S.t); if (qual.werte.schnee) funken.schnee(x - n * 0.1, s.y, z - c * 0.1, 3, 0.55); };

  // --- Grösse und Qualität -------------------------------------------------------
  const passe = () => { const w = innerWidth, h = innerHeight, v = qual.werte; renderer.setPixelRatio(+q.get('pr') || Math.min(v.pr, 2, devicePixelRatio || 1)); renderer.setSize(w, h, false); kamera.passe(w, h); const px = renderer.domElement.height * 0.5; funken.u.uPx.value = flocken.userData.u.uPx.value = px; };
  const anwenden = (v) => { schatten.an = v.dyn > 0; if (v.dyn && schatten.ziel.width !== v.dyn) schatten.baue(v.dyn); const n = Math.max(1, Math.round(N * v.gaeste)); gaeste.anzahl = n; flocken.visible = v.schnee > 0; passe(); };
  const qual = S.qual = new Qualitaet(anwenden, q.has('stufe') ? +q.get('stufe') : q.has('fest') ? 0 : undefined); anwenden(qual.werte); addEventListener('resize', passe); addEventListener('orientationchange', () => setTimeout(passe, 250)); visualViewport?.addEventListener('resize', passe);

  // --- Ein Bild --------------------------------------------------------------------
  let atemZeit = 0; const debug = q.has('debug') ? await import('./systems/debug.js').then((m) => new m.Debug(S, szene, renderer)) : null;
  function schritt(dt) {
    S.t += dt; ZEIT_U.uZeit.value = S.t; const s = S.spieler, b = S.bereichJetzt, takt = S.takt = ton.takt();
    Z.update(dt); if (b !== 'p') S.lift.update(dt, S.t);
    for (const [i, m] of schranken.entries()) { const offen = Z.name === 'LIFT' && s.welt.x < -32 ? 1 : 0; m.userData.o = (m.userData.o ?? 0) + (offen - (m.userData.o ?? 0)) * (1 - Math.exp(-dt * 4)); m.rotation.z = m.userData.o * 1.35; void i; }
    if (S.partnerDa) S.partner.zeichne(S.t, takt, dt); s.zeichne(S.t, takt, dt);
    becher.visible = s.becherK > 0.02; if (becher.visible) { F.punkt('unterarmR', -0.045 * s.groesse, -0.285, 0.055, P0); becher.position.set(P0.x, P0.y + 0.02, P0.z); becher.rotation.y = s.dreh + Math.PI * 0.85; becher.scale.setScalar(Math.min(1, s.becherK * 1.4)); if (!S.ruhig && Math.random() < dt * 5) funken.neu(P0.x, P0.y + 0.13, P0.z, 0, 0.28, 0, 0.9, 0.09, 1); }
    yeti.update(dt, S.t); zeige(nYeti.slice(0, 1), !!yeti.wo); zeige(nYeti.slice(1, 2), yeti.wo === 'lift'); zeige(nYeti.slice(2), yeti.wo === 'hang' || yeti.wo === 'party');
    if (b === 'b' || b === 'p') { zeichneDJ(F, 1, S.t, takt); gaeste.update(dt, S.t, takt, s); } F.fertig();
    // Bild nach oben schieben, wenn Karte, Knopf oder Hinweis unten Platz brauchen: die Figur bleibt sichtbar
    let vz = 0; const w = s.welt; if (Z.name !== 'WAHL') { V.set(w.x, w.y, w.z).project(kamera.k); const fx = V.x * 0.5 + 0.5, fy = 0.5 - V.y * 0.5 + (kamera.versatz || 0); for (const [l, o, re] of ui.unten) if (fx > l - 0.05 && fx < re + 0.05) vz = Math.max(vz, clamp(fy - o + 0.05, 0, 0.5)); }
    kamera.versatzZiel = vz; kamera.drehpunkt = w; kamera.update(dt); verteile(); const oben = Z.name === 'BERG' || Z.name === 'PARTY'; for (const k of ['m', 'w']) for (const m of umriss[k]) m.visible = oben && S.figuren[k] === s;
    // Blaue Spitze über dem Ziel der Mission und klein über der eigenen Figur in der Menge
    const zp = { TAL: [ENDE_TAL[0] + 1.6, TAL_Y + 3.0, ENDE_TAL[1] - 1.2], BERG: [-1.6, 3.0, 1.6], PARTY: S.missionen.dran === 'bar' && !Z.jetzt.holt ? [24.25, 4.75, -3.6] : null }[Z.name], hopp = S.ruhig ? 0 : 0.16 * Math.abs(Math.sin(S.t * 3.1)); ziel.visible = !!zp; if (zp) { ziel.position.set(zp[0], zp[1] + hopp, zp[2]); ziel.rotation.y = S.t * 0.9;
      // verdeckt die Anzeige oben links die Spitze oder läge sie über dem Bildrand, rückt sie darunter und scheint durchs Dach
      V.set(zp[0], zp[1] + 1.15, zp[2]).project(kamera.k); const [ol, ou, or] = ui.oben, px = V.x * 0.5 + 0.5, tiefer = (px > ol - 0.03 && px < or + 0.03 ? ou : 0) + 0.012 - (0.5 - V.y * 0.5); ziel.material.depthTest = tiefer <= 0; if (tiefer > 0) ziel.position.y -= (tiefer * 2 * kamera.k.position.distanceTo(ziel.position)) / kamera.k.projectionMatrix.elements[5]; }
    ich.visible = Z.name === 'PARTY'; if (ich.visible) { ich.position.set(w.x, 2.08 + hopp * 0.35, w.z); ich.rotation.y = S.t * 0.9; ich.material.uniforms.uF.value = s === S.figuren.w ? [0.88, 0.20, 0.50] : [0.300, 0.405, 0.880]; ich.material.uniforms.uA.value = smooth(-3, 4, w.x); }
    // Bass der Boxen, Atem, Bodenzeichen
    const f = ((takt % 1) + 1) % 1; bass.value = Math.exp(-f * 7) * (1 - Math.exp(-f * 60)) * 1.2;
    atemZeit -= dt; if (atemZeit < 0 && qual.werte.schnee) { atemZeit = 0.16; if (b === 'p' || b === 'b') { const g = gaeste.g[(Math.random() * gaeste.anzahl) | 0]; if (Math.random() < 0.55) funken.atem({ x: g.x + g.ox + Math.sin(g.dreh) * 0.2, y: 1.53, z: g.z + g.oz + Math.cos(g.dreh) * 0.2 }, g.dreh); } }
    zeichen.start(); const sy = s.basis ? null : s.y, yg = yeti.gast;
    if (yeti.wo === 'lift' || yeti.wo === 'hang') zeichen.zeichne(yeti.ort.x, yeti.ort.y + 0.25, yeti.ort.z, 0.8, 0.8, 0, 0, 0.55); else if (yeti.wo) zeichen.zeichne(yg.x + yg.ox, 0.03, yg.z + yg.oz, 0.75, 0.75, 0, 0, 0.62);
    if (S.partnerDa) zeichen.zeichne(S.partner.x, S.partner.y + 0.05, S.partner.z, 0.46, 0.46, 0, 0, 0.62);
    if (sy !== null) { zeichen.zeichne(s.x, sy + 0.05, s.z, 0.46, 0.46, 0, 0, 0.62); if (b === 'p' || (b === 'b' && s.x > -4)) zeichen.zeichne(s.x, sy + 0.05, s.z, 0.62, 0.62, 0, s === S.figuren.w ? 4 : 3, 0.75 * smooth(-3, 2, s.x)); }
    if (b === 'p' || b === 'b') { for (let i = 0; i < gaeste.anzahl; i++) { const g = gaeste.g[i]; zeichen.zeichne(g.x + g.ox, 0.03, g.z + g.oz, 0.42, 0.42, 0, 0, 0.55); } zeichen.zeichne(DJ.x + 0.72, 0.03, DJ.z, 0.45, 0.45, 0, 0, 0.55); }
    if (S.t - S.markenAn < 40 && (Z.name === 'BERG')) MARKEN.forEach(([x, z, d], i) => { const alter = S.t - S.markenAn - i * 0.055, an = smooth(0, 0.3, alter) * (1 - smooth(34, 40, alter)) * smooth(-0.6, 1.6, x - s.x), puls = 0.62 + 0.38 * Math.sin(S.t * 4.2 - i * 0.85); zeichen.zeichne(x, 0.075, z, 0.55, 0.55, d, 2, an * puls); });
    if (S.korridor && Z.jetzt.zeigePfeil && s.still > CONFIG.tempo.pfeilNach && !(Z.name === 'PARTY' && (S.missionen.dran !== 'bar' || Z.jetzt.holt))) { const k = S.korridor, [rx, rz, w] = k.richtung(s.x, s.z, 1.7); if (w > 0.5) { const a = smooth(0, 0.6, s.still - CONFIG.tempo.pfeilNach), v = 0.12 * Math.sin(S.t * 4); zeichen.zeichne(s.x + rx * (1.35 + v), s.y + 0.06, s.z + rz * (1.35 + v), 0.42, 0.42, Math.atan2(rx, rz), 2, a * 0.95); } }
    zeichen.ende(S.t);
    // Ton nach Entfernung zum DJ
    let nah = 0, wind = 0.55, li = 0; if (b === 'b' || b === 'p') { const d = Math.hypot(s.x - DJ.x, s.z - DJ.z); nah = Z.name === 'LIFT' ? 0.16 : clamp(1 - (d - 12) / 66, 0.14, 1); nah = Math.max(nah, 0.86 * S.partyK); wind = 0.5 - 0.35 * S.partyK; li = smooth(24, 2, Math.abs(s.x + 41)); }
    else if (Z.name === 'LIFT') { const L = Z.liste.LIFT, u = L.phase === 'fahrt' ? L.fahrt / CONFIG.tempo.liftSekunden : 0; nah = u > 0.5 ? 0.02 + 0.14 * smooth(0.5, 1, u) : 0; wind = 0.55 + 0.45 * smooth(0, 0.3, u); li = 0.8; } else li = 0.75 * smooth(34, 4, Math.hypot(s.x + 201, s.z));
    ton.mische(nah, wind, li);
    DUNST_U.uDunstAb.value = b === 'l' ? 120 : b === 't' ? 170 : 210;
  }
  function zeichne() {
    renderer.info.reset(); const s = S.spieler, b = S.bereichJetzt; let x = s.x, y = s.y, z = s.z, r = 9;
    if (s.basis) { x = s.basis[3] + 6; y = s.basis[7] - 9; z = s.basis[11]; r = 26; } else if (b === 'p') { x = 22; y = 0; z = -3; r = 19; } else if (b === 'b') { x = Math.max(-34, s.x - 2) < -14 ? s.x : 14; y = 0; z = 0; r = x === 14 ? 27 : 9; } else if (b === 't') { x = -206; z = 8; y = TAL_Y; r = 24; }
    schatten.zeichne(renderer, x, y, z, r); renderer.render(szene, kamera.k);
  }
  // Shader vorab übersetzen: jeden Bereich einmal zeichnen, damit es später nicht ruckelt
  const erste = { wahl: 'WAHL', tal: 'TAL', lift: 'LIFT', berg: 'BERG', party: 'PARTY' }[q.get('szene')];
  for (const b of ['p', 'b', 'l', 't']) { Z.name = ''; S.bereich(b); S.kameraBerg(0); s0(b); }
  function s0(b) { S.spieler.setze(b === 't' || b === 'l' ? -222 : -36, b === 't' || b === 'l' ? TAL_Y : 0, 1, 0); S.spieler.zeichne(0); S.lift.update(0, 0); kamera.update(0.01); if (b === 'p') gaeste.update(0, 0, 0, null); becher.visible = ziel.visible = ich.visible = b === 'p'; S.zeigeFiguren(true, true); verteile(); zeichne(); }
  laden(0.98); await warte(20);
  if (q.has('szene') && erste) { S.zeigeFiguren(true, false); Z.wechsle(erste, true); } else Z.wechsle('START'); if (erste === 'PARTY') S.markenAn = -99;
  const ansicht = q.get('cam') && JSON.parse(q.get('cam')); if (ansicht) kamera.wechsle((o) => { o.ort.set(...ansicht[0]); o.blick.set(...ansicht[1]); o.fov = ansicht[2] || 30; }, 0);

  let letzte = performance.now(), laeuft = true, verloren = false, bilder = 0;
  const schleife = (jetzt) => { if (!laeuft || verloren) return; const roh = (jetzt - letzte) / 1000; letzte = jetzt; schritt(Math.min(0.05, Math.max(0, roh))); zeichne(); qual.bild(roh); debug?.bild(roh); if (++bilder === 3) { laden(1); ladenFertig(); window.__bereit = { rufe: renderer.info.render.calls, dreiecke: renderer.info.render.triangles }; } };
  renderer.setAnimationLoop(schleife);
  document.addEventListener('visibilitychange', () => { const weg = document.hidden; ton.pause(weg); laeuft = !weg; renderer.setAnimationLoop(weg ? null : schleife); letzte = performance.now(); qual.schone(1); eingabe.gedrueckt.clear(); });
  addEventListener('pagehide', () => ton.pause(true)); addEventListener('pageshow', () => { if (!document.hidden) { ton.pause(false); letzte = performance.now(); } });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); verloren = true; ui.meldung('Einen Moment, das Bild wird neu aufgebaut …'); });
  canvas.addEventListener('webglcontextrestored', () => { verloren = false; schatten.baue(qual.werte.dyn || 512); W.schattenNeu(); letzte = performance.now(); ui.meldung(null); });
  if (q.has('test') || q.has('debug')) window.__spiel = { S, renderer, schritt, zeichne, W, halt: (an) => { renderer.setAnimationLoop(an ? null : schleife); letzte = performance.now(); } };
  ton.bereite();
}
