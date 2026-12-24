// Farbpalette: angegeben als Farbe im fertigen Bild, umgerechnet durch farben.js
import { ziel, ALBEDO_SCHNEE } from './farben.js';
export const C = {
  schnee: ALBEDO_SCHNEE,
  schneeWarm: [0.94, 0.885, 0.825], schneeKuehl: [0.68, 0.745, 0.90], schneeRosa: [0.87, 0.815, 0.845],
  holz: ziel('#bd7244'), holzHell: ziel('#cf8b58'), holzDunkel: ziel('#955430'), holzTief: ziel('#5e3a26'),
  laden: ziel('#cc8450'), rahmen: ziel('#9a5c38'), dach: ziel('#4b403f'), rinne: ziel('#5a3a2a'),
  gelaender: ziel('#b87a50'), gelaenderDunkel: ziel('#96603c'),
  dielen: ziel('#a3806f', 'boden'),
  putz: ziel('#f6e3cd'), beton: ziel('#dfcab6'),
  glas: ziel('#4a4545'), glasHell: ziel('#505164'),
  fels: ziel('#d0a184'), felsHell: ziel('#e8bf9f'), felsDunkel: ziel('#a17a62'), felsGrau: ziel('#b39c8c'),
  tanne: ziel('#3f5a49'), tanneTief: ziel('#2c4038'), stamm: ziel('#6b4630'),
  latsche: ziel('#6a7a4e'), latscheOliv: ziel('#94905e'), latscheTief: ziel('#46553a'),
  metall: ziel('#8d8a90'), metallDunkel: ziel('#4d4b52'), tischholz: ziel('#dca872'),
  gras: ziel('#8d6a44'), felsFern: ziel('#9c8f88'), felsFernDunkel: ziel('#746a69'),
};
