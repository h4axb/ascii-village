# The finished look: what is decided, what is open

What Asciia Bay's interface still needs until it is final. How to decide:
[UiChecklist.md](UiChecklist.md). Values: [DesignSystem.md](DesignSystem.md).
Once something is built, it moves to `DesignSystem.md` and is ticked here.

Pictures:
- **Missing states** (design preview, 30 Dec 2026): https://claude.ai/artifact/FJ6s3Q6x4m2qFvxvm1GhFs
- **Four screens, three proposals each**: https://claude.ai/artifact/BsbNjy3mKHZuFqhMarWM7S

Nothing on this page is in the game yet unless it is ticked.

---

## 1. Shared pieces from the missing states

Use these before inventing anything.

| Piece | For | Look |
|---|---|---|
| **Note** | something happened, no decision needed | paper `#fffdf8`, radius 16, no outline, no shadow (achievements: the quest card's edge); ochre line icon 22; text 16 / 500, second line 14 / 400; centred, 10 % below the top. Waits until the player moves, then stays 3 s (achievements: 3 s at once, then fade). At the right edge from 641 to 1240 px wide. One at a time |
| **Panel** | the player has to decide | the small centred `<Panel>`; the yellow button is the safest way on |
| **Full page** | the game cannot go on | cream `#f4ead9`, the four garden signs, title 24, text 16, one or two buttons |
| **Empty window** | nothing to show yet | the item card says what is missing and how to get it |
| **Buttons** | everywhere | two states only: picked or hovered (bright yellow), not picked (faint). A button that cannot work is not shown; what does work takes its place |

## 2. Missing states

**Saving and repair**
- [ ] Every lasting action saves within a second; every 60 s if something changed; when the tab closes or the game crashes. Two saves are kept, a new one replaces them only after it was read back.
- [ ] Progress restored / Previous save restored (note)
- [ ] Offline (note, stays until the connection is back) / Back online (note)
- [ ] Browser cannot save (note, once, with the backup keys)
- [ ] "Save game" in Settings with the time of the last save; Ctrl + S for a backup
- [ ] Error with progress saved / not saved, game cannot load (full page)
- [ ] Open in two tabs (panel)

**Everything else**
- [x] Crafting takes long: tint and turning arrow on the blue sheet, × with an explanation on hover, "Cancel crafting?" as a panel
- [x] Crafting fails: no countdown, no resend; the description goes back into the field
- [x] Import over a save asks first and offers a backup
- [x] Words with an explanation: dotted underline and bubble (`src/ui/Help.tsx`)
- [x] All game texts after the English review of 30 Dec 2026: [voice/System.md](voice/System.md), [voice/Gameplay.md](voice/Gameplay.md), [voice/Mitchy.md](voice/Mitchy.md)
- [ ] Wrong save file (panel; today: small red text)
- [ ] AI not reachable (panel; the token stays with the player)
- [ ] Something in the world cannot be used, such as a full garden bed (note above the player)
- [ ] Too few coins, sold out (shop)
- [ ] Empty inventory, nothing to sell, nothing to recraft
- [ ] Test link blocked, consent page (full page, their own text)

**Proposed there, not confirmed yet:** a safety copy before New Game and Upload
Save; the failed manual save; no time for old saves; the offline note waits 3 s
and leaves after 6 s on phones; the horoscope pauses offline.

## 3. Four screens to pick

| Screen | Its job | A (minimal) | B (minimal) | C (new direction) | Recommended |
|---|---|---|---|---|---|
| **Discovery note** | say that something new was found, without stopping the game | the shared note: star, title, one sentence | one line with an icon | the quest card shows it for 3 s | A |
| **Time and last save** | show the time, give trust that progress is safe | second pill "Last saved at 14:02" (as in the missing states) | second pill, icon and time | the clock's sun turns into the save icon for 2 s; exact time in Settings | C |
| **Map** | show where I am and where Mitchy is | name tags as labels, clear edge | avatars as pins, panel fits the map | full screen, no panel | B |
| **AI notice, start screen** | say before the start that AI helped make the game and works inside it | one line on a cream label | the shared note, permanent | a small AI button that opens the text | A |

- [ ] Discovery note: picked ___
- [ ] Time and last save: picked ___
- [x] Map: picked "avatars as pins", without names (31 Dec 2026)
- [ ] AI notice: picked ___
