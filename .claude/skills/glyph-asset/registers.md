# Größenregister und Spec-Format

## Spielpixel
- Der Boden ist aus quadratischen Blöcken gebaut. Ein Block ist 1 Zeichen breit und 0.6 Zeilen hoch, weil eine Zeile 5/3 Zeichen hoch ist (`src/font.ts`, `WORLD_ASPECT`).
- Bei 14-px-Schrift ist ein Block 8.4 × 8.4 px.
- Jedes Asset zeichnet seine Hintergrundfüllung (`bg`) in genau diesen Blöcken. Dadurch passen Haus, Zaun, Blume usw. auf dasselbe Raster.

## Register
- Glyphzellen bei `scale = s` sind `s` Zeichen breit und `s` Zeilen hoch.
- Ein Spielpixel umfasst also `1/s` Glyphspalten und `0.6/s` Glyphzeilen.
- `build.py` ordnet jede Glyphzelle über ihren Mittelpunkt einem Spielpixel zu. Dadurch stimmt das Raster auch bei nicht ganzzahligen Zeilen.

| Register | scale | Spalten × Zeilen pro Spielpixel | Beispiele |
|---|---|---|---|
| XS | 0.5 | 2 × 1.2 | Blume, Gras, Pilz, Item |
| S | 0.333 | 3 × 1.8 | Spieler, NPC, Zaun, Bank, Schild |
| M | 0.25 | 4 × 2.4 | Palme, Baum, Busch, Brunnen |
| L | 0.2 | 5 × 3 | Haus, Shop, Boot |

## Bestehende Assets außerhalb des Systems (Stand jetzt)

| Asset | scale heute | Register | Ziel-scale |
|---|---|---|---|
| Palme (`src/data/palm.json`) | 1 | M | 0.25 (mehr Dichte, Wunsch des Users) |
| Haus (`src/data/house.json`) | 0.36 | L | 0.2 |
| Spieler (`src/data/player.json`) | 0.15 | S | 0.333 |
| Zaun (`picket-*`) | 0.125, platziert 0.08 | S | 0.333 |
| Blume (FLOWER_PLUS) | 0.5 | XS | 0.5 ✓ |

## Spec-Format (Eingabe für `build.py`)
```json
{
  "slug": "wood-fence-a",
  "label": "Wooden fence",
  "kind": "fence",
  "group": "Fences",
  "interactable": false,
  "register": "S",
  "palette": { "c": "#f2c48a", "p": "#d9965a", "s": "#c27f46", "r": "#e3a465", "q": "#cf8f55" },
  "pixels": [
    ".c...c...c.",
    "cpc.cpc.cpc",
    "rprrrprrrpr",
    "qsqqqsqqqsq",
    ".p...p...p.",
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
  "solid": true,
  "open": { "pixels": ["..."], "solid": true }
}
```

**`pixels`:** eine Zeile pro Spielpixelzeile, ein Palettenschlüssel pro Spielpixel, `.` für leer.

**`glyphs`** legt pro Schlüssel eines davon fest:
- `char`: eine feste Glyphe;
- `ramp`: hell → dicht. Gewählt wird nach Licht (oben links) und Rand, mit leichtem Dither;
- `pattern`: Kachelmuster in Glyphzellen, z. B. `["=-", "-="]`.

Ohne Eintrag gilt die Palmen-Rampe `·∘oO8B`.

**`fg`** ist optional. Standard ist `auto`: ein Ton heller oder dunkler als die Pixelfarbe, ohne dunkle Kontur.

**`solid`:**
- Standard: alle gezeichneten Zellen blockieren;
- `false`: nichts blockiert (Bodendeko).

**`open`:** nur für `kind: "gate"`, die Pixelkarte im geöffneten Zustand.

**Ausgabe:** ein AssetDef im Repo-Format mit `scale`, `palette`, `sprite`, `colors`, `bg`, `solid` und optional `open`, direkt nutzbar in `src/data/assets/<slug>.json`.
