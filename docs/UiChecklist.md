# UI/UX change checklist (the game)

Work through this for every UI/UX change in Asciia Bay, top to bottom. The
design is final when every box in §6 is ticked. Values, tokens and components
are in [DesignSystem.md](DesignSystem.md); this file says how to decide.
What is decided and what is still open: [FinishedLook.md](FinishedLook.md).
Words: the voice that speaks decides, [System](voice/System.md), [Gameplay](voice/Gameplay.md) or [Mitchy](voice/Mitchy.md).
Not for `/feedback` (its rules are in `CLAUDE.md`).

**The goal:** the UI does its job better, with as little change to the design
system as possible. Minimal and clean beats new.

---

## 1. Understand the job

- [ ] Write the UI's job in one sentence ("shows clearly how much money I have").
- [ ] Name what the player must see first, second, third on that screen.
- [ ] Take screenshots of the current state in the real game, before any code change.
- [ ] Unclear what the UI is for? Ask before designing.

## 2. Look for what exists

- [ ] Search `src/ui/`, `DesignSystem.md` and the other screens for UI with the same or a similar job.
- [ ] Note how it is built: component, text size, colour, icon, spacing.
- [ ] Also look at the shared pieces in `FinishedLook.md` §1 (note, panel, full page, empty window).
- [ ] Can this UI use the same one? Then use it.
- [ ] A similar UI elsewhere doesn't match? **Ask with a proposal:** show both
      places, name the difference, say which one should win and why. Change the
      other screen only after a yes.

## 3. Design rules

**Text sizes: one role, one size, on every screen**

| Role | Size |
|---|---|
| Panel title, item name, money | 20 |
| Option and button label, dialogue, clock | 18 |
| Text, chat | 16 |
| Subline, secondary text | 14 |
| Key caps, tiny labels | 12 |

- [ ] Every text has a role from the table and its size.
- [ ] A different size needs a different **role**. "Looks better here", "there is
      little room" or "it was already like that" are not reasons. Short of room:
      shorten the text or change the layout.
- [ ] No sizes in between (13, 15, 17). Set apart on purpose: the start screen,
      name tags and the quest card's task, which scale or have their own values
      in `DesignSystem.md`.
- [ ] The same thinking for colour, weight, radius and spacing: two nearly equal
      values without a different role become one (outside this UI: ask, §2).

**Emphasis: one signal, on the element itself**

- [ ] What should stand out gets exactly one stronger signal: size, weight **or**
      colour. Leave its surroundings alone.
- [ ] Nothing says the same thing twice. Go through each part and ask: is the
      meaning lost without it? If not, remove it.

> Example, money: the job is to show the amount clearly. Gold icon + amount at
> 20 is enough. Gold icon + amount at 20 + gold text says "money" twice.

**Icon or text**

- [ ] Icon alone only if the game already uses it for exactly this meaning, or
      everyone knows it (coin, ✕, back). Otherwise icon + word.
- [ ] An icon alone still has an `aria-label`.
- [ ] Can the text be shorter, or go entirely? Try that before adding anything.

**Gaps and conflicts in the design system**

- [ ] The rules contradict each other? The look in the game today wins. Mention
      the conflict, don't change it unasked.
- [ ] A new token, component or icon only after a yes, and then with a line in
      `DesignSystem.md`.

## 4. Propose (before any implementation)

- [ ] Show the current state and three proposals next to each other, in the real
      game screen, on desktop (1300 × 1000):
  - **A and B, minimal:** the smallest changes that improve the job, built only
    from what exists.
  - **C, new direction:** a different idea, just as minimal (for example an icon
    instead of text).
- [ ] For each, one or two lines: what changes, what it does to the visual
      hierarchy, what it reuses, what would be new.
- [ ] Recommend one and say why.
- [ ] Wait for the pick. A mix or another round is normal: repeat §3 and §4.

## 5. Build

- [ ] Components from `src/ui/`, tokens instead of raw values, rules in
      `src/design-v2.css` under `html.ds-v2`.
- [ ] Only what was picked. Remove CSS that is no longer used by it.
- [ ] Check all states that exist: default, hover, picked, disabled, empty, very
      long text or large numbers; keyboard as well as mouse.

## 6. Final check

- [ ] The job from §1 is done better than before, and the order of what is seen
      first, second, third is right.
- [ ] Nothing can be removed without losing meaning.
- [ ] Every size, colour and spacing comes from the design system, or was approved.
- [ ] Before/after from the real game at **1300 × 1000, 834 × 1112 and 390 × 844**.
- [ ] `DesignSystem.md` matches what was built, and the state is ticked in `FinishedLook.md`.
- [ ] Mismatches found on the way are listed with a proposal each.
- [ ] The user has said yes to the result.

---

## Known mismatches

Found in `src/design-v2.css`, not changed yet. Propose each one when a task
touches that UI; delete the line once it is settled.

| Where | Now | Same role elsewhere |
|---|---|---|
| Option subline (`.ds-option-sub`) | 13 | 14 in panels |
| Name on the F label (`.fpop-name`) | 17 | 18, option label |
| Character count in crafting (`.cw3-count`) | 13 | 14, secondary text |
| Money amount | ochre on yellow | `DesignSystem.md` §7: ochre on yellow is for icons only, never text |
