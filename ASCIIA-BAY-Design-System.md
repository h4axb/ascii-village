# ASCIIA BAY: Design System

The whole interface as it is live now (31 Dec 2026), on one page.
Values are taken from the code (`src/design-v2.css`, `src/ui/`, `src/recovery/`). Details and reasons: `docs/DesignSystem.md`.

---

## 1. The idea

- **Warm, calm, a little playful.** Cream paper, butter yellow, coin brown, one orange accent. No dark glass, no glow, no red error screens.
- **Yellow means "this one".** Only one option is yellow at a time; all others step back.
- **The island stays visible.** Windows lie on a light blur, never on a black curtain.
- **Two fonts.** Fredoka for all interface text, the game's monospace font for everything made of glyphs.
- **Straight in the game, tilted only for play.** Start screen buttons and chat name tags tilt; everything else stands straight.
- **Keyboard and mouse are equal.** ↑ ↓ or hover to pick, Enter or click to confirm, Esc to go back.

---

## 2. Colours

| Role | Value | Token |
|---|---|---|
| **Butter yellow**: picked option, icon buttons, pills | `#ffda6e` | `--n-yellow` |
| **Coin brown**: hard edge, text on yellow pills | `#8a6a24` | `--n-edge` |
| **Ochre**: icons, coin amounts | `#c0983f` | `--n-ochre` |
| **Tag orange**: Mitchy's name tag, quest card head, ▼ | `#f0913f` | `--n-tag` |
| **Ink**: main text | `#4a3a30` | `--n-ink` |
| **Soft ink**: second lines, descriptions | `#8a7166` (on beige `#7a6257`) | `--n-ink2` |
| **Faint button**: face / edge / text / icon | `#efe0b4` / `#cdb981` / `#a08b5e` / `#b89f68` | `--n-dim`, `-edge`, `-ink`, `-icon` |
| **Pale**: not picked in the crafting chat, craft button at rest | `#f8e8b8`, text `#c2a66c` | `--n-pale`, `--n-pale-ink` |

| Surface | Value | Token |
|---|---|---|
| **Page**: loading and error screens | `#f4ead9` | `--screen-bg` |
| **Card**: large windows, quest card | `rgba(246, 241, 227, .96)` | `--n-cream` |
| **Paper**: small panels, slots, dialogue, bubbles, notes | `#fffdf8` | `--n-paper` |
| **Soft field**: item card, no outline | `rgba(226, 210, 174, .22)` | `--n-soft` |
| **Second card**: craft result | `#fff5ed`, 2 px line `#f3ddd5` | `--n-card`, `--n-line` |
| **Layer behind windows** | `rgba(28, 28, 26, .2)` + `blur(6px)` | `--ds-sheet` |

**Characters:** Mitchy `#fbc08f` with an orange tag, player `#a5d89a` with a green tag `#6dbb5c`.
**Bookmarks:** blue `#7cc3dd` (edge `#3f7f9f`), pink `#f2a7bb` (edge `#b45e78`).
**The four signs:** ~ `#518fbe`, v `#55a85a`, + `#d573a5`, \* `#deae15`.

---

## 3. Type

| Use | Size / line | Weight |
|---|---|---|
| Full-screen message title | 24 / 30 | 600 |
| Panel title, item name | 20 / 26 | 600 |
| Button, option, dialogue line, clock | 18 | 500 |
| Body text, chat, note title | 16 / 24 | 400 to 500 |
| Second line, "Last saved", note text | 14 / 21 | 400 |
| Start screen title | `16x8 Pxl Sans`, 12.2vw, white | |

- **Bold only what a decision hangs on:** Your **token is safe**.
- **Keys:** one small yellow key everywhere (Controls page, quest panel, help bubbles, in the world) (<kbd>Ctrl</kbd> <kbd>S</kbd>); in panels in brackets behind the action: Leave [F].
- No text shadow on interface text.

---

## 4. Shape, spacing, depth

| Radius | Used for |
|---|---|
| 24 | windows, panels, dialogue box, chat bubbles |
| 18 | result card |
| 16 | buttons, item card, notes |
| 12 | slots, icon buttons, amount field, text above the player |
| 999 | clock, coins, last save, name tags |

- **Spacing:** 6 · 10 · 16 · 24 · 32 · 40. Between buttons 10, icon to text 16, panel padding 24 / 28, window padding 32.
- **Title to subtext 14**, in every panel, note and help bubble; 10 between the text lines under it, 32 before a panel's buttons.
- **A panel's buttons** reach 16 past the text on both sides, so their words start on the title's line.
- **Help bubbles** open 6 under the underlined word, starting with it. Solid cream `#f6f1e3`, no outline, no shadow.
- **Hard edge** `2px 3px 0`: under everything you can press. Brown when yellow, `#cdb981` when faint.
- **Paper edge** `0 2px 0 #e2d2ae` plus a short soft shadow: achievement notes and the dialogue box only. White panels and other notes have neither line nor shadow.
- **Large windows have no shadow and no outline.** The dashed line belongs to the quest card only.

---

## 5. Buttons

| State | Face | Text | Edge |
|---|---|---|---|
| **Yellow**: picked or hovered | `#ffda6e` | `#4a3a30` | `#8a6a24` |
| **Faint**: every other option | `#efe0b4` | `#a08b5e` | `#cdb981` |

- Radius 16, padding 11 / 16, text 18 / 500.
- **What can't work isn't shown.** The way that does work takes its place:

| Situation | Shown instead |
|---|---|
| Too few coins | "Sell something" and "Cancel" |
| Tokens sold out for today | "See you tomorrow", the picture at 45 % |
| Nothing to sell | only the closing button |
| No save yet | "Start" instead of "Continue / New game", no backup |

- **Icon buttons** (back, close): yellow, radius 12, ochre icon. In small panels: plain until hovered.
- **Kept in their own style:** the crafting chat (pale answers without an edge) and its craft button (170 × 58).

---

## 6. Building blocks (`src/ui/`)

| Part | What it is |
|---|---|
| **Sheet** | Large window: cream card up to 1100 px. Back on the left, close and coins on the right, above the card |
| **Panel, ChoicePanel, MenuList** | Small centred panel for questions, menus and settings. Plain title, no orange bar |
| **SlotGrid** | 5 slots per row, picture only. Picked = yellow outline 3.5 px |
| **DetailPanel** | Item card: one tag top right (price, amount), centred picture, name, text, folded prompt. Buttons stand below it on their own |
| **Dialogue** | Paper box, orange tag on its top edge, ▼ to go on. Answers beside it (phones: below) |
| **ChatMessage, Bubble** | Mitchy left, player right. Tags tilted 3.5° |
| **ShopFlags** | Buy (blue) and Sell (pink) as two post-its on the card's left edge |
| **Currency** | Yellow pill with the coin bag, the same everywhere |
| **Blueprint** | Blue drawing sheet while Mitchy crafts |
| **Icons** | Thin lines: 22 px in panels, 18 to 20 px in pills, 40 px in empty windows |

---

## 7. Screens

**Start screen.** Live island behind it, pixel title, a column of slightly tilted buttons. The first one is 1.12 × taller.

**HUD.** Clock pill top left, next to it "Last saved at 14:05", below the quest card, then avatar and coins.

**Quest card.** A tear-off notepad, always 314 wide (only its height changes): orange head, dashed tear line, two darker pages under it, blue (quest) and pink (controls) bookmarks. A finished step is crossed out and torn off.

**Crafting.** A chat with Mitchy on a faintly gridded card. Tags, prompt field and craft button float over its bottom, the history hangs as a bookmark on the edge.

**Painting.** Same window without the grid. Tools and colours left, picture in the middle, zoom and grid outside the picture. Colours are sorted by hue. Leaving always asks.

**Inventory, shop, Recraft.** Slots left, item card right, buttons on their own. Buying and selling share one layout.

**Objects in the world.** Within reach they get a cream outline `#fff1d6` and a round F badge: one size for all, centred just above what the object draws. A click opens one small centred panel, the same for all: question as title, action in yellow, Cancel.

---

## 8. Messages and states

| State | How it looks |
|---|---|
| **Loading** | Cream page, the four signs moving in the bottom right corner |
| **Note** | Paper slip, centred, 10 % below the top, ochre icon. Waits until the player moves, stays 3 s, fades. One at a time |
| **Offline** | "Connection lost": crafting and Mitchy’s horoscope pause, everything else goes on. Stays until reconnected (phones: 6 s) |
| **Crafting takes long** | After 45 s, on the blue sheet only: turning arrow, no text; × explains on hover and asks in a panel |
| **Crafting not reachable** | Panel "Crafting unavailable" or "Crafting interrupted": the token is safe, last save, backup. Never sends again on its own |
| **Empty window** | Icon, what is missing, how to get it |
| **Wrong save file** | Panel "Invalid save file" |
| **Two tabs** | Panel: the player picks which tab goes on |
| **Error screen** | Cream page, the four signs standing still, one sentence, one or two buttons. Only if the game can't repair itself |
| **Blocked link, consent** | The same cream page |

**Error screen spacing:** signs 168 px → 40 → title → 16 → text (16 / 28, balanced lines) → 40 → buttons, 16 between them.

### Saving

- **By itself** within a second of every lasting action, every minute if something changed, and when the tab is hidden or closed. Not during the intro or a scene.
- **By hand:** Save game → Saving… → ✓ Saved. <kbd>Ctrl</kbd> <kbd>S</kbd> downloads a backup file.
- **After a crash** the game restarts itself: "Progress restored" or "Previous save restored".
- **Time** is always a clock time: "at 14:05", "yesterday at 14:05", "on 28 Dec 2026 at 14:05".

---

## 9. Words

- Short, friendly, clear: what happened, whether progress is safe, what to do next.
- No codes and no technical words. No relative times such as "3 minutes ago".
- Buttons say what they do: "Reload game", "Choose another file".
- A question is the panel's title, verb first and short, in the words of the F prompt: "Open shop?", "Collect flower?", "Return Little lamp to inventory?". The button repeats only the verb: Open [F], Cancel [Esc].
- Three voices, each with its own page: [System](docs/voice/System.md), [Gameplay](docs/voice/Gameplay.md), [Mitchy](docs/voice/Mitchy.md). All of them write normal English with capital letters.

---

## 10. Motion

| What | How |
|---|---|
| Notes | 0.25 s fade, 8 px |
| Bookmarks | slide out in 0.24 s |
| Start into the game | a circle closes (0.6 s), the signs play, it opens from the player (0.7 s) |
| Craft result | 0.8 s fade, 8 px up |
| Reduced motion | short fades instead of movement |

---

## 11. Screen sizes

| Width | Change |
|---|---|
| over 820 px | two columns, bookmarks at the side |
| up to 820 px | one column, two rows of slots, bookmarks on top |
| up to 600 px | smaller craft button (104 × 50) |
| portrait (under 9:10) | start screen in one centred column |

---

## 12. Readability

| Pair | Contrast | |
|---|---|---|
| Ink on paper | 10.7 | very good |
| Ink on a yellow button | 8.0 | very good |
| Soft ink on paper | 4.5 | good, just |
| Coin brown on a yellow pill | 3.7 | keep it at 18 px or larger; the 14 px "Last saved" pill is below the guideline (4.5) |
| Faint button text | 2.5 | low on purpose, clear again when picked |
| White on orange tags | 2.4 | names only, short and bold |

---

## 13. Adding something new

1. Use a building block from `src/ui/`.
2. Use the colours above; a new colour needs a reason.
3. Pressable = button with a hard edge. Yellow if picked, faint if not, hidden if it can't work.
4. Think of the empty, offline and failed state too.
5. Rules go into `src/design-v2.css` under `html.ds-v2`.
6. Look at it at 390, 834 and 1300 px.

**The old design** stays on `/alt` and gets nothing new.
