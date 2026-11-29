# Browncraft Alpha 2.10.1 · The Action Bar

Released 2026-11-28. Install the full zip, or copy the patch zip over a 2.10.0 folder. Saves are unchanged.

## What changed
- **One action bar, 8 slots, keys 1 to 8.** It runs along the bottom centre of the screen. Abilities, usable items and the Brown Flask all live on it.
- **Defaults.** Knights start with Fart Charge, Brown Strike, Brown Shield, Brownquake and Return to Soil in 1 to 5 and the Brown Flask in 8. Other classes start with Brown Bolt, Heavy Strike and Brown Mend in 1 to 3 and the flask in 8. Slots 6 and 7 start empty for items.
- **Customizable from the start.**
  - Click an empty slot, or right-click any slot, to choose what goes there. The list shows every ability for your class (with cost, or where to learn it) and every usable item in your bag.
  - Drag one slot onto another to swap them.
  - Drag food or a tonic straight from the bag onto a slot.
  - On phones, long-press a slot to choose.
  - Each thing has one home. Placing it in a new slot clears its old one.
  - The layout is saved per character.
- **Item slots** show how many you carry. At zero the slot stays put, greys out and shows 0, so restocking at the trader puts it back in play.
- **Unlearned talent abilities** sit greyed with a lock until you take the talent at the Brownwell.
- **Dodge and Guard** stay off the bar, beside it. Space and Shift are unchanged.
- **F still drinks** the flask from anywhere.
- **Q no longer raises Brown Shield.** It's on 3, or wherever you put it.
- **HUD moves.**
  - Traverse the Brown and the zone line sit above the bar.
  - The Guardian health bar sits above the bar too.
  - On smaller desktop windows the Pressure and auto-attack readout lifts above the bar.
- **Phones** get the bar as two rows of four between the move pad and Dodge and Guard.

## Tests
- New browser tests run21 and run22 check the following at 1440, 1000 and 390 widths:
  - default slots
  - key 3 raising Brown Shield
  - key 8 drinking
  - the picker placing and clearing
  - persistence across a reload
  - no overlap with the objective, combat readout or move pad
  - a consumable placed on 6 healing and counting down
- run17 and run20 are updated for the new bar. All 19 unit suites and 9 balance targets pass.
