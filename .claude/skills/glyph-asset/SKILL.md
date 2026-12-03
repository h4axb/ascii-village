---
name: glyph-asset
description: Turn a reference photo or image into 3 cute, chibi-style glyph/ASCII asset variants for ascii-village, on the game's unified size registers and pixel grid (bg filled per game pixel). Use when the user gives a reference image and wants a new game asset (object, plant, prop, building, character) or wants an existing asset redone in the unified glyph density.
---

# Glyph-Asset aus Referenzbild

Ziel: Jedes neue Asset sieht aus, als käme es aus einem Guss mit Haus, Spieler, Palme und Blumen.
- Es ist **niedlich und chibi**.
- Es liegt auf dem **Pixelraster des Bodens**.
- Seine **Zeichendichte** folgt einem festen Größenregister.

Antworte auf Deutsch, kurz. Die Regeln aus `CLAUDE.md` und die Wünsche des Users gelten:
- Vorschau vor dem Einbau;
- `src/data/world.json` nur nach Rückfrage;
- danach committen und die Push-Kette laufen lassen.

## Das System (Details: `registers.md`)
- **Spielpixel** = ein Bodenblock: 1 Zeichen breit, 0.6 Zeilen hoch, auf dem Bildschirm quadratisch.
  - Die Hintergrundfarbe (`bg`) wird **pro Spielpixel** gesetzt.
  - Die Silhouette ist also immer Pixel-Art im Raster des Bodens.
- **Glyphen** liegen darauf, je nach Register mehrere pro Spielpixel: `scale = 1/k`.
  - **Je größer das Objekt in echt, desto dichter die Zeichen.**

| Register | reale Größe, Beispiele | scale | Glyphen pro Spielpixel |
|---|---|---|---|
| XS | Blume, Gras, Pilz, Item | 0.5 | 2 |
| S | Spieler, NPC, Zaun, Bank, Schild | 0.333 | 3 |
| M | Palme, Baum, großer Busch, Brunnen | 0.25 | 4 |
| L | Haus, Shop, Boot | 0.2 | 5 |

## Ablauf
1. **Referenz ansehen.** Das ist das angehängte Bild oder ein Pfad, den du mit Read öffnest. Was ist es, wie heißt es (Slug), welche `kind`?
   - Die Arten stehen in `src/world.ts` (`Kind`), z. B.:
     - `decor`;
     - `fence` / `gate` (fest, mit Gefüllt-Hintergrund);
     - `bridge`;
     - `palm`.
   - Ist etwas wirklich unklar (Zweck, `interactable`), frag einmal nach.
2. **Register und Fußabdruck festlegen.** Die Größe in Spielpixeln richtet sich nach der realen Größe neben den Referenzen:

   | Objekt | Fußabdruck in Spielpixeln (B × H) |
   |---|---|
   | Blume | ≈ 3 × 3 |
   | Spieler | ≈ 7 × 7 |
   | Zaunstück | ≈ 11 × 8 |
   | Palme | ≈ 22 × 26 |
   | Haus | ≈ 35 × 52 |

   Lieber etwas kleiner und knuffiger als zu groß.
3. **Chibi-Regeln für die Pixelkarte:**
   - **Form:**
     - große, runde Hauptform: Kopf, Krone, Dach überbetont, Körper und Stamm kurz;
     - abgerundete Ecken, also keine harten 90°-Ecken an der Silhouette;
     - Details stark vereinfacht und lieber 1–2 prägnante Merkmale (Herz, Knopf, Glanzpunkt) als viele kleine.
   - **Keine dunkle Außenkontur.** Die Form trennt sich durch Farbe und Helligkeit vom Gras.
   - **Farben:**
     - pro Material 3–4 Töne: Licht oben links, Mittelton, warmer Schatten unten rechts (nie Schwarz oder Grau, sondern ein dunklerer Ton derselben Farbe);
     - weiche, warme, gesättigte Töne;
     - Palette anlehnen an `src/data/theme.json`: Blume `#f09ab5`/`#f3c76b`, Holz um `#d9965a`, Laub um `#7fae4e`.
4. **Drei Varianten** als Spec-JSON in den Scratchpad schreiben, Format in `registers.md`. Die Varianten unterscheiden sich sichtbar, z. B.:
   1. Form-Glyphen (`| ‖ = - ^ ∩ o`): klar, grafisch;
   2. Dichte-Rampe wie die Palme (`· ∘ o O 8 B`): weich, texturiert;
   3. andere Silhouette oder Farbstimmung bzw. Stippen (`· : ∘ •`) mit Muster (`pattern`).
5. **Bauen und Vorschau zeigen:**
   ```
   python3 .claude/skills/glyph-asset/build.py <spec.json> <out.json>     # je Variante
   node .claude/skills/glyph-asset/preview.cjs <sheet.png> <a.json> <b.json> <c.json>
   ```
   - Das Blatt mit Read selbst prüfen:
     - Liegen die bg-Blöcke bündig im Bodenraster?
     - Sind die Zeichen lesbar?
     - Stimmt die Größe neben Blume, Spieler, Palme und Haus?
   - Danach das Blatt mit SendUserFile schicken und kurz erklären, worin sich 1/2/3 unterscheiden.
6. **Nach der Wahl einbauen:**
   - `out.json` nach `src/data/assets/<slug>.json` kopieren; `label`, `group` und `interactable` prüfen.
   - Für `gate` gilt: `open` in der Spec angeben (eigene Pixelkarte, `solid` nur für die Pfosten).
   - `npx tsc --noEmit -p .` laufen lassen.
   - Im Dev-Server (`npx vite --port 5199`) im Editor platzieren bzw. ansehen und einen Screenshot zeigen.
   - Danach Vite stoppen und `.dev-d1.sqlite` löschen.
   - Ersetzt das Asset ein bereits platziertes Asset, die gespeicherten `scale`-Werte der Platzierungen anpassen:
     - `src/data/startmap.json`;
     - `src/data/startmaps/*.json`;
     - `world.json`, aber **nur nach Rückfrage**.
   - Nur die betroffenen Pfade committen und die Push-Kette ausführen.

## Hinweise
- Glyphen, die in der Spielschrift fehlen, fallen auf Sarasa zurück und sind dann okay. Block-Zeichen (`█ ▄`) vermeiden: Sie werden doppelt breit.
- Die Glyphfarbe ist automatisch ein Ton heller (auf dunklem bg) bzw. dunkler (auf hellem bg) als das Spielpixel. Pro Schlüssel lässt sie sich mit `"fg": "#hex"` festlegen.
- Bestehende Assets außerhalb des Systems (Palme 1, Haus 0.36, Spieler 0.15, Zaun 0.08) stehen in `registers.md`. Sie werden nur auf Wunsch neu gebacken, einzeln und mit Vorschau.
