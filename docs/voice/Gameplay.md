# Gameplay voice

For what the player does in the world: toasts, prompts, quests, item cards, the
shop's and the workshop's labels, feedback. The other two voices:
[System.md](System.md), [Mitchy.md](Mitchy.md).

**Leads with the action or its outcome**: "3 strawberries harvested", "Plant
seed", "You need 5 more coins". One thought per line.

- **Sentence case** for labels and titles, as in "Craft a watering tool" and
  "Crafting token". World prompts start with a lower-case verb.
- **Exact things:** the right key for the device in use (key, button or "Tap"),
  the amount, the item, the place that exists on this map.
- **Counts agree:** 1 coin, 2 coins (`src/text.ts`). Totals and prices are the
  real ones, from the same constants the game charges with.
- **Buttons say what they do:** "Sell for 12 coins", "Cancel", not "Never mind"
  or "OK". An option that can't work isn't shown.
- British spelling: colour, favourite.

## World prompts and click questions

Use one action phrase for both the world prompt and the question. In
[`interact.ts`](../../src/interact.ts), `askFor` capitalises the first letter
of `action` and adds a question mark. The ship uses the same helper with
`QL` from [quests.ts](../../src/quest/quests.ts).

The first column gives the action behind the F badge. Where the badge
replaces the text, the player sees just the key. An instruction such as
"hold to" belongs only in the world prompt.

| Action or target | Panel after a click | Buttons |
|---|---|---|
| F open shop | "Open shop?" | Open / Cancel |
| F water strawberries | "Water strawberries?" with growth or water status | Water / Cancel |
| F harvest strawberries | "Harvest strawberries?" | Harvest / Cancel |
| F remove strawberries | "Remove strawberries?" with "This plant dried out." | Remove / Cancel |
| F enter ship · B return to inventory | "Enter ship?" | Enter / Return to inventory / Cancel |
| F disembark ship (click a nearby shore or deck) | "Disembark ship?" | Disembark / Keep sailing |
| F collect flower | "Collect flower?" | Collect / Cancel |
| F shake palm tree | "Shake palm tree?" | Shake / Cancel |
| F sit on the bench | "Sit on the bench?" | Sit / Cancel |
| F stand up | "Stand up?" | Stand up / Stay seated |
| F open the gate | "Open the gate?" | Open / Cancel |
| F close the gate | "Close the gate?" | Close / Cancel |
| (an item the player placed: click only) | "Return Little lamp to inventory?" | Return / Cancel |

- Start with the verb. Keep the whole phrase when shortening it would change
  the meaning, as in "Stand up". Add a second line only for new information.
- Clicking Mitchy starts the interaction directly. Skip "Talk to Mitchy?".
  A shore or deck out of reach gets "Move closer to the shore." instead of a question.
- In these panels, **F** takes the first action and **Enter** takes the
  highlighted one. **B** returns the ship to inventory when boarding is offered.
  **Esc** dismisses the question, including "Stay seated" and "Keep sailing".

## Feedback and the playtest

- Both crafting variants ask with **the same neutral words**: "How did this
  craft turn out?", "I like it / Not quite". Never "Rate how great …".
- Reasons, tags and scales are data: their stored values don't change with the
  wording around them.
- Use "Let Mitchy decide" when the player can leave a choice to Mitchy.
