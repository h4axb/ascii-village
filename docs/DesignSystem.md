# UI/UX design system (in-game)

How the game's interface looks and behaves: the start screen, the HUD,
panels, sheets (crafting, inventory, shop), dialogue and chat. The world's art
(terrain, sprites) has its own guides: [ArtStyleGuide.md](ArtStyleGuide.md)
and [Theme.md](Theme.md). The short version on one page:
[ASCIIA-BAY-Design-System.md](../ASCIIA-BAY-Design-System.md).

Source of truth is the code, this file summarises it:

| What | Where |
|---|---|
| The new design, every rule under `html.ds-v2` | `src/design-v2.css` |
| The shared components and their base tokens | `src/ui/` (`index.ts`, `ui.css`) |
| Which design is on | `src/design.ts` (`NEW_DESIGN`); `index.html` sets `html.ds-v2`, or `html.ds-v1` on `/alt` |
| Reference mockups and the plan behind it | `design/crafting-specs/ref-mix/UMSETZUNGSPLAN.md`, `design/crafting-panel.html` |
| Avatars, coin, icons, logo | `design/avatars/`, `design/coin/`, `design/icons/`, `src/assets/design/` |

If the code and this file disagree, the code wins and this file gets updated.

---

## 1. Principles

1. **Warm and friendly, not techy.** Cream paper, butter yellow, coin brown,
   one orange accent. No dark glass, no glow, no outlines around cards.
2. **One button language.** Every pressable thing is butter yellow with a hard
   coin-brown edge (`2px 3px 0`). Not picked: the same button, faint
   (`--n-dim`, its own dull edge). Not possible now: not shown.
3. **Selection is shown, never guessed.** The picked option is yellow with its
   edge; all others are faint (the start screen's picked one also has a white arrow). Keyboard and mouse select the
   same way.
4. **The world stays visible.** Panels and sheets sit on a light, blurred
   scrim (`rgba(28, 28, 26, 0.2)` + `blur(6px)`), never a black curtain.
   The same layer behind every window and panel (also the map, the rating and
   the name entry). Questions inside the workshop and the paint mode have the very same layer,
   once, over the world and the workshop together (never one blur inside another). Not behind dialogue lines and the pick
   popup: they belong to something in the world that has to stay visible.
5. **Two typefaces, two jobs.** Fredoka for all interface text. The game's
   monospace grid font for anything made of glyphs (sprites, items, the
   world). Sprites inside UI boxes keep the grid font.
6. **Tilt only where it's playful.** The start screen's buttons and the chat's
   name tags are tilted. Options, slots and cards in the game stand straight.
7. **Responsive by default.** Every screen works from phones (390 px) to wide
   desktops; below 820 px layouts change (see §8).

---

## 2. Tokens

### Colour (`html.ds-v2`, `--n-*`)

| Token | Value | Use |
|---|---|---|
| `--n-yellow` | `#ffda6e` | butter yellow: buttons, picked options, pills (clock, coins), bookmarks |
| `--n-edge` | `#8a6a24` | coin brown: the hard edge under buttons, button text, hover of icons |
| `--n-ochre` | `#c0983f` | icons on yellow, coin amounts |
| `--n-pale` | `#f8e8b8` | not picked in the crafting chat, the craft button while it can't be used |
| `--n-pale-ink` | `#c2a66c` | text on pale buttons |
| `--n-dim` / `-edge` / `-ink` | `#efe0b4` / `#cdb981` / `#a08b5e` (icons `#b89f68`) | the faint button: every option that isn't picked. Low contrast on purpose (about 2.5): only the picked one stands out |
| `--n-soft` | `rgba(226, 210, 174, 0.22)` | the item card: a soft field without outline |
| `--n-cream` | `rgba(246, 241, 227, 0.96)` | the main card surface (sheets, quest card) |
| `--n-paper` | `#fffdf8` | small panels, notes, and what sits on a card: slots, dialogue box, chat bubbles, art boxes |
| `--n-card` | `#fff5ed` | secondary cards: result card, feedback panels |
| `--n-line` | `#f3ddd5` | the 2 px border of slots and secondary cards |
| `--n-ink` | `#4a3a30` | body text |
| `--n-ink2` | `#8a7166` | secondary text, labels, descriptions |
| `--n-tag` | `#f0913f` | name tags (Mitchy), the orange top of the quest card, the dialogue's ▼ |
| `--n-mitchy` | `#fbc08f` | Mitchy's avatar background |
| `--n-player` | `#a5d89a` | the player's avatar background |
| — | `#6dbb5c` | the player's name tag in chat; the "go" colour (`--ds-go`) |
| — | `#c9a99c` | input border, scroll thumb |

The component tokens (`--ds-*` in `src/ui/ui.css`) are remapped to this light
palette in `design-v2.css` ("the design tokens in the light palette"), so any
panel still built on them follows the design without rules of its own:
`--ds-text #4a3a30`, `--ds-text-soft #6b5a4e`, `--ds-text-muted #8a7166`,
`--ds-surface #fffdf8`, `--ds-select #8a6a24`, `--ds-name #f0913f`,
`--ds-go #6dbb5c`, `--ds-radius 18px`, `--ds-radius-sm 14px`.

### Type

| Style | Font | Size / weight |
|---|---|---|
| Start screen title | `16x8 Pxl Sans` (`src/fonts/16x8pxl-sans.ttf`) | 12.2vw, one line, white, no outline; 1 font pixel = font-size / 20 |
| Interface text | `Fredoka` (variable 300–700, `src/fonts/fredoka-latin-var.woff2`) | body 16–18 / 500 |
| Option / action label | Fredoka | 18 / 500, ink when picked, `--n-dim-ink` when not |
| Option subline | Fredoka | 14 / 400, in the label's colour |
| Name tag | Fredoka | 13.5–19 / 600, white on `--n-tag` |
| Dialogue text | Fredoka | 18 / 500, line height 1.5 |
| Chat bubble | Fredoka | 16 / 500, line height 24 px |
| Numbers in pills (clock, coins) | Fredoka | 18–20 / 500 |
| Sprites, items, the world | the game font (`--game-font`, monospace grid) | set by the scene |

No text shadow or stroke on HUD numbers: the old glow is switched off
explicitly.

### Shape and depth

| Thing | Radius |
|---|---|
| Sheet card, panel, dialogue box, chat bubble | 24 px |
| Secondary card (result) | 18 px |
| Item card, option, action button, Recraft row | 16 px |
| Slot, field, picture | 12 px |
| Icon button | 12 px |
| Pills (clock, coins, name tags) | 999 px |

- **The hard edge:** `box-shadow: 2px 3px 0 #8a6a24` on everything pressable
  and on picked things. Where a clip-path or a bag would cut it, it is a
  `filter: drop-shadow(2px 3px 0 #8a6a24)` on the whole shape instead (coin
  pill + bag, the quest bookmarks).
- **No shadows, no borders on the large windows.** Depth comes from the edge,
  the cream/paper contrast and the scrim. White panels and notes
  have neither: no outline, no edge line, no shadow. Achievement notes (star) and the dialogue box have the
  paper edge (`--n-paper-edge`: 2 px `#e2d2ae` and a short soft shadow).
- **Avatars:** 68 px (56 px on phones), white 3.5 px frame, radius 14, the
  picture zoomed to 125 % (the player: 140 %, aimed at the face). On the map they
  are pins: 44 px, the same frame, a white tip, no names; two that would cover each
  other step aside, their tips stay on the characters.

### Motion

| What | How |
|---|---|
| Option label when picked | scales to `--ds-option-sel-scale` 1.08, `0.16s ease-out` |
| Option press | `transform .15s` |
| Result card | slides in: `bp-result-in` 0.8 s ease-out, 8 px up + fade |
| Blueprint drawing | grows from the paper's top, never jumps; progress bar `width 0.1s linear` |
| Scroll bars | appear only while scrolling, gone 900 ms after (`src/ui/autoHideScroll.ts`) |
| Start screen buttons | each one tilted (+2°, −0.8°, +1.5°, −1.2°); fade in after the title starts (see §5) |
| Start screen title | emerges pixel by pixel, then boils on a loop (see §5) |

---

## 3. Components (`src/ui/`)

Every full-screen window is built from these, so they share one look.

| Component | What it is | Notes |
|---|---|---|
| `<Sheet>` | the frame of crafting, inventory and shop | top bar stands free above the card: back ← left, close ✕ + money right (gap 14), 22 px above the card; card 1100 px wide (`min(1100px, 92vw)`), cream, radius 24, padding 32 (workshop: its own). `fill`: runs top to bottom. Fits itself to the window (`useFitToScreen`), never scrolls the page |
| `<Split>` | two columns: content \| detail | slots keep their width, the detail takes the rest |
| `<SlotGrid>` | the item slots, 5 per row | paper, 2 px `--n-line`, radius 12, only the picture: no label, no amount (they are in the slot's `aria-label` and on the item card). Hover = the 2 px line in yellow; picked = an even yellow outline, 3.5 px like the avatars' frames |
| `<DetailPanel>` | the item card and its actions | card: `--n-soft`, no outline or lines, radius 16, padding 20/24; one tag top right (price, white pill with `×3`, `2 left` or `In hand`), then centred picture, name 20/26 600, text 16/24. An item crafted from a prompt has a "Prompt" row: closed, a click opens the text. The buttons stand below the card on their own, never in a box |
| `<ShopFlags>` | Buy / Sell in the shop | two post-its at the card's left edge, the quest card's bookmarks mirrored (see Bookmarks) |
| `<FitSprite>` | an ASCII sprite fitted into a fixed box | keeps the game's grid font |
| `<Dialogue>` | a character's line | paper box, radius 24; orange name tag sits ON the top edge (half above), 32 px from the left, 36 px tall; ▼ in orange is the one way on; answers beside it (phones: below), on their own without a box |
| `<Panel>` / `<ChoicePanel>` / `<MenuList>` | a small centred card (questions, menus, settings, hints) | paper, radius 24, padding 24/28, no outline, no edge line, no shadow, in the workshop either; no orange bar (that is the quest card's). Buttons 32 px under the text and 16 px wider on both sides, so their words start on the title's line. Type: title 20/26 600, option and row names 18/500, text 16/24 500, second lines 14/21 400. Colour: `--n-ink`, second lines `--n-ink2`, icons and keys `--n-edge`; on the yellow button too (dark text, coin-brown icon), so the picked one reads best. Icons 22 px, line 1.5, as everywhere. A question is the title itself ("Open shop?", "Leave the workshop?"), a text under it only for something new. One yellow button at most (the picked option or the way on), every other one faint (`--n-dim`, icon `--n-dim-icon`), X and back arrow plain. One hover for all that can be clicked in them (options, rows, X, back arrow): it becomes the yellow button with the hard edge. Menu rows: icon, name, one line below, chevron if it opens a page; 16 px between icon and text, 10 px between rows. The HUD is blurred behind them as behind the sheets. The key right behind the action's name, 8 px away, smaller (0.76 em) and 400: Leave [F], Stay [Esc]. In the text only the words the decision hangs on are 600: Your **unused token** stays in your **inventory**. |
| `<ChatMessage>` `<Bubble>` `<Portrait>` | a conversation (crafting chat) | avatar left (Mitchy) or right (player); bubbles start 44 px below the avatar's top so the ear points at its middle; tag tilted −3.5° (player: green, +3.5°) |
| `<Row>` `<Stepper>` | label/value rows, a − n + control | stepper on paper, 2 px line, radius 12, ochre buttons |
| `<Currency>` | the money pill | yellow pill, coin bag overlapping its left end, a light inner arc, the edge as drop-shadow |
| `<Blueprint>` | Mitchy drawing the craft | blue paper (`#4a82ea`), white lines, status + bar under it; scales with its bubble (container units). After 45 s (`Slow`; dev: `/?slowcraft=ms`) a blue tint (`rgba(36, 84, 176, .72)`, blur 6 px) covers the sheet, exactly to its edges and not the rolls. In its very middle only a turning white arrow in a 60 px round button, no text, no outline; hover or focus, and while its question is open, = × with what cancelling does under it. The whole sheet is the button. A click opens the `<ChoicePanel>` "Cancel crafting?" |
| `<Term>` `<TokenTerm>` `<BackupLink>` (`Help.tsx`) | a word with an explanation | 600, dotted underline (1 px in the text's colour, 4 px below), pale yellow behind it (`--n-pale`) on hover; the explanation in a cream bubble (`#f6f1e3`, the solid `--n-cream`, to stand out from the white panel; no outline, no shadow; radius 16, padding 16, 320 px wide; title 16/24 600, text 14/21 400, keys `.ds-kbd`, the one key cap of the game, also on the Controls page and in the quest panel: `--n-yellow`, 20 px high, radius 6, `1px 2px 0 --n-edge`, 600 12 px `--n-ink`) on hover, focus or tap, 6 px under the underlined word, starting with it (above it without room); Escape or a click elsewhere closes it. The backup link is one line everywhere: "Download a backup", 600, alone on its line, never inside a sentence, and followed by a round "?" (16 px, 6 px after it, `--n-dim`, yellow while open; on touch a finger's width to tap): the "?" opens the explanation with the keys, the link only downloads |
| icons (`icons.tsx`) | thin-line icons in `currentColor` + pixel icons (`PixelIcon`) | ochre on yellow; turn coin brown on hover |

---

## 4. Patterns

### Buttons and options

| State | Face | Text | Edge |
|---|---|---|---|
| Picked / default action | `#ffda6e` | `#8a6a24`; in panels, windows and dialogue answers `#4a3a30` | `2px 3px 0 #8a6a24` |
| Not picked (everywhere but the crafting chat) | `#efe0b4` | `#a08b5e` | `2px 3px 0 #cdb981` |
| Not picked (crafting chat) | `#f8e8b8` | `#c2a66c` | none |
| Craft button while it can't be used | `#f8e8b8` | `#c2a66c` | toned down, `#dcc07e` |
| Icon button (back, close) | yellow, radius 12 | ochre icon, coin brown on hover | hard edge |

Hover makes any of them the yellow button. Only one is yellow at a time. The
white ▶ arrow (`.sel::before`) is the start screen's and the chat's only.

**Only two states, everywhere** (panels, start screen, full-screen messages): yellow (picked or
hovered) and faint (all others). An option that can't work is not shown: the way that does work
takes its place ("Sell something" when the coins don't reach, only the closing button when nothing
is left to buy or sell, no backup without a save).

### Name tags

An orange pill (`#f0913f`) with white Fredoka 600. Who is speaking. In chat the
tags are tilted (Mitchy −3.5°, player +3.5° and green); on the dialogue box they
stand straight. A panel's title is plain text, no tag.

### Surfaces, in order of depth

1. **Scrim** over the world: `rgba(28, 28, 26, 0.2)`, `blur(6px)`.
2. **Card** (`--n-cream`): the sheet's body, the quest card.
3. **Paper** (`--n-paper`): small panels, the dialogue box, notes, and what sits
   on the card (slots, bubbles, art boxes).
4. **Secondary card** (`--n-card` + 2 px `--n-line`): details, the result card,
   feedback panels in the chat.

The crafting panel's card adds a faint 22 px grid (`rgba(214,160,92,0.18)`)
fading into cream towards the edges.

### Money

Always the yellow pill with the coin bag (`src/assets/design/coin-bag.svg`) on
its left end and the amount in ochre. The same in the HUD and in every sheet.
Prices and "Sell for" use the gold coin (`design/icons/coin.svg`).

### Windows keep still

A click inside a window never moves its title, back arrow or X:
- **Storage** has one size whatever is stored, taken or picked: the item card keeps room for its
  longest text (two lines, three on tablets) and for both buttons ("Store one", "Store all").
- **Settings**, Controls and Crafting preferences are all 460 px wide with the same top edge
  (`--set-top`); only the lower edge follows the content. A list longer than the screen scrolls
  under the fixed title.
- A new window: reserve the room for its fullest state, or pin its top edge.

### Bookmarks

The shop's Buy (blue) and Sell (pink) are the quest card's post-its (§8c), at the
card's left edge, notch outwards, one-colour icons. Picked: on the paper, 72 px
out, edge only on the right. The other: under the card, 48 px out. Between 821
and 1260 px the card gets narrower to make room; on phones they stand on its top
edge.

The crafting history is a butter-yellow bookmark with a notched end
(50 × 77), tucked 14 px under the
card's edge, the hard edge drawn into the shape. On phones the crafting
bookmark stands on top of the card instead, notch up.

### Input row (crafting)

The prompt input (paper `#fffcf6`, 1.5 px `#c9a99c`, radius 14, placeholder
`#9b8278`) and the craft button (170 × 58, radius 22, 23 px label) share one
row on every width; the input gives way. The row floats over the chat's
bottom, with no surface of its own.

### Scrolling

One scroll area per window (the inventory scrolls slots and details
together). Scroll bars are 6 px, thumb `#c9a99c`, visible only while
scrolling.

---

## 5. Screens

### Start screen

- Behind it: a live view of the island's east coast with the animated sea.
- Title "ASCIIA BAY" in `16x8 Pxl Sans`, white, top left (3.8vw / 6.4vh,
  12.2vw).
- **Entrance** (`src/PixelTitle.tsx`, numbers in `src/data/startTitle.json`):
  after 0.6 s the title emerges pixel by pixel in 2 s like the intro's door
  (a front from its foot; each pixel first flickering water, then white),
  then stands still but keeps a gentle "boil" on a loop. The menu fades in
  from 2.4 s over 2 s, staggered and rising 6 px; it can be used all along.
  The start editor's frame and `prefers-reduced-motion` show it still.
- Buttons in a column (4.5vw / 38vh, width `clamp(240px, 21.4vw, 380px)`): the
  first (Start / Continue) is 1.12× taller; each button tilted a little; the
  picked one yellow with a white arrow, the others faint.
- All of it is set in the start editor (`/start-editor`, Start screen tab) and
  read as CSS variables (`--st-title-*`, `--st-btn-*`).
- Phones (aspect < 9/10): one centred column, the title on top, buttons
  `min(304px, 78vw)`, 64 px tall, no tilt changes.

### HUD

| Element | Look |
|---|---|
| Clock (top left) | yellow pill, sun icon in ochre, time 18 px coin brown, hard edge |
| Last save (10 px right of the clock) | the clock's pill, same height, disk icon 18 px, text 14 / 400; hidden without a time (§8e) |
| Quest card (left) | a tear-off notepad, see §8c |
| Avatar (bottom left) | as in the game; its menu buttons yellow with ochre icons, labels on cream pills. A click on the hand turns its label into one yellow button, no box: "Equip" with an empty hand, "Unequip" with something in it (16/24 500, radius 14); clicked again, the label is back |
| Coins (bottom left) | the money pill |
| Prompt "F plant seed" | cream pill, the key a small yellow button with a hard edge |
| A click on something in the world (flower, palm tree, bench, gate, shop, a plant, the boat, a placed item) | always the same small `<ChoicePanel>` in the middle, never a popup at the object: the question as title in the F prompt's words (voice/Gameplay.md), its action first and yellow [F], Cancel [Esc]. A garden plant shows its own picture (92 px, `--n-soft`, radius 14) |

### Crafting (Mitchy's workshop)

A `<Sheet fill>` whose card is the workshop: the grid card, the chat (Mitchy
left, player right), the blueprint while Mitchy crafts, the result card, the
floating input row, the history bookmark on the right edge. Everything in the
card is drawn at 125 % (`--cw-zoom` in `design-v2.css`; 110 % below 1024 px,
100 % on phones); the card is at most 1375 × 700, and top bar + card stand in
the middle of the screen's height.

On /1b and /1c Mitchy writes like in a messenger: three moving dots, then the
message, one after another, 1.2 to 4.5 s by its length; her answer buttons come
after the last one. While the player types, their dots stand on the right. The
chat scrolls to every new message. At the start three tags stand above the field:
Color and Size make Mitchy ask (choices as tags, colours with a dab of paint; a
pick goes into the field as a tag with ×), "Surprise me" fills in an idea. The
ideas for a plan ("Add to the plan") open only by a click into the field.

**Rating a craft** (`RatingChat.tsx`, design A): part of the chat, no card. Mitchy asks,
the answers stand on the right in line with the player's bubbles: first the two
votes, then tags (up to 3; picked yellow, the others faint). "+ Add your own tag"
folds out into the text field (320 px, `.24s`), with a ↵ button at its right end;
↵ or Enter adds the text as a picked tag and the field stays open. A click
elsewhere or Esc folds it in. Done stands in "Craft it"'s place and needs at least one
tag: resting without one and while the field is open, yellow otherwise. No skipping. Afterwards the answers stay in the
chat as the player's bubble. No counters.

**Painting** (`craft/PaintWorkshop.tsx`, from the chat or the inventory): the
same window as the chat, same size and place (the card exactly in the middle of
the height, the back / money / close row above it, 70 px away, less on low screens), but on plain cream
without the grid pattern. Tools and colours left (on phones under the picture), the
picture centred under the title, save and preview in the header.
Grid and zoom ("grid | - 100 % +") are plain brown icons (19 px in 36 px areas)
18 px under the picture and centred on it, at the same place while painting,
zoomed and in the preview, never over the picture. The
sidebar is soft and round: undo / redo (`#f6e8c8`), then the three tools as cream
dabs (`#fff8e6`) in a tray (`#f3e7cc`), the picked one yellow; their edge lies
straight under them (`0 2px 0`, picked `0 3px 0 #bc8a33`). Colours are round dabs
of paint, each a bit off: the item's, then, under a thin line
(`#e6dcc3`, 16 px of air on both sides, no heading), the game's others. Both are sorted by hue in OKLCH (`craft/paletteOrder.ts`: yellow,
orange / brown, red / pink, magenta, purple, blue, cyan, green, neutrals; light
to dark), once on opening; the one in use is ringed where it stands. At 100 % the
picture fills the height. Save is an icon button before the eye, yellow while
there is something to save; it saves and the painting goes on. Back, close and Esc
always ask (`craft/PaintLeave.tsx`): with unsaved changes save, drop or keep
painting. The board is `#ece2c9`, so cream cells stay visible. "Preview" shows the game as it
stands behind the panel, with the item next to the player at its real size
(`craft/PaintFrame.tsx`; 100 % = as big as in the game). Keys: B pen, E eraser,
I eyedropper, G grid, P preview, + / - / 0 zoom, Ctrl+Z / Ctrl+Y, Esc back; the
wheel zooms, Space + drag moves the picture, right click erases, Alt + click
picks a colour.

### Inventory and shop

`<Sheet>` + `<Split>` + `<SlotGrid>` + `<DetailPanel>`. The inventory card is
shorter (`min(560px, 100dvh − 180px)`), content centred. The shop adds
Mitchy's line and the actions under the items; buying and selling have every part
in the same place, only the amount field is added. Recraft has a plain title and
paper rows without outlines; the map is a small panel. On phones all of it stands
under each other in one scroll area, with two rows of slots.

### Dialogue and choices

`<Dialogue>` at the bottom over the world; answers are options. Mitchy's
choice panel (Talk / Recraft / Sell) is a `<ChoicePanel>` with his avatar.

**Birthday for the horoscope** (`MitchyTalk.tsx`): the field in the chat on the right
(the game's text field: `#fffcf6`, 1.5 px `#c9a99c`, radius 14, 16/24), "Read it" where
the workshop has "Craft it", resting until the date is valid, beside the workshop's text field,
always resting ("Enter your birthday to continue."); no other button and no words around the field. Typed as
05.04.1996 (`BirthField.tsx`): digits only, the dots come by themselves; the hint DD.MM.YYYY
goes on the click. A date that can't be right shakes the field (400 ms, 8 px) and stays in it.

### Quest complete and the page before part 2 (`quest/TestScreens.tsx`)

- **Quest complete:** white paper, radius 24, padding 24/28, at most 420 px, centred;
  "Quest complete" 14/21 `--n-ink2`, name 20/26 600, text 16/24 500.
- **Before part 2:** the full page (`.full-screen`) without signs, larger than the others:
  title 48 (phones 32), text 24 (18), one yellow button 340 wide, 24/32.

---

## 6. Interaction

- **Keyboard first, mouse equal.** ↑/↓ move the selection in option lists
  (dialogue answers, panels, the start screen, crafting), Enter picks, Esc
  closes; hovering an option or a slot selects it the same way.
- **One way on.** A dialogue line moves on only via ▼ (or Enter / click on the
  box), never on its own while there's something to read.
- **Back and close are always in the same place** (the sheet's top bar).
- **What can't work isn't shown**; what does work takes its place, and Mitchy says why
  (§4). Only parts that come and go while typing stay and rest: the craft button, − and +.
- **Feedback near the action:** the craft button shows the progress
  (blueprint), the result slides in where the blueprint was.

---

## 7. Accessibility

- Contrast of the main pairs (WCAG ratio; AA needs 4.5 for body text, 3 for
  large text from 24 px, or 18.7 px bold):

  | Text on surface | Ratio | Verdict |
  |---|---|---|
  | ink `#4a3a30` on cream `#f6f1e3` | 9.6 | AA everywhere |
  | ink2 `#8a7166` on paper `#fffdf8` | 4.5 | AA, just |
  | coin brown `#8a6a24` on yellow `#ffda6e` | 3.7 | below AA for body text: the clock (18 px) and the last-save pill (14 px) |
  | white on tag orange `#f0913f` | 2.4 | below AA: tags stay short, 600 weight, and never carry the only copy of a word |
  | ochre `#c0983f` on yellow | 2.0 | icons only, never text |
  | ink `#4a3a30` on yellow `#ffda6e` (picked buttons) | 8.0 | AA everywhere |
  | faint ink `#a08b5e` on faint `#efe0b4` | 2.5 | deliberately low: only the not-picked state, clear again when picked |
  | pale ink `#c2a66c` on pale `#f8e8b8` | 1.9 | the same, in the crafting chat |

  The tag orange and the coin brown on the yellow pills are the two known weak spots;
  darken them first if contrast becomes a requirement.
- Every dialog has an accessible name (`Sheet` `label`, `Panel` `title`);
  icon buttons carry `aria-label`.
- The picked option is also marked by its darker text and edge, the picked slot by
  a thicker outline.
- Motion is small; the start screen's water and the intro honour
  `prefers-reduced-motion`.

---

## 8. Responsive

| Width | Change |
|---|---|
| ≤ 820 px | crafting bookmark on top of the card; avatars 56 px; input row 14 px from the edges; inventory and shop in one column |
| ≤ 600 px | craft button 104 × 50, 18 px label; the input takes the rest of the row |
| aspect < 9/10 | start screen: one centred column, title on top |
| any | sheets scale to fit the window instead of scrolling the page |

---

## 8b. Loading screen and the start transition

- **Loading screen:** cream ground `#F4EAD9` with the four signs ~ v + \* in a
  2×2 in the bottom-right corner (88–140 px). One after the other, each once the
  one before has landed: ~ flows in from the left, v grows from its foot, +
  opens with a quarter turn, \* appears and turns once; then all four close
  from their outside to their centre, and it starts again (5.95 s a round).
  Colours: ~ `#518fbe`, v `#55a85a`, + `#d573a5`, \* `#deae15`. Shapes:
  Fredoka Bold outlines (`src/data/gardenLoader.json`); timeline:
  `src/gardenLoader.ts` (no animation library).
- **Where:** from the first moment the page loads (`src/boot.ts`, before the
  game's code) until the game is there (`main.tsx`): beige from the first
  frame, the signs only after 1 s; once they showed, they play one full round.
- **Never black:** loading and in-between screens are `--screen-bg` #F4EAD9
  (`styles.css`): the page, the start screen's opening, the /alt fade, the
  user test's "saving" screen. Only the intro film keeps its own black.
- **Start → game** (`src/StartIris.tsx`, new design): a classic iris, crisp
  edge, ease-in-out `cubic-bezier(0.65, 0, 0.35, 1)`, no blur or bounce.
  1. Start / Continue / New Game: the circle closes from the edges to the
     middle of the screen (600 ms); the start screen plays on under it.
  2. All beige: the signs start on the first fully covered frame, the game
     starts mounting under it at once, and the signs loop until it is ready;
     then they fade out (0.2 s). No minimum time. Here the signs are a looping
     video (`public/loader.webm` / `.mp4`, one round recorded from
     gardenLoader.ts), so they keep moving while the mount keeps the page busy.
     The signs show at once (no fade-in) and fade out while the circle
     already opens: never a beige-only moment. The boot screen (reload) plays
     the same video while the code loads, lies over the game while its first
     screen mounts, then fades out over it (0.4 s).
  3. Into play: the circle opens from the player (700 ms). Into the intro film
     (New Game): no opening, the film starts at once on its own first frame.
  Reduced motion: 200 ms fades instead of the circle. `/alt` fades to beige.

## 8c. Quest panel: the tear-off notepad (`quest/QuestPanel.tsx` `QuestPanelV2`)

- **Card** always 314 wide, for every step and for the controls, so the head, the hint and the
  bookmarks never move and nothing beside it gets covered; only the height follows the text (at least
  204). Cream, flush with the screen edge. Orange head 62 tall (title 14 / 600, uppercase, 24 from the
  left, clear of the hint), a `1px dashed #d2b481` tear line 8 px under it. The step: icon + task
  (500, 24 px on a 1440 screen: `clamp(17px, 1.67vw, 24px)`), then the subtext 14 / 21 `--n-ink2`;
  both wrap, 32 px short of the picked bookmark.
- **Sheets** (`StackArt`): the top one's bottom right corner lifts, its tip 3.5 px right of the edge;
  the orange head (`.qn-head-bg`) reaches exactly as far. Four pages under it, a little warmer each.
- **Quest / Controls**: the page glides to its new height, the new text fades in and both bookmarks
  slide, all in the same 0.24 s. Page and text are set in the same frame, so no text shows below it.
- **Hint**: the yellow button (34) in an orange ring (48) on the head's
  top-right corner.
- **Bookmarks**: post-its 90 × 42 with a notched end, the edge a second copy
  of the shape in the dark tone of its colour. Quest blue `#9fd3e6` / picked
  `#7cc3dd`, edge `#3f7f9f`; Controls pink `#f7c3cf` / picked `#f2a7bb`, edge
  `#b45e78`. Default: under the card, 48 px out, edge right and bottom (2 / 3).
  Picked: on the paper, 66 px out, edge only on the right (2 / 0). Hover on the
  other one: it slides out too (0.24 s) but stays under the paper until clicked.
  Both are drawn over the paper; the part under it is cut off at the paper's edge (`clip-path`), so
  the deselected one slides in and the picked one rolls out without a jump.
  Hover colours are set on the panel's buttons (the global `button:hover` is dark).
- **Fold**: clicking the picked bookmark slides the paper and the bookmarks
  to the left as one (0.24 s, height unchanged) until the bookmarks stick out
  of the screen edge as default ones; the hint's ring fades and the
  hint pops up above them once they are there (0.17 s). A bookmark opens it again.
- **Step done** (quest showing): a line strikes icon + task (0.3 s), a breath
  (0.18 s), then the sheet below the tear line is torn off down to the right
  in an arc with the picked bookmark stuck on it; under it the darker page,
  then a fresh page with a new bookmark (from 0.38 s, 0.14 s), then the next
  step fades in (0.2 s). About 0.72 s from the rip to the new step.
  Controls showing or folded in: the quest bookmark blinks softly until it is
  picked, then the same beat plays.

## 8d. Interaction outline (`App.tsx` `iaDefs` / `iaBadgeEl`, look in `src/data/interactLook.json`)

- What can be used gets a flat outline in cream `#fff1d6` round its own drawn shape, when it is in reach
  (and also when the mouse is over an object). An SVG filter grows the shape (blocky stays blocky,
  round stays round, corners softened). On the outline the object casts a hard shadow right and
  below, because the light comes from the top left.
- Assets (stable ids):
  - `flowerplus`, `coconut`, `palm-coconut` (placed assets by their slug), `bench`, `cat` (Mitchy), `pond`;
  - `gate-closed` / `gate-open`: open, each wing on its own;
  - `crop-<art>`: one per growth look;
  - `boat`;
  - `house-door`, `shop-door`: a rectangle round the whole door (its box set in the editor).
- In reach it also gets the F badge instead of the "F name" label: the yellow key (no shadow)
  centred in a ring of the outline colour. The same for every asset, whatever its size:
  - **size** fixed: key 13.6, with its ring 17.8 world px, never scaled with the object;
  - **place** centred over what the object draws, its centre 16 world px (`fY`) above the drawn top:
    a gap of about 4.5 px to the outline, so it is never hidden behind its object;
  - "what it draws" (`drawnCells`) is every cell with a glyph **or** its own background (the bench's
    blanket is only background), plus the big overlay glyphs; empty rows and columns don't count;
  - a door's badge stands over its rectangle, a pond with a tree over the crown.
  - `fOff` nudges one asset; no asset uses it. Use it only if an asset's drawn box is misleading.
- It pops in (0.17 s) when the object comes in reach and goes with the outline. It keeps the
  object's depth, so things in front of the object can cover it. The mouse alone gives the outline, no F.
- Doors (`house-door`, `shop-door`) are one rectangle round the whole door (`region`, sprite cells).
- Every value (F height, F ring, F size, outline colour and thickness, object shadow; per asset
  the F offset, outline and shadow, a door's box) is edited live in the world editor's **Interact** tab.
  Its gallery draws every asset with the game's own renderer; drag an F to nudge it. **save**
  writes `src/data/interactLook.json`, which the game reads (no code change needed); **copy JSON**
  exports it.

## 8e. Saving, messages and errors (`src/recovery/`, `src/save.ts`; not on `/alt`)

- **Autosave:** within a second of every lasting action, every 60 s if anything changed, when the
  tab is hidden or closed, and on a crash. Never during a scene or the intro. A save is checked
  (`isSound`) before it is written, then read back. Kept: the newest, the one before
  (`-prev`), the game a New Game or an upload replaced (`-replaced`), a newest save the game kept
  crashing on (`-aside`).
- **New lasting state** belongs in `snapRef` (App.tsx) and in the autosave effect's list below it; if the
  game needs it to run, also in `isSound`. Coins or tokens taken before their result exists are added
  back in the snapshot (`craftPaid`).
- **The last save** stands in a pill next to the clock and in the "Save game" button: "Last saved at
  14:05", "yesterday at 14:05", "on 28 Dec 2026 at 14:05". Never relative ("3 minutes ago"). No time
  known, or one in the future: hidden.
- **Notes** (`addNote`): cream, centred, 10% below the top, ochre icon, one at a time. They wait for the
  world and for the player to move, stay 3 s, fade. First discoveries (achievements) are notes too, but
  don't wait for the player: 3 s, then a 0.25 s fade (`timed`). From 641 to 1240 px wide a note stands at the
  right edge, not centred, so it never covers the quest panel; on phones it lies over the panel's top.
- **Repair** (`CrashGuard`): save, restart under the loading animation, "Progress restored"; crashing again
  right after loading: the save before; after a few tries the error screen.
- **Error screen** (`ErrorScreen`): cream page, the four signs 168 px, 40 px to the title, 16 px to the
  text (16/28 px, balanced), 40 px to the buttons, 16 px between them. No red, no codes.
- **Two tabs** (`tabs.ts`, `TabPanel`): one plays, the player picks which.
- **Offline:** crafting and the horoscope rest; everything else plays on.
- **Empty windows** (`Empty`): 40 px icon, what is missing, how to get it.

## 9. The old design (`/alt`)

`html.ds-v1` keeps the previous look (dark translucent olive glass, the title
image, the `--ds-*` base tokens of `src/ui/ui.css`). Nothing new is built for
it; every new rule hangs off `html.ds-v2`.

---

## 10. Adding something new

How to get from a task to a final design: [UiChecklist.md](UiChecklist.md).

1. Build it from the components in `src/ui/` where one fits.
2. Use the tokens above; a new colour needs a reason (and a line here).
3. Pressable → yellow + hard edge; not picked → faint; can't work → not shown; a card → cream, a
   secondary field in it → `--n-soft` without outline.
4. Put its rules in `src/design-v2.css` under `html.ds-v2`, in the section of
   its screen.
5. Give it its empty, offline and failed state too (§8e).
6. Check it at 390, 834 and 1300 px wide.
