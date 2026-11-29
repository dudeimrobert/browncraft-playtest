# Browncraft Alpha 2.8.1 · Loot Tiers & A'jol Trader

Second release of the Loot, Trader & Pootal Progression design.

## New items
- 45 Worn gear pieces and 12 Discarded junk items from the Browncraft 2.8.1 Common Gear List, in `assets/item-data-281.js`. The catalog goes from 114 to 171 items.
- All 57 icons come from the Drive folder `Browncraft_Alpha_2.8.1/assets/items`, converted to 256 px WebP. All 171 items now have art.
- Realm items only drop in their realm (`realm` field: `fords`, `steppe` or `ember`). Items without a realm drop anywhere.

## Lore tiers
Every item has a `tier`. Tooltips and loot rows show it.

| Tier | From |
| --- | --- |
| Discarded | junk |
| Worn | new common gear |
| Kept | uncommon |
| Brownmarked | rare |
| Brownbound | epic |
| Brownforged | legendary |
| Covenant | wearable pieces of the 3 active sets (Forgotten Feast, Dishbound Order, Scrapyard Sovereign) |

## Drop rules
Tier odds per drop, in percent:

| Source | Discarded | Worn | Kept | Brownmarked | Brownbound | Brownforged | Covenant |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Trash pile | 70 | 25 | 5 | 0 | 0 | 0 | 0 |
| Common enemy | 40 | 42 | 15 | 2.7 | 0.3 | 0 | 0 |
| Elite enemy | 15 | 40 | 30 | 12 | 2.7 | 0.3 | 0 |
| Chest | 10 | 35 | 35 | 16 | 3.5 | 0.5 | 0 |
| Guardian | 0 | 0 | 0 | 75 | 20 | 4.8 | 0.2 |

- Every Guardian drop is Brownmarked or better. A level 1 character can get level 4 Brownmarked gear this way, and it can be equipped once they reach that level.
- Each Fragment held moves 2 points from Worn into Kept and Brownmarked.
- Realm depth and Movement luck still tilt rolls upward. Brownforged odds can at most double, and Covenant odds are never tilted.
- Pity, stored per character:
  - A Covenant piece is guaranteed by the 25th Guardian kill without one.
  - Brownforged is guaranteed by the 150th elite kill without one.
- When a rolled tier has no item for the player's level or realm, the roll steps down to a lower tier (never below the floor). It never steps into Covenant.

## Visuals
- Discarded slots have a dull border and Covenant slots a teal one.
- Loot window names are colored by tier.

## Tests
- `npm test`: 16 passes. The new tools/verify-loot-tiers.mjs checks:
  - odds sums
  - icons
  - the Guardian floor at levels 1 and 18
  - realm pools
  - the Fragment shift
  - pity force
  - the luck cap
- Browser QA:
  - qa/run11.cjs covers Guardian and common drops in Weeping Fjarts, the pity counter, and art on every drop.
  - qa/run10.cjs still passes.

## A'jol trader
Talking to the trader still tops off your flasks, and now opens a trade dialog with Sell and Buy tabs. Your Croaks show at the top.

### Sell tab
- Your bag is shown with the price under each slot. Tap an item to sell 1 or the whole stack.
- **Sell all junk** sells every Discarded item in one tap. It is the only bulk sale: weapons and armor, Worn included, are always sold one item or stack at a time.
- The last 10 sales can be bought back at the same price until you leave A'jol.
- Equipped gear and quest items are never for sale.

### Sell values
Each tier has a base price in Croaks, plus 5% for each item level above 1:

| Tier | Discarded | Worn | Kept | Brownmarked | Brownbound | Brownforged | Covenant |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Croaks | 3 | 8 | 20 | 60 | 150 | 400 | 250 |

- Loose materials such as resin and trophies sell for 4.
- Trader goods sell back for a quarter of their price.
- Bag tooltips show the sell price.

### Buy tab

| Item | Effect | Price (Croaks) |
| --- | --- | --- |
| Swamp Poultice | Heals 35% HP over 3 s | 35 |
| Brown Draught | Restores 50% Brown | 45 |
| Bayou Jerky | Regenerates 1% HP per s for 60 s | 25 |
| Mudcake | Regenerates 2% HP per s for 90 s | 70 |
| Ironbark Tonic | +15% defense for 120 s | 90 |
| Fireweed Tonic | +15% damage for 120 s | 90 |

- Food stacks to 20 and tonics to 10.
- One food runs at a time and each tonic runs once, so a new one refreshes the timer instead of stacking.
- **Bag upgrades:**

| Upgrade | Bag size | Price (Croaks) | Needs |
| --- | --- | --- | --- |
| Satchel strap | 16 | 150 | Nothing |
| Wrapper pouch | 20 | 400 | Nothing |
| Mudhide pack | 24 | 900 | 1 Fragment |
| Brownbound pack | 28 | 1,800 | 1 Fragment |
| Bazaar trunk | 32 | 3,500 | 2 Fragments |
| Covenant hold | 40 | 7,000 | 3 Fragments |

- **Flask Vessel:** +1 permanent Brown Flask charge, up to 3. Costs 600, then 1,200, then 2,400.

### Using items
- Tapping a consumable in the bag uses it, including the catalog's own HP, stamina and Brown restores.
- Active effects show as timed chips under the HUD bars.

### Placeholder icons
The 6 trader goods use recolored copies of existing consumable icons until real art exists (BC-TRD-0001 to 0006 in assets/items).

## Tests (trader)
- `npm test` has 17 passes, including the new trader checks in tools/verify-loot-tiers.mjs.
- qa/run12.cjs is a browser test of the full trader loop:
  - sell junk and Worn
  - buy back
  - buy goods, a bag upgrade and a Flask Vessel
  - use goods from the bag
  - check effects and buff timers
  - check the dialog fits a phone screen
