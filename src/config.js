// ============================================================================
//  Alles, was du ohne Programmierkenntnisse ändern kannst.
//  Nach einer Änderung: «npm run build» und den Ordner «dist» neu hochladen.
// ============================================================================
export const CONFIG = {
  // --- Links ----------------------------------------------------------------
  TICKET_URL: 'https://kennykindle.github.io/apres-ski-house-session/#tickets', // Ziel des Buttons «Ticket holen»
  WEBSITE_URL: 'https://kennykindle.github.io/apres-ski-house-session/',         // kleiner Link im Startbild

  // --- Texte ----------------------------------------------------------------
  texte: {
    titel: 'Après-Ski House-Session',                                  // grosser Titel im Startbild
    untertitel: '27. Februar 2027 · Bergrestaurant Sareis, Malbun',    // Zeile unter dem Titel
    start: 'Los geht’s',                                               // Startknopf
    website: 'Zur Event-Website',                                      // kleiner Link im Startbild
    wahl: 'Wähl deine Figur',                                          // Überschrift der Figurenwahl
    weiblich: 'Weiblich',                                              // Knopf links
    maennlich: 'Männlich',                                             // Knopf rechts
    laden: 'Malbun wird eingeschneit …',                               // Ladebildschirm
    hinweisLift: 'Lauf zum Lift',                                      // Hinweis im Tal
    hinweisHandy: 'Finger aufsetzen und ziehen',                       // Steuerung am Handy
    hinweisComputer: 'mit WASD oder den Pfeiltasten',                  // Steuerung am Computer
    liftKnopf: 'Mit dem Lift hochfahren',                              // Knopf am Lifteinstieg
    ueberspringen: 'Überspringen',                                     // Knopf während der Fahrt
    zurParty: 'Zur Party',                                             // Knopf oben an der Bergstation
    getraenk: 'Getränk holen',                                         // Knopf an der Bar
    tanzen: 'Tanzen',                                                  // Tanzknopf
    naechsterMove: 'Nächster Move',                                    // Tanzknopf, während die Figur tanzt
    ortTal: 'Talstation Malbun',                                       // Ortsangaben oben links
    ortLift: 'Unterwegs nach Sareis',
    ortBerg: 'Bergstation Sareis',
    ortParty: 'Bergrestaurant Sareis',
    punkte: 'Punkte',
    fertig: 'Alle 100 Punkte geholt',                                  // Aufgabenzeile, wenn alles geschafft ist
    karteTitel: '100 Punkte! Fehlt nur noch dein Ticket.',             // Titel der Ticketkarte, sie erscheint erst nach allen Aufgaben
    karteInfo: 'Sa, 27. Februar 2027 · 13.00–19.30 Uhr · CHF 50.– inkl. Berg- und Talfahrt · ab 18', // Eventangaben
    ticket: 'Ticket holen',                                            // Hauptknopf
    yeti: 'Huhu!',                                                     // Easter Egg: Ausruf des Yetis, wenn er auf der Terrasse landet
    yetiSpruch: '«Party? Bin dabei!»',                                 // Easter Egg: was er dazu sagt
    nochmals: 'Nochmals spielen',                                      // kleiner Knopf neben dem Ticket
  },

  // --- Missionen ------------------------------------------------------------
  // Reihenfolge ist fest. Die Punkte zusammen sollten 100 ergeben. «hilfe» steht an der Party klein unter der Aufgabe.
  missionen: [
    { id: 'lift', aufgabe: 'Fahr mit dem Lift hoch', geschafft: 'Du bist im Sareis angekommen', punkte: 25 },
    { id: 'party', aufgabe: 'Geh auf die Terrasse zur Party', geschafft: 'Du bist an der Party', punkte: 25 },
    { id: 'bar', aufgabe: 'Hol dir ein Getränk an der Bar', hilfe: 'Lauf zum blauen Pfeil', geschafft: 'Getränk geholt', punkte: 25 },
    { id: 'tanz', aufgabe: 'Tanz mit der Menge', hilfe: 'Drück auf «Tanzen»', geschafft: 'Alle 100 Punkte geholt', punkte: 25 },
  ],

  // --- Musik ----------------------------------------------------------------
  // Eigener Song: Datei als assets/audio/party.mp3 ablegen. Fehlt sie, spielt der mitgelieferte House-Track.
  musik: {
    BPM: 122,             // Tempo deines Songs (Schläge pro Minute), damit die Gäste im Takt tanzen
    START_OFFSET: 0.0,    // Sekunden bis zum ersten Taktschlag in deiner MP3-Datei
    lautstaerke: 0.8,     // Party-Musik, 0 = stumm bis 1 = voll
    geraeusche: 0.5,      // Wind, Schritte und Lift, 0 bis 1
    erfolg: 0.7,          // Klang beim Erledigen einer Aufgabe, 0 = stumm bis 1 = sehr laut
  },

  // --- Tempo ----------------------------------------------------------------
  tempo: {
    laufenTal: 3.57,      // Laufgeschwindigkeit im Tal in Metern pro Sekunde
    laufenBerg: 3.78,     // Laufgeschwindigkeit oben
    liftSekunden: 11.7,   // Dauer der Liftfahrt
    ueberspringenAb: 3,   // nach so vielen Sekunden erscheint «Überspringen»
    karteNach: 2.4,       // Sekunden von der letzten geschafften Aufgabe bis zur Ticketkarte
    yetiNach: 45,         // Easter Egg: so viele Sekunden nach der Ankunft oben kommt der Yeti aus den Bergen
    pfeilNach: 6,         // nach so vielen Sekunden Stillstand zeigt ein Pfeil den Weg
  },

  // --- Party ----------------------------------------------------------------
  gaeste: 125,            // Anzahl Gäste auf der Terrasse (125 = gut gefüllt, vor dem DJ dichter, der Weg zur Bar bleibt frei; 180 = sehr voll, höchstens 240); auf schwachen Handys automatisch weniger
};
