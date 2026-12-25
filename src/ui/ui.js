// Oberfläche: Startbild, Hinweise, Knöpfe, Ticketkarte
import './ui.css';
import { CONFIG } from '../config.js';
import { handy } from '../systems/quality.js';
const T = CONFIG.texte, $ = (q) => document.querySelector(q);
// Eigene Marke aus assets/marke/ (Logo als SVG/PNG/WebP, andere Schrift als WOFF2/WOFF/TTF/OTF), falls vorhanden. Sonst Archivo aus src/schrift/
const MARKE = import.meta.glob('/assets/marke/*.{svg,png,webp,woff2,woff,ttf,otf}', { query: '?url', import: 'default', eager: true });
const html = (t) => String(t).replace(/CHF (?=\d)/g, 'CHF\u00a0').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Grosse Hinweise unten im Bild: Zeichen, Aufgabe, Hilfe */
const zeichen = (pfade) => `<div class="zeichen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${pfade}</svg></div>`, mission = (id) => CONFIG.missionen.find((m) => m.id === id);
const HINWEISE = {
  lift: () => [handy ? '<div class="geste"><i></i></div>' : '<div class="tasten"><i>W</i><i>A</i><i>S</i><i>D</i></div>', T.hinweisLift, handy ? T.hinweisHandy : T.hinweisComputer],
  bar: () => [zeichen('<path d="M5 10h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path d="M16 11.500h1.500a2.500 2.500 0 0 1 0 5H16"/><path d="M8.500 3.500c-1 1.300 1 2 0 3.300M12.500 3.500c-1 1.300 1 2 0 3.300"/>'), mission('bar').aufgabe, mission('bar').hilfe],
  tanz: () => [zeichen('<path d="M9 17.500V5.500l10-2v12"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/>'), mission('tanz').aufgabe, mission('tanz').hilfe],
};

export function baueUI(tun) {
  const datei = (re) => Object.entries(MARKE).find(([k]) => re.test(k))?.[1], logo = datei(/logo[^/]*\.(svg|png|webp)$/i);
  const eigene = datei(/\.(woff2?|ttf|otf)$/i); if (eigene) new FontFace('Marke', `url(${JSON.stringify(eigene)})`).load().then((f) => { document.fonts.add(f); document.documentElement.style.setProperty('--schrift', 'Marke,Archivo,Arial,sans-serif'); }, () => {});
  $('#ui').innerHTML = `
  <div id="blende"></div>
  <section id="start" class="zu" aria-label="${html(T.titel)}"><div>${logo ? `<h1 class="nur-hoeren">${html(T.titel)}</h1><img class="logo" src="${logo}" alt="">` : `<h1>${html(T.titel).split(' ').map((w) => `<span>${w}</span>`).join(' ')}</h1>`}<p>${html(T.untertitel)}</p></div>
    <div class="unten"><button class="knopf" id="los">${html(T.start)}</button><a class="klein" href="${html(CONFIG.WEBSITE_URL)}">${html(T.website)}</a></div></section>
  <section id="wahl" class="zu" aria-label="${html(T.wahl)}"><h2>${html(T.wahl)}</h2><div class="paar"><button class="knopf pink" id="wahl-w">${html(T.weiblich)}</button><button class="knopf" id="wahl-m">${html(T.maennlich)}</button></div></section>
  <section id="stand" class="zu" aria-label="Ort und Mission"><div class="oben"><span id="ort"><svg viewBox="0 0 12 15" aria-hidden="true"><path d="M6 0a6 6 0 0 0-6 6c0 4.300 6 9 6 9s6-4.700 6-9a6 6 0 0 0-6-6zm0 8.200A2.200 2.200 0 1 1 6 3.800a2.200 2.200 0 0 1 0 4.400z" fill="currentColor"/></svg><span></span></span><span id="punkte"></span></div><p id="aufgabe" role="status"></p><div id="balken" aria-hidden="true">${CONFIG.missionen.map(() => '<i></i>').join('')}</div></section>
  <div id="lob" class="zu" role="status"><b></b><span></span></div>
  <div class="hinweis zu" id="hinweis" role="status"></div>
  <button class="knopf zu" id="aktion"></button>
  <button class="zu" id="ueber">${html(T.ueberspringen)}</button>
  <section id="karte" class="zu" aria-label="Ticket"><h2>${html(T.karteTitel)}</h2><p>${html(T.karteInfo)}</p><div class="zeile"><a class="knopf" id="ticket" href="${html(CONFIG.TICKET_URL)}">${html(T.ticket)}</a><button class="klein" id="nochmals">${html(T.nochmals)}</button></div>
    <button id="mini" aria-label="Karte verkleinern" aria-expanded="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button></section>
  <button id="ton" aria-pressed="true" aria-label="Ton"><svg viewBox="0 0 24 24" fill="none" stroke="#292929" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500z" fill="#292929"/><g class="wellen"><path d="M15.500 9a4.200 4.200 0 010 6"/><path d="M18 6.500a7.800 7.800 0 010 11"/></g><path class="aus" d="M16 9.500l5 5m0-5l-5 5"/></svg></button>
  <div id="meldung" class="zu" role="alert"></div>`;
  const zeige = (id, an) => { const e = $(id); e.classList.toggle('zu', !an); e.toggleAttribute('inert', !an); };
  for (const i of ['#start', '#wahl', '#hinweis', '#aktion', '#ueber', '#karte']) $(i).toggleAttribute('inert', true);
  let aktion = null; const ruf = (f) => (e) => { e.preventDefault?.(); f(); };
  $('#los').addEventListener('click', ruf(tun.start));
  for (const w of ['w', 'm']) { const k = $('#wahl-' + w); k.addEventListener('click', ruf(() => tun.waehle(w))); for (const [e, an] of [['pointerenter', w], ['focus', w], ['pointerleave', null], ['blur', null]]) k.addEventListener(e, () => tun.schau(an)); }
  // Pfeiltasten wechseln in der Figurenwahl zwischen links und rechts
  addEventListener('keydown', (e) => { if ($('#wahl').classList.contains('zu')) return; const w = { ArrowLeft: 'w', KeyA: 'w', ArrowRight: 'm', KeyD: 'm' }[e.code]; if (w) $('#wahl-' + w).focus(); });
  $('#ueber').addEventListener('click', ruf(tun.ueberspringen)); $('#nochmals').addEventListener('click', ruf(tun.nochmals)); $('#aktion').addEventListener('click', ruf(() => aktion?.()));
  $('#ton').addEventListener('click', () => { const an = $('#ton').getAttribute('aria-pressed') === 'false'; $('#ton').setAttribute('aria-pressed', an); tun.ton(an); });
  $('#mini').addEventListener('click', () => { const k = $('#karte').classList.toggle('klein-an'); $('#mini').setAttribute('aria-expanded', !k); $('#mini').setAttribute('aria-label', k ? 'Karte vergrössern' : 'Karte verkleinern'); platz(); });
  // Platz, den die Karte unten braucht: der Aktionsknopf rückt darüber
  const platz = () => { const k = $('#karte'), an = !k.classList.contains('zu'), kl = k.classList.contains('klein-an'); $('#ui').classList.toggle('mit-karte', an && !kl); $('#ui').classList.toggle('mit-klein', an && kl); $('#ui').style.setProperty('--kh', an ? `${k.offsetHeight + 12}px` : '0px'); };
  addEventListener('resize', platz);
  // Kein Zoomen, kein Kontextmenü, kein Scrollen
  for (const n of ['contextmenu', 'gesturestart', 'dblclick', 'selectstart']) document.addEventListener(n, (e) => e.preventDefault()); document.addEventListener('touchmove', (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
  let raender = [], randZeit = -1e9, kopf = [0, 0, 0], kopfZeit = -1e9, lobUhr = 0;
  return {
    /** Was unten im Bild gerade Platz braucht: Liste aus [links, oben, rechts] im Bild (0..1). Die Kamera hält die Figur darüber */
    get unten() {
      const jetzt = performance.now(); if (jetzt - randZeit < 160) return raender; randZeit = jetzt; const l = [], auf = (id) => !$(id).classList.contains('zu'), b = (id, oben) => { const r = $(id).getBoundingClientRect(); l.push([r.left / innerWidth, (oben ?? r.top) / innerHeight, r.right / innerWidth]); };
      if (auf('#start')) b('#start .unten'); if (auf('#hinweis')) b('#hinweis'); if (auf('#aktion')) b('#aktion'); if (auf('#karte')) b('#karte', innerHeight - $('#karte').offsetHeight - 14); return raender = l;
    },
    /** Anzeige oben links als [links, unten, rechts] im Bild (0..1) */
    get oben() { const jetzt = performance.now(); if (jetzt - kopfZeit < 400) return kopf; kopfZeit = jetzt; const r = $('#stand').getBoundingClientRect(); return kopf = $('#stand').classList.contains('zu') ? [0, 0, 0] : [r.left / innerWidth, r.bottom / innerHeight, r.right / innerWidth]; },
    wahl(an) { zeige('#wahl', an); if (!an && $('#wahl').contains(document.activeElement)) document.activeElement.blur(); },
    /** Ort, Aufgabe und Punktestand oben links */
    stand(m) { zeige('#stand', !!m); if (!m) return; $('#ort span').textContent = m.ort; $('#punkte').innerHTML = `<b>${m.punkte}</b>/${m.max} ${html(T.punkte)}`; if ($('#aufgabe').textContent !== m.aufgabe) $('#aufgabe').textContent = m.aufgabe; [...$('#balken').children].forEach((e, i) => { e.classList.toggle('voll', i < m.nr); e.classList.toggle('dran', i === m.nr); }); },
    /** punkte: Zahl oder ein kurzer Ausruf */
    lob(text, punkte) { clearTimeout(lobUhr); if (!text) { zeige('#lob', false); return; } $('#lob b').textContent = typeof punkte === 'number' ? '+' + punkte : punkte; $('#lob span').textContent = text; zeige('#lob', true); lobUhr = setTimeout(() => zeige('#lob', false), 2600); },
    lobFrei: () => $('#lob').classList.contains('zu'),
    start: (an) => zeige('#start', an), ueber: (an) => zeige('#ueber', an), blende: (an) => $('#blende').classList.toggle('an', an),
    /** welcher: 'lift', 'bar' oder 'tanz'; leer blendet den Hinweis aus */
    hinweis(welcher) { if (welcher) { const [bild, text, hilfe] = HINWEISE[welcher](); $('#hinweis').classList.toggle('hoch', welcher === 'tanz'); $('#hinweis').innerHTML = `${bild}<div><b>${html(text)}</b>${hilfe ? `<span>${html(hilfe)}</span>` : ''}</div>`; } zeige('#hinweis', !!welcher); },
    karte(an) { if (an) { $('#karte').classList.remove('klein-an'); $('#mini').setAttribute('aria-expanded', true); $('#mini').setAttribute('aria-label', 'Karte verkleinern'); } zeige('#karte', an); platz(); },
    aktion(text, f) { aktion = f || null; if (text) $('#aktion').innerHTML = `${html(text)}<span class="taste">Enter</span>`; zeige('#aktion', !!text); if (!text && document.activeElement === $('#aktion')) $('#aktion').blur(); },
    /** Enter oder Leertaste: sichtbaren Knopf auslösen, ausser der Fokus liegt schon auf einem Bedienelement */
    enter(e) { const a = document.activeElement; if (a && a !== document.body && a.closest?.('#ui') && !a.closest('.zu')) return; for (const i of ['#los', '#aktion', '#ueber', '#ticket']) { const k = $(i); if (k.closest('.zu')) continue; e.preventDefault(); k.click(); return; } },
    meldung(t) { if (t) $('#meldung').innerHTML = `<span>${html(t)}</span>`; $('#meldung').classList.toggle('zu', !t); },
  };
}
export function laden(p) { const l = $('#laden'); $('#ladetext').textContent ||= T.laden; $('#ladebalken').style.transform = `scaleX(${p})`; l.setAttribute('aria-valuenow', Math.round(p * 100)); }
export const ladenFertig = () => { const l = $('#laden'); l.classList.add('weg'); setTimeout(() => l.remove(), 900); };
/** Ohne WebGL: Bild der Party, Eventangaben und Ticketknopf */
export function ersatzseite() { $('#laden')?.remove(); $('#ui').innerHTML = ''; const d = document.createElement('main'); d.id = 'ersatz'; d.style.backgroundImage = 'url(./vorschau.jpg)'; d.innerHTML = `<div><h1>${html(T.titel)}</h1><p>${html(T.untertitel.split(' · ').pop())}<br>${html(T.karteInfo)}</p><a class="knopf" href="${html(CONFIG.TICKET_URL)}">${html(T.ticket)}</a></div>`; document.body.append(d); }
