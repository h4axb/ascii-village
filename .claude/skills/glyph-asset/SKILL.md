---
name: glyph-asset
description: Turn a reference photo or image into 3 cute, chibi-style glyph/ASCII asset variants for ascii-village, sized relative to the game's reference objects (flower, player, palm, house) on the ground's pixel grid, with the bg filled per game pixel. Use when the user gives a reference image and wants a new game asset (object, plant, prop, building, character) or an existing asset redone in the unified glyph density.
---

# Glyph-Asset aus Referenzbild

Ziel: Jedes neue Asset sieht aus, als käme es aus einem Guss mit Blume, Spieler, Palme und Haus.
- Es ist **niedlich und chibi**.
- Es liegt auf dem **Pixelraster des Bodens**.
- Es ist **im Verhältnis zu diesen Objekten** richtig groß.

Antworte auf Deutsch, kurz. Die Regeln aus `CLAUDE.md` und die Wünsche des Users gelten:
- Vorschau vor dem Einbau;
- `src/data/world.json` nur nach Rückfrage;
- danach committen und die Push-Kette laufen lassen.

## Grundsatz: Größe ist relativ
Der `scale` eines Assets ist nur Technik. Entscheidend ist, **wie groß die Objekte im Verhältnis zueinander sind**. Die Größenleiter steht in `registers.md` und ist in Spielpixeln Höhe gemessen:

> Blume < **Zaun** < Spieler < Palme < Haus

- **Der User nennt eine Größe** (z. B. „zwischen Blume und Spieler", „so groß wie der Spieler", „halb so hoch wie das Haus"): genau so übernehmen. Diese Vorgabe hat Vorrang.
- **Der User nennt keine Größe:** automatisch einsortieren, nach der realen Größe des Objekts im Verhältnis zu Blume, Mensch, Baum und Haus. Kurz sagen, wo es einsortiert wurde.
- **Unsicher** (Fantasieobjekt, Maßstab unklar, zwei Lesarten möglich): die Größe nicht raten. Eine Größenvorschau mit 2–3 Vorschlägen nebeneinander und den Referenzen erzeugen (Schritt 3), schicken und per AskUserQuestion fragen, welche Größe gilt. Erst danach die 3 Stilvarianten bauen.

## Dichte (wie viele Zeichen pro Spielpixel)
- Die Hintergrundfarbe (`bg`) wird pro Spielpixel gefüllt, also ein Bodenblock: 1 Zeichen breit, 0.6 Zeilen hoch.
- **Ausnahme: ausgelesene Referenzen** (`"fill": "detail"`, siehe Schritt 2). Dort wird jede Zelle wie das Referenz-Pixel gefüllt, damit Form und Details erhalten bleiben.
- Die Glyphen darauf haben die Dichte der **Nachbarn auf der Größenleiter**:
  - in der Spec `"between": ["Blume", "Spieler"]`, optional mit `"t"`;
  - oder `"like": "Haus"`;
  - `build.py` rechnet daraus den `scale`.
- Die Dichten der Anker stehen in `registers.md` (`build.py`, `ANCHORS`). Ändert der User die Dichte eines Ankers, dort nachziehen.
- **Dichte und Rampe je Größe sind festgehalten**: `registers.md`, „Zeichendichte je Größe“; `build.py`, `ANCHORS` / `RAMPS`. Neue Assets übernehmen sie. Gibt eine Spec keine eigenen `glyphs` an, nimmt `build.py` die Rampe des Ankers aus `like` / `between`.
- **Interaktive Objekte** sind die Ausnahme von Dichte und Rampe, siehe den nächsten Abschnitt.

## Verfeinerter Stil: ein Asset in einem Durchgang umstellen
Maßgeblich ist `docs/ArtStyleGuide.md` **§0a**. Referenz: `src/data/assets/pond-island.json` (`generated.refined`). Kurzfassung:
- **Erst bewahren**, was funktioniert (Komposition, Proportionen, Farbstimmung, Umriss, Übergang zur Umgebung), dann gezielt verfeinern.
- **Gemeinsame Vegetationspalette:** Laub `#8ab797 #6f9f84 #5a8a75 #4a7766` (Palmblatt-Familie), Stamm `#d6a688 #b8806a #8c5f52`. Arten unterscheiden sich durch Silhouette und Aufbau, nicht durch eigene Paletten.
- **Form aus überlappenden Clustern** (Laubballen, Bretter, Falten): oben links hell, unten rechts dunkle Sichel, von hinten nach vorn gezeichnet.
- **Zeichen sparsam:** höchstens ~10 % der Zellen; nur Material-Glyphen, in kleinen Gruppen an Kanten; alte dichte Glyphen (`¤ § & Ø @ ‡ † ¬`) ersetzen oder weglassen. Jede Zelle hat ihr eigenes `bg`.
- **Erdung:** Kontaktschatten und Schlagschatten (Licht oben links). Freistehende Objekte nutzen `src/shadows.ts`, nur Assets mit eigenem Boden (Teichinsel) malen ihn als Geländeton.
- **Ränder:** ausgefranste, gefüllte Pixel in Blend-Farben statt Halm-Zeichen.
- **Prüfen im Spiel** (Start-Editor-Vorschau, nicht speichern); Raster, Kollider, `sway`/`blend`, `kind`, `scale`, `interactable` bleiben.

## Visuelle Kategorien A/B/C (Art Direction)
Leitsatz: **Textur zeigt Material, Farbe zeigt Wichtigkeit, Form zeigt Identität, grafische Akzente zeigen Interaktion.** Ziel ist ein grafisches Cozy-Spiel mit *gezielten* ASCII-Details. Die gemeinsamen Tokens stehen in `src/artDirection.ts`, die Regeln in `docs/ArtStyleGuide.md` §0. Jedes neue Asset bekommt zuerst eine Kategorie:

| Kategorie | Beispiele | Regeln |
|---|---|---|
| **A Umgebung** | Gelände, Grasbüschel, Steine, Büsche, feste Zäune, Wasser | wenig Struktur, wenig Farb-/Helligkeitskontrast, spärliche, zarte Glyphen, große ruhige Farbflächen, ordnet sich unter |
| **B Funktional** | Haus, Palmen, Tore, Shop, Bank, Beet | mittlere Struktur, kontrollierte Glyphen, klare Silhouette; die **Interaktionsstelle ist flach und getrennt** vom texturierten Körper (z. B. Tür + Ocker-Griff, Riegel am Tor) |
| **C Sammelbar** | Blumen, Datteln, Kokosnüsse, Früchte | flache Grafikformen, **keine Glyphen**, 1–3 Töne, höchster Kontrast zum Boden |

Der Spieler steht über allen drei (bleibt unverändert). Im Spiel bekommt eine Art ihre Kategorie in `KIND_LOOK` (Ausnahmen pro Slug in `SLUG_LOOK`); der Canvas-Renderer (`renderSolid`) wendet die Parameter an.

### Glyph-Parameter (`GlyphParams`)
`structure` (Töne zu Flächen zusammenfassen, Einzelzellen schlucken), `density` (Anteil Zellen mit Glyphe), `opacity` (Glyphe ein Ton heller/dunkler als ihre Fläche), `size`, `variation` (1–3 Glyphen des Materials), `contrast` (wie viel dunkler der Zellhintergrund ist), `coverage` (Anteil der Fläche in großen Flecken, der überhaupt Textur trägt). **Komplexität nie aus der Assetgröße ableiten.**
- Erst die Farbflächen bauen: Das Asset muss **ohne Glyphen** erkennbar sein.
- Glyphen beschreiben das Material; wenige verschiedene Glyphen pro Material.
- Flächen bewusst leer lassen; Textur an Detailkanten bündeln.

### Material-Vokabular (`MATERIAL_GLYPHS`, hell → schwer)
| Material | Glyphen |
|---|---|
| Holz | `· — =` (Maserung waagrecht) |
| Stein | `· : ∘` |
| Laub | `· / +` (Ausnahme: das Inselgras behält seine Halme `v , ' \``) |
| Wasser | `· ~ ∘` |
| Stoff | `· + ×` |
| Bemalte Flächen | `·` |
| Sammelbares | keine |

In der Spec heißt das: `glyphs` pro Schlüssel nur aus dem Material-Set (z. B. `{"ramp": "·—="}` für Holz), lieber `variation` 1–2.

### Ziel-Komplexität (0–5, Richtwert)
| Asset | Struktur | Glyphen | Kontrast |
|---|---:|---:|---:|
| Spieler | 4 | 3 | 5 |
| Haus | 3 | 2 | 3 |
| Palme | 3 | 2 | 3 |
| Tor | 2 | 1 | 4 |
| Fester Zaun | 2 | 1 | 2 |
| Stein | 2 | 2 | 2 |
| Blumen, Früchte | 1 | 0 | 4 |
| Gras, Gelände | 1 | 1 | 1 |
| Ozean | 1 | 1 | 1 |

Ein neues Asset ordnet sich zwischen diesen Ankern ein, nach Spielfunktion, nicht nach Größe.

### Sammelbares (Kategorie C): flacher 2D-Vektor-Stil
Alles, was der Spieler sammelt oder erntet, hebt sich **auf einen Blick** ab. Vorbilder: **Blume** (`FLOWER_PLUS`: fünf flächige Quadrate, zwei Farben) und **Kokosnüsse**.
- **Stil: flache 2D-Vektorformen** statt Glyph-Textur. Große, glatte Grundformen (Kreis, Quadrat, Plus), 1–3 Flächenfarben, **keine Rampe und keine Füllung pro Zelle**. Die Form tragen **wenige große Zeichen** (`●` `■` `◉`).
- **Wenig Zeichen:** etwa 1–6 pro Objekt. Details nur, wenn sie das Objekt erklären (die drei Löcher der Kokosnuss), im Outline-Ton des Objekts, nie Schwarz.
- **Umsetzung:** große Einzelzeichen über dem Sprite (`overlay`, `src/ColoredSprite.tsx`), gebaut mit `build.py` über `"interactiveBig"`. Vorbild: `scripts/data/palm-coconut.spec.json` (`{"size": "pixel", "simple": true, "count": 1, "look": "face"}`).
- **Weitere Formen:** `look` kennt `plain`, `shine`, `shine-square`, `eyes`, `ring`, `fisheye`, `holes` und `face`. `count` 4/5/6 ergibt Quadrat-Muster, 5 ist das Plus wie die Blume.
- Kategorie A und B nutzen **keine** Kreise und keine flachen Vektorformen – außer der kleinen Interaktionsstelle eines B-Objekts (Griff, Riegel: flache Zellen in `#f3c76b`). Der Kontrast texturiert ↔ flach ist das Signal.
- **Schütteln:** Jede Frucht bekommt eine Gruppe `g`. Ein Asset mit solchen Früchten (`interactable: true`) lässt sich im Spiel schütteln wie die Palme. Die Früchte fallen mit der Dattel-Animation (`fruitFall` in `src/palmAnim.ts`) und bleiben am Fuß liegen, bis sie im nächsten Zeitfenster nachwachsen.
  - `backBehind` legt eine hintere Frucht hinter die Blätter.
  - `backTone: main` macht sie so hell wie die anderen.
  - `lift` hebt Früchte an, pro Frucht von links nach rechts.

## Farbharmonie
**Farbhierarchie** (`COLOUR_HIERARCHY`, bestehende Palette nach Funktion verteilt, keine neuen Farbfamilien):
- Hintergrund, gedämpft: `#AFC765 #7EA15B #8FD7D8 #58B9C8 #C9D77A` (Gelände, Gras, Wasser)
- Umgebungsstruktur, mittlerer Kontrast: `#C67B53 #EFDDC8 #9F6B4C #88A257 #4F7F6E` (Haus, Zaun, Palme, Stein)
- Interaktion und Figur, stärkster Kontrast: `#EE4E4E #FF7164 #F3C76B #F09AB5 #A98BC0` (Spieler, Sammelbares, Griffe)
- Pro Material 3–4 abgestimmte Töne, Licht oben links, keine Konturen, keine schwarzen Schatten, keine weichen Verläufe.

Jedes neue Asset muss farblich zu den **Referenzen** passen: Spieler, Haus, Kokospalme, Wasser, Insel (Gras und Sand) und Blumen. Die Werte stehen in `registers.md` unter „Farbharmonie“; die Theme-Farben selbst liegen in `src/data/theme.json` (aktives Preset).
- **Paletten nur aus der Familie der Referenzen ableiten:**
  - Grün nahe am Gras der Insel oder dem Salbeigrün der Palme;
  - Holz nahe am Haus bzw. am rosébraunen Stamm;
  - Akzente nahe an Blumen oder Kokosnuss.
  - Keine neuen, grellen Farbtöne, die in keiner Referenz vorkommen.
- **Helligkeit und Sättigung** bleiben im weichen, warmen Bereich der Referenzen. Schatten sind ein dunklerer Ton desselben Materials, nie Schwarz oder Grau.
- **Prüfen:** Die Vorschau (`preview.cjs`) zeigt Blume, Spieler, Palme und Haus. Zusätzlich gehört ein Screenshot im Start-Editor neben Wasser, Insel und Haus dazu (platzieren, nicht speichern).
- **Farbvarianten** baut man mit `"recolor"` in der Spec (`leaf`, `trunk`, `nut`). Bei einer Farbfrage zeigt man 3–5 Varianten, die je eine Referenz betonen, z. B. Insel, Lagune, Haus, Spieler, Pastell.

## Schatten (ein System, `src/shadows.ts`)
Zwei Dinge heißen „Schatten“, sie bleiben getrennt:
- **Schattierung im Sprite:** ein dunklerer Ton desselben Materials, Licht oben links, nie Schwarz, keine Kontur.
- **Bodenschatten unter dem Objekt:** ein gemeinsames Design für alles, was auf dem Boden steht, definiert in `src/shadows.ts`, beschrieben in `docs/ArtStyleGuide.md` §5a.

Der Bodenschatten ist immer:
- eine flache **Pixelform auf dem Bodenraster** (Pixel = ein halber Bodenblock, gestufte Enden, kein Verlauf);
- **eine Farbe** (`player.shadow` aus dem Theme), **eine Deckkraft pro Kategorie**, nie nach Größe;
- **nur unter dem Fuß**, etwas breiter als er, klein: Er erdet das Objekt, er ist kein Schlagschatten. Rundherum reicht er nur **1–2 Bodenpixel** über den Fuß hinaus, je nach Objektgröße (kleine 1 px, große 2 px).

| Kategorie | Bodenschatten |
|---|---|
| Spieler | Kontakt-Oval, 4 Zeilen, Deckkraft 0.3 |
| B Funktional (Shop, Palmen, Bank) | gestuftes Oval unter dem Fuß, Deckkraft 0.2 (`SHADOW_SHAPES`) |
| A Umgebung (Steine, Büsche, Pflanzen, Haus, Zäune, Tore; einzelne Pfosten nur um ihr Holz) | kein Oval: das Gelände dunkelt einen schmalen, unruhigen Ring um den Fuß ab, **1 Bodenpixel bei kleinen Objekten bis 2 bei großen** (nach Fußbreite: bis ca. 10 Blöcke 1 px, ab ca. 24 Blöcke 2 px; `terrain.ts` `AO.ring` / `AO.size`); Grasbüschel ihr eigener Halm-Schatten |
| C Sammelbar | keiner |

Beim Einbau: Ein neues B-Asset bekommt seinen Schatten über einen Eintrag in `SHADOW_SHAPES` (Art oder Slug: `rows`, `pad`, `foot`, `lift`). **Keinen Schatten in das Sprite zeichnen** (auch nicht als `dropKeys`-Rest einer Referenz) und keine eigene Schattenebene anlegen.

## Perspektive und Einbettung (Pflicht für alles, was in der Welt steht)
Maßgeblich ist `docs/ArtStyleGuide.md` **§0b**. Ein Asset ist erst fertig, wenn es **in** der Insel steht.
- **Vor dem Zeichnen:** Den Zielort im Spiel ansehen (Screenshot) und für **jeden Fuß und jedes Ende** notieren, worin es steht: Wasser, Sand, Erde oder Gras.
- **Perspektive umrechnen:** Isometrische oder seitliche Referenzen in die Spielansicht (von vorn, leicht von oben) übertragen. Teile, Proportionen und Charakter bleiben, die Winkel nicht. Licht oben links.
- **Füße:** Im Wasser wird das Holz dunkel und nimmt dann die Wasserfarbe an; der Fuß kommt in `legs` (Tiefe, Kragen und Ringe zeichnet das Spiel). An Land verdeckt ein kleiner Haufen aus Sand oder Erde den Fuß (`mound` in `scripts/build-shore-assets.py`). Nie eine gerade Schnittkante auf dem Boden.
- **Enden:** Die Erde des Wegs läuft über das letzte Brett. Weg, Brücke und Treppe liegen auf einer Achse, und das Ufer kommt den Enden entgegen.
- **Bodenfarben im Asset** aus einem Screenshot ablesen und in `SLUG_LOOK` `structure: 0` setzen.
- **Prüfen:** `python3 scripts/check-embedding.py`, danach Screenshots im Spiel: jedes Ende einzeln, einmal mit der Figur darauf und einmal hinter den vorderen Pfosten.

## Platzierung
Reihenfolge der Aufmerksamkeit: 1 Spieler und Interaktion → 2 Sammelbares → 3 funktionale Objekte/Landmarken → 4 Deko → 5 Gelände und Wasser.
- **Gruppieren:** Blumen, Büschel, Büsche in organischen Gruppen mit unterschiedlichen Abständen, nicht gleichmäßig über die Insel streuen.
- **Leerraum:** große ruhige Gras- und Wasserflächen lassen; nichts nur deshalb füllen, weil es leer wirkt.
- **Funktionaler Abstand:** Eingänge, Tore und Wege frei halten; keine Deko direkt an Interaktionsstellen; Sammelbares mit Luft drumherum. Das Gelände hält dort selbst einen glyphenfreien Ring (`TERRAIN_LOOK.quietMargin`).
- Spielmechanik, Kollision und Wege bleiben unverändert. Platzierungen in `src/data/world.json` nur nach Rückfrage.

## Ablauf
1. **Referenz ansehen.** Das ist das angehängte Bild oder ein Pfad, den du mit Read öffnest. Was ist es, wie heißt es (Slug), welche `kind`?
   - Die Arten stehen in `src/world.ts` (`Kind`), z. B.:
     - `decor`;
     - `fence` / `gate` (fest, mit Gefüllt-Hintergrund);
     - `bridge`;
     - `palm`.
2. **Referenz analysieren, bevor du zeichnest.** Das Ergebnis schreibst du als kurze Notiz: in den Scratchpad und als Kommentar oben in den Generator bzw. die Spec. Gibt es mehrere Referenzen, legst du zuerst fest, wofür jede steht, z. B. „Bild 1 = Form und Detail, Bild 2 = Proportionen".
   - **Form:** Wie ist die Silhouette aufgebaut? Welche Hauptmassen gibt es? Wie laufen die Linien und wie fallen sie (z. B. Wedel strahlen aus einem Punkt, oben steil, seitlich gebogen, Spitzen hängen)?
   - **Detail und Textur:** Welche Oberflächen gibt es (Fiedern, Schuppenmuster, Maserung)? Welche Glyphen geben sie wieder?
   - **Licht und Farbe:** Woher kommt das Licht? Welche 3–4 Töne hat jedes Material? Wo sind die hellen Akzente (z. B. ein junger, gelbgrüner Kern)?
   - **Proportionen:** Die Teile in Bruchteilen der Gesamthöhe H ausmessen, z. B. Kronenansatz 0.42 H, Kronenbreite 0.86 H, Stamm 0.11 → 0.18 H breit, Früchte 0.09 H. Die Bildkoordinaten liest du am Bild ab.
   - **Was übernommen und was angepasst wird:** z. B. „Datteln bleiben, werden aber auf Fruchtgröße von Bild 2 verkleinert".
   - **Pixel-Analyse (bei Pixel-Art oder klaren Formen immer):** Form und Details sind das Wichtigste. Das Bild nicht frei nachzeichnen, sondern Pixel für Pixel auslesen:
     ```
     node .claude/skills/glyph-asset/trace.cjs <bild> <trace.json> [--colors 18] [--px N]
     ```
     Das Skript erkennt das Pixelraster, verteilt die Farben auf Töne und entfernt die Außenkontur. Innere Konturlinien werden zum dunkleren Ton des Materials daneben. Sehr dunkle Töne werden auf einen tiefen Ton derselben Farbe angehoben. Vereinzelte Streu-Pixel fallen weg.
     - Die ausgegebene Karte ansehen: Ist jedes Teil (Blatt, Rippe, Frucht, Stammband, Fuß) noch erkennbar?
     - Sind zwei Materialien zusammengefallen (z. B. Fruchtschatten und Stamm), mit mehr `--colors` neu auslesen oder die Karte von Hand korrigieren.
     - Bodenschatten oder Ränder mit `dropKeys` entfernen.
   - **Kategorie und Material festlegen** (A/B/C, Material-Vokabular oben), bevor Glyphen gewählt werden.
   - **Form bleibt exakt, Zeichen bleiben sparsam:**
     - In der Spec `"fill": "detail"` setzen. Dann wird jede Zelle aus der ausgelesenen Karte gefüllt, und Silhouette und Details bleiben Pixel für Pixel erhalten.
     - Die Dichte so wählen, dass ein Referenz-Pixel etwa einer Zeichenspalte entspricht, also nicht feiner. Sonst wird es zu voll mit Zeichen.
     - Lieber eine leichte Zeichenrampe aus dem Material-Set (`··∘`, `·—=`) als eine dichte (`8B`). Die Form tragen die Farbflächen, die Zeichen geben nur Textur.
   - **Keine Außenkontur und keine schwarzen oder sehr dunklen Linien.** Das ist richtig so: Schatten sind ein dunklerer Ton desselben Materials.

   Danach baust du die Form so, dass diese Maße erfüllt sind. Prüfe sie in der Vorschau nach.

   Beispiel: die Kanarische Dattelpalme in `scripts/lib/palm-canary.mjs`. Das Modell rechnet in Bildschirmeinheiten (eine Zelle ist 0.6 so breit wie hoch). Liegen schon Animationsdaten vor, etwa für Wiegen und Datteln bei der Palme, behält das neue Modell dieselbe Datenstruktur.
3. **Größe festlegen**, wie oben beschrieben: Vorgabe des Users, sonst automatisch, im Zweifel nachfragen.
   - Daraus folgt die Höhe in Spielpixeln, abgelesen an der Leiter in `registers.md`.
   - Die Breite ergibt sich aus der Form.
4. **Chibi-Pixelkarte(n) zeichnen.** Interaktive Teile werden vereinfacht als 2D-Vektorformen gezeichnet (Abschnitt oben); die Farben folgen der Farbharmonie.
   - **Form:**
     - große, runde Hauptform: Kopf, Krone, Dach überbetont, Körper und Stamm kurz;
     - abgerundete Ecken, also keine harten 90°-Ecken an der Silhouette;
     - Details stark vereinfacht und lieber 1–2 prägnante Merkmale (Herz, Knopf, Glanzpunkt) als viele kleine.
   - **Keine dunkle Außenkontur.** Die Form trennt sich durch Farbe und Helligkeit vom Gras.
   - **Farben:**
     - pro Material 3–4 Töne: Licht oben links, Mittelton, warmer Schatten unten rechts (nie Schwarz oder Grau, sondern ein dunklerer Ton derselben Farbe);
     - weiche, warme, gesättigte Töne;
     - Palette anlehnen an `src/data/theme.json`: Blume `#d39fb3`/`#f3c76b`, Holz um `#d9965a`, Laub um `#7fae4e`.

   Für eine **Größenfrage** dieselbe Form in 2–3 Höhen bauen. Für die **Stilvarianten** 3 Specs (bei einem Generator: 3 Seeds bzw. Parameter-Sätze), die sich sichtbar unterscheiden, z. B.:
   1. ruhig: große Farbflächen, nur die erste Glyphe des Materials, geringe Dichte;
   2. Material-Rampe voll (`variation` 3), Textur an den Detailkanten gebündelt;
   3. andere Silhouette oder Farbstimmung, gleiche Kategorie-Regeln.
   Alle drei bleiben im Material-Vokabular und in der Komplexität ihrer Kategorie.
5. **Bauen und Vorschau zeigen:**
   ```
   python3 .claude/skills/glyph-asset/build.py <spec.json> <out.json>     # je Variante
   node .claude/skills/glyph-asset/preview.cjs <sheet.png> <a.json> <b.json> <c.json>
   ```
   Die Vorschau zeigt alles auf dem Bodenraster neben Blume, Spieler, Palme und Haus.
   - Das Blatt selbst mit Read prüfen:
     - Erkennbar ohne Glyphen? Passt die Komplexität zur Kategorie (Tabelle)?
     - Liegen die bg-Blöcke bündig?
     - Sind die Zeichen lesbar?
     - Stimmt die Größe zu den Nachbarn auf der Leiter?
   - Danach das Blatt mit SendUserFile schicken und in einem Satz pro Variante erklären, worin sie sich unterscheiden und wo sie in der Größe eingeordnet ist.
6. **Nach der Wahl einbauen:**
   - `out.json` nach `src/data/assets/<slug>.json` kopieren; `label`, `group` und `interactable` prüfen.
   - Für `gate` gilt: `open` in der Spec angeben (eigene Pixelkarte, `solid` nur für die Pfosten).
   - Den Bodenschatten prüfen: B-Assets brauchen einen Eintrag in `SHADOW_SHAPES` (`src/shadows.ts`), A und C keinen (Abschnitt „Schatten“).
   - Die Art in `KIND_LOOK` (`src/artDirection.ts`) prüfen; braucht das Asset eigene Werte oder eine flache Interaktionsstelle (`flat`, `accents`), dort einen Eintrag in `SLUG_LOOK` anlegen.
   - Steht es im Wasser, am Ufer oder an einem Weg: Abschnitt „Perspektive und Einbettung“ abarbeiten.
   - `npx tsc --noEmit -p .` laufen lassen.
   - Im Dev-Server (`npx vite --port 5199`) ansehen und einen Screenshot zeigen.
   - Danach Vite stoppen und `.dev-d1.sqlite` löschen.
   - Platzierte Objekte speichern ihren eigenen `scale`. Ersetzt das Asset ein platziertes Asset, die Platzierungen so anpassen, dass die **Größe in der Welt** stimmt:
     - `src/data/startmap.json`;
     - `src/data/startmaps/*.json`;
     - `world.json`, aber **nur nach Rückfrage**.
   - Nur die betroffenen Pfade committen und die Push-Kette ausführen.

## Hinweise
- Glyphen, die in der Spielschrift fehlen, fallen auf Sarasa zurück und sind dann okay. Block-Zeichen (`█ ▄`) vermeiden: Sie werden doppelt breit.
- Die Glyphfarbe ist automatisch ein Ton heller (auf dunklem bg) bzw. dunkler (auf hellem bg) als das Spielpixel. Pro Schlüssel lässt sie sich mit `"fg": "#hex"` festlegen.
