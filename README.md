# Anreise zur Après-Ski House-Session

Kleines 3D-Spiel für den Browser: Wähl deine Figur, fahr von Malbun nach Sareis hoch, hol dir an der Party ein Getränk und tanz mit. Vier Missionen geben zusammen 100 Punkte. Erst wenn alle geschafft sind, erscheint «Ticket holen». Dauert gut eine Minute, am Handy und am Computer.

## Lokal starten

Du brauchst [Node.js](https://nodejs.org) (Version 22 oder neuer).

```bash
npm install
```

```bash
npm run dev
```

Danach im Browser <http://localhost:5173> öffnen. Zum Testen am Handy im gleichen WLAN `npm run dev -- --host` starten und die angezeigte Netzwerk-Adresse öffnen.

## Musik tauschen

1. Song als `assets/audio/party.mp3` ablegen (30 bis 60 Sekunden, sauber loopbar, etwa 1 MB). Nur Musik verwenden, für die ihr die Rechte habt.
2. In [`src/config.js`](src/config.js) unter `musik` das Tempo `BPM` eintragen, damit die Gäste im Takt tanzen. Beginnt der erste Schlag nicht ganz am Anfang, die Sekunden bis dahin bei `START_OFFSET` eintragen.
3. Neu bauen (siehe unten).

Ohne `party.mp3` spielt der mitgelieferte House-Track `assets/audio/house-track.mp3` (Disco House, 124 BPM). Er ist komplett selbst erzeugt, ohne Samples und ohne fremden Song. Wer daran schrauben will: [`tools/track.mjs`](tools/track.mjs) (Noten und Mischung) oder [`tools/studio.mjs`](tools/studio.mjs) (Instrumente) ändern und `node tools/track.mjs` starten (braucht ffmpeg). Wie laut der Klang beim Erledigen einer Aufgabe ist, steht in `src/config.js` bei `erfolg`.

Auf dem iPhone spielt der Ton auch, wenn der Stummschalter eingeschaltet ist (`medien()` in `src/systems/audio.js`). Laut und leise geht wie immer über die Lautstärketasten, ganz aus über den Lautsprecherknopf im Spiel.

## Ticket-Link und Texte ändern

Alles steht in [`src/config.js`](src/config.js): `TICKET_URL`, `WEBSITE_URL`, alle Texte, die Missionen mit ihren Punkten (zusammen 100), das Lauftempo, die Dauer der Liftfahrt und die Anzahl Gäste. Seitentitel und Beschreibung für Google und WhatsApp stehen in [`index.html`](index.html).

## Tageszeit

Das Spiel zeigt die Zeit kurz vor Sonnenuntergang. Sonnenstand, Licht, Himmel und Schneefarben stehen zusammen in [`src/world/farben.js`](src/world/farben.js) unter «Licht im Spiel».

## Easter Egg: der Yeti

Während der Liftfahrt schaut links zwischen den Tannen ein Yeti hervor und winkt ab und zu. 45 Sekunden nach der Ankunft oben kommt er von selbst über die Kuppe hinter dem DJ, stapft den Hang herunter, springt übers Geländer und tanzt mit. Man muss nichts antippen, und Punkte gibt es dafür keine. Wann er kommt, steht in `src/config.js` unter `yetiNach` (Sekunden), seine Texte unter `yeti` und `yetiSpruch`, sein Versteck in `src/world/versteck.js`.

## Schrift und Logo

Das Spiel verwendet Archivo SemiExpanded in Regular und Bold, dieselben Schnitte wie die Event-Website. Die beiden Dateien in `src/schrift/` sind auf lateinische Zeichen gekürzt (je 15 KB). Archivo steht unter der SIL Open Font License 1.1.

Ein Logo (Dateiname mit «logo») oder eine andere Schrift könnt ihr in `assets/marke/` ablegen.

## Änderungen veröffentlichen

Das Spiel ist online unter <https://kennykindle.github.io/sareis-spiel/>. Der Quellcode liegt im Branch `main`, das fertig gebaute Spiel im Branch `gh-pages`. Nach einer Änderung:

```bash
npm run veroeffentlichen
```

Das baut das Spiel neu und lädt es hoch. Nach ein bis zwei Minuten ist die neue Version online.

Soll das Spiel an eine andere Adresse, muss sie in [`vite.config.js`](vite.config.js) bei `ADRESSE` stehen, mit `/` am Schluss. Sonst zeigen WhatsApp und Instagram beim Teilen kein Vorschaubild. Der Ordner `dist/` läuft auch in einem Unterordner einer bestehenden Website.

## Für Entwicklerinnen und Entwickler

| Adresse | Wirkung |
|---|---|
| `?szene=wahl`, `tal`, `lift`, `berg`, `party` | direkt in eine Szene springen |
| `?figur=w`, `?figur=m` | dabei mit dieser Figur spielen, zum Beispiel `?szene=party&figur=w` |
| `?debug` | Bildrate, Zeichenaufrufe, Dreiecke und Laufgrenzen anzeigen |
| `?schatten=hand` | Ersatzweg für Geräte, die Schattenkarten nicht direkt vergleichen können (wird sonst automatisch erkannt) |
| `?ohnewebgl` | Ersatzseite für Geräte ohne 3D |

```bash
npm test
```

Baut das Spiel und spielt es in Google Chrome automatisch durch: mit Touch und Tastatur, in vier Bildschirmgrössen, dazu Missionen und Punkte, wie voll die Terrasse ist, Laufgrenzen, Sichtbarkeit der Figur, Sonderfälle und Budgets. Die Bilder davon landen in `screenshots/`.

`npm run vorschau` erzeugt das Vorschaubild fürs Teilen neu (der Dev-Server muss laufen).

Aufbau: `src/scenes/` Ablauf der Szenen, `src/missionen.js` Punktestand, `src/world/` Gelände, Gebäude, Lift und Material, `src/characters/` Figuren und Tänze, `src/systems/` Kamera, Steuerung, Ton und Qualitätsautomatik, `src/ui/` Texte und Knöpfe.
