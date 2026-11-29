# Browncraft Alpha 2.9.4 · A'jol at dusk

Released 2026-11-26. Art and styling patch on top of 2.9.3, from the art lead's Browncraft_Alpha_2.9.3_Dusk_patch.zip. Install the full zip, or copy the patch zip over a 2.9.3 folder.

## What changed
- Character select uses the A'jol at dusk scene (assets/ajol-dusk.webp, 1774 x 887, no baked text) instead of the labeled realm map.
- New scoped stylesheet assets/character-select-dusk.css: no extra crop, softer darkening, a dark band behind the roster, and a phone focal point.
- No gameplay, app.js or world map changes.

## Checked
- npm test: 18 passing.
- Character select at 1440 x 900 and 390 x 844: image loads, no console errors, roster readable.

## Known, not new in this patch
- Phones: the roster panel covers the frog on character select, and the Realm Workshop link sits over the Enter the Realm button.
