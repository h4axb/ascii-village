# ASCIIA BAY interface documentation

The reference is the game on `main` at `539d5b9` (PR #99). This update covers the
current interface. It leaves game behaviour, the legacy interface and unmerged
experiments unchanged.

## Where each rule belongs

- Keep the [overview](../../ASCIIA-BAY-Design-System.md) short. Put keyboard
  behaviour, exceptions and recovery conditions in the [design system](../DesignSystem.md).
- Show the actual prompts in [Gameplay](../voice/Gameplay.md) and the exact
  save times and recovery messages in [System](../voice/System.md).
- In [Finished look](../FinishedLook.md), distinguish implemented states from
  proposals. A working screen alone does not establish design approval.

## Verification

Trace a click and a key press from the world to the action or panel. Check
Mitchy, placed items, plants and the ship separately. Verify that opening the
map still triggers discovery after the automatic intro hint was removed.

Follow a save from the game through storage and recovery to the displayed
message. Check missing timestamps, failed writes, a second tab, disconnection
and repeated crashes. Verify local Markdown links and compare the finished
branch with the reference commit for unintended changes.
