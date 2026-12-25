// Ton: Party-Musik (eigene MP3 oder der mitgelieferte House-Track), Wind, Schritte, Lift. Alles über Web Audio, nichts aus dem Netz.
import { CONFIG } from '../config.js';
import trackUrl from '/assets/audio/house-track.mp3?url';
const MP3 = Object.values(import.meta.glob('/assets/audio/party.mp3', { query: '?url', import: 'default', eager: true }))[0];
const K = CONFIG.musik;
// Eigener House-Track aus tools/track.mjs: 32 Takte. Vorn und hinten steht je eine Viertelsekunde Überlappung, darum ist der Loop auch als MP3 nahtlos.
// start: Der Höhepunkt des Tracks fällt so ungefähr auf die Ankunft an der Party.
const TRACK = { url: trackUrl, bpm: 124, sek: (32 * 4 * 60) / 124, rand: 0.25, start: (6 * 4 * 60) / 124 };

// iPhone und iPad (neuere iPads geben sich als Mac aus)
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/** Eine Sekunde Stille als WAV-Datei im Speicher */
function stille(rate) {
  const n = rate, d = new DataView(new ArrayBuffer(44 + n * 2)), wort = (o, t) => [...t].forEach((z, i) => d.setUint8(o + i, z.charCodeAt(0)));
  wort(0, 'RIFF'); d.setUint32(4, 36 + n * 2, true); wort(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, rate, true); d.setUint32(28, rate * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); wort(36, 'data'); d.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([d.buffer], { type: 'audio/wav' }));
}

export class Ton {
  constructor() { this.stumm = false; this.naehe = 0; this.wind = 0; this.liftN = 0; this.uhr0 = performance.now(); this.eigen = !MP3; this.bpm = MP3 ? K.BPM : TRACK.bpm; this.puffer = null; this.t0 = 0; this.ab = 0; }
  /** nach dem Laden der Welt im Hintergrund vorbereiten */
  async bereite() {
    try { this.roh = await (await fetch(MP3 || TRACK.url)).arrayBuffer(); } catch (e) { console.info('Musik nicht verfügbar:', e.message); }
    if (this.ctx) this.starteMusik();
  }
  /** Damit der Ton auch bei eingeschaltetem Stummschalter kommt: iOS behandelt Web Audio sonst wie einen Klingelton.
   *  Doppelt gelöst, weil je nach iOS-Version nur eines davon wirkt: Tonart «playback» anmelden, und eine stille Tonspur mitlaufen lassen, die iOS als Musikwiedergabe zählt */
  medien(an) {
    try { const A = navigator.audioSession, art = an ? 'playback' : 'auto'; if (A && A.type !== art) A.type = art; } catch { /* ältere Geräte kennen das nicht */ }
    if (!IOS || !this.ctx) return;
    if (an && !this.spur) { const a = this.spur = document.createElement('audio'); a.setAttribute('x-webkit-airplay', 'deny'); a.setAttribute('playsinline', ''); a.disableRemotePlayback = true; a.loop = true; a.preload = 'auto'; a.src = stille(this.ctx.sampleRate); }
    if (an) { if (this.spur.paused) this.spur.play()?.catch(() => { /* klappt bei der nächsten Berührung */ }); } else this.spur?.pause();
  }
  /** muss direkt aus einer Berührung heraus aufgerufen werden */
  entsperre() {
    this.medien(!this.stumm); if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume?.(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try { this.ctx = new A({ latencyHint: 'interactive' }); } catch { return; } const c = this.ctx; this.medien(!this.stumm); c.resume?.();
    this.haupt = c.createGain(); this.haupt.gain.value = this.stumm ? 0 : 1; this.haupt.connect(c.destination);
    this.tp1 = c.createBiquadFilter(); this.tp2 = c.createBiquadFilter(); for (const f of [this.tp1, this.tp2]) { f.type = 'lowpass'; f.frequency.value = 280; f.Q.value = 0.5; } this.mg = c.createGain(); this.mg.gain.value = 0; this.tp1.connect(this.tp2).connect(this.mg).connect(this.haupt);
    // Geräusche: ein Rauschpuffer für alles
    const n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; l = l * 0.6 + w * 0.4; d[i] = l; } this.rausch = n;
    const dauer = (typ, f, q) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = n; s.loop = true; b.type = typ; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(this.haupt); s.start(); return { b, g }; };
    this.windK = dauer('bandpass', 420, 0.7); this.liftK = dauer('bandpass', 190, 2.2); this.summ = c.createGain(); this.summ.gain.value = 0; this.summ.connect(this.haupt); for (const [f, h] of [[74, 0.5], [111, 0.28], [148.6, 0.16]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.value = h; o.connect(g).connect(this.summ); o.start(); }
    this.starteMusik();
  }
  async starteMusik() {
    if (this.quelle || !this.ctx) return; const roh = this.roh; this.roh = null;
    if (roh) try { this.puffer = await this.ctx.decodeAudioData(roh); } catch (e) { console.info('Musikdatei nicht lesbar:', e.message); if (this.eigen) return; this.eigen = true; this.bpm = TRACK.bpm; await this.bereiteErsatz(); }
    if (!this.puffer || this.quelle) return; const q = this.quelle = this.ctx.createBufferSource(), E = this.eigen; q.buffer = this.puffer; q.loop = true; if (E) { q.loopStart = TRACK.rand; q.loopEnd = TRACK.rand + TRACK.sek; } this.laenge = E ? TRACK.sek : this.puffer.duration; this.ab = E ? TRACK.start : 0;
    this.duck = this.ctx.createGain(); q.connect(this.duck).connect(this.tp1); this.t0 = this.ctx.currentTime + 0.06; q.start(this.t0, E ? TRACK.rand + this.ab : 0);
  }
  /** falls party.mp3 nicht lesbar ist, spielt der mitgelieferte Track */
  async bereiteErsatz() { try { this.puffer = await this.ctx.decodeAudioData(await (await fetch(TRACK.url)).arrayBuffer()); } catch { /* dann eben ohne Musik */ }
  }
  schalte(an) { this.stumm = !an; this.medien(an); if (this.haupt) this.haupt.gain.setTargetAtTime(an ? 1 : 0, this.ctx.currentTime, 0.04); }
  pause(ja) { if (!this.ctx) return; this.medien(!ja && !this.stumm); if (ja) this.ctx.suspend?.(); else this.ctx.resume?.(); }
  /** Taktzeit in Schlägen */
  takt() { if (this.quelle && this.ctx.state === 'running') { const off = this.eigen ? 0 : K.START_OFFSET, t = Math.max(0, this.ctx.currentTime - this.t0 - (this.ctx.outputLatency || this.ctx.baseLatency || 0)) + this.ab; return ((t % this.laenge) - off) * (this.bpm / 60) + Math.floor(t / this.laenge) * Math.round((this.laenge * this.bpm) / 60); } return ((performance.now() - this.uhr0) / 1000) * (this.bpm / 60); }
  /** naehe: 0 weit weg (leise, dumpf) bis 1 auf der Tanzfläche; wind, lift: 0..1 */
  mische(naehe, wind, lift) {
    if (!this.ctx) return; const t = this.ctx.currentTime, n = Math.max(0, Math.min(1, naehe)), f = 280 * Math.pow(18500 / 280, Math.pow(n, 1.55)), G = K.geraeusche;
    this.tp1.frequency.setTargetAtTime(f, t, 0.12); this.tp2.frequency.setTargetAtTime(Math.min(19000, f * 1.3), t, 0.12); this.mg.gain.setTargetAtTime(naehe <= 0 ? 0 : K.lautstaerke * (0.05 + 0.95 * Math.pow(n, 1.7)), t, 0.15);
    const b = 0.75 + 0.25 * Math.sin(t * 0.7) + 0.18 * Math.sin(t * 1.9); this.windK.g.gain.setTargetAtTime(0.30 * G * wind * b, t, 0.3); this.windK.b.frequency.setTargetAtTime(360 + 260 * wind * b, t, 0.3); this.liftK.g.gain.setTargetAtTime(0.34 * G * lift, t, 0.25); this.summ.gain.setTargetAtTime(0.05 * G * lift, t, 0.25);
  }
  klang(typ, f, q, h, r, spiel = 1) { if (!this.ctx || this.ctx.state !== 'running') return; const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.rausch; s.playbackRate.value = spiel; b.type = typ; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(h * K.geraeusche, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + r); s.connect(b).connect(g).connect(this.haupt); s.start(t, Math.random() * 1.6); s.stop(t + r + 0.03); }
  schritt(holz) { if (holz) this.klang('lowpass', 320, 1.2, 0.5, 0.10, 0.7); else { this.klang('bandpass', 1500 + Math.random() * 500, 0.8, 0.26, 0.12); this.klang('bandpass', 2600, 0.7, 0.10, 0.17); } }
  /** Heller Dreiklang für eine geschaffte Mission, am Schluss mit einem Ton mehr. Die Musik geht dafür kurz zurück */
  punkte(alles) {
    if (!this.ctx || this.ctx.state !== 'running' || !K.erfolg) return; const c = this.ctx, jetzt = c.currentTime, D = this.duck?.gain, lang = alles ? 0.7 : 0.45;
    if (D) { D.cancelScheduledValues(jetzt); D.setTargetAtTime(0.5, jetzt, 0.03); D.setTargetAtTime(1, jetzt + lang + 0.1, 0.22); }
    (alles ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 783.99, 1046.5]).forEach((f, i) => { const t = jetzt + 0.02 + i * 0.095; for (const [typ, fak, h] of [['triangle', 1, 0.44], ['sine', 2, 0.13]]) { const o = c.createOscillator(), g = c.createGain(); o.type = typ; o.frequency.value = f * fak; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(h * K.erfolg, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + lang); o.connect(g).connect(this.haupt); o.start(t); o.stop(t + lang + 0.05); } });
  }
  /** Ruf des Yetis: tiefes «Hu-huu» mit Gleiten nach oben. laut: bei der Landung auf der Terrasse, ein Ton mehr */
  yeti(laut) {
    if (!this.ctx || this.ctx.state !== 'running' || !K.erfolg) return; const c = this.ctx, t0 = c.currentTime + 0.03, h = K.erfolg * (laut ? 0.42 : 0.2), tp = c.createBiquadFilter(); tp.type = 'lowpass'; tp.frequency.value = 1100; tp.Q.value = 1.5; tp.connect(this.haupt);
    for (const [ab, von, bis, lang] of laut ? [[0, 262, 330, 0.16], [0.2, 330, 415, 0.16], [0.4, 392, 554, 0.5]] : [[0, 262, 330, 0.18], [0.26, 330, 440, 0.5]]) for (const [typ, fak, k] of [['triangle', 1, 1], ['sine', 2, 0.25]]) {
      const o = c.createOscillator(), g = c.createGain(), t = t0 + ab; o.type = typ; o.frequency.setValueAtTime(von * fak, t); o.frequency.exponentialRampToValueAtTime(bis * fak, t + lang * 0.45); o.frequency.exponentialRampToValueAtTime(bis * 0.94 * fak, t + lang);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(h * k, t + 0.035); g.gain.setValueAtTime(h * k, t + lang * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + lang); o.connect(g).connect(tp); o.start(t); o.stop(t + lang + 0.05);
    }
  }
  klack() { this.klang('bandpass', 900, 3, 0.8, 0.09); this.klang('lowpass', 260, 1, 0.9, 0.16, 0.6); }
}
