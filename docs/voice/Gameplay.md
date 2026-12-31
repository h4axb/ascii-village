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

## F prompts and the questions on a click

Both use **the same wording**, written once (`action` in `src/interact.ts`, the
boat's in `QL`, `src/quest/quests.ts`): lower case in the world, with a capital
and a question mark as the panel's title (`askFor`).

| In the world | Panel after a click | Buttons |
|---|---|---|
| F open shop | "Open shop?" | Open / Cancel |
| F water strawberries | "Water strawberries?" + how the plant is doing | Water / Cancel |
| F enter ship · B return to inventory | "Enter ship?" | Enter / Return to inventory / Cancel |
| F disembark ship | "Disembark ship?" | Disembark / Keep sailing |
| F collect flower | "Collect flower?" | Collect / Cancel |
| F shake palm tree | "Shake palm tree?" | Shake / Cancel |
| F sit on the bench | "Sit on the bench?" | Sit / Cancel |
| F open the gate | "Open the gate?" | Open / Cancel |
| (an item the player placed: click only) | "Return Little lamp to inventory?" | Return / Cancel |

- **Clicked from too far away:** "Move closer to the flower.", with the thing's own name (`name` in
  `src/interact.ts`): the shop, the house, the palm tree, Mitchy, Little lamp. No question then.
- **Verb first, no full sentence**, no "Do you want to …", no name on its own
  above the question. Nothing is said twice.
- The button is the title's verb alone. A line of text under the title only if
  it says something new (a plant's water, its time).

## Feedback and the playtest

- Both crafting variants ask with **the same neutral words**: "How did this
  craft turn out?", "I like it / Not quite". Never "Rate how great …".
- Reasons, tags and scales are data: their stored values don't change with the
  wording around them.
- An answer the player leaves to him is "Let Mitchy decide" (stored as "You
  decide").
