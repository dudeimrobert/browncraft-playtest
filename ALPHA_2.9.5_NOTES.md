# Browncraft Alpha 2.9.5 · Layout fixes

Released 2026-11-26. Fixes on top of 2.9.4. Install the full zip, or copy the patch zip over a 2.9.4 folder.

## Fixed
- Phones, character select: the wanderer list sat on top of the frog. The list now sits below the frog and name plate, and every control stays on screen.
- Phones, character select: the selected wanderer could be scrolled out of view, and a third row showed half cut off. The list now shows two whole rows and scrolls to the selected wanderer.
- Phones held sideways: the Enter the Realm button fell below the screen. Short screens now get a compact header and roster.
- Realm Workshop link: it covered Enter the Realm on desktop and phones, and the flask button in game. It now sits in the top bar next to Log out, and it is hidden while you are in the game world.
- Character select: the opaque dark floor disc under the frog is now a soft shadow, so the frog stands in the A'jol scene.

## Checked
- npm test: 18 passing.
- Browser at 390 x 844, 375 x 667, 844 x 390 and 1440 x 900: no overlaps between the roster, name plate, Enter the Realm, Log out and the Realm Workshop link. Link hidden in game. No console errors.
- Full Pootal loop test and old-save migration test pass.

## Not fixed here (art lead)
- Item Vault still shows 171 entries from 2.8.1.
