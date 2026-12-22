# Design für die Roblox-Version

Der Browser-Prototyp zeigt die **Mechaniken**. Das Aussehen wird erst in Roblox richtig gemacht. Hier stehen alle Wünsche dafür, damit nichts verloren geht.

## 1. Gesamtlook: etwas realistischer, aber nur leicht

- Figuren bleiben Roblox-Figuren (R15), die Welt wird erwachsener: ruhigere Farben, weniger Bonbon-Glanz.
- Oberflächen mit Struktur: Beton, Holz, Teppich, gebürstetes Metall, Marmor (`MaterialService`, eigene Varianten).
- Glas mit Spiegelung, nachts leuchtende Fenster, nasse Straße nach Regen.
- Licht: `Lighting.Technology = Future`, weiche Schatten, leichtes Bloom, Farbkorrektur je Tageszeit. Auf schwachen Handys automatisch einfacher.
- Kontaktschatten unter Möbeln und Figuren, damit nichts schwebt.
- Kleine Dinge, die leben: Dampf aus Gullys, Papier auf Tischen, blinkende Bildschirme, Tauben, Taxis.

## 2. Turm: jeder Raum passt zum Rivalen

Jede Etage ist das Büro ihres Besitzers. Wenn der Aufzug aufgeht, soll man schon am Raum erkennen, wer kommt. Vorbild ist die Idee „Goldraum für den Goldkönig".

| Rivale | Raum |
|---|---|
| Penny Pincher | winziges Büro, Sparschweine bis zur Decke, eine einzige Glühbirne |
| Landlord Larry | Wand voller Schlüssel, Hausmodelle, „RENT DUE"-Zettel |
| Spam Caller Sam | Callcenter, hundert klingelnde Telefone |
| Captain Overdraft | Kapitänsbrücke einer Yacht, Bullaugen mit Wellen |
| The Loan Shark | Raum unter Wasser hinter Glas, Haie ziehen vorbei |
| Gas Pump Gus | Bohrplattform, Rohre, Ölfässer, Funken |
| Pop-up King | Wände aus blinkenden Werbefenstern |
| Timeshare Tina | falscher Strand mit Pappaufstellern und Palmen |
| Brick Baroness | Baustelle, Ziegelwände, Kräne vor dem Fenster |
| The Big Bear | dunkler Börsensaal, alle Kurse rot |
| Flip the Coin Guy | Gaming-Zimmer, riesige Münze, die sich dreht |
| Windfall Wilma | Dach mit Windrädern, starker Wind |
| Fat Cat | rote Samt-Lounge, Kratzbaum aus Geldbündeln, goldene Näpfe |
| Skyscraper Sid | Stadtmodell, man steht zwischen kleinen Hochhäusern |
| Robo Trader 9000 | Serverraum, blaue Lichtlinien laufen über den Boden |
| Baron Blackout | fast dunkel, Kerzen und Blitze |
| Island Collector | Glasboden über Korallenriff |
| Count Compound | Turmbibliothek, schwebende Zahlen und Münzen |
| The Auditor | endlose Aktenschränke, kaltes Licht |
| The Chairman | Goldraum: Säulen, Thron, Goldbarren, roter Teppich |
| Richard Bransom (30) | Hangar mit Heißluftballons |
| Steve Jabs (40) | schwarze Bühne, ein Scheinwerfer, Publikum im Dunkeln |
| Rocky Feller (50) | altes New York: Holzbüro mit Kamin, Ölturm vor dem Fenster |
| Warren Buffay (60) | gemütliches Wohnzimmer mit Tresortür |
| Bill Gaits (70) | alte Garage voller Röhrenmonitore |
| Jensen Huge (75) | Raum im Inneren eines Computers, Lüfter so groß wie Häuser |
| Mark Zuckerbot (80) | halb Garten, halb Drahtgitter-Welt |
| Jeff Bezoz (90) | Lager ohne Ende, Pakete auf Förderbändern, Drohnen |
| Elom Nusk (100) | Startrampe auf dem Mars, Blick auf die Erde |

- Kommt ein Rivale als II, III, IV oder V wieder, ist sein Raum größer und wertvoller (Holz, Silber, Gold, Diamant).
- Alle 25 Etagen eine eigene Kamerafahrt vor dem Kampf.
- Endless: Der Aufzug fährt sichtbar immer höher, am Ende sieht man Wolken, dann Sterne.

## 3. Figuren und Werkzeuge

- Jeder Mitarbeiter behält sein eigenes Werkzeug (im Prototyp in `src/31-gear.js`), in Roblox als echtes Mesh mit feinen Details.
- Ab Episch leichte Effekte am Werkzeug, ab Mythisch Rüstung, ab Göttlich eigene Aura und eigene Laufbewegung.
- Gold, Diamant und Regenbogen verändern das Material der ganzen Figur, nicht nur die Farbe.
- Die 9 Fusionen (Podcast Parrot, Pizza Drone, Landlord Fox, Hamster Banker, Court Shark, Oil Admiral, Treasure Golem, Market Mech, Dragon Hamster) tragen im Prototyp noch das Werkzeug einer ihrer Zutaten. In Roblox bekommt jede eine eigene Figur, in der man alle drei Zutaten wiedererkennt.
- Fat Cat trägt im Prototyp noch Spielkarten und Chips. In Roblox bekommt er etwas anderes (keine Casino-Optik, siehe Konzept Kapitel 21).
- Die 9 Legenden im Turm sind Parodien: erfundene Namen, eigene Blockfiguren, keine Fotos, keine Logos. Vor dem Start noch einmal gegen die Roblox-Regeln prüfen. Politiker kommen nicht ins Spiel, Roblox erlaubt keine heutigen oder kürzlichen Amtsträger.

## 4. Ziehen (Reveal)

- Bis Episch: kurz und schnell am Koffer.
- Legendär: Kamera fährt an den Koffer, Licht in der Farbe der Seltenheit.
- Ab Mythisch: Bildschirm wird schwarz, Beben, dunkle Gestalt, dann erscheint die Figur langsam zusammen mit der Seltenheit.
- Ab Geheim: Der Strom fällt aus, alles schwarz, die Seltenheit bleibt geheim. Risse im Dunkeln, dann zerspringt es, und **jeder Mitarbeiter hat seine eigene Szene** (im Prototyp in `src/63-*.js`). Ab Kosmisch sieht der ganze Server eine Meldung.
- Mythischer Klee: Der Koffer kommt in roten Blitzen herunter.
- Nie hängen bleiben: Tippen beschleunigt immer, nach fester Zeit geht es von selbst weiter.
- Welche Effekte wie gebaut werden: [vfx/04-roblox.md](vfx/04-roblox.md).

## 4b. Menüs: bunt und plastisch

- Kein weißer Hintergrund hinter Items. Jedes Fenster hat eine kräftige Farbe (Team blau, Upgrades grün, Items orange, Index lila, Turm rot, Shop pink, Aufgaben türkis, Börsengang gelb), jede Karte darin eine eigene.
- Karten und Knöpfe: weißer Rand, Verlauf, dicke dunklere Unterkante. So wirken sie flach und trotzdem 3D.
- Item-Bilder sind kleine 3D-Modelle, fast von vorn aufgenommen, glänzend, mit dunkler Kontur. Sie ragen etwas über ihr Feld hinaus. Alle Bilder: `icons.webp`, gebaut mit `tools/icons/build.js`; dieselben Bilder können als Decals nach Roblox.

## 5. Neue Orte in Roblox

Diese Mechaniken sind im Prototyp nur Fenster. In Roblox bekommen sie einen Platz im Büro:

- **Recruiters:** eigenes HR-Büro mit Tischen. Man sieht die Recruiter Koffer öffnen, gute Funde leuchten auf.
- **Fusion Lab:** Labor im Keller mit drei Glasröhren und einer Maschine in der Mitte. Falsche Mischung = Blubbern und Rauch, richtige = Blitz und neue Figur.
- **Invest Pass:** Tafel in der Lobby, das nächste Geschenk steht daneben.
- **Holding:** Penthouse-Turm mit Hubschrauberlandeplatz, der Aufsichtsrat sitzt an einem langen Tisch.
- **Hostile takeover:** Der andere Spieler steht wirklich in deiner Lobby und bietet Geld, dein Mitarbeiter schaut zwischen euch hin und her.
- **Trainer-Bus:** bleibt, mit Hupe, Dampf und Türen, die aufgehen.

## 6. Bedienung

- Große Knöpfe, höchstens 6 Hauptknöpfe, nichts überdeckt den Kampf oder das Ziehen.
- Jede neue Funktion wird beim ersten Öffnen in einem Satz erklärt.
- Alle Texte im Spiel auf Englisch.

## 7. Was beim Umzug zu tun ist

| Teil | Aufwand |
|---|---|
| Zahlen, Chancen, Preise, Regeln | leicht, fast 1:1 nach Luau (`ModuleScript`) |
| Fenster und HUD | mittel, in Roblox neu gebaut |
| Figuren, Räume, Stadt | groß, neu in Studio |
| Animationen | groß, mit dem Animation Editor neu |
| Speichern, Bestenlisten, Käufe | neu: `ProfileStore` oder `DataStoreService`, `MarketplaceService` |
| Übernahme zwischen Spielern | neu, nur auf dem Server entschieden |

Wichtig: In Roblox würfelt immer der **Server**. Das Handy zeigt nur das Ergebnis.
