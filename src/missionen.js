// Vier Missionen in fester Reihenfolge, zusammen 100 Punkte. Hält den Punktestand und meldet ihn der Oberfläche.
import { CONFIG } from './config.js';
const L = CONFIG.missionen, T = CONFIG.texte;
export class Missionen {
  constructor(S) { this.S = S; this.nr = 0; this.ort = null; this.max = L.reduce((a, m) => a + m.punkte, 0); }
  get dran() { return L[this.nr]?.id ?? null; }
  get fertig() { return this.nr >= L.length; }
  get punkte() { return L.slice(0, this.nr).reduce((a, m) => a + m.punkte, 0); }
  /** neu beginnen, oder (für den Direkteinstieg) die ersten n Missionen als erledigt setzen */
  setze(n = 0) { this.nr = n; this.zeige(); }
  /** Ort oben links; null blendet die Anzeige aus */
  sei(ort) { this.ort = ort; if (!ort) this.S.ui.lob(null); this.zeige(); }
  zeige() { this.S.ui.stand(this.ort && { ort: this.ort, punkte: this.punkte, max: this.max, nr: this.nr, aufgabe: this.fertig ? T.fertig : L[this.nr].aufgabe }); }
  /** Mission abhaken, aber nur, wenn sie an der Reihe ist. Punkte gibt es darum nie doppelt */
  geschafft(id) { if (this.dran !== id) return false; const m = L[this.nr++]; this.zeige(); this.S.ui.lob(m.geschafft, m.punkte); this.S.ton.punkte(this.fertig); return true; }
}
