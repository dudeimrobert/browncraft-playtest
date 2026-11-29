# Alpha 2.7.4 — Starter art, keepsake art, stacking

Built on Alpha 2.7.3. Confirm the title screen reads `Alpha 2.7.4 · ITEM ART`.

## Why some items had no art
The 114 catalog icons worked, but two kinds of item were outside the catalog:
- **Starter gear** (Rusty Sword, Wooden Guard, Worn Tunic and the other class kits). A new character saw no art at all until something dropped.
- **Realm keepsakes** added in 2.7.0 (Amber Resin Bead, Brownstone Condensate, Emberpood Spore Cinder). These drop often, so most pickups looked broken.

## What changed
- **Starter gear art** from the handoff's `Art/Items` folder: Sword for the Rusty Sword and Dull Dagger, Shield for the Wooden Guard, Armor_Chest for the Worn Tunic, Patched Vest, Faded Robe and Mossbound Wrap, Armor_Helmet for the Cracked Helm, Armor_Boots for the Mossy Boots. The Warped Wand and Carved Branch have no matching art and keep their symbols.
- **Keepsake art** cut from `Crystal_Grid_9`: the amber crystal for Amber Resin Bead, the pale stone for Brownstone Condensate, the black-and-lava crystal for Emberpood Spore Cinder. Keepsakes already in a save pick up the art too.
- **Stacking.** Items with the same name share one bag slot, up to 20. The 21st starts a new slot. This applies to everything in the bag, gear included. The count shows in the slot corner and in the tooltip. Equipping takes one from the stack.

## Validation
`npm test` passes. A headless Chrome pass checked a new Knight's starter gear shows art, then looted 25 corpses through the normal loot window. Every bag item showed art, 25 Amber Resin Beads stacked as 20 + 5, and 25 socks as 20 + 5. No page errors.
