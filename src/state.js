// Zustandsmaschine: START → TAL → LIFT → BERG → PARTY
export class Zustaende {
  constructor(liste) { this.liste = liste; this.name = ''; this.zeit = 0; }
  get jetzt() { return this.liste[this.name]; }
  wechsle(name, ...a) { this.jetzt?.ende?.(name); this.name = name; this.zeit = 0; this.jetzt.beginn?.(...a); document.documentElement.dataset.zustand = name; }
  update(dt) { this.zeit += dt; this.jetzt?.update(dt, this.zeit); }
}
