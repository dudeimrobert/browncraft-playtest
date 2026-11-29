# Browncraft Alpha 2.8.0 · Bag

First release of the Loot, Trader & Pootal Progression design.

## Changes
- The Brown Flask no longer takes a bag slot. It lives on the HUD flask button only.
- The bag starts at 12 slots, and a counter next to "In your bag" shows slots used out of the bag size. Trader upgrades in 2.8.2 will raise it toward 40 (stored per character in `browncraft-bag-slots-v1-<id>`).
- Fragments moved from the bag to a keyring strip under the grid. They never use a slot.
- Bag full:
  - Corpse items that need a new slot stay on the corpse. The loot window and HUD say why.
  - Items that stack onto an open stack (up to 20) still go in.
  - "Loot All" takes everything that fits and leaves the rest.
- Unequipping is refused when the item would need a slot the bag doesn't have.
- Discard mode: the Discard button next to the counter toggles it. While on, tapping a slot removes that whole stack. The bag leaves discard mode when you close it.
- The bag always fits the window:
  - The window caps at the viewport height.
  - Slot size scales with screen height.
  - Phones get a 4-column grid.
  - Below 860 px wide, the bag sits above the equipment panel.
  - The inner grid scroll is gone.
- Old saves keep everything. Extra items past 12 show with an orange border until the bag drops under its size.

## Tests
- `npm test` has 15 passes. verify-items now asserts the 12-slot start and that the flask is not a bag item.
- Browser QA in qa/run10.cjs:
  - A fresh bag has 12 slots and no flask.
  - A full bag blocks corpse pickups and unequips.
  - Discard frees a slot.
  - The bag window stays inside the viewport at 1280×800, 390×844, 844×390 and 1024×600.
