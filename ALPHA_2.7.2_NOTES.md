# Alpha 2.7.2 — Art-only slots

Built on Alpha 2.7.1 (Item Art). Confirm the title screen reads `Alpha 2.7.2 · ITEM ART`.

## What changed
- **Bag slots show only the item art.** It fills the slot; the name label underneath is gone. Stack counts still show in the corner.
- **Equipment slots are squares** with the equipped item's art filling them. The slot name and item name are gone. Side slots are 70 px (56 px on phones), weapon slots 82 px (64 px on phones). Empty slots show a faint slot symbol.
- **Names are in the tooltip.** On desktop, hover any bag or equipment slot to see name, slot or type, rarity, stats and flavor. Click still equips or unequips.
- **Phones have no hover**, so the first tap on a slot shows its tooltip and a second tap on the same slot equips or unequips it. Tapping a different slot shows that one instead.
- Screen readers still announce each slot's item name.

## Validation
`npm test` passes. A headless Chrome pass checked that no names render in slots, every equipment slot is square, art fills 88% of a bag slot, hover tooltips name both bag and equipped items, and on a phone a single tap shows the name without equipping while a second tap equips. No page errors.
