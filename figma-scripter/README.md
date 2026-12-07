# Figma Scripter scripts · Page 9 (ASCIIA BAY UI transfer)

Run in the Figma plugin **Scripter**, on **Page 9**. Each script prints a short report.

## Current state (after the crafting rebuild)

Already run, nothing to do unless you start over:
1. `page9-crafting-rebuild.js`: crafting A + B rebuilt from the real game ("a pirate ship"), incl. images, links, flows
2. `page9-crafting-rebuild-finish.js`: flows, scrollable chats, cleanup (only needed when the rebuild stopped at the flows)
3. `page9-crafting-polish.js`: money pill rim (its option/scroll parts are replaced by 4.)
6. `page9-money-after-recraft.js`: 999 → 987 after the recraft (loading screens fixed, inventory + HUD copies at 987)
5. `page9-crafting-grid.js`: square grid background on every crafting panel
4. `page9-crafting-options-fix.js`: option buttons fully visible (fixed captured view), no options after "Adjust the design"

Still useful for the other sections (safe to run again):
- `wire-page9-prototype.js`: quest/key, HUD, settings, inventory, storage, store, Mitchy links (its crafting lines are obsolete and only report "missing")
- `page9-hud-avatar-menu.js`, `page9-hud-everywhere.js`: avatar menu, I/O/M keys, bookmarks on every HUD screen
- `page9-meadow-backdrop.js`: meadow background for sections 03–09, 12
- `fix-page9-visuals.js`, `fix-page9-coinbag.js`, `fix-page9-grid-fade.js`: grid, coin bag, bookmarks

## Obsolete: do not run any more

These target the crafting screens from before the rebuild and would point links at screens that no longer exist:
- `page9-crafting-flow.js`
- `page9-crafting-results-v2.js`
- `page9-inventory-entry-and-scroll.js` (crafting tokens; the rebuild links the tokens now)
- `page9-options-and-boat.js`, `page9-pirate-ship-example.js`, `page9-pirate-ship-images.js`
