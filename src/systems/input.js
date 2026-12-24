// Eingabe: schwebender Joystick (Berührung oder Maus) und Tastatur. Ergebnis: x (rechts), y (vorwärts), beide -1..1
const TASTEN = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
export class Eingabe {
  constructor(flaeche, knuppel) {
    this.x = this.y = 0; this.gedrueckt = new Set(); this.an = false; this.zieh = { x: 0, y: 0, aktiv: false }; this.id = null; this.letzte = 'maus'; this.R = 52;
    const S = knuppel, K = S.firstElementChild;
    flaeche.addEventListener('pointerdown', (e) => {
      if (this.id !== null || (e.pointerType === 'mouse' && e.button)) return; this.id = e.pointerId; this.sx = this.ax = e.clientX; this.sy = this.ay = e.clientY; this.letzte = e.pointerType === 'mouse' ? 'maus' : 'finger';
      try { flaeche.setPointerCapture(e.pointerId); } catch { /* manche eingebauten Browser können das nicht */ }
      if (this.an) { S.style.transform = `translate(${this.sx}px,${this.sy}px)`; S.classList.add('an'); K.style.transform = ''; } this.zieh.aktiv = true;
    });
    flaeche.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.id) return; this.ax = e.clientX; this.ay = e.clientY; let dx = this.ax - this.sx, dy = this.ay - this.sy; const l = Math.hypot(dx, dy);
      if (l > this.R * 1.5) { const k = (l - this.R * 1.5) / l; this.sx += dx * k; this.sy += dy * k; dx = this.ax - this.sx; dy = this.ay - this.sy; if (this.an) S.style.transform = `translate(${this.sx}px,${this.sy}px)`; } // Joystick wandert mit
      const m = Math.hypot(dx, dy) || 1, k = Math.min(1, this.R / m); K.style.transform = `translate(${dx * k}px,${dy * k}px)`; this.zieh.x = this.ax - this.sx; this.zieh.y = this.ay - this.sy;
    });
    const los = (e) => { if (e.pointerId !== this.id) return; this.id = null; S.classList.remove('an'); this.zieh = { x: 0, y: 0, aktiv: false }; };
    flaeche.addEventListener('pointerup', los); flaeche.addEventListener('pointercancel', los); flaeche.addEventListener('lostpointercapture', los);
    addEventListener('keydown', (e) => { if (e.metaKey || e.ctrlKey || e.altKey) return; if (TASTEN[e.code]) { this.gedrueckt.add(e.code); this.letzte = 'tasten'; e.preventDefault(); } if ((e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') && !e.repeat) this.beiEnter?.(e); });
    addEventListener('keyup', (e) => this.gedrueckt.delete(e.code)); addEventListener('blur', () => { this.gedrueckt.clear(); this.id = null; S.classList.remove('an'); this.zieh = { x: 0, y: 0, aktiv: false }; });
    this.S = S;
  }
  schalte(an) { this.an = an; if (!an) this.S.classList.remove('an'); }
  lies() {
    let x = 0, y = 0; if (!this.an) { this.x = this.y = 0; return this; }
    for (const c of this.gedrueckt) { x += TASTEN[c][0]; y += TASTEN[c][1]; }
    if (this.id !== null) { const dx = this.ax - this.sx, dy = this.ay - this.sy, l = Math.hypot(dx, dy); if (l > 8) { const k = Math.min(1, (l - 8) / (this.R - 14)) / l; x += dx * k; y -= dy * k; } }
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.x = x; this.y = y; return this;
  }
}
