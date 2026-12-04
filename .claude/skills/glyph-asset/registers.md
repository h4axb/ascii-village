# Größenleiter, Dichte, Spec-Format

## Spielpixel
- Der Boden ist aus quadratischen Blöcken gebaut. Ein Block ist 1 Zeichen breit und 0.6 Zeilen hoch, weil eine Zeile 5/3 Zeichen hoch ist (`src/font.ts`, `WORLD_ASPECT`).
- Jedes Asset füllt seinen Hintergrund (`bg`) in genau diesen Blöcken. `build.py` ordnet jede Glyphzelle über ihren Mittelpunkt einem Spielpixel zu.
- Die **Höhe in Spielpixeln** errechnet sich so: Zeilen × scale / 0.6.

## Größenleiter (Höhe in Spielpixeln, Stand jetzt)

| Objekt | Höhe | Dichte (scale) | Quelle |
|---|---|---|---|
| Blume | ≈ 2.5 | 0.5 | `FLOWER_PLUS` in `src/sprites.ts` |
| **Zaun** (Ziel: zwischen Blume und Spieler) | ≈ 4–5 | zwischen Blume und Spieler | `picket-*` |
| Spieler | ≈ 7 | 0.15 | `src/data/player.json` |
| Palme | ≈ 18 (zwischen Spieler und Haus) | 0.25 (zwischen Spieler und Haus) | `src/data/palm.json`, `PALM_SCALE` in `src/world.ts` |
| Haus | ≈ 31 | 0.36 | `src/data/house.json` |
| Shop | ≈ 31 (so hoch wie das Haus) | 0.36 | `src/data/shop.json` (`scripts/data/shop-recolor.gen.py`) |

## Zeichendichte je Größe (festgehalten)
Jede Größe hat ihre feste Dichte: wie viele Zeichen auf einen Spielpixel kommen und mit welcher Rampe. Neue Assets übernehmen das von ihrem Nachbarn auf der Leiter.

| Größe | scale | Zeichenspalten pro Spielpixel | Zeichenzeilen pro Spielpixel | Rampe (`RAMPS`) |
|---|---|---|---|---|
| Blume | 0.5 | 2 | 1.2 | `· ∘ +` |
| Zaun | 0.333 | 3 | 1.8 | `· ∘ +` |
| Spieler | 0.15 | 6.7 | 4 | `· ∘ + ×` |
| Palme / Kokospalme | 0.25 | 4 | 2.4 | `· ∘ +` (Kokospalme Variante 2) |
| Haus | 0.36 | 2.8 | 1.7 | `· ∘ + × 8` |

**Seit der Art Direction (`src/artDirection.ts`, SKILL.md „Visuelle Kategorien“):** Die Rampen oben sind die Obergrenze, nicht die Regel. Neue Assets nehmen ihre Glyphen aus dem **Material-Vokabular** (Holz `· — =`, Stein `· : ∘`, Laub `· / +`, Wasser `· ~ ∘`, Stoff `· + ×`, bemalt `·`) und ihre Komplexität aus der Kategorie (A Umgebung, B Funktional, C Sammelbar ohne Glyphen). Im Spiel setzt der Renderer Dichte, Glyph-Kontrast, Größe und Flächen-Zusammenfassung pro Art um (`KIND_LOOK`).

Die Rampen enthalten keine Kreise. **Kreis-Glyphen `●` (innen) und `o` (Rand) sind interaktiven Dingen vorbehalten**, also Früchten und Sammelbarem, wie die Datteln der Palme oder die Kokosnüsse. In der Spec gibt man dafür `"interactive": [Tonschlüssel]` an.

Diese Werte entsprechen der `ANCHORS`-Tabelle in `build.py`. Sie gelten so lange, bis der User etwas anderes sagt; dann hier und in `ANCHORS` nachziehen.

Weitere Orientierung für das automatische Einsortieren (reale Größe → Höhe):

| reale Größe | Höhe in Spielpixeln |
|---|---|
| Gras, Pilz, Stein klein | 1–3 |
| Item, Kiste, Eimer | 3–4 |
| Zaun, Schild, Bank | 4–5 |
| Busch | 4–6 |
| Mensch, Tier groß | 6–8 |
| kleiner Baum, Laterne | 12–20 |
| Haus, Shop | ≈ 30 |
| Palme, Baum | 15–20 |

## Spec-Format (Eingabe für `build.py`)
```json
{
  "slug": "wood-fence-a",
  "label": "Wooden fence",
  "kind": "fence",
  "group": "Fences",
  "interactable": false,
  "between": ["Blume", "Spieler"],
  "t": 0.5,
  "palette": { "c": "#f2c48a", "p": "#d9965a", "s": "#c27f46", "r": "#e3a465", "q": "#cf8f55" },
  "pixels": [
    ".c...c...c.",
    "cpc.cpc.cpc",
    "rprrrprrrpr",
    "qsqqqsqqqsq",
    ".s...s...s."
  ],
  "glyphs": {
    "c": { "char": "∩" },
    "p": { "char": "‖" },
    "s": { "char": "‖" },
    "r": { "char": "=" },
    "q": { "ramp": "-=≡", "fg": "#b06f3c" }
  },
  "solid": true
}
```

**Dichte**, eine der folgenden Angaben:
- `"between": [A, B]` mit optionalem `"t"` (0 = A, 1 = B, Standard 0.5);
- `"like": "Haus"`;
- `"scale": 0.3`.

**`pixels`:**
- eine Zeile pro Spielpixelzeile, ein Palettenschlüssel pro Spielpixel, `.` für leer;
- die Anzahl der Zeilen ist die Höhe auf der Größenleiter.

**`glyphs`** legt pro Schlüssel eines davon fest:
- `char`: eine feste Glyphe;
- `ramp`: hell → dicht. Gewählt wird nach Licht (oben links) und Rand, mit leichtem Dither;
- `pattern`: Kachelmuster, z. B. `["=-", "-="]`.

Ohne Eintrag gilt die Palmen-Rampe `·∘oO8B`.

**`fg`** ist optional. Standard ist `auto`: ein Ton heller oder dunkler als die Pixelfarbe, ohne dunkle Kontur.

**`solid`:**
- Standard: alle gezeichneten Zellen blockieren;
- `false`: nichts blockiert (Bodendeko).

**`open`:** nur für `kind: "gate"`, die Pixelkarte im geöffneten Zustand, z. B. `{ "pixels": [...], "solid": true }`.

**Ausgabe:** ein AssetDef im Repo-Format mit `scale`, `palette`, `sprite`, `colors`, `bg`, `solid` und optional `open`.

## Ausgelesene Referenz (`trace.cjs` → `"fill": "detail"`)
```json
{
  "like": "Palme",
  "fill": "detail",
  "palette": { "…": "aus trace.json" },
  "detail": ["… aus trace.json …"],
  "detailPerPixel": 4.7,
  "dropKeys": ["n"],
  "solidKeys": ["h", "m"],
  "glyphs": { "a": { "ramp": "··∘" } }
}
```
- **`detailPerPixel`:** Referenz-Pixel pro Spielpixel. Es ergibt sich aus Zeilen der Karte ÷ Zielhöhe in Spielpixeln.
- **`dropKeys`:** Töne, die wegfallen sollen, z. B. der Bodenschatten.
- **`solidKeys`:** Töne, die den Spieler blockieren, z. B. der Stamm. Alles andere ist begehbar.

## Farbharmonie (Referenzfarben)
Neue Assets nehmen ihre Töne aus diesen Familien. Hex-Werte wie im Spiel, Stand jetzt.

| Referenz | Töne | Quelle |
|---|---|---|
| Insel, Gras | `#afc765` Basis, `#7ea15b` dunkel, `#c9d77a` hell, `#94d651` / `#7cce50` Grasbüschel | `theme.json` `grass.*`, `grassTuft.*` |
| Insel, Sand | `#eac48c` Basis, `#efd8a8` außen, `#c49a52` Korn | `theme.json` `sand.*` |
| Wasser | `#8fd7d8` flach, `#58b9c8` Basis, `#3b93b2` tief, `#e6f3e8` Schaum | `theme.json` `water.*` |
| Spieler | Haut `#ffe6cf` / `#ffe5bd`, Haar `#ee4e4e` / `#f1514f`, `#ff7164`, Hut `#f8ac72`, Weiß `#fffffe` | `src/data/player.json` |
| Haus | Wand `#f9ecda` / `#efddc8`, Dach `#c67b53` / `#eb9263` / `#e7ab6c`, Holz `#9f6b4c` / `#8e654b` | `src/data/house.json` |
| Kokospalme (Pastell) | Blätter `#4f7f6e → #dbeccb`, Stamm `#8c5f52 → #ecc5ab`, Kokosnuss `#f3c76b`, Löcher `#8f6a3a` | `scripts/data/palm-coconut.spec.json` (`recolor`) |
| Blumen | rosa `#f09ab5`, weiß `#ece4d2`, lila `#a98bc0`, orange `#e39a5c`, Mitte `#f3c76b` | `theme.json` `flower.*` |


## Bodenschatten (`src/shadows.ts`)
| Kategorie | Form | Deckkraft | Quelle |
|---|---|---|---|
| Spieler | Oval, 4 Zeilen | 0.3 | `PlayerShadow.tsx` |
| B Funktional (Haus, Shop, Palme, Bank) | Oval `[1,0,1]` unter dem ganzen Fuß | 0.2 | `SHADOW_SHAPES` |
| B Zaunteile, Tore | Oval `[0,1]` pro Fuß-Abschnitt | 0.2 | `SHADOW_SHAPES` |
| A Umgebung | Gelände-Ring (`AO`), Grasbüschel eigenes Oval | `AO.dark` | `terrain.ts`, `GrassShadow.tsx` |
| C Sammelbar | keiner | – | – |
