// Which design the game shows: the new one (crafting panel v87, design system, start screen with the
// pixel title; design/crafting-specs/ref-mix/UMSETZUNGSPLAN.md) everywhere, the old one on /alt.
// index.html decides before anything loads and puts html.ds-v2 (new) or html.ds-v1 (old) on the page;
// the CSS of the new design hangs off html.ds-v2, the code reads NEW_DESIGN.
export const NEW_DESIGN = typeof document === 'undefined' || !document.documentElement.classList.contains('ds-v1');
