# ASCIIA BAY interface checklist

Use the [UI checklist](UiChecklist.md) to review new decisions and the
[design system](DesignSystem.md) for the current interface.

Pictures:
- **Missing states** (design preview, 30 Dec 2026): https://claude.ai/artifact/FJ6s3Q6x4m2qFvxvm1GhFs
- **Four screens, three proposals each**: https://claude.ai/artifact/BsbNjy3mKHZuFqhMarWM7S

A tick means the state exists in the code at `539d5b9` (PR #99).
Design approval and playtesting are separate checks.

---

## 1. Shared pieces from the missing states

Use these before inventing anything.

| Piece | For | Look |
|---|---|---|
| **Note** | something happened, no decision needed | Paper `#fffdf8`, radius 16, ochre icon 22, title 16 / 500, second line 14 / 400. Only achievements use the quest card’s edge. Show one at a time, centred 10% below the top. Most wait for input and then stay 3 s. See [DesignSystem.md](DesignSystem.md) §8e for timing exceptions. |
| **Panel** | the player has to decide | a small centred `<Panel>` with the selected option in yellow |
| **Full page** | the game cannot go on | cream `#f4ead9`, the four garden signs, title 24, text 16, one or two buttons |
| **Empty window** | nothing to show yet | the item card says what is missing and how to get it |
| **Buttons** | everywhere | two states only: picked or hovered (bright yellow), not picked (faint). A button that cannot work is not shown; what does work takes its place |

## 2. Implemented states

### Saving and recovery

- [x] Autosave groups lasting changes, checks every minute and attempts to save when the tab is hidden or closed.
- [x] Browser saves are validated and read back. An earlier save can be used for recovery.
- [x] New game and Import save can keep a separate copy of the replaced game.
- [x] "Progress restored" and "Earlier save restored" distinguish the two recovery paths.
- [x] "Connection lost" appears after 3 s offline. On phones it clears after 6 s at most. Reconnecting triggers "Connection restored" if the first note appeared.
- [x] "Couldn’t save progress" offers a backup. A failed manual save shows the warning again.
- [x] "Save game" in Settings shows the last successful save time when known. Ctrl + S or ⌘ + S downloads a backup.
- [x] Full-page errors cover failed loads and crashes with saved or unsaved progress.
- [x] When two tabs are open, a panel lets the player choose which one to use.

See [save storage](../src/save.ts), [recovery](../src/recovery/CrashGuard.tsx)
and the [game handlers](../src/App.tsx).

### Crafting, imports and gameplay

- [x] After 45 s the blueprint shows a turning arrow. Hovering reveals × and an explanation. Clicking opens "Cancel crafting?".
- [x] A failed request returns the description to the field. Only the player can resend it.
- [x] Importing over a save asks first and offers a backup.
- [x] A dotted underline marks terms with a [help bubble](../src/ui/Help.tsx).
- [x] The English review of 30 Dec 2026 covers [System](voice/System.md), [Gameplay](voice/Gameplay.md) and [Mitchy](voice/Mitchy.md).
- [x] "Invalid save file" offers "Choose another file" and "Back".
- [x] The [crafting error panel](../src/AiDownPopup.tsx) explains what is kept or refunded and offers a backup.
- [x] A full garden bed shows "Garden bed full. Clear a spot to plant more." above the player.
- [x] The shop offers "Sell items" for a shortfall. Sold-out crafting tokens leave only "Cancel".
- [x] "Your inventory is empty", "Nothing to sell yet" and "Nothing to recraft yet" each explain how to get an item.
- [x] Blocked test links and consent each have a full page.
- [x] World actions use centred questions with contextual choices. Mitchy opens directly.
- [x] The intro ends without a map hint. The first map discovery remains available during quests.

## 3. Original proposals and current behaviour

The recommendations below come from the design preview. The list after the
table records what is visible in the game.

| Screen | Its job | A (minimal) | B (minimal) | C (new direction) | Recommended |
|---|---|---|---|---|---|
| **Discovery note** | say that something new was found, without stopping the game | the shared note: star, title, one sentence | one line with an icon | the quest card shows it for 3 s | A |
| **Time and last save** | show the time, give trust that progress is safe | second pill "Last saved at 14:02" (as in the missing states) | second pill, icon and time | the clock's sun turns into the save icon for 2 s; exact time in Settings | C |
| **Map** | show where I am and where Mitchy is | name tags as labels, clear edge | avatars as pins, panel fits the map | full screen, no panel | B |
| **AI notice, start screen** | say before the start that AI helped make the game and works inside it | one line on a cream label | the shared note, permanent | a small AI button that opens the text | A |

- [x] **Discovery note.** The shared note has a star, title and one line of detail.
- [x] **Time and last save.** A second pill shows a disk icon and "Last saved at 14:02" when the time is known.
- [x] **Map.** The [map panel](../src/GameMap.tsx) uses labelled arrows for "You" and character names.
- [ ] **AI notice on the start screen.** The design choice remains open.
