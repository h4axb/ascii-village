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
- **Interaktive Objekte** (Früchte, Sammelbares, alles, womit der Spieler etwas tun kann) bekommen Kreis-Glyphen: `●` innen, `o` am Rand. Der hellste Ton leuchtet wie die beleuchteten Datteln. In der Spec gibt man dafür `"interactive": [Tonschlüssel]` an. Alles andere nutzt **keine** Kreise, damit Interaktives sofort auffällt. Früchte werden standardmäßig **als ein großer runder Kreis** gezeichnet (Kokospalme): ein `●` in Fruchtgröße, ein kleiner heller `■` als Glanz oben links, keine Füllung. Bei zwei überlappenden Früchten ist die hintere dunkler. Spec: `"interactiveBig": {"size": "pixel", "simple": true, "count": 1, "look": "shine-square"}`. Wenige, flächige Zeichen heben die Frucht vom texturierten Baum ab, so wie die Blume. Weitere `look`-Varianten: `plain`, `shine`, `eyes`, `ring`, `fisheye`, `holes`; `count` 4/5/6 für Quadrat-Muster. Jede Frucht bekommt eine Gruppe `g`: Ein Asset mit solchen Früchten ist im Spiel schüttelbar wie die Palme. Die Früchte fallen mit der Dattel-Animation (`fruitFall` in `src/palmAnim.ts`), bleiben am Fuß liegen und wachsen im nächsten Zeitfenster nach. `backBehind` legt eine hintere Frucht hinter die Blätter (`z: -1`), beim Landen wird sie hell (`cl`). `lift` hebt Früchte pro Frucht an (Reihenfolge links→rechts). Das Asset braucht dafür `interactable: true`.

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
   - **Form bleibt exakt, Zeichen bleiben sparsam:**
     - In der Spec `"fill": "detail"` setzen. Dann wird jede Zelle aus der ausgelesenen Karte gefüllt, und Silhouette und Details bleiben Pixel für Pixel erhalten.
     - Die Dichte so wählen, dass ein Referenz-Pixel etwa einer Zeichenspalte entspricht, also nicht feiner. Sonst wird es zu voll mit Zeichen.
     - Lieber eine leichte Zeichenrampe (`··∘` oder `·∘o`) als eine dichte (`8B`). Die Form tragen die Farbflächen, die Zeichen geben nur Textur.
   - **Keine Außenkontur und keine schwarzen oder sehr dunklen Linien.** Das ist richtig so: Schatten sind ein dunklerer Ton desselben Materials.

   Danach baust du die Form so, dass diese Maße erfüllt sind. Prüfe sie in der Vorschau nach.

   Beispiel: die Kanarische Dattelpalme in `scripts/lib/palm-canary.mjs`. Das Modell rechnet in Bildschirmeinheiten (eine Zelle ist 0.6 so breit wie hoch). Liegen schon Animationsdaten vor, etwa für Wiegen und Datteln bei der Palme, behält das neue Modell dieselbe Datenstruktur.
3. **Größe festlegen**, wie oben beschrieben: Vorgabe des Users, sonst automatisch, im Zweifel nachfragen.
   - Daraus folgt die Höhe in Spielpixeln, abgelesen an der Leiter in `registers.md`.
   - Die Breite ergibt sich aus der Form.
4. **Chibi-Pixelkarte(n) zeichnen:**
   - **Form:**
     - große, runde Hauptform: Kopf, Krone, Dach überbetont, Körper und Stamm kurz;
     - abgerundete Ecken, also keine harten 90°-Ecken an der Silhouette;
     - Details stark vereinfacht und lieber 1–2 prägnante Merkmale (Herz, Knopf, Glanzpunkt) als viele kleine.
   - **Keine dunkle Außenkontur.** Die Form trennt sich durch Farbe und Helligkeit vom Gras.
   - **Farben:**
     - pro Material 3–4 Töne: Licht oben links, Mittelton, warmer Schatten unten rechts (nie Schwarz oder Grau, sondern ein dunklerer Ton derselben Farbe);
     - weiche, warme, gesättigte Töne;
     - Palette anlehnen an `src/data/theme.json`: Blume `#f09ab5`/`#f3c76b`, Holz um `#d9965a`, Laub um `#7fae4e`.

   Für eine **Größenfrage** dieselbe Form in 2–3 Höhen bauen. Für die **Stilvarianten** 3 Specs (bei einem Generator: 3 Seeds bzw. Parameter-Sätze), die sich sichtbar unterscheiden, z. B.:
   1. Form-Glyphen (`| ‖ = - ^ ∩ o`): klar, grafisch;
   2. Dichte-Rampe wie die Palme (`· ∘ o O 8 B`): weich, texturiert;
   3. andere Silhouette oder Farbstimmung bzw. Stippen (`· : ∘ •`) mit Muster (`pattern`).
5. **Bauen und Vorschau zeigen:**
   ```
   python3 .claude/skills/glyph-asset/build.py <spec.json> <out.json>     # je Variante
   node .claude/skills/glyph-asset/preview.cjs <sheet.png> <a.json> <b.json> <c.json>
   ```
   Die Vorschau zeigt alles auf dem Bodenraster neben Blume, Spieler, Palme und Haus.
   - Das Blatt selbst mit Read prüfen:
     - Liegen die bg-Blöcke bündig?
     - Sind die Zeichen lesbar?
     - Stimmt die Größe zu den Nachbarn auf der Leiter?
   - Danach das Blatt mit SendUserFile schicken und in einem Satz pro Variante erklären, worin sie sich unterscheiden und wo sie in der Größe eingeordnet ist.
6. **Nach der Wahl einbauen:**
   - `out.json` nach `src/data/assets/<slug>.json` kopieren; `label`, `group` und `interactable` prüfen.
   - Für `gate` gilt: `open` in der Spec angeben (eigene Pixelkarte, `solid` nur für die Pfosten).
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
