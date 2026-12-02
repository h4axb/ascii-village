# Umsetzungsplan · Crafting-Panel, neue Version (Ref-Mix)

**Version 3 · Stand: Panel v87 + Lade-Bauplan (Silhouette).** Noch nichts davon ist im Spiel.

Das Crafting-Panel wird als **neue Version neben den bestehenden** gebaut, in einem Durchgang:
- `/0` bis `/3` und die Nutzertests bleiben unverändert.
- Die neue Version bekommt einen eigenen Schalter, die Empfehlung ist ein eigener Link (siehe Abschnitt 6).
- Was danach am Design noch geändert wird, kommt hier hinein und wird mitgebaut.

## Zielbilder (Referenz für den Einbau)

| Teil | Mockup | Werte / Quelle |
|---|---|---|
| **Panel mit Chat** | `crafting-panel-ref-mix-v90.png` (v87 + Geld-Kante als Drop-Shadow, Chat läuft hinter der Eingabe natürlich weiter, Craft-Button mit Kante; Code `quelle-v87/mockup-v90.cjs`) | `quelle-v87/`: `basis-look.css` + Overrides und Layout-Schritte in `mockup-v87.cjs` (der Abschnitt „FINAL“ gilt zuletzt) |
| Geldanzeige (Zoom) | `geld-anzeige-v86.png` | Werte unten in Abschnitt 1 |
| Chat-Bubble | `design/crafting-specs/bubble/bubble-plain.svg` | Ohr-Pfad aus der Referenz angepasst (`ohr-fit.py`, `ohr-scan.json`) |
| Lade-Panel | `bauplan-silhouette.html` / `.gif` / `.mp4` / `-frames.png` | Konstanten oben im Script des HTML |
| Avatare | `design/avatars/mitchy.svg`, `player.svg` | Erzeugung: `design/avatars/make-avatars.cjs` (Parameter siehe Abschnitt 2) |
| Icons | `design/icons/coin-bag.svg` | Münzbeutel der Geldanzeige |
| Startbildschirm | `startscreen-teile/startscreen-pixeltitel-desktop.png` / `-mobile.png` (vorher: `startscreen-aktuell.png`) | `quelle-v87/startscreen-pixeltitel.cjs`; Werte in Abschnitt 1b |
| SVG-Bausteine | `design/crafting-specs/svg-export/` | Avatare, Bubbles, Hintergrund als einzelne SVGs (Stand v68, Maße wie v87) |

Nur noch Verlauf: v2 bis v86 und Varianten (`-streifen`, `-punkte`), `craft-button*.png`, `bauplan-loading.*`. Der Styleguide `styleguide-crafting-v13.*` zeigt noch den alten Stand v13.

---

## 1. Panel-Look

Alle Regeln gelten nur für die neue Version, etwa unter einer eigenen Klasse wie `.cw3.is-v2` bzw. dem Overlay der neuen Version. So bleiben die gemeinsamen `ds-*`-Bausteine für Shop, `MitchyTalk` und die alten Varianten unverändert. Ort: `src/ui/ui.css` (Bereich Workshop).

**Hintergrund und Rahmen**
- **Hintergrund:** eine Ebene über den ganzen Bildschirm, `rgba(28, 28, 26, 0.2)` mit `blur(6px)`. Das Sheet bekommt keine eigene Fläche und keinen Blur.
- **Chat-Rahmen:** **keine Kontur**, kein Schatten, keine Eckklammern.
  - Creme `rgba(246, 241, 227, 0.94)`, Radius 24.
  - Karo-Raster: Linien 1,5 px alle 22 px in Sand `rgba(214, 160, 92, 0.18)`, waagerecht und senkrecht.
  - Darüber ein radialer Creme-Verlauf von der Mitte zum Rand: 0 % in der Mitte, 20 % bei 40 %, 60 % bei 75 %, 92 % am Rand.
  - Padding unten 36 px für den Streifen unter der Eingabe (siehe „Chat-Verlauf“).

**Ecken-Buttons und Lasche** (alle Buttergelb `#ffda6e`, ohne Rand)
- **Zurück, X:** Radius 12, Icon Ocker `#c0983f`, harte Kante unten rechts `box-shadow: 2px 3px 0 #8a6a24`.
- **Verlauf-Lasche:** 48 × 74, Icon 30 px `#c0983f`, Radius 0 12 12 0, Kerbe unten, `top: 32px`. Kante `drop-shadow(2px 3px 0 #8a6a24)` auf einer Hülle um die Lasche (nicht auf der Lasche selbst, sonst schneidet die Kerbe die Kante ab).
- **Geldanzeige:**
  - Pille `#ffda6e`, rechts voll rund (`999px`), harte Kante `2px 3px 0 #8a6a24` (wie Zurück/X), **als `filter: drop-shadow` auf Pille + Beutel zusammen**: die Kante läuft außen um den Beutel und verbindet sich mit der Kante der Pille, ohne zwischen Beutel und Pille einzuschneiden; Padding 56 links, 20 rechts, min. 118 breit.
  - Münzbeutel `design/icons/coin-bag.svg`, 64 × 68, ragt links über die Pille (`left: -22px`, vertikal 44 %).
  - Zahl: Fredoka 500, 20 px, Ocker `#c0983f`, ohne Kontur.
  - Glanzlinie: 2,5 px `rgba(255, 251, 233, 0.95)`, innen an der Oberkante ab hinter dem Beutel (`left: 14px`, `top: 3.5px`), läuft durch die rechte Rundung bis zur halben Höhe und endet dort hart.
  - **Gilt überall, wo Geld steht:** im Crafting-Panel, in Inventar und Shop (`ds-currency`) und im HUD unten links (`hud-coins`): gleiche Pille, Beutel, Glanzlinie und Zahl (ohne den Doppelpunkt). Vorschau: `ui-vorschau/ui-4-inventar-neu.png`, `ui-1-welt-neu.png`.

**Chat**
- **Bubbles** (Form: `bubble-plain.svg`):
  - Rundrechteck Radius 24, Padding 13 × 22, kein Rand, kein Schatten, kein seitlicher Schweif.
  - Ohr oben an der Ecke: bei Mitchy links, beim Spieler gespiegelt rechts. Gleiche Farbe wie die Bubble.
  - Die Ohrspitze liegt auf halber Avatar-Höhe.
  - Fredoka 500, 16 px, Zeilenhöhe 24.

  | Sprecher | Fläche | Schrift | Namensschild |
  |---|---|---|---|
  | Mitchy | `#fffdf8` | `#4a3a30` | `#f0913f`, oben links, −3,5° |
  | Spieler | `#ffffff` | `#4a3a30` | `#6dbb5c`, oben rechts, +3,5° |

- **Namensschild** auf jeder Chat-Bubble (nicht auf der Ergebnis-Karte; keine Namen mehr unter den Avataren):
  - Pille 25 px hoch, Padding 0 24, Radius rund, `top: -17px`, 22 px vom Rand.
  - Fredoka 600, 13,5 px, weiß.
- **Ergebnis-Karte** (keine Bubble, kein Ohr, kein Schild):
  - Fläche `#fff5ed`, Rand 2 px `#f3ddd5`, Radius 18, Padding 14 × 16.
  - Bildfläche `#fffdf8`, Rand `#f3ddd5`, Radius 14. Ihre Höhe gibt nach, damit über der Eingabe nichts abgeschnitten wird (im Mockup rund 152 px).
  - Name `#4a3a30`, Tag mit Rand `#d9c2b8`, Untertext `#8a7166`.
- **Abstände** (von sichtbarer Kante zu sichtbarer Kante, Schilder und Ohren zählen mit):

  | Abstand | Wert |
  |---|---|
  | Avatar zur Bubble | 10 px |
  | Nachrichten derselben Person | 14 px |
  | Sprecherwechsel | 24 px |
  | Ergebnis-Karte zur Folgefrage | 16 px |
  | Letzte Nachricht zur Eingabe | mindestens 16 px |

- **Chat-Verlauf und Anschnitt:**
  - Über der Eingabe wird **nie** etwas angeschnitten. Passt eine Nachricht nicht ganz hinein, steht sie dort nicht.
  - **Unter der Eingabe geht der Chat natürlich weiter (v90):** Die nächste Nachricht liegt genau an der Stelle, an der sie im Verlauf stünde, läuft hinter der Eingabe durch und kommt darunter wieder hervor (Streifen bis zum Rahmenrand, leicht in Creme ausgeblendet).
  - Beim Öffnen steht Mitchys erste Nachricht oben.

**Eingabe und Craft-Button**
- **Eingabe:**
  - Fläche `#fffcf6`, Rand 1,5 px `#c9a99c`, Radius 14, kein Außenring, keine Eckklammern.
  - Text und Platzhalter Fredoka 400, 16 px, `#9b8278`; Zähler Fredoka 13 px.
- **Craft-Button:** 170 × 58, Radius 22, ohne Rand; harte Kante `2px 3px 0`: aktiv `#8a6a24`, inaktiv abgeschwächt `#dcc07e`; nur Text „Craft it!“ (kein Hammer), Fredoka 500, 23 px.
  - Aktiv: `#ffda6e`, Schrift `#8a6a24`.
  - Inaktiv: `#f8e8b8`, Schrift `#c2a66c`, kein Klick-Cursor.

**Icons**
- Münzbeutel `design/icons/coin-bag.svg` statt der Pixel-Münze `ds-coin-icon`.
- Kein Hammer mehr im Craft-Button.

## 1b. Startbildschirm (Buttons im selben Designsystem)

Ort: `src/App.tsx` (Landing, `landing-option`, `landing-logo`, `landing-subtitle`), Regeln in `src/styles.css`. Titel und Buttons ändern sich, der Untertitel entfällt, der Hintergrund bleibt.

**Aktueller Stand (gilt):** Vorschau `startscreen-teile/startscreen-pixeltitel-desktop.png` und `-mobile.png`, Mockup-Code `quelle-v87/startscreen-pixeltitel.cjs`; Maße nach Ref `images/39.png`, umgerechnet auf 1440 × 900.

- **Titel „ASCIIA BAY“:** Schrift **16x8Pxl Sans** (corne2plum3, SIL OFL 1.1; `design/fonts/16x8pxl/`, Lizenzdatei mitliefern), einzeilig, Weiß `#ffffff`, ohne Kontur und Schatten, ohne Glättung (`-webkit-font-smoothing: none`).
  - Desktop: 176 px, Zeichenabstand 3 px, links 55 px, oben 58 px; Breite ≈ 705 px (≈ 49 % der Bildschirmbreite).
  - Mobil: 86 px, Zeichenabstand 1,5 px, waagerecht zentriert, oben 120 px.
  - Als Datei: `startscreen-teile/titel-asciia-bay-pixel.svg` (+ PNG), Erzeugung `quelle-v87/make-pixel-title.cjs`. Im Spiel als Webfont einbinden (`@font-face`) oder die SVG nutzen.
- **Untertitel „a cozy island“:** entfällt.
- **Buttons, Größe und Lage:** 308 × 66, Fredoka 500 22 px; Desktop links 65 px, Start oben 342 px, Abstand 22 px. Mobil 304 × 64, zentriert, Start oben 330 px, Abstand 20 px (die Figur bleibt frei).
- **Neigung (Tilt) je Button:** Start `rotate(2deg)`, Upload Save `rotate(-0.8deg)`, Export Save `rotate(1.5deg)` (positiv = im Uhrzeigersinn). Die harte Kante kippt mit.
  - Als Dateien: `startscreen-teile/button-*-gekippt.svg` (gerade: `button-*.svg`), Erzeugung `quelle-v87/make-start-buttons.cjs`.
- **Alle Buttons:** Radius 16, kein Rand; die Rautezeichen `◆` entfallen.
- **Start und Upload Save (neu, einheitlich gelb):** Buttergelb `#ffda6e`, Schrift Münz-Braun `#8a6a24`, harte Kante `2px 3px 0 #8a6a24` (wie Zurück/X im Panel). Start ist nicht mehr orange; die Auswahl zeigt nur der Pfeil links. Vorschau: `startscreen-ohne-titel-gelb.png`, `sheet-start-spiel-poster.png`, Mockup-Code `quelle-v87/startscreen-gelb-mockup.cjs`.
- **Nicht gewählte Buttons:** blass wie im Spiel (`#f8e8b8`, Schrift `#c2a66c`, ohne Kante); nur der gewählte (Hover / ↑↓) ist gelb mit Kante, der weiße Pfeil zeigt auf ihn.
- **Inaktiv (Export Save ohne Spielstand):** `#f8e8b8`, Schrift `#c2a66c`, ohne Kante (wie der inaktive Craft-Button).
- Die Auswahl per Tastatur (`.sel`, Pfeil links) bleibt wie heute.
- *Verlauf (ersetzt durch den Pixeltitel oben):* **Logo:** `design/logo/asciia-bay-logo.svg` (PNG daneben) ersetzt das bisherige Titelbild (`landing-logo`), Vorschau `startscreen-neu-logo.png`.
  - Kantige Buchstaben (Dela Gothic One, SIL OFL, als Pfade), jeder einzeln gedreht (−8° bis +8°), mit Abstand.
  - Weiße Kontur mit spitzen Ecken; Orange-Verlauf mit feiner Körnung, BAY heller; Blumen und Strahlen.
  - Erzeugung: `node design/logo/make-logo.cjs <DelaGothicOne.ttf>` (Drehung und Versatz je Buchstabe in `ROWS`).
  - **Variante 2** `design/logo/asciia-bay-title.svg` (Vorschau `startscreen-neu-titel.png`): Schreibschrift-„A“ (Pacifico) in Rot `#ea3f1c`, „sciia“ in Fredoka 600 Orange `#ffa42f`, „bay“ in Grün `#c6cf97`, eine gemeinsame weiße Kontur um den ganzen Titel, feine Körnung, Hammer im flachen 2D-Stil mit Strahlen, Funkelsterne in Rot, Orange und Blau `#9bb7d7`. Erzeugung: `make-logo-v2.cjs`. Welche Variante kommt, ist noch offen.
- Die Bestätigung „Start a new game?“ (`ds-panel`, `ds-action`) folgt beim Einbau denselben Farben: „Ja“ und „Abbrechen“ beide im Gelb der Buttons.

## 1c. Spielerfigur ohne Grauschleier (schon im Spiel umgesetzt)

Ort: `src/App.tsx` (`PLAYER_SHADE`, die drei `SolidSpriteCanvas` der Figur). Zeichnung in `src/ColoredSprite.tsx` (`renderSolid`).

- **Problem:** Die Figur wirkte grau und schmutzig. Grund: ein fast schwarzer 1-px-Rand (`--player-outline: #1c1104`) um jedes Zeichen und ein Zellhintergrund 30 % dunkler als die Zeichenfarbe. In Graustufen lag die Figur bei Helligkeit 107, die Insel bei ca. 158.
- **Fix:** `PLAYER_SHADE = 0.1` (Hintergrund nur 10 % dunkler) und `outline={null}` (kein Rand) für Startbildschirm, Welt und HUD-Profilbild. Danach Helligkeit 158, gleicher Tonwert wie die Insel.
- **Nicht betroffen:** Die Bank behält 30 % (`FURNITURE_SHADE = 0.3`); andere Sprites bleiben bei 55 % mit Rand, wo sie ihn haben.
- **Noch offen:** Die Startbildschirm-Vorschau im Welt-Editor (`src/editor/EditorLayers.tsx`) zeichnet die Figur noch im alten Look.
- **Vergleich:** `startscreen-spieler-varianten.png` und `-mono.png`.
- **Assets im neuen Look:** `design/avatars/player-walk/`: Lauf-SVGs aller Richtungen (einzeln + animiert, mit Schatten), Lauf nach unten auch als PNG. Erzeugung: `make-player-walk.cjs`, `make-player-walk-png.cjs`.

## 1d. Palmen in den Farben des Startbildschirms (Variante A „Wiese“)

Ort: `src/data/theme.json` (Swatches `palm.*`, im aktiven Preset `07_10_26` und in `default`), Zeichnung in `src/App.tsx` `EntSprite`. Gilt für alle Palmen im Spiel.

- **Farben** (Theme-Swatch → Wert):
  - `palm.frondLit` `#b8dc84`, `palm.frond` `#9cc46e` (Blätter, Grasgrün wie die Insel)
  - `palm.curtain` `#e9c46a`, `palm.curtainLit` `#f0a050`
  - `palm.trunkLit` `#e8b878`, `palm.trunk` `#c98a58`, `palm.trunkShade` `#f2ca90` (Stamm in Sandtönen)
  - `palm.date` `#f5c451` (Münzgelb), `palm.dateLit` `#ffda6e`, `palm.stem` `#b08a48`
- **Zellhintergrund heller:** heute 55 % dunkler (Standard aller Sprites) und dadurch olivgrün und schwer. Neu: `shade={0.2}` für `kind === 'palm'` in `EntSprite` (neben der Bank).
- Vorschau: `sheet-palmen-varianten.png` (A oben rechts), `startscreen-palme-a-blumen-neu.png`, freigestellt `palme/palme-a-wiese-freigestellt.png`. Mockup-Code: `quelle-v87/palmen-varianten.cjs`.

## 1e. Blumen ohne Grauschleier

Ort: `src/styles.css` (`.ent.flowerplus span`). Gilt für alle Blumen (Startbildschirm und Spiel).

- **Problem:** Die Blütenzellen sind `█`-Zeichen, die ihre 1ch × 1em-Zelle nicht ganz füllen. Zwischen ihnen bleibt eine dünne Fuge, durch die der Boden scheint; die Blume wirkt dadurch grau gestreift.
- **Fix:** `.ent.flowerplus span { background: currentColor; }`: jede Zelle ganz in ihrer eigenen Farbe, keine Fugen. Farben bleiben (`flower.petal`, `flower.centre` und die anderen Blütenfarben aus dem Theme).
- Vorher/Nachher: `sheet-blumen-fix.png`; freigestellt: `blume/blume-pink.png`. Mockup-Code: `quelle-v87/blumen-fix.cjs`.

## 1f. Grasbüschel dunkler als die Wiese, ohne Grauschleier

Ort: `src/data/theme.json` (Swatches `grassTuft.*`, im aktiven Preset `07_10_26` und in `default`), Zeichnung in `src/App.tsx` `EntSprite` (`kind === 'grasshalm'`). Gilt für alle Grasbüschel im Spiel.

- **Problem:** Hinter jeder Zelle liegt ein Hintergrund 55 % dunkler (dunkler Olivblock), darauf sehr helle, gelbgrüne `o`-Zeichen (`#94d651` / `#a4c176` / `#7cce50`). Wirkt schmutzig und passt nicht zur Wiese.
- **Farben:** eine Stufe dunkler als die Wiese (ca. `#87ac5e`), Spitzen am hellsten:
  - `grassTuft.tip` `#76a24e`, `grassTuft.mid` `#689446`, `grassTuft.base` `#5a843d`
- **Zellhintergrund:** `shade={0.1}` für `kind === 'grasshalm'` in `EntSprite` (wie beim Spieler).
- Vorher/Nachher: `sheet-gras-fix.png`; freigestellt: `gras/gras-halm.png`. Mockup-Code: `quelle-v87/gras-fix.cjs`.

## 1g. Restliche UI im neuen Designsystem (HUD, Quest-Panel, Dialog, Menüs, Fenster)

Vorschau: `sheet-ui-designsystem.png` (links aktuell, rechts neu), Einzelbilder `ui-vorschau/ui-*-neu.png`. Alle Regeln als CSS in `quelle-v87/designsystem-ui.css` (Mockup-Code `quelle-v87/ui-vorschau.cjs`). Ort beim Einbau: `src/ui/ui.css`, `src/styles.css`, dazu kleine Änderungen in `src/ui/Sheet.tsx`, `src/ui/icons.tsx`, `src/App.tsx`.

**Gemeinsame Bausteine** (wie Crafting-Panel 1 und Startbildschirm 1b)
- Farben: Gelb `#ffda6e`, Kante/Schrift `#8a6a24`, Ocker `#c0983f`, blass `#f8e8b8` / Schrift `#c2a66c`, Creme `rgba(246, 241, 227, 0.96)`, Papier `#fffdf8`, Karte `#fff5ed` / Rand `#f3ddd5`, Schrift `#4a3a30` / `#8a7166`, Namensschild `#f0913f`.
- Schrift überall Fredoka (400/500/600); keine Konturen, keine Eckklammern (`ds-bracket` entfällt), kein Textschatten.
- Hinter Panels und Fenstern: `rgba(28, 28, 26, 0.2)` mit `blur(6px)`.
- **Keine Neigung im Spiel** bei Optionen und Feldern; gekippt sind nur die Startbuttons (1b). Namensschilder behalten ihre −3,5°, das Quest-Schild steht gerade.

**HUD**
- **Uhr:** gelbe Pille, harte Kante `2px 3px 0 #8a6a24`, Sonne Ocker, Zeit Fredoka 500 18 px `#8a6a24`.
- **Quest-Panel:** Karte Creme, rechts rund 24, ohne Rand; Titel als gerades oranges Schild (Fredoka 600 14 px, weiß); Aufgabe 17 px `#4a3a30`, Untertext 14 px `#8a7166`; Lampe gelb mit Kante.
  - Reiter als **Lesezeichen** wie im Crafting-Panel: 48 × 74, Kerbe unten (`clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 86%, 0 100%)`), Kante `drop-shadow(2px 3px 0 #8a6a24)` auf der Spalte; aktiv gelb, sonst blass; Abstand 10, oben 22.
  - Karte mindestens 204 px hoch, damit beide Lesezeichen anliegen und nichts übersteht.
- **„F …“-Hinweis (`fpop`):** Creme-Pille, Text 17 px; Taste als kleiner gelber Button mit Kante.
- **Avatar unten links:** bleibt wie heute (Kreis, Rahmen). Position von Avatar und Geld bleibt übereinander.
- **Avatar-Menü:** runde gelbe Buttons mit Kante, Icons Ocker; Beschriftung als Creme-Pille (Fredoka 600 12 px).
- **Geld:** wie im Crafting-Panel (Abschnitt 1, Geldanzeige, mit harter Kante), ohne Doppelpunkt.

**Dialogbox**
- Fläche `#fffdf8`, Radius 24, ohne Rand; Text Fredoka 500 18 px, Zeilenhöhe 1,5.
- **Namensschild:** 36 px hoch, Schrift 19 px, Padding 0 28, auf der Oberkante (halb darüber), 32 px von links, −3,5°.
- Antworten wie die Optionen unten.

**Optionen und Auswahl** (Mitchys Auswahl, Dialog-Antworten, Shop-Aktionen)
- Gewählt: Gelb, Schrift `#8a6a24`, harte Kante. Alle anderen (und inaktive): blass `#f8e8b8`, Schrift `#c2a66c`, ohne Kante. Radius 16, Fredoka 500 18 px, Untertext 13 px.
- **Auswahlpfeil weiß** `#ffffff`.

**Mitchys Auswahl (`ds-panel`)**
- Creme, Radius 24, ohne Rand. Reihenfolge: Avatar, darunter das Namensschild (überlappt den Avatar 8 px, berührt ihn), dann die Optionen. **Das Namensschild steht gerade (nicht gekippt).**
- Avatar wie im Crafting-Panel: `design/avatars/mitchy.svg`, 92 × 92, 125 % vergrößert, weißer Rahmen 3,5 px, Radius 14.

**Fenster im Sheet-Rahmen (Crafting, Shop, Inventar) – ein System**
- Der Rahmen hat keine eigene Fläche; die Creme-Karte (Radius 24, Padding 36 × 40) ist der Inhalt.
- **Leiste frei über der Karte, 22 px darüber:** ← links bündig mit der Karte, ✕ rechts bündig, darunter mit 14 px Abstand das Geld.
- **Gleiche Größe:** Karte 1100 px breit (höchstens 92 vw), jedes Fenster beginnt oben (`fill`). Das Inventar bekommt ebenfalls `fill`, aber eine kürzere Karte: 560 px (höchstens Bildschirm − 180 px).
- Inhalt mittig in der Karte.
- **Felder:** Papier, Rand 2 px `#f3ddd5`, Radius 14; gewählt mit gelbem Rand und Kante, nicht gekippt. Das Raster bleibt ganz sichtbar (kein Anschnitt rechts).
- **Inventar:** 4 Reihen; die Vorschau beginnt auf Höhe der obersten Feldreihe, beides zusammen mittig.
- **Shop:** 56 px zwischen Item-Teil und dem Bereich Mitchy-Text/Aktionen; Mitchy-Text als Dialogbox mit Schild auf der Kante; Mengenwahl Papier mit Rand.
- Detail-Karte `#fff5ed`, Rand `#f3ddd5`, Radius 18; Titel 600 `#4a3a30`.
- Aktionsbuttons (`ds-action`) gelb mit Kante, inaktiv blass.

**Münze**
- Die Pixelmünze (`IconCoin`, `ds-coin-icon`) wird überall durch die Goldmünze vom Beutel ersetzt: `design/icons/coin.svg` (Preise, „Recraft 12 Gold“, „Sell for“).

## 2. Avatare

Ort: `src/ui/Chat.tsx` `Portrait`, `src/CraftModal.tsx` (`mitchySpeaker`).

- Pixel-SVGs statt ASCII-Porträts (aus `design/avatars/` nach `src/assets/`). Erzeugt mit `make-avatars.cjs` und den Parametern `{"l0":0,"lk":1,"sk":1,"sa":0,"smax":1}` (Spritefarben unverändert).
- **Box:** 68 × 68, Radius 14, weißer Rand 3,5 px, **kein Schatten**. Die Spalte ist 76 px breit.
- **Hintergrund:** Mitchy `#fbc08f`, Spieler Grün `#a5d89a`.
- **Ausschnitt:** Die SVG enthält den ganzen Sprite unter dem Kopf; die Box schneidet ihn ab.
  - Mitchy: auf 125 % vergrößert, mittig.
  - Spieler: auf 140 % vergrößert, Position 50 % / 8 %; Kopf etwas kleiner (`chest: 0.95`), darunter Kragen und Latzhose.
- **Laufzeit:** Weil der Spieler sein Aussehen ändern kann, wird die Spieler-SVG im Spiel aus dem aktuellen Sprite erzeugt. Die Logik von `make-avatars.cjs` wandert als Funktion nach `src/ui/`. Mitchy folgt seinem Look (`onMitchyLook`).

## 3. Lade-Panel beim Craften (Bauplan)

Ort: `src/CraftModal.tsx`, `busy`-Zweig. Neue Komponente `src/ui/Blueprint.tsx`, Regeln in `ui.css`.

**Box und Plan**
- Keine „…“-Bubble. Mitchys Antwort ist direkt die Box.
- **Box:** wie die Ergebnis-Karte (`#fff5ed`, Rand 2 px `#f3ddd5`, Radius 18), 434 × 326, Innenabstand 14.
- **Plan:** eine Vektorform, Inline-SVG mit `viewBox="105 120 1215 845"`, auf 0,873 skaliert. Formen wie in `bauplan-silhouette.html`:
  - **Linke Rolle:** Zylinder mit Verlauf `#7fc0fb` → `#5a9ff5`, darunter die Einrollung `#3463cb`; die Rolle läuft im Bogen in die Einrollung.
  - **Rechte Rolle:** zwei flache Töne, `#7abbfa` links und `#5a9bf4` rechts. Darunter liegt die Einrollung als Ellipse (`cx 1221, cy 885, rx 101, ry 80`, `#3566cf`) mit dunklem Kern `#2c55b5`. Der Kern reicht bis an den linken und unteren Rand, der hellere Rand ist nur oben rechts zu sehen.
  - **Papier:** `#3a74e0` mit Randstreifen `#3467d6`, die unter beide Rollen laufen. Die Unterkante ist bis unter die Einrollung durchgehend.
  - **Raster:** quadratisch, weiß mit 9 % Deckkraft, 33 Einheiten Abstand, ohne Maßlinien.
- **Zeichenfläche:** in der Mitte des Papiers, 296 × 168, weißer Rahmen 2 px, Radius 8, leichter weißer Außenschein. Darin die ASCII-Zeichnung, gleiche Zellen wie heute: Zeichen auf dunklerem Grund der eigenen Farbe.
- **Status unter der Zeichenfläche:**
  - Text und Prozentzahl in Weiß, Fredoka 600, 16 px;
  - Balken 7 px, Spur weiß 22 %, Füllung `#8be9fb`.

**Ablauf** (ein Tick = 0,1 s; die Werte sind die Konstanten im Mockup)

| Phase | Ticks | Was passiert | Status |
|---|---|---|---|
| 1. Papier | 0 – 12 | Raster baut sich auf | „sketching the blueprint…“ |
| 2. Umriss | 12 – 140 (`T0`–`T1`, ≈ 12,8 s) | Außenkontur wird wie mit einem Stift gezogen | „something is taking shape…“ |
| 3. Umriss steht | bis 154 (`SHIP_START`) | Form füllt sich leicht | „there it is…“ |
| 4. Asset lädt | 2 Ticks je Zeile (`SHIP_STEP`), danach 25 Ticks Halt (`HOLD`) | Zeilen der Zeichnung erscheinen im Umriss | „drawing line n“, am Ende „almost done ✦“ |
| 5. Ergebnis | `FADE` 8 Ticks | Plan blendet aus; in derselben Box blendet die Ergebnis-Karte ein (Bild, Name, Tag, Untertext) und gleitet 8 px nach oben | – |

Details zu den Phasen:
- **Phase 2:**
  - Reihenfolge der Linie: beginnt an der untersten linken Randzelle, dann immer die nächste noch nicht gezeichnete; bei Lücken springt sie zum nächsten Teil.
  - Ein Zeichen erscheint erst, wenn der Stift die Stelle erreicht, ohne fliegende Zeichen.
  - Linie weiß auf `#6a9ef3`, zwei Zellen breit; Stiftspitze `●` auf `#9fdcfb`.
- **Phase 3:** Füllung `#4179e5`, nach 4 Ticks `#4a82ea`.
- **Phase 4:** entspricht dem heutigen `partial`.

Ein Fortschrittsbalken läuft über die Phasen 1 bis 4.

**Umriss im Spiel**
- Die Außenform steht erst fest, wenn die Zeichnung fertig ist. Vorgehen in der neuen Version:
  - Bis das Ergebnis da ist, laufen Papier und eine ruhige Platzhalter-Kontur.
  - Sobald das Ergebnis da ist, wird sein echter Umriss gezogen, dann lädt das Asset.
- Damit die Wartezeit nicht unnötig wächst, wird Phase 2 im Spiel auf die Restzeit angepasst: höchstens 12,8 s, aber nicht länger, als die KI noch braucht. Im Mockup läuft sie immer voll.

## 4. Schrift

- Fredoka 400, 500 und 600 lokal einbinden (Datei in `src/assets/fonts/`, wie die Spielschrift in `src/font.ts`). Verwendet für Bubbles, Karten, Status und Buttons der neuen Version.
- ASCII-Zeichnungen behalten die Spielschrift (`--game-font`).

## 5. Bauschritte (Reihenfolge)

1. Schalter für die neue Version (Abschnitt 6) und die Klasse am Panel-Wurzelelement.
2. Fredoka einbinden.
3. Panel-Look in `ui.css` unter der neuen Klasse (Abschnitt 1).
4. Icon Münzbeutel und neue Münze; Hammer entfällt. Startbildschirm: Pixeltitel, Buttons gelb und gekippt (Abschnitt 1b). Restliche UI im Designsystem (1g). Palmenfarben A (1d), Blumen-Fix (1e) und Grasbüschel (1f); alle drei gelten im ganzen Spiel.
5. Avatare: Erzeugung aus dem Sprite, `Portrait` für die neue Version.
6. Bubble-Form mit Ohr, Namensschilder, Abstände und Anschnitt-Regel; Ergebnis-Karte ohne Bubble-Optik.
7. Lade-Bauplan: `Blueprint.tsx` mit Plan-SVG, Umriss-Pfad, Phasen und Übergang zur Ergebnis-Karte.
8. Mobil: Abstände und Größen aus `specs.md` (≤ 820 / ≤ 480) gegen den neuen Look prüfen und anpassen.
9. Prüfung (unten), dann Commit und Push.

## 6. Neue Version: wo sie läuft (eingebaut)

- **Das neue Design gilt überall** (`/`, `/0` bis `/4`, `/test`, alle `/intro/…`).
- **Das alte Design bleibt erreichbar:** jeder Link mit `/alt` davor, z. B. `/alt`, `/alt/1`, `/alt/intro/2`. Das `/alt` wird aus der Adresse genommen und für den Tab gemerkt (sessionStorage); `?design=neu` schaltet zurück, `?design=alt` geht auch.
- **Technik:** `index.html` setzt vor dem Laden `html.ds-v2` (neu) oder `html.ds-v1` (alt). Alle Regeln des neuen Designs stehen in `src/design-v2.css` unter `html.ds-v2`; der Code fragt `NEW_DESIGN` aus `src/design.ts`.
- **Gilt in beiden Designs:** die Spielerfigur ohne Grauschleier (1c), weil sie schon vorher im Spiel war.

**Noch offen (Stand Einbau):**
- Im laufenden Chat gilt die Regel „über der Eingabe nie anschneiden, darunter natürlich weiter“ (v90) noch nicht.
- Der Bauplan zieht bis zum Ergebnis eine ruhige Platzhalter-Kontur mit Stiftspitze, aber noch nicht den echten Umriss der Zeichnung.
- Mitchys Chat-Avatar ist das feste Bild `mitchy.svg`; er folgt noch nicht `onMitchyLook`.

## Prüfung nach dem Einbau

- `npx tsc --noEmit -p .`
- Dev-Server mit `STUDY_FAKE_AI=1`, im neuen Link der Ablauf „a pirate ship“:
  - Screenshots gegen `crafting-panel-ref-mix-v87.png` vergleichen;
  - die Ladephase gegen `bauplan-silhouette-frames.png` vergleichen.
- Desktop 1440 × 900, Tablet 834 × 1112 und Mobil 390 × 844.
- `/0` bis `/3` kurz gegenprüfen: unverändert.
