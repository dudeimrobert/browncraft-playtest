# Browncraft Alpha 2.9.0 · Pootal Progression

Built on Alpha 2.8.1. Confirm the title screen reads `Alpha 2.9.0 · POOTAL PROGRESSION`.

## Traverse the Brown
- From A'jol, the Pootal offers two cards: **Traverse the Brown** and **Bayou Bazaar**. Guardian realms can no longer be chosen. From any realm or the Bazaar, the Pootal offers A'jol and the Bazaar.
- A traverse lands in a random realm (Weeping Fjarts, Assfall Steppes or Emberpood), laid out fresh as before.
- **Guardian domain or wild landing.** 5% of traverses open a Guardian domain. The rest are wild: the Guardian ring stands empty and holds a hoard chest instead (rolled as an elite).
- **Blends.** About 40% of wild landings bleed a second realm into the first. The region name reads like "Emberpood · Weeping Fjarts verge". About a third of the creatures come from the second realm, with their own strength and resin.
- **No fixed order.** Realm strength now follows Fragments held, so a first landing in Emberpood is about as hard as Weeping Fjarts. Each Fragment makes every realm and every Guardian stronger:

| Fragments held | Guardian HP | Guardian damage |
| --- | --- | --- |
| 0 | 360 | 18 to 24 |
| 1 | 518 | 22 to 29 |
| 2 | 677 | 25 to 34 |
| 3 | 835 | 29 to 38 |

- **Guardian rematches.** A Guardian you already beat can appear again. It drops its hoard but no second Fragment.
- **Pity.** After 10 traverses in a row without a Guardian, the next one is a Guardian domain. The Pootal dialog shows the countdown.
- **Reloading** inside a passage wakes you in A'jol. Passages are never saved.

## Realm resin
Each realm's keepsake is now its resin: Amber Resin Bead (Weeping Fjarts), Brownstone Condensate (Assfall Steppes), Emberpood Spore Cinder (Emberpood).

| Source | Chance | Amount |
| --- | --- | --- |
| Common enemy | 15% | 1 |
| Elite | 60% | 1 to 2 |
| Chest | 100% | 2 to 4 |
| Trash pile | 15% | 1 |
| Guardian | 100% | 3 to 5 |

In a blended passage, creatures drop the resin of their own realm.

## Attunement (A'jol trader, new Attune tab)

| Item | Recipe | Effect when carried through the Pootal |
| --- | --- | --- |
| Attunement Shard (one per realm) | 10 of that realm's resin | Guardian chance 15%. Half of landings pulled to the shard's realm |
| Resonant Lodestone (one per realm) | 5 shards of that realm | Guardian chance 55%. If a Guardian answers, it is that realm's Guardian |

- In the Pootal dialog, pick one attunement item (or none) before Traverse the Brown. It is spent on that traverse. The dialog shows the resulting Guardian chance and Fragments held.
- Shards and Lodestones stack to 20 and can't be sold. IDs BC-ATN-0001 to 0006. Their icons are placeholders built from the keepsake art.

## New art
17 icons from the team, from the Drive folder Browncraft_Alpha_2.8.1/assets/items:
- **Trader items:** final art for BC-TRD-0001 to 0006, replacing the placeholders.
- **Starter gear:** all 11 pieces now have their own art (rusty_sword through mossy_boots). The Warped Wand and Carved Branch no longer show a text symbol.

## Tests
- `npm test` has 18 passes. The new tools/verify-pootal-progression.mjs covers:
  - Guardian odds of 5%, 15% and 55%
  - shard pull and Lodestone targeting
  - pity capping misses at 10
  - no direct realm choices
  - wild hoards and blends
  - Fragment scaling and resin rates
  - the 6 attunement items
- tools/verify-alpha23.mjs is updated for the removed realm order.
- Browser test qa/run13.cjs covers:
  - collecting resin and crafting a shard and a Lodestone at the trader
  - checking the dialog shows 55%
  - landing at the Emberpood Guardian with 360 HP and the Lodestone spent
  - a wild landing with a hoard and pity at 1
  - new starter art in the bag
- The 2.8.x browser tests still pass.
