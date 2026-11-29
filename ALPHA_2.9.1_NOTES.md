# Browncraft Alpha 2.9.1 · Standard item IDs

Released 2026-11-25. Small patch on top of 2.9.0. Install the full zip, or copy the patch zip over a 2.9.0 folder.

## What changed
- Starter gear now uses standard IDs, BC-STR-0001 to BC-STR-0011.
- Realm resin (the former keepsakes) now uses BC-RSN-0001 to BC-RSN-0003.
- Old saves are converted when they load. Equipped gear, bag items and stored resin keep working with no player action.
- Resin art moved into assets/items with every other item icon. Every item in the Items sheet now has an icon in assets/items (197 of 197).
- Placeholder icons are allowed in the art folder. The 6 attunement items and 3 resins have placeholder PNGs in the Drive art folder, named by ID.

## ID map
| Old ID | New ID | Item |
|---|---|---|
| rusty_sword | BC-STR-0001 | Rusty Sword |
| dull_dagger | BC-STR-0002 | Dull Dagger |
| warped_wand | BC-STR-0003 | Warped Wand |
| branch_staff | BC-STR-0004 | Carved Branch |
| wooden_guard | BC-STR-0005 | Wooden Guard |
| worn_tunic | BC-STR-0006 | Worn Tunic |
| faded_robe | BC-STR-0007 | Faded Robe |
| patched_vest | BC-STR-0008 | Patched Vest |
| moss_wrap | BC-STR-0009 | Mossbound Wrap |
| cracked_helm | BC-STR-0010 | Cracked Helm |
| mossy_boots | BC-STR-0011 | Mossy Boots |
| trophy-amber-resin | BC-RSN-0001 | Amber Resin Bead |
| trophy-brownstone | BC-RSN-0002 | Brownstone Condensate |
| trophy-spore-cinder | BC-RSN-0003 | Emberpood Spore Cinder |

## For the art lead
- Rename the 11 starter PNGs in the Drive art folder to their new IDs (table above). Drive does not let Claude rename files it did not upload.
- The Item Vault should switch the 14 rows above to the new IDs.

## Tests
- npm test: 18 passing.
- Browser: an old 2.9.0 save with old IDs loads, migrates, shows the right art and crafts a shard from old resin. The full 2.9.0 Pootal loop test still passes.
