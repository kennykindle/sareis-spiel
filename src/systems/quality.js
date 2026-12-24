// Qualitätsautomatik: misst die Bildrate und nimmt bei Bedarf Auflösung, Schatten und Gäste zurück.
export const handy = matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent);
const STUFEN = [ // Pixel Ratio, bewegte Schatten (Kartengrösse), Anteil Gäste, Schneefall
  { pr: 2, dyn: 1024, gaeste: 1, schnee: 1 }, { pr: 1.6, dyn: 1024, gaeste: 1, schnee: 1 }, { pr: 1.3, dyn: 512, gaeste: 0.85, schnee: 0.6 }, { pr: 1.05, dyn: 512, gaeste: 0.75, schnee: 0.5 }, { pr: 0.85, dyn: 0, gaeste: 0.55, schnee: 0 },
];
export class Qualitaet {
  constructor(anwenden, fest) { this.stufe = 0; this.anwenden = anwenden; this.fest = fest; this.t = []; this.fps = 60; this.pause = 1.5; if (fest === undefined && (navigator.hardwareConcurrency || 8) <= 4 && handy) this.stufe = 1; else if (fest !== undefined) this.stufe = fest; }
  get werte() { return STUFEN[this.stufe]; }
  /** nach Szenenwechseln kurz nicht messen */
  schone(s = 1.2) { this.pause = Math.max(this.pause, s); this.t.length = 0; }
  bild(dt) {
    // einzelne Aussetzer (Tabwechsel, Szenenaufbau) zählen nicht, mehrere hintereinander schon
    if (dt > 0.25) { this.lahm = (this.lahm || 0) + 1; if (this.lahm >= 4 && this.fest === undefined && this.stufe < STUFEN.length - 1) { this.lahm = 0; this.stufe = Math.min(STUFEN.length - 1, this.stufe + 2); this.anwenden(this.werte); } this.schone(0.6); return; } this.lahm = 0; if (this.pause > 0) { this.pause -= dt; return; } this.t.push(dt); if (this.t.length < 50) return;
    const s = [...this.t].sort((a, b) => a - b), m = s[s.length >> 1], l = this.t.reduce((a, b) => a + b, 0) / this.t.length; this.fps = 1 / l; this.t.length = 0; if (this.fest !== undefined) return;
    const zuLangsam = m > 1 / 46 || l > 1 / 42; this.schlecht = zuLangsam ? (this.schlecht || 0) + 1 : 0; const sehr = l > 1 / 26;
    if ((this.schlecht >= 2 || sehr) && this.stufe < STUFEN.length - 1) { this.stufe = Math.min(STUFEN.length - 1, this.stufe + (sehr ? 2 : 1)); this.schlecht = 0; this.pause = 1; this.anwenden(this.werte); }
  }
}
