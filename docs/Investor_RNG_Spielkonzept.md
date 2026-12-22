# Investor RNG – Game Design Document (Produktionsfassung)

**Stand:** 16.12.2026 · **Version:** 2.0 · **Plattform:** Roblox (PC, Handy, Tablet, Konsole)
**Status:** Alle Spielsysteme sind festgelegt. **Offen ist nur noch das UI-Design** (siehe Abschnitt 24).

---

## Inhalt

1. Überblick
2. Schauplatz New York, Stil und Maskottchen
3. Spielablauf
4. Mitarbeiter
5. Deals und Glück
6. Glücksklee
7. Mutationen, Sterne, Inventar
8. Gegenstände, Glücksbringer, Werkstatt
9. Upgrades und Preise im Spiel
10. Börse: Branchen, Nachrichten, Börsen-Shop
11. Büro und Börsengang
12. Tutorial
13. Aufmerksamkeit und Spielerbindung (Design-Regeln)
14. Tägliche Belohnung, Aufgaben, Erfolge
15. Bestenlisten
16. Events
17. Animationen
18. Sounds und Musik
19. Fair-Play-Regeln
20. Einnahmen und Robux-Preise
21. Roblox-Regeln (Checkliste)
22. Technik
23. Zeitplan, Launch, Kennzahlen
24. Nächster Schritt: UI
25. Entscheidungen (Log)
26. Roblox-Dokumentation

---

## 1. Überblick

**Titel:** Investor RNG 💰
**Genre:** RNG + Tycoon + Idle
**Schauplatz:** ein erfundenes, verspieltes New York – von der Garage in Brooklyn bis an die Wall Street
**Zielgruppe:** 10–16 Jahre
**Spieler pro Server:** 8
**Sprachen:** Englisch als Hauptsprache; Deutsch und Russisch über Roblox-Übersetzung und eigene Texte.

**Pitch:**
- Du startest als kleiner Investor mit einer leeren Garage in **Brooklyn, New York**. Dein Ziel: ein Wolkenkratzer an der **Wall Street**.
- Mit dem Knopf **INVEST** öffnest du einen **Deal-Koffer**: Ein Kurspfeil schießt heraus, und auf seiner Spitze steht ein neuer Mitarbeiter – vom Praktikanten mit Kaffee bis zum geheimnisvollen „Weltkonzern". Je höher der Pfeil fliegt, desto seltener der Mitarbeiter.
- Jeder Mitarbeiter bringt Geld pro Sekunde und findet nebenbei **Glücksklee**. Mit einem Klee hat dein nächster Deal bis zu 100.000-mal mehr Glück.
- Börsen-Nachrichten verändern alle paar Minuten den Markt, und wer schnell reagiert, verdient mehr.
- Beim **Börsengang** fängst du mit dem Geld neu an, behältst aber alle Mitarbeiter und wirst stärker.

**Erkennungsmerkmale:**
1. Lebendiger Markt (Börsen-Nachrichten)
2. Deal-Koffer mit Kurspfeil statt Glücksrad
3. Passiver Glücksklee für Mega-Deals
4. Lustige Business-Figuren mit eigenen Börsenkürzeln und Maskottchen Hugo

---

## 2. Schauplatz New York, Stil und Maskottchen

- **Schauplatz:** ein erfundenes, verspieltes New York. Man startet in einer Garage in Brooklyn und arbeitet sich mit jedem Börsengang hoch – über Midtown bis an die Wall Street (Standorte: Abschnitt 11).
- **Stil:** runde, freundliche Low-Poly-Figuren in kräftigen Farben. Viele Mitarbeiter sind Tiere im Business-Look (Hamster, Katze, Fuchs, Pinguin, Bulle, Bär, Wal).
- **Maskottchen: Hugo der Hamster** (EN: Hugo the Hamster). Er führt durchs Tutorial, liest die Börsen-Nachrichten vor und gibt Tipps. Sein Outfit wächst mit dem Spieler mit:
  - Brooklyn: Schiebermütze und Hoodie;
  - Midtown: Hemd und Krawatte;
  - Wall Street: Anzug und Zylinder.
- **Karte:**
  - **Wall-Street-Platz in der Mitte.** Das große Ziel ist vom ersten Moment an sichtbar.
    - Börsengebäude mit Säulen (eigenes Design) und Börsenglocke;
    - Börsen-Laufband an der Fassade;
    - Bestenlisten als große Tafeln;
    - Platz für die „Weltkonzern"-Statue;
    - Event-Bühne;
    - Hot-Dog-Stand „Hugos Hot Dogs & Deals" = Börsen-Shop (ab Update 1).
  - **8 Grundstücke** rund um den Platz, eins pro Spieler, automatisch zugewiesen. **Jedes Grundstück sieht aus wie der Stadtteil seines Besitzers:**
    - Brooklyn: Backstein, Feuertreppen, Graffiti-Wand mit eigenen Motiven, Straßenlaternen;
    - Midtown: Glas, Stahl, Leuchtreklamen mit erfundenen Marken;
    - Wall Street: Marmor, Säulen, goldene Details.

    So stehen auf einem Server Garagen neben Wolkenkratzern, und jeder sieht, wer wie weit ist.
  - **Hintergrund:** erfundene Skyline, ein Fluss mit Brücke, Tag-Nacht-Wechsel alle 20 Minuten (nachts leuchten die Fenster).
  - **Leben in der Stadt:**
    - gelbe Taxis fahren durch die Straßen;
    - Dampf steigt aus den Gullys, Tauben laufen herum;
    - ein U-Bahn-Eingang auf jedem Grundstück bringt einen sofort zum Wall-Street-Platz und zurück.
- **Rechtliches:**
  - keine echten Firmenlogos und Marken;
  - keine 1:1-Nachbauten echter Wahrzeichen (manche sind markenrechtlich geschützt, z. B. das Empire State Building);
  - keine echten U-Bahn-Logos oder Liniensymbole;
  - Ortsnamen wie Brooklyn, Midtown oder Wall Street sind in Ordnung.
- **Deal-Koffer:**
  - Investiert wird über den Knopf **INVEST** auf dem Bildschirm, von überall.
  - Die Koffer erscheinen auf dem Chef-Schreibtisch im eigenen Büro. Große Treffer sehen alle: Der Kurspfeil schießt dann über dem Büro in den Himmel.

---

## 3. Spielablauf

```
Deal (kostenlos) → Neuer Mitarbeiter → An den Schreibtisch → bringt $/Sek. + findet Klee
   ↑                                                                        ↓
   └── Upgrades / Büro ←── Geld ←── Börsengang: Neustart mit dauerhaften Boni ←┘
```

- **Deals sind kostenlos.** Es gibt nur eine Wartezeit: Start 1,5 s, per Upgrade bis 0,66 s.
- **Geld** wird für Upgrades, Schreibtische, den Börsen-Shop und den Börsengang ausgegeben.
- **Einkommen** bringen nur Mitarbeiter, die an einem Schreibtisch sitzen.
- **Knopf „Beste einsetzen":** setzt die besten Mitarbeiter mit einem Klick an die Schreibtische und berücksichtigt dabei aktive Börsen-Nachrichten.
- **Auto-Platzieren (Einstellung, Standard: an):** Ein neuer Mitarbeiter, der besser ist als der schwächste am Schreibtisch, setzt sich automatisch hin. Börsen-Nachrichten werden dabei nicht berücksichtigt. Darauf reagiert der Spieler selbst mit „Beste einsetzen".

---

## 4. Mitarbeiter

38 Mitarbeiter in 11 Seltenheiten.

**Branchen:** Tech, Finanzen, Energie, Immobilien, Freizeit.

| Seltenheit | Chance | Name (DE) | Name (EN) | Kürzel | Branche | $/Sek. |
|---|---|---|---|---|---|---|
| Gewöhnlich | Rest (≈ 62,49 %) | Praktikant mit Kaffee | Coffee Intern | COFE | Tech | 1 |
| | | Postbote | Mail Carrier | PSTM | Immobilien | 1 |
| | | Hausmeister | Janitor | MOPP | Energie | 2 |
| | | Kassierer | Bank Teller | TELR | Finanzen | 3 |
| Ungewöhnlich | 1 zu 4 (25 %) | Buchhalter | Accountant | ACCT | Finanzen | 5 |
| | | Telefonist | Call Center Agent | CALL | Tech | 6 |
| | | Lagerarbeiter | Warehouse Worker | BOXX | Energie | 8 |
| | | Verkäufer | Salesperson | SELL | Freizeit | 10 |
| Selten | 1 zu 10 (10 %) | Hamster-Trader 🐹 | Hamster Trader | HMST | Finanzen | 25 |
| | | Tabellen-Nerd | Spreadsheet Nerd | GRID | Tech | 30 |
| | | Influencer-Papagei 🦜 | Influencer Parrot | PRRT | Freizeit | 40 |
| | | Pizza-Unternehmer | Pizza Tycoon | PIZZ | Freizeit | 50 |
| Episch | 1 zu 50 (2 %) | Broker | Stockbroker | BRKR | Finanzen | 150 |
| | | Anwalt-Fuchs 🦊 | Lawyer Fox | LAWF | Immobilien | 200 |
| | | Immobilienmakler | Real Estate Agent | RLTR | Immobilien | 250 |
| | | Start-up-Gründer | Startup Founder | IDEA | Tech | 300 |
| Legendär | 1 zu 250 (0,4 %) | Bankier-Katze 🐱 | Banker Cat | MEOW | Finanzen | 1.000 |
| | | Hedgefonds-Hai 🦈 | Hedge Fund Shark | SHRK | Finanzen | 1.300 |
| | | Pinguin-Rechnungsprüfer 🐧 | Penguin Auditor | PNGU | Energie | 1.600 |
| | | Yacht-Kapitän | Yacht Captain | YACH | Freizeit | 2.000 |
| Mythisch | 1 zu 1.000 (0,1 %) | Ölmagnat | Oil Baron | OILB | Energie | 10.000 |
| | | Tech-Milliardär-Roboter 🤖 | Tech Billionaire Bot | BOTS | Tech | 15.000 |
| | | Goldgräber-Opa | Gold Rush Grandpa | NUGG | Immobilien | 20.000 |
| Geheim | 1 zu 10.000 (0,01 %) | Goldener Bulle 🐂 | Golden Bull | GBUL | Finanzen | 250.000 |
| | | Bären-Boss 🐻 | Bear Boss | BRBS | Finanzen | 300.000 |
| | | Der Wal 🐋 | The Whale | WHAL | Freizeit | 350.000 |
| | | Der Insider 🕶️ | The Insider | INSD | Tech | 400.000 |
| | | Tresor-Golem | Vault Golem | VLTG | Immobilien | 450.000 |
| | | Zinseszins-Zauberer 🧙 | Compound Interest Wizard | WZRD | Energie | 500.000 |
| Göttlich | 1 zu 100.000 (0,001 %) | Merkur, Gott des Handels | Mercury, God of Trade | MRKR | Finanzen | 4 Mio. |
| | | König Midas 👑 | King Midas | MIDA | Immobilien | 5 Mio. |
| | | Goldener Drache 🐉 | Golden Dragon | DRGN | Energie | 6 Mio. |
| Kosmisch | 1 zu 1 Mio. (0,0001 %) | Mond-Immobilienhai 🌙 | Moon Property Shark | MOON | Immobilien | 80 Mio. |
| | | Planeten-Makler 🪐 | Planet Broker | ORBT | Tech | 100 Mio. |
| | | Schwarzes-Loch-Bank | Black Hole Bank | HOLE | Finanzen | 120 Mio. |
| Ewig | 1 zu 10 Mio. (0,00001 %) | Die Unsichtbare Hand ✋ | The Invisible Hand | HAND | Finanzen | 2 Mrd. |
| | | Zeitreisender Investor ⏳ | Time-Traveling Investor | TMTX | Tech | 2,5 Mrd. |
| ??? | 1 zu 100 Mio. (0,000001 %) | Der Weltkonzern 🌀 | The Megacorp | MEGA (bis zur Entdeckung „????") | alle Branchen | 50 Mrd. |

**Aktuelle Werte aus dem Prototyp (gelten statt der Tabelle oben):** Seltene Mitarbeiter sind deutlich seltener, dafür verdienen sie mehr. So ist jeder große Fund etwas Besonderes.

| Seltenheit | Chance im Prototyp (Glück ×1) | $/Sek. im Prototyp |
|---|---|---|
| Gewöhnlich | Rest | 1 bis 3 |
| Ungewöhnlich | 1 zu 4 | 5 bis 10 |
| Selten | 1 zu 16 | 25 bis 50 |
| Episch | 1 zu 150 | 150 bis 300 |
| Legendär | 1 zu 3.000 | 3.000 bis 6.000 |
| Mythisch | 1 zu 100.000 | 80.000 bis 160.000 |
| Geheim | 1 zu 1,5 Mio. | 2 Mio. bis 4 Mio. |
| Göttlich | 1 zu 20 Mio. | 40 Mio. bis 60 Mio. |
| Kosmisch | 1 zu 200 Mio. | 800 Mio. bis 1,2 Mrd. |
| Ewig | 1 zu 2 Mrd. | 20 Mrd. bis 25 Mrd. |
| ??? | 1 zu 20 Mrd. | 500 Mrd. |

**Werkzeuge:** Jeder Mitarbeiter hat ein eigenes Werkzeug (Kaffeekanone, Hacker-Laptop, Zeitspeer …), ab Mythisch dazu eine Rüstung. Am Schreibtisch hängt es auf dem Rücken, im Turm wird damit gekämpft.

**Börsenkürzel:** Jeder Mitarbeiter hat ein erfundenes Kürzel an der Spiel-Börse „IR" (Anzeige z. B. „IR:COFE"). Es steht auf seiner Aktienkarte, bei der Enthüllung und im Sammelbuch.

**Regeln:**
- **Mehrere Mitarbeiter pro Stufe.** Innerhalb einer Seltenheit sind alle Mitarbeiter gleich wahrscheinlich.
- **Der Weltkonzern** gehört zu allen Branchen und profitiert von jeder positiven Nachricht. Sein Name und Bild bleiben verborgen („???"), bis ihn jemand weltweit zum ersten Mal zieht. Danach erscheint eine Statue mit dem Namen des Finders auf der Plaza aller Server.
- **Fähigkeiten ab „Episch"** kommen mit Update 3 (Abschnitt 23).

---

## 5. Deals und Glück

### Glücksformel

```
Glück = Basis-Glück des Koffers
        × (1 + 0,05 × Stufe des Upgrades „Glück")
        × Glücksbringer × Glückstrank × Gamepass × Sammelbuch × Freunde-Bonus
        → begrenzt durch die Obergrenze der Koffer-Stufe
Danach: × Klee × Event-Glück × Server-Glück   (NICHT begrenzt)
```

### Ablauf eines Deals (auf dem Server)

1. Das Spiel prüft die Stufen **vom seltensten zum häufigsten**.
2. Für jede Stufe gilt: `p = min(1; Glück ÷ X)` (bei „1 zu X"). Trifft sie, gilt diese Stufe.
3. Trifft keine Stufe, wird es „Gewöhnlich".
4. Innerhalb der Stufe wird ein Mitarbeiter gleichverteilt gewählt.
5. Danach werden Mutation (Abschnitt 7) und Bonus-Gegenstand (Abschnitt 8) gewürfelt.

**Chancen-Anzeige (Pflicht):** Die Wahrscheinlichkeit jeder Stufe k wird live angezeigt:
`P(k) = p(k) × Π (1 − p(j))` für alle selteneren Stufen j.

### Koffer-Stufen

| Stufe | Freischaltung | Basis-Glück | Obergrenze |
|---|---|---|---|
| Leder-Koffer, abgewetzt (Bronze) | Start | ×1 | ×10 |
| Alu-Koffer (Silber) | 1. Börsengang | ×1,5 | ×25 |
| Gold-Koffer | 3. Börsengang | ×2 | ×100 |
| Diamant-Koffer | 6. Börsengang | ×3 | ×300 |
| Wall-Street-Koffer (schwarz mit Gold) | 10. Börsengang | ×5 | ×1.000 |

### Mehrfach-Deal

- **Upgrade im Spiel:** bis ×5 (5 Mitarbeiter pro Deal).
- **Gamepass „Mega-Deal ×10" (600 Robux):** immer ×10. Ersetzt das Upgrade.
- **Klee:** wirkt bei Mehrfach-Deal nur auf den ersten Mitarbeiter.

### Garantie (Pity)

- **Episch:** spätestens alle 50 Deals kommt mindestens „Episch". Per Upgrade sinkt der Wert bis auf 20.
- **Legendär:** spätestens alle 500 Deals kommt mindestens „Legendär".
- **Zähler auf dem Bildschirm:** „Noch 23 Deals bis Episch".
- **Tutorial:** Der 6. Deal ist garantiert „Episch", und das wird offen angekündigt.

### Auto-Invest

- **Freischaltung:** Upgrade für **1.000 $**, Hugo zeigt darauf, sobald das Geld reicht (Abschnitt 12).
- **Tempo:** Auto-Invest nutzt dieselbe Wartezeit wie manuelles Investieren.
- **Große Animationen** halten Auto-Invest nicht an. Sie werden nacheinander gezeigt.
- **Nach dem Börsengang** muss Auto-Invest neu gekauft werden. Das dauert nur Sekunden.

---

## 6. Glücksklee

Jeder Mitarbeiter **am Schreibtisch** hat **jede Minute** eine Chance, Klee zu finden. Je seltener der Mitarbeiter, desto höher die Chance. Der Spieler muss dafür nichts tun.

| Klee | Wirkung auf 1 Deal | Bedeutet bei Glück ×1 |
|---|---|---|
| 🍀 Grüner Klee (Green Clover) | ×250 | immer Episch oder besser · Legendär oder besser: 8 % bei Glück ×1, 83 % bei Glück ×10 |
| 🌟 Goldener Klee (Golden Clover) | ×5.000 | immer Legendär oder besser · Mythisch oder besser: 5 % bei Glück ×1, 50 % bei Glück ×10 |
| 💎 Diamant-Klee (Diamond Clover) | ×100.000 | immer Mythisch oder besser · Geheim oder besser: 7 % bei Glück ×1, 67 % bei Glück ×10 |
| 🔴 Mythischer Klee (Mythical Clover) | ×1.000.000 | immer Geheim oder besser · Göttlich oder besser: 5 % bei Glück ×1, 50 % bei Glück ×10 |

**Chance pro Minute und Mitarbeiter an einem Schreibtisch** (Deals selbst geben nie Klee; der Mythische Klee ist 1.000-mal seltener als der grüne):

| Seltenheit | 🍀 | 🌟 | 💎 |
|---|---|---|---|
| Gewöhnlich | 0,05 % | 0,005 % | 0,0005 % |
| Ungewöhnlich | 0,1 % | 0,01 % | 0,001 % |
| Selten | 0,2 % | 0,02 % | 0,002 % |
| Episch | 0,4 % | 0,04 % | 0,004 % |
| Legendär | 0,7 % | 0,07 % | 0,007 % |
| Mythisch | 1,5 % | 0,15 % | 0,015 % |
| Geheim | 2,5 % | 0,25 % | 0,025 % |
| Göttlich | 4 % | 0,4 % | 0,04 % |
| Kosmisch | 6 % | 0,6 % | 0,06 % |
| Ewig | 9 % | 0,9 % | 0,09 % |
| ??? | 12 % | 1,2 % | 0,12 % |

**Beispiel:** 20 gewöhnliche Mitarbeiter und 1 geheimer Mitarbeiter finden etwa:
- 2 grüne Klee pro Stunde;
- 1 goldenen Klee alle 5 Stunden;
- 1 Diamant-Klee alle 2 Tage.

**Regeln:**
- **Wirkung:** Ein Klee gilt für genau **1 Deal**. Er wird vor dem Deal als Aufkleber aufs Kofferschloss geklebt und **ignoriert die Obergrenze**.
- **Börsengang:** Klee **bleibt erhalten**.
- **Kein Verkauf:** Klee wird **nie für Robux verkauft**.
- **Offline:** Klee wird auch offline gefunden, mit normaler Chance, aber nur innerhalb der Offline-Zeit.
- **Aktien-Upgrade „Klee-Finder"** erhöht alle Klee-Chancen (Abschnitt 9).
- **Meldungen:**
  - Grün: kleines „+🍀" über dem Mitarbeiter;
  - Gold: Klang und Eintrag im eigenen Feed;
  - Diamant: Meldung im Server-Chat.

---

## 7. Mutationen, Sterne, Inventar

### Mutationen (beim Deal gewürfelt)

| Mutation | Chance | Einkommen |
|---|---|---|
| Gold | 2 % | ×2 |
| Diamant | 0,2 % | ×5 |
| Regenbogen | 0,02 % | ×10 |

Das Aktien-Upgrade „Mutationschance" und die Nachricht „Goldrausch" erhöhen diese Chancen.

### Sterne (Verschmelzen)

- **Regel:** 3 gleiche Mitarbeiter (gleiche Mutation, gleiche Sterne) werden zu 1 Mitarbeiter mit +1 Stern.
- **Wirkung:** ★ = Einkommen ×4 · ★★ = ×16 · ★★★ = ×64 (Maximum).
- **Klee-Chance:** Sterne ändern die Klee-Chance nicht.
- **Auto-Verschmelzen:** als Gamepass (Abschnitt 20). Der Kaufknopf steht im Shop und direkt im Fenster Team. Einen Knopf „Alle verschmelzen" gibt es nicht.

### Inventar

- **Plätze:** 500 im Inventar.
- **Schloss:** Gesperrte Mitarbeiter werden nie verkauft oder verschmolzen.
- **Auto-Verkauf (Einstellung, kostenlos):**
  - Seltenheiten zum automatischen Verkauf auswählen. Standard: aus.
  - Verkaufswert = 60 Sekunden Einkommen des Mitarbeiters.
  - Neue Mitarbeiter landen immer zuerst im Sammelbuch.
- **Volles Inventar:**
  - bei 80 %: Hinweis;
  - bei 100 %: Der schwächste ungesperrte gewöhnliche Mitarbeiter wird automatisch verkauft.

### Sammelbuch

- **Aussehen:** wie ein Aktien-Depot – jeder Mitarbeiter als Aktienkarte mit Kürzel; noch nicht gefundene als graue Karte „????".
- **Umfang:** 38 Einträge.
- **Bonus:** Für jede vollständige Seltenheitsstufe gibt es dauerhaft **+5 % Glück** (insgesamt bis +55 %).
- **Börsengang:** Das Sammelbuch bleibt.
- **Saison-Mitarbeiter** stehen auf einer eigenen Seite **ohne** Glück-Bonus. Wer ein Event verpasst, verliert also keinen Bonus.

---

## 8. Gegenstände, Glücksbringer, Werkstatt

### Bonus-Gegenstände aus Deals

- **Wann:** Jeder Deal hat **zusätzlich** zum Mitarbeiter eine Chance auf einen Gegenstand: Start 4 %, per Upgrade bis 16 %.
- **Welcher:** Wenn ein Gegenstand fällt, wird er nach dieser Tabelle bestimmt (zusammen 100 %, wird im Spiel angezeigt):

| Gegenstand (DE / EN) | Wirkung | Anteil |
|---|---|---|
| Glücks-Deal 🍀 / Lucky Deal | Nächster Deal ×10 Glück (innerhalb der Obergrenze) | 25 % |
| Kaffee ☕ / Coffee | 2 Min. doppeltes Einkommen | 20 % |
| Steuerrückzahlung 🧾 / Tax Refund | Sofort das Einkommen von 10 Min. | 20 % |
| Energydrink ⚡ / Energy Drink | 5 Min. doppeltes Deal-Tempo | 10 % |
| Glückstrank 🧪 / Luck Potion | ×2 Glück für 10 Min. | 10 % |
| Insider-Tipp 📰 / Insider Tip | Zeigt die nächste Börsen-Nachricht 1 Min. vorher | 5 % |
| Rettungsschirm ☂️ / Bailout Umbrella | 15 Min. Schutz vor negativen Nachrichten | 4 % |
| Goldfarbe 🎨 / Gold Paint | Macht einen Mitarbeiter golden (×2) | 3,5 % |
| Diamantstaub 💎 / Diamond Dust | Macht einen Mitarbeiter diamanten (×5) | 1,5 % |
| Server-Glücksstern ⭐ / Server Luck Star | ×2 Glück für den ganzen Server, 5 Min. | 0,8 % |
| Regenbogen-Spray 🌈 / Rainbow Spray | Macht einen Mitarbeiter regenbogenfarben (×10) | 0,2 % |

- **Gleiche Wirkung:** Gleiche Gegenstände verlängern die Dauer, sie stapeln die Stärke nicht.
- **Mutations-Gegenstände:** Goldfarbe, Diamantstaub und Regenbogen-Spray ersetzen eine vorhandene Mutation nur, wenn die neue besser ist.

### Glücksbringer (dauerhaft, bleiben beim Börsengang)

| Glücksbringer (DE / EN) | Wirkung | Woher |
|---|---|---|
| Hufeisen / Horseshoe | +10 % Glück | Tutorial-Belohnung |
| Glückskatze / Lucky Cat | +10 % Einkommen | Starterpaket, Börsen-Shop |
| Glücksmünze / Lucky Coin | +25 % Glück | Erfolg „Geheimagent", Börsen-Shop (selten) |
| Goldene Uhr / Golden Watch | +15 % Deal-Tempo | Erfolg „Deal-Maschine", Börsen-Shop |

**Slots:**
- 1 Slot von Anfang an;
- 1 weiterer ab dem 3. Börsengang;
- 1 weiterer per Gamepass;
- also höchstens 3.

### Büro-Deko (dauerhaft, je 1×, sichtbar im Büro)

| Deko | Wirkung | Woher |
|---|---|---|
| Aquarium | +3 % Einkommen | Erfolg „Sammler", Börsen-Shop |
| Goldener Wasserspender | +5 % Einkommen | Erfolg „Milliardär", Börsen-Shop |
| Bullen-Statue | +10 % Einkommen | Erfolg „Börsenprofi", Börsen-Shop |

### Werkstatt

| Rezept | Ergebnis |
|---|---|
| 10 Glücks-Deals | 1 Grüner Klee |
| 10 Grüne Klee | 1 Goldener Klee |
| 10 Goldene Klee | 1 Diamant-Klee |
| 10 Diamant-Klee | 1 Mythischer Klee |
| 3 Goldfarben | 1 Diamantstaub |
| 5 Diamantstaub | 1 Regenbogen-Spray |

---

## 9. Upgrades und Preise im Spiel

**Formel:** Preis = Startpreis × Faktor^(Stufe − 1), aufgerundet.

### Geld-Upgrades (werden beim Börsengang zurückgesetzt)

| Upgrade | Wirkung pro Stufe | Max. | Stufe 1 | Stufe 2 | Stufe 3 | Stufe 5 | Stufe 10 | Letzte Stufe | Faktor |
|---|---|---|---|---|---|---|---|---|---|
| Auto-Invest | freischalten | 1 | 1.000 $ | – | – | – | – | – | – |
| Glück | +5 % Glück | 50 | 100 $ | 137 $ | 188 $ | 353 $ | 1.701 $ | 500,39 Mio. $ | ×1,37 |
| Deal-Tempo | Wartezeit ×0,96 (1,5 s → 0,66 s) | 20 | 150 $ | 278 $ | 514 $ | 1.758 $ | 38.075 $ | 17,88 Mio. $ | ×1,85 |
| Schreibtische | +1 Platz (Lobby 12, Start 5; jede neue Etage hat 8, davon 4 sofort fertig) | Rest des Gebäudes (Garage 7, danach 4 mehr pro Etage) | 300 $ | 390 $ | 508 $ | 857 $ | 3.182 $ | je nach Gebäude | ×1,3, ab Stufe 31 ×1,06 |
| Mehrfach-Deal | +1 Mitarbeiter pro Deal (bis ×5) | 4 | 3 Mio. $ | 18 Mio. $ | 108 Mio. $ | – | – | 648 Mio. $ | ×6 |
| Garantie | −3 Deals bis Episch (50 → 20) | 10 | 1.000 $ | 2.200 $ | 4.840 $ | 23.426 $ | 1,21 Mio. $ | 1,21 Mio. $ | ×2,2 |
| Item-Chance | +0,8 % (4 % → 16 %) | 15 | 5.000 $ | 10.000 $ | 20.000 $ | 80.000 $ | 2,56 Mio. $ | 81,92 Mio. $ | ×2 |
| Offline-Zeit | +30 Min. (2 Std. → 6 Std.) | 8 | 1.000 $ | 3.000 $ | 9.000 $ | 81.000 $ | – | 2,19 Mio. $ | ×3 |

**Offline-Einkommen:** 50 % des normalen Einkommens, mit Gamepass 100 %.

### Aktien-Upgrades (bleiben beim Börsengang)

| Upgrade | Wirkung pro Stufe | Max. | Startpreis | Faktor |
|---|---|---|---|---|
| Einkommens-Multiplikator | +10 % Einkommen | 50 | 1 Aktie | ×1,3 |
| Klee-Finder | +5 % auf alle Klee-Chancen | 20 | 5 Aktien | ×1,5 |
| Mutationschance | +5 % auf alle Mutationschancen | 20 | 3 Aktien | ×1,4 |
| Startkapital | Start nach Börsengang mit 5.000 $ × 4^(Stufe − 1) | 10 | 2 Aktien | ×1,6 |

**Preis-Multiplikator pro Börsengang:** Geld-Upgrades kosten nach jedem Börsengang ×18 (wie das Börsengang-Ziel: 2,5 Mrd. $ × 18 pro Börsengang). Die letzte Stufe jedes Upgrades muss billiger sein als der Börsengang, damit man vorher alles ausbauen kann. So fühlt sich jeder neue Standort wie ein neuer Durchlauf an. Der Wert bleibt ein Balancing-Regler in der Config.

---

## 10. Börse: Branchen, Nachrichten, Börsen-Shop

### Börsen-Nachrichten (MVP)

- **Takt:** alle 6 Minuten ± 2 Minuten, für den ganzen Server gleichzeitig.
- **Ansage:** Hugo verkündet die Nachricht, und oben läuft ein Laufband.
- **Verhältnis:** Höchstens 1 von 4 Nachrichten ist negativ.
- **Insider-Tipp:** zeigt die nächste Nachricht 1 Minute vorher.

| Nachricht (DE / EN) | Wirkung | Dauer | Gewicht |
|---|---|---|---|
| Tech-Boom / Tech Boom | Tech ×3 | 3 Min. | 15 |
| Zinssenkung / Rate Cut | Finanzen ×2 | 5 Min. | 15 |
| Immobilien-Rally / Housing Rally | Immobilien ×2 | 5 Min. | 15 |
| Ferienzeit / Holiday Season | Freizeit ×3 | 3 Min. | 15 |
| Bullenmarkt / Bull Market | alle ×1,5 | 3 Min. | 10 |
| Personalmesse / Job Fair | Glück ×2 für alle | 3 Min. | 10 |
| Goldrausch / Gold Rush | Gold-Mutationschance ×2 | 5 Min. | 5 |
| Energiekrise / Energy Crisis | Energie ×0,5 | 3 Min. | 10 |
| Bärenmarkt / Bear Market | alle ×0,75 | 2 Min. | 5 |

- **Rettungsschirm:** schützt vor „Energiekrise" und „Bärenmarkt".
- **Anzeige:** Betroffene Mitarbeiter leuchten grün ↑ oder rot ↓.

### Börsen-Shop (Update 1)

- **Ort:** Hot-Dog-Stand „Hugos Hot Dogs & Deals" auf dem Wall-Street-Platz; zusätzlich über das Menü erreichbar.
- **Bestand:** Alle 5 Minuten neu, 6 Plätze. Jeder Platz wird zufällig aus der Liste gefüllt. Die Anteile werden angezeigt.
- **Was man kauft, sieht man vorher.** Gekauft wird kein Zufallsgegenstand.
- **Preis in Sekunden Einkommen.** Beispiel: Ein Glückstrank kostet „600 Sekunden deines Einkommens". So passt der Preis zu jedem Fortschritt.
- **Limit:** Jeder Platz ist pro Spieler 1× kaufbar.

| Angebot | Anteil | Preis (Sekunden Einkommen) |
|---|---|---|
| Kaffee | 20 % | 120 |
| Glückstrank | 18 % | 600 |
| Energydrink | 15 % | 300 |
| Steuerrückzahlung | 15 % | 500 |
| Rettungsschirm | 10 % | 600 |
| Goldfarbe | 8 % | 1.800 |
| Diamantstaub | 5 % | 7.200 |
| Glückskatze | 3 % | 3.600 |
| Goldene Uhr | 2 % | 3.600 |
| Aquarium | 1,5 % | 3.600 |
| Glücksmünze | 1 % | 14.400 |
| Goldener Wasserspender | 1 % | 7.200 |
| Bullen-Statue | 0,4 % | 28.800 |
| Grüner Klee | 0,1 % | 3.600 |

---

## 11. Büro und Börsengang

### Börsengang (Rebirth)

| Nr. | Voraussetzung (Bargeld) | Aktien | Freischaltung |
|---|---|---|---|
| 1 | 2,5 Mrd. $ | 1 | Alu-Koffer, Büro über der Pizzeria (Brooklyn) |
| 2 | 45 Mrd. $ | 2 | Loft (Brooklyn) |
| 3 | 810 Mrd. $ | 3 | Gold-Koffer, Umzug nach Midtown (Büro-Etage), 2. Glücksbringer-Slot |
| 4 | 14,6 Bio. $ | 4 | Grüner Turm mit Dachgarten |
| 5 | 262,4 Bio. $ | 5 | Art-déco-Haus |
| 6 | 4,7 Brd. $ | 6 | Diamant-Koffer, eigenes Hochhaus (Midtown) |
| 7–9 | jeweils ×18 | 7–9 | Neon-Turm, Twist-Turm, Schwarzer Turm |
| 10 | 495,9 Trio. $ | 10 | Wall-Street-Koffer, Umzug an die Wall Street (Wolkenkratzer) |
| ab 11 | jeweils ×18 | = Nr. | jedes Mal eine weitere Etage (bis 24) |

| ❌ Wird zurückgesetzt | ✅ Bleibt |
|---|---|
| Geld | **Alle Mitarbeiter** (mit Mutationen und Sternen) |
| Verbrauchsgegenstände | **Alle Klee** |
| Alle Geld-Upgrades (inkl. Schreibtische und Auto-Invest) | Glücksbringer und Büro-Deko |
| | Aktien und Aktien-Upgrades |
| | Koffer-Stufen, Gebäude, Sammelbuch, Erfolge, Bestenlisten-Werte |

- **Warnung vor dem Börsengang:** „Diese Gegenstände gehen verloren: … Jetzt benutzen?"
- **Nach dem Börsengang:** 5 Schreibtische, Startkapital laut Aktien-Upgrade. Die besten Mitarbeiter setzen sich automatisch hin.

### Turm der Rivalen (Boss-Investoren, im Prototyp fertig)

Zweiter Spielteil neben dem Würfeln: ein Wolkenkratzer voller reicher Rivalen. Name im Spiel: **Rival Tower**, Knopf **Battle**.
**Solange du im Turm bist, macht Auto-Invest keine Deals.** Du entscheidest: Mitarbeiter farmen oder Gegenstände farmen.

- **Team:** automatisch deine 5 seltensten Investoren, jeder nur einmal. Niemand geht verloren.
- **Ziel:** das Kapital des Rivalen auf 0 bringen. Deine Leute greifen nacheinander an. Tippen, wenn sich der Ring schließt: GOOD ×1,25, PERFECT ×1,6, ohne Tippen ×0,8.
- **Block:** Der Rivale holt sichtbar aus, dann denselben Knopf tippen: GOOD lässt 42 % Schaden durch, PERFECT 12 %. Jeder dritte Angriff ist groß, jeder weitere 13 % stärker.
- **ALL IN:** füllt sich durch gute Treffer, dann greifen alle 5 zugleich an.
- **Branchen:** Tech > Finanzen > Immobilien > Freizeit > Energie > Tech. Starke Branche: ×1,5.
- **Stärke eines Mitarbeiters:** 10 × 1,9^(Seltenheit − 1) × 1,35^Sterne × Mutation (Gold 1,25, Diamant 1,6, Regenbogen 2,2).
- **100 Etagen.** Bis Etage 20 ist jeder Rivale 12 % stärker als der vorige, danach 6,8 %. Jede 5. Etage ein besonders großer (+12 %). Die 20 Rivalen kommen als II, III, IV und V wieder. Alle 5 Etagen andere Tageszeit und Aussicht.
- **Legenden:** Parodien bekannter Unternehmer mit erfundenen Namen: Richard Bransom (30), Steve Jabs (40), Rocky Feller (50), Warren Buffay (60), Bill Gaits (70), Jensen Huge (75), Mark Zuckerbot (80), Jeff Bezoz (90) und ganz oben Elom Nusk (100). Keine Politiker (Roblox-Regel), keine Logos, keine Fotos.
- **AUTO (AFK):** Der Turm spielt sich selbst: Treffer ×1,0, Block lässt 75 % durch, ALL IN automatisch. Nach einem Sieg geht es von selbst hoch. Nach einer Niederlage farmt AUTO die letzte Etage und versucht es nach 10 Siegen neu. Eigenes Tippen bleibt klar stärker.
- **Endless (ab Etage 20):** Welle auf Welle, jede 13 % stärker, bis man verliert oder aufhört. Start bei der Hälfte des eigenen Rekords. Zwischen den Wellen kommen 35 % Kapital zurück. Alle Beute bleibt.

| Etage | Beute beim ersten Sieg |
|---|---|
| jede | Geld: 1,5 Min. Einkommen + 0,05 Min. je Etage, dazu 1 Gegenstand (oben bessere) |
| jede 5. | 1 Goldlack |
| jede 10. | 1 Diamantstaub und 1 Glückstrank (ab 40: Server-Stern) |
| 25 | 2 Diamantstaub, 1 Server-Stern |
| 50 und 75 | 1 Regenbogen-Spray, 1 Server-Stern |
| 100 | 2 Regenbogen-Sprays, 2 Server-Sterne |

**Farmen und Endless:** jeder Sieg etwas Geld und mit Glück ein kleiner Gegenstand, dazu Goldlack 1,5 %, Stern 1,2 %, Diamantstaub 0,5 %, Regenbogen-Spray 0,1 %. Kleeblätter gibt es im Turm nicht, die finden nur Mitarbeiter an Schreibtischen.

### Personalabteilung (im Prototyp fertig)

Name im Spiel: **Recruiters**, Reiter im Fenster Team.

- Ein Recruiter verlässt den Schreibtisch, verdient kein Geld und macht alle **10 Sekunden** einen eigenen Deal mit **deinem Glück × eigenem Glück**.
- Eigenes Glück: Gewöhnlich ×1, Ungewöhnlich ×1,3, Selten ×1,7, Episch ×2,3, Legendär ×3, Mythisch ×5, Geheim ×8, Göttlich ×12, Kosmisch ×18, Ewig ×30, ??? ×50. Jeder Stern +25 %.
- Er bringt nur Selten oder besser (oder eine Mutation). Der Rest wird als Geld ausgezahlt.
- Tische: 1 ab IPO 1, 2 ab IPO 3, 3 ab IPO 6, 4 ab IPO 9. Gamepass „+2 Recruiter tables" 83 R$.
- Läuft auch offline mit 50 % Tempo (mit „Offline ×2" 100 %) innerhalb der Offline-Grenze. Im Turm pausiert er.
- Seltene Funde bekommen dieselbe Animation wie bei Auto-Invest.

### Fusions-Labor (im Prototyp fertig)

Name im Spiel: **Fusion Lab**, Reiter im Fenster Team, ab IPO 2. Drei bestimmte Mitarbeiter werden zu einem, den es in keinem Koffer gibt. **Eine falsche Mischung kostet nichts** und verrät, ob zwei der drei zusammengehören. Die schwächste Mutation und der kleinste Stern der drei bleiben erhalten.

| Ergebnis | Seltenheit | Einkommen/s | Rezept |
|---|---|---|---|
| Podcast Parrot | Episch | 450 | Coffee Intern + Call Center Agent + Influencer Parrot |
| Pizza Drone | Episch | 700 | Mail Carrier + Spreadsheet Nerd + Pizza Tycoon |
| Landlord Fox | Legendär | 3.500 | Salesperson + Lawyer Fox + Real Estate Agent |
| Hamster Banker | Legendär | 12.000 | Hamster Trader + Stockbroker + Banker Cat |
| Court Shark | Mythisch | 90.000 | Lawyer Fox + Hedge Fund Shark + Penguin Auditor |
| Oil Admiral | Mythisch | 220.000 | Warehouse Worker + Yacht Captain + Oil Baron |
| Treasure Golem | Geheim | 7 Mio. | Janitor + Gold Rush Grandpa + Vault Golem |
| Market Mech | Geheim | 9 Mio. | Tech Billionaire Bot + Golden Bull + Bear Boss |
| Dragon Hamster | Göttlich | 220 Mio. | Hamster Trader + King Midas + Golden Dragon |

### Invest Pass, Holding, Übernahme, eine Stunde (im Prototyp fertig)

- **Invest Pass:** 30 Stufen in 28 Tagen, 500 XP je Stufe. Aufgabe 100 XP, alle drei 200, erster Sieg auf einer Etage 25, Fusion 100, Börsengang 300, Spielzeit 180 je Stunde. Gratis-Reihe für alle, Premium-Reihe 100 R$ je Saison. Hinter Premium steckt kein Mitarbeiter und kein Glück.
- **Holding (ab IPO 10):** Neustart in der Garage bei IPO 0, ohne Mitarbeiter, Aktien und Aktien-Upgrades. Dafür für immer **Einkommen ×3 und Glück +50 %** je Holding (Glücksgrenze wächst mit) und sofort alle HR-Tische. Es bleiben: Sammelbuch, Rezepte, Trainer, Glücksbringer, Deko, Klee, Titel, Turm-Etagen, Pässe. Die 5 seltensten Investoren werden Aufsichtsrat und kämpfen weiter im Turm.
- **Hostile takeover (ab IPO 2, freiwillig, am Anfang aus):** alle 10 Minuten 3 Mitarbeiter anderer Spieler zum Abwerben (55 % sagen ja, sonst kommt die Hälfte des Geldes zurück). Dafür will auch jemand einen von deinen: bezahlen und behalten (5 Min. seines Einkommens) oder gehen lassen (+15 Min.). Sicher sind gesperrte Mitarbeiter, deine 3 besten und alle über Mythisch. Im Prototyp sind die anderen Spieler Beispiele.
- **Eine Stunde im Spiel** an einem Tag (muss nicht am Stück sein): 1 Diamant-Klee gratis, einmal pro Tag.

### Trainer-Bus (im Prototyp fertig)

Name im Spiel: **The coach bus**. Ein schwarz-goldener Doppeldecker hält vor deinem Büro, drei Trainer steigen aus.

- **Wann:** alle 10 Minuten 5 % Chance, er bleibt 5 Minuten. Im Schnitt kommt er also etwa alle 3 Stunden und 20 Minuten Spielzeit. Nur der erste Besuch, 10 Minuten nach dem Tutorial, ist sicher.
- **Trainer:** wirken für immer, werden addiert und bleiben beim Börsengang. Jeden gibt es nur einmal. Sie stehen sichtbar in der Lobby.
- **Reservieren:** Fehlt das Geld, kann man einen Trainer reservieren. Der Preis bleibt gleich bis zum nächsten Börsengang.
- **Im Turm** steht die Uhr des Busses still.

| Trainer | Seltenheit | Einkommen | Preis (der höhere Wert zählt) | Chance je Platz |
|---|---|---|---|---|
| Coach Kevin | Common | +10 % | 40 Min. Einkommen oder 0,04 % des IPO-Ziels | 29 % |
| Pep Talk Patty | Uncommon | +15 % | 80 Min. oder 0,2 % | 23 % |
| Sensei Savings | Rare | +20 % | 2,5 Std. oder 1 % | 17 % |
| Negotiation Ninja | Epic | +30 % | 5 Std. oder 4 % | 12 % |
| The Headhunter | Legendary | +45 % | 10 Std. oder 15 % | 8 % |
| General Growth | Mythic | +65 % | 20 Std. oder 40 % | 6 % |
| Coach X | Secret | +100 % | 48 Std. oder 100 % | 5 % |

**Seltene Ware:** grünes Kleeblatt (1 Std. Einkommen oder 0,2 % des IPO-Ziels), goldenes Kleeblatt (10 Std. oder 15 %), im dritten Fach Diamant-Kleeblatt (40 Std. oder 100 %; Chance 40 %), Regenbogen-Spray (12 Std. oder 20 %; 40 %) oder Server-Stern (2 Std. oder 1 %; 20 %). Alle Chancen stehen im Fenster.

### Standorte in New York

| Börsengänge | Stadtteil | Gebäude | Deal-Koffer |
|---|---|---|---|
| 0 (Start) | Brooklyn | Garage | Leder-Koffer |
| 1 | Brooklyn | Büro über der Pizzeria | Alu-Koffer |
| 3 | Midtown | Büro-Etage in einem Hochhaus | Gold-Koffer |
| 6 | Midtown | eigenes Hochhaus | Diamant-Koffer |
| 10 | Wall Street | Wolkenkratzer an der Wall Street | Wall-Street-Koffer |
| Holding (später) | über den Wolken | Penthouse-Turm mit Hubschrauberlandeplatz | – |

- **Größe und Etagen:** Die Lobby hat 12 Schreibtische, jede Etage darüber 8. Die Garage hat keine Etage (12 Plätze), die Wall-Street-Zentrale 12 Etagen (108 Plätze). **Jeder Börsengang bringt mindestens eine neue Etage**, 4 ihrer 8 Schreibtische sind sofort fertig und besetzt, die anderen 4 kauft man. Nach Börsengang 10 wächst die Zentrale weiter. Ist das Gebäude voll, zeigt das Upgrade „Schreibtische" VOLL und den Hinweis auf den nächsten Börsengang.
- **Aufzug:** Ab dem Büro über der Pizzeria steht in der Lobby ein Aufzug. Er zeigt jede Etage mit belegten Plätzen und dem besten Mitarbeiter und bringt den Spieler hin. Oben wird alles über der Etage ausgeblendet, die Kamera schaut von oben hinein (wie in ein Puppenhaus). Die besten Mitarbeiter sitzen in der Lobby, die nächsten darüber. Deals öffnen sich in der Lobby; auf einer Etage erscheint nur die Karte.
- **Umzug:** Beim Wechsel in einen neuen Stadtteil fährt ein Umzugswagen vor, und das ganze Grundstück verwandelt sich (Boden, Fassaden, Laternen, Umgebung).
- **Name des Standorts** steht im HUD als grünes Straßenschild, z. B. „Brooklyn · Garage".

---

## 12. Tutorial

- **Dauer:** etwa 40 Sekunden, 5 kurze Schritte, rund 10 Tipps auf den Bildschirm (vorher 11 Schritte und etwa 5 Minuten).
- **Regel:** Ein Schritt = eine Aktion. Kein Schritt, den man nur wegklickt. Alles andere erklärt Hugo später genau einmal, in dem Moment, in dem man es braucht.
- **Messung:** Jeder Schritt ist ein Funnel-Schritt in der Analyse.
- **Überspringen:** ab Schritt 2 möglich. Alle Tutorial-Geschenke gibt es trotzdem.

| Schritt | Was passiert | Hugo sagt |
|---|---|---|
| 1 | Großer INVEST-Knopf mit Hand. Erster Deal, danach schenkt Hugo 3 feste Mitarbeiter: Buchhalter, Telefonist, Tabellen-Nerd | „Tap INVEST to open your first deal!" |
| 2 | Weiter investieren, bis 100 $ da sind. Der Bildschirm wird nicht dunkel, man kann sich frei bewegen | „3 workers earn money for you now. Keep investing!" |
| 3 | Erstes Upgrade: „Glück" für 100 $ | „Buy LUCK. More luck = rarer workers!" |
| 4 | Der **6. Deal ist garantiert Episch**, der Countdown steht dabei. Auch hier bleibt der Bildschirm hell | „3 more deals, then you get an EPIC!" |
| 5 | Hugo schenkt 1 Grünen Klee, man benutzt ihn, die große Animation läuft. Abschluss: Glücksbringer **Hufeisen**, Titel „Neuer Chef" | „My gift for you: a lucky clover. Tap it!" |

**Später, jeweils einmal:**
- **Auto-Invest:** sobald 1.000 $ da sind (oft direkt nach Schritt 5), zeigt Hugo auf Upgrades → Auto-Invest.
- **Börsen-Nachricht:** bei der ersten echten Nachricht sagt er dazu „Open your TEAM and tap PLACE BEST!".
- **U-Bahn:** nach dem Kauf von Auto-Invest der Hinweis auf die Wall Street.
- Tägliche Belohnung, Aufgaben und Turm haben einen Punkt am Knopf und werden nicht mehr vorgeführt.

**Danach:**
- **Mini-Lektion Verschmelzen und Schloss:** kommt einmal, sobald der Spieler zum ersten Mal 3 gleiche Mitarbeiter hat. Hugo zeigt Team → „Merge 3“ (1 Mitarbeiter mit Stern, ×4 Einkommen) → „Lock“ (nie verkauft, nie verschmolzen). Im Team-Fenster stehen Merge, Lock und Sell dauerhaft kurz erklärt.
- **Nur ein Knopf für Deals:** INVEST. Am Koffertisch gibt es keinen zweiten Knopf.
- Die erste echte Börsen-Nachricht kommt frühestens 2 Minuten nach dem Tutorial.
- Beim ersten Verlassen erscheint ein Hinweis: „Morgen wartet Tag 2 der täglichen Belohnung."

---

## 13. Aufmerksamkeit und Spielerbindung (Design-Regeln)

### Grundsatz

**Wichtiger als stundenlanges Spielen am Stück ist, dass Spieler jeden Tag wiederkommen.**

Roblox empfiehlt Spiele vor allem danach:
- wie wenige Spieler gleich am Anfang abspringen;
- an wie vielen Tagen Spieler zurückkommen (über 28 Tage);
- wie lange sie spielen.

Spielzeit zählt dabei höchstens **60 Minuten pro Tag**.

**Daraus folgen vier Ziele:**
1. ein perfekter Start;
2. jeden Tag ein Grund wiederzukommen;
3. bis zu einer Stunde pro Tag, die Spaß macht;
4. zusammen mit Freunden spielen.

### Die 9 Regeln

1. **Die ersten 3 Minuten entscheiden.** Kein Text zum Lesen, sofort investieren, sofort Geld sehen, Auto-Invest gleich nach dem Tutorial (Abschnitt 12).
2. **Immer ein nächstes Ziel sichtbar.** Auf dem Bildschirm stehen immer:
   - der Garantie-Zähler („Noch 23 Deals bis Episch");
   - der Fortschrittsbalken zum nächsten bezahlbaren Upgrade;
   - der Fortschritt zum Börsengang;
   - der Fortschritt im Sammelbuch.
3. **Fortschritt startet nicht bei null.** Das Sammelbuch beginnt mit den 3 Tutorial-Mitarbeitern (3/38), und die tägliche Belohnung zeigt Tag 1 schon als „erledigt".
4. **Überraschung mit offenen Karten.** Jeder Deal, Klee und jede Mutation kann überraschen, aber alle Chancen sind sichtbar.
5. **Kurze Besuche lohnen sich.** Offline laufen Einkommen und Klee bis zur Offline-Zeit (Start 2 Std.) weiter. Beim Wiederkommen gibt es einen **Offline-Bericht**: „Deine Mitarbeiter haben 2,4 Mio. $ verdient und 3 Klee gefunden!" So lohnen sich mehrere kurze Besuche am Tag.
6. **Echte Entscheidungen statt nur Warten:**
   - Wen setze ich hin?
   - Wann benutze ich welchen Klee?
   - Wann mache ich den Börsengang?
   - Wie reagiere ich auf Nachrichten?
7. **AFK und aktiv lohnen sich beide.** Auto-Invest für AFK. Wer aktiv dabei ist, verdient mehr: Nachrichten, Klee-Momente, Börsen-Shop, Events.
8. **Erst Erfolge, dann Freunde.** Am Anfang treiben Erfolge und das Sammelbuch an, später Handel, Freunde-Bonus und gemeinsame Events. Gemeinsames Spielen darf keine Absprachen brauchen: Der Freunde-Bonus wirkt einfach auf demselben Server, und Events finden zu festen Uhrzeiten statt.
9. **Keine Timer-Sperren.** Nichts wie „Komm in 8 Stunden wieder, um weiterzuspielen". Roblox-Spieler mögen solche Mechaniken nicht.

### Rhythmus: Etwas passiert immer

Die Zahlen sind Balancing-Ziele für die Tests.

| Wie oft | Was passiert |
|---|---|
| alle 1–2 Sek. | ein Deal (Zeile im Feed) |
| alle 10–30 Sek. | ein Upgrade wird bezahlbar (Knopf leuchtet) |
| alle 1–3 Min. | ein epischer oder besserer Mitarbeiter |
| alle 4–8 Min. | eine Börsen-Nachricht |
| alle 5 Min. | neuer Bestand im Börsen-Shop (ab Update 1) |
| alle 10–20 Min. | ein grüner Klee (mittleres Team) |
| alle 15–30 Min. | eine Tagesaufgabe ist erledigt |
| alle 1–3 Std. | ein goldener Klee, sichtbarer Fortschritt zum Börsengang |
| täglich | tägliche Belohnung, 3 neue Aufgaben |
| wöchentlich | Event „Wall-Street-Rausch" (Samstag), Update mit neuen Inhalten |
| saisonal | Saison-Mitarbeiter und Deko |

---

## 14. Tägliche Belohnung, Aufgaben, Erfolge

### Tägliche Belohnung (7-Tage-Kreis)

**Ein verpasster Tag setzt nicht zurück.** Die Serie pausiert nur.

| Tag | Belohnung |
|---|---|
| 1 | 5 Glücks-Deals |
| 2 | 3 Kaffee + 1 Steuerrückzahlung |
| 3 | 1 Grüner Klee |
| 4 | 2 Glückstränke |
| 5 | 2 Grüne Klee |
| 6 | 1 Goldfarbe |
| 7 | 1 Goldener Klee |

Danach beginnt der Kreis wieder bei Tag 1.

### Tagesaufgaben

- **Wie viele:** jeden Tag 3 Aufgaben, neu um 00:00 UTC.
- **Bonus:** Wer alle 3 schafft, bekommt zusätzlich 1 Grünen Klee.

| Aufgabe | Belohnung |
|---|---|
| Mache 500 Deals | 2 Glücks-Deals |
| Ziehe 3 epische Mitarbeiter | 1 Glückstrank |
| Ziehe 1 legendären Mitarbeiter | 1 Grüner Klee |
| Verdiene 30 Min. deines Einkommens | 1 Steuerrückzahlung |
| Reagiere auf eine Börsen-Nachricht („Beste einsetzen" während einer Nachricht) | 2 Kaffee |
| Verschmelze 1-mal | 1 Goldfarbe |
| Kaufe 5 Upgrades | 1 Energydrink |
| Benutze 1 Klee | 3 Glücks-Deals |

### Erfolge und Titel

Einen freigeschalteten Titel kann man auswählen. Er wird über dem Kopf angezeigt.

| Erfolg (Titel) | Bedingung | Belohnung |
|---|---|---|
| Neuer Chef | Tutorial abgeschlossen | Hufeisen |
| Fleißig | 1.000 Deals | 3 Glücks-Deals |
| Deal-Maschine | 100.000 Deals | Goldene Uhr |
| Deal-Legende | 1.000.000 Deals | 1 Goldener Klee |
| Lila Moment | erster Episch | 3 Kaffee |
| Goldstück | erster Legendär | 1 Grüner Klee |
| Mythenjäger | erster Mythisch | 2 Glückstränke |
| Geheimagent | erster Geheim | Glücksmünze |
| Halbgott | erster Göttlich | 1 Goldener Klee |
| Astronaut | erster Kosmisch | 1 Diamant-Klee |
| Unsterblich | erster Ewig | goldene Aura |
| Weltkonzern-Chef | erster ??? | Regenbogen-Aura |
| Börsenneuling | 1. Börsengang | 3 Steuerrückzahlungen |
| Börsenprofi | 10. Börsengang | Bullen-Statue |
| Sammler | 50 % des Sammelbuchs | Aquarium |
| Komplett | 100 % des Sammelbuchs | Sammler-Aura |
| Glückspilz | ersten Diamant-Klee gefunden | 1 Goldener Klee |
| Regenbogenkind | erste Regenbogen-Mutation | 1 Regenbogen-Spray |
| Millionär | 1 Mio. $ insgesamt verdient | 3 Steuerrückzahlungen |
| Milliardär | 1 Mrd. $ insgesamt verdient | Goldener Wasserspender |
| Billionär | 1 Bio. $ insgesamt verdient | 1 Diamant-Klee |

---

## 15. Bestenlisten

| Bestenliste (DE / EN) | Gemessener Wert | Server (live) | Global Allzeit | Global Woche |
|---|---|---|---|---|
| Meiste Deals / Most Deals | Gesamtzahl aller Deals | ✅ | ✅ | ✅ |
| Seltenster Mitarbeiter / Rarest Worker | Seltenster Mitarbeiter, den man **besitzt** (Server) bzw. **je gezogen hat** (Global) | ✅ | ✅ | – |
| Reichste Firma / Richest Company | Insgesamt verdientes Geld (bleibt beim Börsengang) | ✅ | ✅ | ✅ |
| Spielzeit / Playtime | Gesamte Spielzeit | ✅ | ✅ | ✅ |

### Anzeige

- **Plaza:** 4 große Tafeln mit den globalen Top 100. Oben wechselt man zwischen „Allzeit" und „Woche".
- **Server:** Die Server-Ansicht (alle 8 Spieler) gibt es als Fenster im Menü.
- **Seltenster Mitarbeiter:** zeigt den Namen des Mitarbeiters mit Mutation, z. B. „Goldener Bulle (Diamant)".

### Sortierung „Seltenster Mitarbeiter"

- **Zuerst die Seltenheitsstufe, dann die Mutation** (keine < Gold < Diamant < Regenbogen).
- **Wert:** `Stufe × 10 + Mutation` (Stufe 1–11, Mutation 0–3). Beispiel: Geheim (7) + Gold (1) = 71.

### Belohnungen (nur kosmetisch)

- **Global Allzeit, Platz 1–3 jeder Liste:** Krone über dem Kopf (Gold, Silber, Bronze).
- **Global Woche, Top 100:** Titel „Top 100 der Woche · Deals / Geld / Spielzeit" für die folgende Woche.
- **Server, Platz 1 jeder Liste:** kleines Symbol neben dem Namen.
- **Neue Woche:** Die Wochenlisten beginnen jeden **Montag um 00:00 UTC** neu.

---

## 16. Events

| Event | Ab | Beschreibung |
|---|---|---|
| Börsen-Nachrichten | MVP | Abschnitt 10 |
| Server-Glück | MVP | gekauft (Robux) oder per Server-Glücksstern; alle auf dem Server profitieren, und der Name des Spenders erscheint im Chat |
| Wall-Street-Rausch (wöchentlich) | Update 2 | Jeden **Samstag 19:00 MEZ** (13:00 ET) für 30 Min. ×10 Glück für alle. Wirkt **über der Obergrenze**. Hugo kündigt es ab Freitag an |
| Großer Crash (Koop) | Update 3 | Zufällig ca. 1× pro Stunde: Der Server muss in 10 Min. gemeinsam 60 Min. Gesamteinkommen verdienen. Klappt es, bekommen alle einen Glückstrank und 1 Grünen Klee. Klappt es nicht: 5 Min. alle ×0,75 |
| Steuerprüfer | Update 3 | Erscheint zufällig im Büro. Wer ihn innerhalb von 10 s anklickt, bekommt eine Steuerrückzahlung. Keine Strafe |
| Saison-Events | Update 3+ | Weihnachten (Weihnachts-Elf-Buchhalter, Legendär), Halloween (Vampir-Bankier, Mythisch), Ostern (Osterhasen-Broker, Legendär), Sommer (Surf-Investor, Mythisch). Saison-Mitarbeiter stecken nur während des Events in den Deal-Koffern, **kommen jedes Jahr wieder** und geben keinen Sammelbuch-Glück-Bonus. Im Dezember stehen ein riesiger Weihnachtsbaum und eine Eisbahn auf dem Wall-Street-Platz |
| Silvester „Ball Drop" | Update 3+ | Am 31.12. Countdown auf dem Wall-Street-Platz, eine Leuchtkugel senkt sich. Um Mitternacht (einmal MEZ, einmal ET) Feuerwerk und 15 Min. ×5 Glück für alle (über der Obergrenze) |

---

## 17. Animationen

### Grundform: Deal-Koffer mit Kurspfeil

1. Ein Koffer (passend zur Koffer-Stufe) landet auf dem Chef-Schreibtisch.
2. Die Schlösser springen auf („Klick-Klick"), der Deckel öffnet sich.
3. Ein **Kurspfeil** schießt aus dem Koffer nach oben. **Je höher er fliegt, desto seltener der Mitarbeiter.** Auf der Spitze erscheint die Aktienkarte des Mitarbeiters mit seinem Börsenkürzel, dann springt der Mitarbeiter heraus.

- **Der Pfeil zeigt nur das echte Ergebnis.** Er steigt gleichmäßig bis zur Höhe des Ergebnisses: kein Absturz, kein „Fast-Treffer", keine Multiplikator-Zahlen am Pfeil (sonst erinnert er an Crash-Glücksspiele).
- **Mehrfach-Deal:** 5 bzw. 10 Koffer stehen nebeneinander und öffnen sich gleichzeitig. Nur der höchste Pfeil bekommt die volle Animation.
- **Klee:** Der Klee klebt als Aufkleber auf dem Schloss; der Koffer leuchtet grün, gold oder diamant.

**Regel: Jede Animation passt zu ihrer Stufe. Nichts ist größer als seine Stufe.**

| Ebene | Seltenheiten | Animation | Dauer |
|---|---|---|---|
| 0 | Gewöhnlich, Ungewöhnlich, Selten | Bei Auto-Invest nur eine Zeile im Feed („+ Buchhalter"). Manuell: Koffer springt auf, kleiner Pfeil, Karte, leiser Klick | 0,3 s |
| 1 | Episch, Legendär | Der Pfeil steigt höher, lila bzw. gold, ein paar Geldscheine flattern heraus, kurzes „Pling". Kein Konfetti, kein Wackeln | 0,5–1 s |
| 2 | Mythisch, Geheim | Der Pfeil durchbricht den Rahmen des Charts, Funken. Geheim: Der Koffer verwandelt sich in einen Mini-Tresor, der aufschwingt; Meldung im Server-Chat | 1,5–2 s |
| 3 | Göttlich, Kosmisch | Der Pfeil schießt aus dem Büro in den Himmel, alle auf dem Server sehen ihn. Göttlich: goldener Lichtstrahl, der Himmel wird 10 s golden. Kosmisch: Der Pfeil fliegt bis zum Mond („To the moon!"). Banner für den Server | 3–5 s |
| 4 | Ewig, ??? | Ewig: Der Pfeil zerbricht die Zeit (alle Bildschirme grau, die Farbe kehrt vom Büro aus zurück). ???: Der Pfeil glitcht auf allen Servern, die Statue erscheint auf dem Wall-Street-Platz | 6–10 s |

- **Einstellungen:**
  - „Animation ab Stufe …": Standard „ab Mythisch";
  - „Animationen überspringen".

### Figuren und Bewegung (im Prototyp fertig)

- Alle Figuren haben das **R15-Skelett** mit 15 Gelenken und denselben Namen wie in Roblox.
- **Grundbewegung:** Stehen, Gehen, Rennen, Springen, Fallen und Landen gehen weich ineinander über. Die Füße bleiben beim Gehen am Boden, der Körper lehnt sich in Kurven, der Kopf schaut zum nächsten Ziel.
- **Neuer Mitarbeiter:** springt aus dem Koffer, landet, grüßt oder jubelt je nach Stufe, rennt zu seinem Schreibtisch und setzt sich. Gehört er in ein oberes Stockwerk, nimmt er den Aufzug.
- **Am Schreibtisch:** tippen, Maus, lesen, nachdenken, Kaffee trinken, telefonieren, Tablet, strecken, einnicken. Bei guten Nachrichten jubelt das Team, beim Crash schlägt es die Hände vors Gesicht.
- **Emotes für Spieler:** Winken, Tanzen, Roboter, Jubeln, Daumen hoch, Sitzen, Power, Geldregen (Taste G oder Smiley-Knopf).
- **Quellen:** CC0-Bewegungen (KayKit Adventurers, RobotExpressive), der Tanz ist eigen. Die Daten für Roblox liegen in `tools/clips.json`.

### Weitere Animationen

| Moment | Animation |
|---|---|
| Arbeit am Schreibtisch | tippen, Kaffee trinken; „+25 $" steigt auf; seltene Mitarbeiter haben eine Aura |
| Geld | Münzen fliegen zum Geldzähler, der sichtbar hochzählt |
| Klee gefunden | „+🍀" springt über dem Mitarbeiter hoch (Gold/Diamant größer) |
| Börsen-Nachricht | Laufband, Hugo springt als Nachrichtensprecher ins Bild, Mitarbeiter leuchten grün ↑ oder rot ↓ |
| Börsengang | Börsenglocke läutet, Aktien fliegen ins Inventar; das Gebäude wächst mit Baugerüst; bei einem neuen Stadtteil fährt ein Umzugswagen vor und das Grundstück verwandelt sich |
| Verschmelzen | 3 Karten fliegen zusammen, Lichtblitz, neue Karte mit Stern |
| Mutation | Goldfarbe wird aufgesprüht, Diamant-Kristalle wachsen, Regenbogen-Welle |
| Gegenstand | kleines Paket fällt herunter und öffnet sich |
| Upgrade | Knopf pulsiert, „Level Up"-Klang; bei Stufe 10/25/50 größerer Effekt |
| Erfolg | Abzeichen fliegt von unten ins Bild |
| Bestenliste | neue Top-3-Platzierung: kurzer Kronen-Effekt |

**Technik:**
- Benutzeroberfläche: `TweenService`
- Effekte: `ParticleEmitter`, `Beam`, `Lighting`
- Figuren: Animation Editor
- Kamera: Tweens auf `CurrentCamera`
- Meldungen für alle Server: `MessagingService`

---

## 18. Sounds und Musik

- **Musik:**
  - Büro und Plaza: ruhiger Lofi-/Jazz-Loop;
  - Events: schnellere Variante;
  - ???-Treffer: eigener kurzer Glitch-Song.
- **Klänge:**
  - Koffer-Klick (Schlösser);
  - „Pling" in 4 Stufen (je seltener, desto heller und länger);
  - Server-Fanfare (ab Geheim);
  - Münz-Ticken;
  - Börsen-Jingle;
  - Börsenglocke;
  - „Level Up";
  - Klee-Fund (3 Varianten).
- **Quelle:** nur lizenzfreie Audio-Dateien aus dem Roblox Creator Store oder eigene Aufnahmen.
- **Einstellungen:** getrennte Lautstärke für Musik und Effekte.

---

## 19. Fair-Play-Regeln

- ❌ **Kein Einsatz, keine Casino-Optik.** Deals sind kostenlos. Der Deal-Koffer ist kein Glücksrad und kein Spielautomat, und es gibt keine Chips. Auf Englisch heißt er „Briefcase" oder „Deal", **nie „Case"** (sonst Verwechslung mit Kisten-Glücksspiel aus anderen Spielen).
- ❌ **Keine Deals für Robux.** Robux kaufen nur Boosts, und deren Wirkung wird vor dem Kauf mit Zahlen erklärt.
- ❌ **Kein Zeitdruck beim Kaufen.** Keine Countdown-Angebote. Das Starterpaket ist einmalig, aber ohne Zeitlimit.
- ❌ **Keine Strafe fürs Nicht-Spielen.** Mitarbeiter verlieren nichts, und die tägliche Serie pausiert nur.
- ❌ **Keine vorgetäuschten Fast-Treffer** in Animationen.
- ❌ **Keine Zwischenwährung, die Robux-Preise versteckt.**
- ❌ **Klee wird nie für Robux verkauft.**
- ✅ **Alle Chancen sind sichtbar:** Mitarbeiter, Mutationen, Gegenstände, Klee, Börsen-Shop.
- ✅ **Bestenlisten-Belohnungen sind nur kosmetisch.**
- ✅ **Benachrichtigungen sparsam:** nur bei Events oder wenn ein Freund online kommt.

---

## 20. Einnahmen und Robux-Preise

### Gamepässe (einmal kaufen)

| Gamepass (DE / EN) | Wirkung | Preis (Robux) |
|---|---|---|
| **Mega-Deal ×10** / Mega Deal x10 | Jeder Deal bringt 10 Mitarbeiter (ersetzt das Upgrade Mehrfach-Deal) | **600** |
| VIP | Einkommen ×1,5, VIP-Tag im Chat, VIP-Bereich auf der Plaza | 133 |
| Glück ×1,5 / Luck x1.5 | Dauerhaft ×1,5 Glück (innerhalb der Obergrenze) | 133 |
| 2× Geld / 2x Cash | Dauerhaft doppeltes Einkommen | 100 |
| +1 Glücksbringer-Slot / +1 Charm Slot | 3. Slot für Glücksbringer | 66 |
| +5 Schreibtische / +5 Desks | Jedes Büro startet mit 10 statt 5 Schreibtischen, auch nach dem Börsengang (bis zum Platz im Gebäude) | 66 |
| Auto-Verschmelzen / Auto Merge | Verschmilzt automatisch (gesperrte Mitarbeiter ausgenommen) | 50 |
| Offline ×2 / Offline x2 | Offline-Einkommen 100 % statt 50 % | 50 |
| Schnelle Deals / Fast Deals | Wartezeit −30 % | 33 |
| *Update 3:* +2 Recruiter-Tische | 2 zusätzliche Plätze in der Personalabteilung | 83 |

### Einmalkäufe (Developer Products)

| Produkt | Inhalt | Preis (Robux) |
|---|---|---|
| Starterpaket / Starter Pack | Glückskatze (+10 % Einkommen, dauerhaft), 3 Glückstränke, 5 Kaffee, Titel „Gründer". Einmal kaufbar, ohne Zeitlimit | 33 |
| Glückstrank / Luck Potion | ×2 Glück, 15 Min. | 16 |
| Server-Glück ×2 / Server Luck x2 | ×2 Glück für alle auf dem Server, 15 Min. | 33 |
| Server-Glück ×5 / Server Luck x5 | ×5 Glück für alle auf dem Server, 30 Min. | 133 |
| Geldpaket S / Cash Pack S | 30 Min. Einkommen | 16 |
| Geldpaket M / Cash Pack M | 2 Std. Einkommen | 50 |
| Geldpaket L / Cash Pack L | 8 Std. Einkommen | 133 |

### Weitere Einnahmen

- **Private Server:** 33 Robux pro Monat.
- **Invest-Pass (ab ca. 1.000 Spielern pro Tag):**
  - Premium-Spur für 100 Robux; die kostenlose Spur gibt es für alle;
  - 30 Stufen, 4 Wochen;
  - Belohnungen stehen fest: ein Pass-Mitarbeiter (schön, aber nicht der stärkste), Gegenstände, Aktien, Deko, ein Titel.
- **Creator Rewards:** Roblox zahlt für die Aktivität der Spieler.
- **Werbung gegen Belohnung:** Belohnung 1 Glückstrank, sobald das Spiel die Voraussetzungen erfüllt.

### Rechnung

- **Gebühr:** Roblox behält 30 % jedes Verkaufs.
- **Auszahlung (DevEx):** 0,0038 $ pro Robux, ab 30.000 Robux. Voraussetzungen: mindestens 13 Jahre alt, bestätigte E-Mail-Adresse, Steuerformular.
- **Annahme:** Niedrige Preise sorgen für mehr Käufer (Ziel: 3 %).
- **Beispiel:**
  - 1.000 Spieler pro Tag × 3 % × Ø 60 Robux ≈ 1.800 Robux;
  - davon 1.260 nach der Gebühr;
  - das sind **≈ 4,80 $ pro Tag, ≈ 144 $ im Monat**;
  - bei 10.000 Spielern pro Tag ≈ 1.440 $ im Monat.

---

## 21. Roblox-Regeln (Checkliste)

- [ ] **Chancen bei Robux-Boosts.** Sobald Robux die Chancen beeinflussen (Glückstrank, Server-Glück, Geldpakete), werden die Chancen in **Prozent** angezeigt und ergeben zusammen **genau 100 %**.
- [ ] **Wirkung vor dem Kauf.** Die Wirkung von Glücks-Boosts wird vor dem Kauf mit Zahlen erklärt, und die Chancen werden live aktualisiert, solange ein Boost wirkt.
- [ ] **Länder mit Einschränkungen.** `PolicyService` → `ArePaidRandomItemsRestricted`: Betroffene Spieler sehen keine bezahlten Glücks-Produkte (Glückstrank, Server-Glück).
- [ ] **Kein simuliertes Glücksspiel.** Kein Einsatz, keine Casino-Optik.
- [ ] **Keine echten Marken, keine echten Namen und Fotos.** Bekannte Unternehmer nur als Parodie mit erfundenem Namen (Legenden im Turm), vor dem Launch noch einmal mit den aktuellen Community Standards vergleichen. **Keine Politiker:** Roblox verbietet heutige und kürzliche Amtsträger. Deshalb heißt der ???-Mitarbeiter „Weltkonzern", nicht „Monopoly".
- [ ] **Börsenkürzel nur erfunden**, immer mit Spiel-Präfix „IR:". Vor dem Launch prüfen, dass kein Kürzel wie eine bekannte echte Firma wirkt.
- [ ] **Auf Englisch nie „Case"** für den Deal-Koffer (Verwechslung mit Kisten-Glücksspiel), sondern „Briefcase" oder „Deal".
- [ ] **New York nur erfunden nachbauen.** Keine 1:1-Wahrzeichen, keine echten Logos (auch nicht von U-Bahn, Taxis oder Börse), Leuchtreklamen nur mit erfundenen Marken.
- [ ] **Keine Krypto- oder NFT-Bezüge.**
- [ ] **Fragebogen** zur Altersfreigabe ehrlich ausfüllen.
- [ ] **Handel (Update 2)** nur mit Mitarbeitern, nie gegen Robux.

---

## 22. Technik

### Aufbau

**Server (ServerScriptService):**

| Modul | Aufgabe |
|---|---|
| DataService | Spielstand mit ProfileStore laden und speichern, Versionierung |
| DealService | Deals, Glücksformel, Garantie, Mutationen, Bonus-Gegenstände, Wartezeit |
| CloverService | Klee-Prüfung 1× pro Minute für alle Mitarbeiter am Schreibtisch; offline nachrechnen |
| EconomyService | Einkommen, Multiplikatoren, Offline-Einkommen |
| UpgradeService | Geld- und Aktien-Upgrades |
| MarketService | Börsen-Nachrichten, Börsen-Shop |
| RebirthService | Börsengang |
| ProgressService | Sammelbuch, Erfolge, Titel |
| DailyService | tägliche Belohnung, Tagesaufgaben |
| TutorialService | Tutorial-Schritte, Funnel-Ereignisse |
| LeaderboardService | Bestenlisten (Server + global) |
| PurchaseService | `ProcessReceipt`, Gamepässe, `PolicyService` |
| AnnouncementService | Meldungen an Server und alle Server (`MessagingService`) |
| AnalyticsWrapper | `AnalyticsService`: Onboarding-Funnel, Economy- und Progression-Events |

**Gemeinsam (ReplicatedStorage):**
- Config-Module: Mitarbeiter, Seltenheiten, Upgrades, Gegenstände, Nachrichten, Aufgaben, Erfolge, Preise, Animations-Ebenen.
- Zahlenformatierung: 1K, 1M, 1B, 1T, 1Qa …

**Client:**
- UI-Controller;
- Animations-Controller (Koffer und Kurspfeil, Effekt-Warteschlange);
- Sound-Controller.

### Spielstand (Schema)

```lua
{
  version = 1,
  cash = 0, lifetimeEarned = 0, totalDeals = 0, playtimeSeconds = 0,
  units = { [uid] = { id = "banker_cat", mutation = 0, stars = 0, locked = false } },
  desks = { uid, uid, ... },
  upgrades = { luck = 0, autoInvest = false, dealSpeed = 0, desks = 0,
               multiDeal = 0, pity = 0, itemChance = 0, offlineTime = 0 },
  shares = 0,
  shareUpgrades = { income = 0, cloverFinder = 0, mutation = 0, startCash = 0 },
  items = { coffee = 0, luckPotion = 0, ... },
  clovers = { green = 0, gold = 0, diamond = 0, mythical = 0 },
  charms = { owned = {}, equipped = {} },
  decor = {},
  rebirths = 0, talentTier = 1,
  pity = { epic = 0, legendary = 0 },
  index = { [unitId] = true },
  achievements = {}, title = nil,
  daily = { day = 1, lastClaim = 0 },
  quests = { date = "", list = {} },
  rarest = 0,
  tutorialStep = 0,
  lastOnline = 0,
  settings = { animThreshold = 6, skipAnim = false, autoPlace = true,
               autoSell = {}, musicVol = 0.5, sfxVol = 0.8 },
}
```

### Sicherheit

- **Alles Zufällige auf dem Server.** Deals, Klee, Mutationen, Gegenstände und Shop-Bestand berechnet **nur der Server**. Der Client schickt nur Wünsche (RemoteEvents), etwa „Invest", „Platzieren", „Klee benutzen" oder „Upgrade kaufen".
- **Wartezeit auf dem Server.** Deal-Anfragen, die schneller als die Wartezeit kommen, werden ignoriert.
- **Bestenlisten** werden nur aus Server-Werten geschrieben. Ein Ausreißer-Check markiert z. B. mehr Deals pro Stunde als technisch möglich.
- **`ProcessReceipt`:** Kauf-ID speichern, damit nichts doppelt oder gar nicht gutgeschrieben wird.

### Bestenlisten (technisch)

- **Speicher:** je Liste ein `OrderedDataStore`. Wochenlisten mit Schlüssel `Deals_W2026-51` usw.
- **Schreiben:** alle 5 Minuten und beim Verlassen.
- **Lesen:** Top 100 alle 2 Minuten pro Server.
- **Server-Listen:** live aus den Spielständen der Spieler auf dem Server.

### Leistung

- **Auto-Invest:** Ergebnisse gebündelt senden (z. B. alle 0,5 s).
- **Effekte:** nur ab der eingestellten Animations-Ebene.
- **Klee-Prüfung:** einmal pro Minute für alle Spieler gesammelt.

---

## 23. Zeitplan, Launch, Kennzahlen

### MVP (Woche 1–4)

| Woche | Inhalt |
|---|---|
| 1 | Karte, Grundstücke, Spielstand, Deal-System mit Glücksformel und Chancen-Anzeige, 38 Mitarbeiter (Platzhalter-Modelle), Schreibtische, Einkommen |
| 2 | Klee-System, Mutationen, Sterne, Inventar, Gegenstände, Werkstatt, alle Geld-Upgrades, Auto-Invest |
| 3 | Börsen-Nachrichten, Börsengang, Aktien-Upgrades, Koffer-Stufen, Sammelbuch, Erfolge, tägliche Belohnung, Aufgaben, **Bestenlisten** |
| 4 | **Tutorial**, Offline-Bericht, Gamepässe und Einmalkäufe, Animationen Ebene 0–4, Sounds, finale Modelle, Icon und Vorschaubild, Tests mit 5–10 neuen Spielern, Veröffentlichung |

### Updates (danach jede Woche etwas Neues)

1. **Update 1:** Börsen-Shop, Set-Boni nach Branchen (5 Mitarbeiter einer Branche am Schreibtisch = +20 % für diese Branche; Goldener Bulle + Bären-Boss = „Bullen- und Bärenmarkt" +50 %), neue Mitarbeiter.
2. **Update 2:** Handel (Mitarbeiter gegen Mitarbeiter, beide bestätigen, 5 s Wartezeit vor der endgültigen Bestätigung), Freunde-Bonus (+10 % Glück pro Freund auf dem Server, max. +50 %), Wall-Street-Rausch.
3. **Update 3:**
   - **Personalabteilung:** Recruiter-Tische, Mitarbeiter machen selbst Deals mit eigenem Glück (Gewöhnlich ×1 … ??? ×50) statt Geld zu verdienen.
   - **Fähigkeiten ab Episch.** Beispiele:
     - Anwalt-Fuchs: 5 % Chance auf einen Gratis-Deal;
     - Der Wal: +10 % für die eigene Branche;
     - Zinseszins-Zauberer: +10 % Offline-Einkommen;
     - König Midas: 1 % Gold-Mutation pro Deal;
     - Die Unsichtbare Hand: immun gegen negative Nachrichten.
   - **Events:** Großer Crash, Steuerprüfer, erstes Saison-Event.
4. **Update 4:** Fusions-Labor. Geheime Rezepte aus 3 bestimmten Mitarbeitern ergeben einzigartige Mitarbeiter, z. B. Hamster-Trader + Broker + Bankier-Katze = „Hamster-Bankier".
5. **Danach:**
   - Invest-Pass;
   - Holding (nach 10 Börsengängen: tieferer Neustart, größere Boni);
   - „Feindliche Übernahme" als freiwilliger Modus (nur Spieler, die ihn aktivieren, können sich gegenseitig Mitarbeiter abwerben);
   - Firmen-Fusion mit Freunden.

### Launch und Werbung

- **Vorab:** Discord-Server und Roblox-Gruppe einrichten. Gruppen-Bonus: +10 % Glück für Mitglieder.
- **Start:** kleine Anzeigen in Roblox (Sponsored). Spieler aus Werbung zählen nicht für die Empfehlungen – Werbung bringt die ersten Spieler, Empfehlungen kommen durch gute Bindung.
- **Inhalte:** TikTok und Shorts mit Diamant-Klee-Momenten, seltenen Deals und dem Börsengang.
- **Codes:** Discord, Gruppe, Like-Ziele („Bei 1.000 Likes kommt ein neuer Code").

### Kennzahlen

| Kennzahl | Ziel |
|---|---|
| Abbruch beim ersten Spielen (< 60 s und 61–180 s) | so niedrig wie möglich – wichtigste Kennzahl am Anfang |
| Tutorial abgeschlossen | ≥ 80 % |
| Auto-Invest gekauft nach 2 Min. | ≥ 90 % |
| Wiederkommen Tag 1 (D1) | ≥ 25–30 % |
| Wiederkommen Tag 7 / Tag 28 | steigend |
| Spieltage pro Spieler (28 Tage) | steigend |
| Spielzeit pro Spieler und Tag | bis ~60 Min. |
| Anteil der Käufer | ≥ 3 % |

**Reihenfolge:**
1. zuerst den Einstieg verbessern;
2. dann das Wiederkommen;
3. erst danach den Shop.

Änderungen immer mit Zahlen prüfen, nicht nach Gefühl.

---

## 24. Nächster Schritt: UI

**Alles andere ist festgelegt. Zu besprechen sind diese Bildschirme**, gestaltet für das Handy zuerst:

1. **HUD** (erster Entwurf fertig: Design „Investor RNG – HUD"): Geld, $/s, Glück (mit Obergrenze), Garantie-Zähler, INVEST-Knopf, Auto-Invest-Schalter, Deal-Feed
2. **Klee-Leiste:** Anzahl je Sorte, Klee aktivieren
3. **Chancen-Fenster:** Live-Prozente aller Stufen und Boosts
4. **Mitarbeiter und Inventar:** Sortieren, Filtern, Sperren, Verschmelzen, „Beste einsetzen"
5. **Upgrades:** Geld-Upgrades und Aktien-Upgrades
6. **Gegenstände, Glücksbringer, Werkstatt**
7. **Sammelbuch**
8. **Börsen-Nachrichten:** Laufband, Hugo-Einblendung, Markierungen an Mitarbeitern
9. **Börsen-Shop** (Update 1)
10. **Börsengang-Fenster** mit Warnung
11. **Robux-Shop:** Gamepässe und Einmalkäufe
12. **Bestenlisten:** Server, Allzeit, Woche
13. **Tägliche Belohnung und Tagesaufgaben**
14. **Erfolge und Titel**
15. **Offline-Bericht**
16. **Tutorial-Einblendungen:** Pfeile, Hugo-Sprechblasen
17. **Einstellungen:** Animationen, Auto-Platzieren, Auto-Verkauf, Lautstärke
18. **Handel** (Update 2)

---

## 25. Entscheidungen (Log)

| # | Entscheidung |
|---|---|
| 1 | Deals sind kostenlos (Wartezeit 1,5 s → 0,66 s); Geld ist für Upgrades, Schreibtische, Shop und Börsengang |
| 2 | Auto-Invest kostet 1.000 $, Hugo zeigt direkt nach dem Tutorial darauf; höchstens 2 Min. manuell klicken |
| 3 | Upgrade-Preise: Startpreis × Faktor^(Stufe − 1) – erst billig, dann teurer |
| 4 | 11 Seltenheiten bis „???" (1 zu 100 Mio.), 38 Mitarbeiter, 5 Branchen |
| 5 | Glücksklee: passiv, nur Mitarbeiter am Schreibtisch, 3 Sorten (×250 / ×5.000 / ×100.000), Chance hängt von der Seltenheit ab |
| 6 | Klee gilt für 1 Deal, ignoriert die Obergrenze, bleibt beim Börsengang, wird nie verkauft |
| 7 | Börsengang: Geld, Verbrauchsgegenstände und alle Geld-Upgrades werden zurückgesetzt; Mitarbeiter, Klee, Glücksbringer und Deko bleiben |
| 8 | Animationen passen zur Stufe; Grundform ist der Deal-Koffer mit Kurspfeil |
| 9 | Statt Glücksrad: **Deal-Koffer mit Kurspfeil**, Knopf „INVEST" (keine Casino-Optik; auf Englisch nie „Case") |
| 10 | Mehrfach-Deal: Upgrade bis ×5; Gamepass „Mega-Deal ×10" für 600 Robux |
| 11 | Alle übrigen Robux-Preise sind ein Drittel der ursprünglichen Planung |
| 12 | Bestenlisten: Deals, seltenster Mitarbeiter, Geld (insgesamt verdient), Spielzeit; Server + global; Belohnungen nur kosmetisch |
| 13 | Ziel ist „täglich wiederkommen", nicht „stundenlang bleiben" |
| 14 | Kein Festgeld (Roblox-Spieler mögen keine Timer) |
| 15 | Kein Aufleveln von Mitarbeitern mit Geld – Fortschritt über Mutationen und Sterne |
| 16 | ???-Mitarbeiter heißt „Der Weltkonzern / The Megacorp" („Monopoly" ist eine Marke) |
| 17 | Starterpaket ohne Zeitlimit; tägliche Serie pausiert statt zurückzusetzen |
| 18 | MVP: Deal-System, Klee, Upgrades, Garantie, Nachrichten, Börsengang, Sammelbuch, Erfolge, Bestenlisten, Tutorial; Personalabteilung und Fusions-Labor als Updates |
| 19 | Invest-Pass erst ab ca. 1.000 Spielern pro Tag; kein Abo |
| 20 | „Feindliche Übernahme" nur später und nur als freiwilliger Modus |
| 21 | 8 Spieler pro Server; Englisch als Hauptsprache |
| 22 | Saison-Mitarbeiter kommen jedes Jahr wieder und geben keinen Sammelbuch-Bonus |
| 23 | Schauplatz New York: Start in einer Garage in Brooklyn, über Midtown bis an die Wall Street; ein gemeinsamer Wall-Street-Platz in der Mitte, jedes Grundstück zeigt den Stadtteil seines Besitzers |
| 24 | Silvester-Event „Ball Drop" auf dem Wall-Street-Platz |
| 25 | Begriffe: Knopf „INVEST", „Auto-Invest", „Mehrfach-Deal" (Upgrade bis ×5), Gamepass „Mega-Deal ×10" (600 Robux), Koffer-Stufen Leder → Alu → Gold → Diamant → Wall Street |
| 26 | Jeder Mitarbeiter hat ein erfundenes Börsenkürzel (Spiel-Börse „IR"); das Sammelbuch sieht aus wie ein Aktien-Depot |
| 27 | „Excel-Nerd" heißt jetzt „Tabellen-Nerd" („Excel" ist eine Marke) |
| 28 | Karte: Zwischen Wall-Street-Platz und Grundstücken liegen zwei Reihen Häuserblocks und eine Fußgängerpromenade; zu Fuß dauert der Weg etwa 10 Sekunden. Deshalb lohnt sich die U-Bahn (ein Eingang auf jedem Grundstück und auf dem Platz, kurze Fahrt mit Ladebild) |
| 29 | Tutorial mit Spotlight: Der Bildschirm wird abgedunkelt, nur das Ziel bleibt hell und anklickbar, eine Hand zeigt darauf, Hugo sagt einen kurzen Satz. Ein Schritt = eine Aktion |
| 30 | HUD für das Handy zuerst: große Knöpfe, kurze Texte, jede Anzeige hat einen festen Platz, nichts überlappt; offene Fenster blenden das HUD aus |
| 31 | Geld-Upgrades nach jedem Börsengang ×15 teurer; jeder Börsengang bringt ein eigenes Gebäude außen und innen (11 Stufen von der Garage bis zur Wall-Street-Zentrale) |
| 32 | Tempo per Wirtschafts-Simulation: Auto-Invest nach ~1 Min., 1. Börsengang nach ~15–25 Min., 2. nach ~1 Std., 3. nach 2–4 Std.; Börsengang-Ziel 100 Mio. $ × 15^(Nr. − 1) |
| 33 | Alle Etagen sind nutzbar: Lobby 12 Schreibtische, jede Etage 8, Aufzug in der Lobby; der Börsengang bringt Etagen und damit Platz (12 in der Garage bis 108 in der Zentrale) |
| 34 | Turm: 100 Etagen, danach Endless bis zur Niederlage; AUTO für AFK, eigenes Tippen bleibt stärker |
| 35 | Personalabteilung, Fusions-Labor, Invest Pass, Holding und freiwillige Übernahme sind im Prototyp spielbar |
| 36 | Legenden im Turm sind Parodien von Unternehmern; keine Politiker und keine Straftäter |
| 37 | Eine Stunde Spielzeit am Tag gibt 1 Diamant-Klee |
| 38 | Das Aussehen wird erst in Roblox fertig gemacht; alle Wünsche stehen in `docs/roblox-design.md` |
| 39 | Große Funde sollen vom Klee kommen: Klee deutlich stärker, Mythisch und seltener ohne Klee etwa halb so oft |
| 40 | Vierter Klee „Mythical Clover": rot, ×1.000.000 Glück, immer mindestens Geheim. Arbeiter finden ihn fast nie (1.000-mal seltener als einen grünen), sicher gibt es ihn aus 10 Diamant-Klee in der Werkstatt |
| 41 | Ab Geheim wird der Bildschirm ganz schwarz und verrät die Seltenheit nicht. Jeder Mitarbeiter ab Geheim hat eine eigene Szene |
| 42 | Tutorial nur noch 5 Schritte, etwa 40 Sekunden; alles andere erklärt Hugo später einmal, wenn man es braucht |
| 43 | Menüs sind bunt: jedes Fenster und jede Karte hat eine kräftige Farbe, Items sind glänzende 3D-Bilder |

---

## 26. Roblox-Dokumentation

- [Paid Random Items – Regeln](https://create.roblox.com/docs/production/monetization/paid-random-items)
- [Monetarisierung](https://create.roblox.com/docs/production/monetization)
- [Developer Exchange (DevEx)](https://create.roblox.com/docs/production/monetization/developer-exchange)
- [Discovery – Empfehlungen](https://create.roblox.com/docs/discovery)
- [Discovery FAQ](https://create.roblox.com/docs/discovery-faq)
- [Roblox Rules of Conduct](https://en.help.roblox.com/hc/en-us/articles/203313410-Roblox-Rules-of-Conduct)
