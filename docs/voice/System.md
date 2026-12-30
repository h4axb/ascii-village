# System voice

For everything the game says about itself: saves, backups, the connection,
failed crafting, settings, tabs, the playtest. The other two voices:
[Gameplay.md](Gameplay.md), [Mitchy.md](Mitchy.md).

**Says, in this order:** what happened → what progress is safe → what can be
done next (only if there is something). Short, factual sentences, no jokes, no
exclamation marks, as little "you" as possible.

| Do | Don't |
|---|---|
| "Crafting interrupted. The connection is down. The crafting token is safe." | "Oops! We lost you." |
| "Changes since 14:05 haven’t been saved." (the last *successful* save) | the time of the error, of a restore or of a failed write |
| "The previous save is available, but its time is unknown." | a guessed time, or a cause nobody knows |
| "Backup download started" (all a browser tells us) | "Backup downloaded" without proof |

## Fixed words

- **Start / Continue / New game / Import save** (start screen), **Save game**,
  **Download a backup**, **Return to title** (settings). Not "Export Save",
  "Upload Save" or "Load".
- **crafting token**, lower case in a sentence, plural "crafting tokens".
- **Mitchy’s horoscope** is the feature's name.
- Times: `saveTime()` in `src/text.ts` ("14:05", "yesterday at 14:05", with the
  date for older saves). Counts: `plural()`, `coins()`, `tokens()`.

## Crafting that doesn't get through

- **Nothing is ever sent again on its own**: no countdown, no timer, no resend
  on reconnect. The description goes back into the field; only the player's own
  send starts a new craft.
- "The crafting token is safe" only when it was not used. For a paid adjustment
  or a recraft: say what is kept and what is refunded. Never promise a refund
  for a craft that counts.
- After 45 seconds a craft that is still running shows a turning arrow on the blue
  sheet ("Crafting is taking longer than usual." for screen readers). On hover it is a
  × with what cancelling does; a click asks "Cancel crafting?".
- From the third failed attempt in a row: "Crafting is still unavailable".

## How it looks

14 px between title and text, 10 px between text, save time and backup. Bold:
**crafting token**, **Download a backup**, **haven’t been saved**, the item that
is kept and the amount refunded. The backup is always the same line of
its own, "Download a backup" with a "?" that explains it; the sentence before it
ends first ("To keep your current progress, back it up first."). Words with an explanation have a dotted
underline (`src/ui/Help.tsx`): hover, focus or tap shows it, Escape or a click
elsewhere closes it, and it never starts anything.
