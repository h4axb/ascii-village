# Gameplay voice

For what the player does in the world: toasts, prompts, quests, item cards, the
shop's and the workshop's labels, feedback. The other two voices:
[System.md](System.md), [Mitchy.md](Mitchy.md).

**Leads with the action or its outcome**: "3 strawberries harvested", "Plant
seed", "You need 5 more coins". One thought per line.

- **Sentence case** everywhere: "Craft a watering tool", "Crafting token".
- **Exact things:** the right key for the device in use (key, button or "Tap"),
  the amount, the item, the place that exists on this map.
- **Counts agree:** 1 coin, 2 coins (`src/text.ts`). Totals and prices are the
  real ones, from the same constants the game charges with.
- **Buttons say what they do:** "Sell for 12 coins", "Cancel", not "Never mind"
  or "OK". An option that can't work isn't shown.
- British spelling: colour, favourite.

## Feedback and the playtest

- Both crafting variants ask with **the same neutral words**: "How did this
  craft turn out?", "I like it / Not quite". Never "Rate how great …".
- Reasons, tags and scales are data: their stored values don't change with the
  wording around them.
- An answer the player leaves to him is "Let Mitchy decide" (stored as "You
  decide").
