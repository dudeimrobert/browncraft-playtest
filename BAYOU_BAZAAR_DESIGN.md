# Bayou Bazaar · The Gullet

## Direction

Make the Bazaar a repeat stop for the wandering player, not a second A’jol. A’jol is home: sleep, train, cook, tend the Brownwell. Stillwater is neutral ground: board a floating market, see what came in on the tide, turn a haul into something useful, and decide whether to save for one unusual piece. The memorable moment is the change from a quiet reed-lined bank to a gold-lit, inhabited boat house. The core loop should work before any multiplayer economics are added.

The existing zone already calls Stillwater the crossroads of **Exchange**, names **Ol’ Mudd and The Gullet**, and says “Nothing is owned; all is borrowed.” Treat that as the atmosphere and mercantile ethic, not as an instruction to make the goods temporary. The 2.5.6 notes explicitly call the previous deck/canopy an accessible blockout, not the approved final vessel design. Build a believable functional version now while leaving room for the final vessel art.

## Walk the market

| Place | What it does | How it reads from the deck |
| --- | --- | --- |
| **Exchange** | Dock register and orientation. Point out the counters, explain the tide and how to return to A’jol. This is the first stop, not another overlapping shop. | Sign, registry board, rope/mooring hardware and a warm dock lamp at the arrival side. |
| **Towpath Provisions** | Dependable staples for the next run; compare familiar items at familiar prices. A’jol keeps its unique functions and camp cooking remains useful. | Canvas, jars, rolled goods and baskets. Friendly warm light and the broadest counter opening. |
| **Hook & Rivet** | The practical counter for recovered armor, tools and offhands. For this pass, it is a purchase counter. Bag resale remains at A’jol; a future resale tab should require explicitly selecting unequipped, eligible loot. | Salvaged timber, crates, neatly sorted hardware and a recognizable workbench silhouette. |
| **The Reed Reliquary** | A small, readable assortment of accessories with visible stats and level requirements. Different from buying a stronger weapon or receiving a story unlock. | Fabric work surface, suspended token shapes and a cooler accent lantern; avoid tiny unreadable text in retro mode. |
| **The Silt Ledger** | Quiet, time-bounded fixed-price rare listings. See the actual item, tier, slot, level, price, and whether it sold. No bids against invented players or blind purchases. | Dimmest counter, screened shelves and a single lantern or emblem to pull the eye down the aisle. |

Put the active front of each counter on the aisle. Use silhouettes and position as well as color: hanging objects for Charms, stacked boxes for Salvage, canvas for Supplies, screened backlit display for Ledger. Make entry from the west/southwest and exit along the same sightline. Keep a continuous clear lane through the boat; furniture collision follows the visible footprints. Boat-side rails are physical boundaries, not a surprise invisible wall. Prefer a cutaway or raised open roof on the primary camera side so the frog and counters remain readable, and batched geometry plus localized light over constant heavy water/roof effects. Preserve `Ol’ Mudd’s Melody`, the willow bank, the existing Pootal, and the inexpensive still water plane.

Existing engine continuity: previous pier centerline starts at grid (11.2, 22.5) and ends near (18, 17), former pontoon deck is centered near (24, 15), and deck height is 1.05 world units. At a 2-unit tile on the 34×34 map, boarding is near world (3, 1); the adjacent land-side approach matters as much as the deck. Keep terrain and actor elevation consistent at the transition. These are pre-redesign anchors, not a claim about the finished deck's footprint.

## Why return

1. **En route:** board with or without Guardian progress. Use the Exchange to see what came in and head to the appropriate counter. A fresh character should find at least one useful affordable item and understand the rare tier without needing to buy anything.
2. **After a passage:** spend existing Croaks on supplies or practical salvaged gear, then inspect the Ledger. This makes Stillwater useful before the rare market is affordable.
3. **Next tide:** show a short rotating list instead of a second full catalog: one piece of armor, one weapon or offhand, one accessory, and one sealed premium find. Six-hour tides are a legible cadence for play sessions, not a demand to log in at a specific moment. Show when the next cargo arrives, persist a visible sold state across reload/re-entry, and do not reroll the same listing window on opening the counter. No lotteries, outbids, or trade fees without corresponding value.
4. **Leave:** the Pootal back to A’jol remains discoverable. A trip to Stillwater is not a Missing Minute return, does not grant a Guardian Fragment, and must not modify pity, loot odds, quest evidence or unlock conditions.

## Economy boundaries

- Use existing item IDs, Croaks, level/slot restrictions and bag stacking rules; show actual differences with equipped gear where that comparison is available. No phantom new equipment. Reference the existing A’jol stock for staples; do not create a reliable buy-here/sell-there profit loop.
- Use Kept items for early practical purchases and a curated pool of non-progression Brownmarked/Brownbound equipment for rarer options. Prices sit meaningfully above baseline A’jol resale. The sealed listing can require possession of a Guardian Fragment without spending it; no Fragment is for sale. Do not sell Covenant set pieces, Brownforged pity rewards, quest gear, Fragments, realm-locked chase rewards, resin, shards or Lodestones.
- Commit inventory, Croaks and rotating sold receipt together. A rejected write, insufficient Croaks, empty/full-bag constraint or stale lot must not consume money, change inventory or mark the lot sold. Existing per-character saves must still load; new Bazaar purchases belong to the current character. This is browser-local, not a cross-device or multiplayer economy.
- Ledger presentation should feel discretionary: one optional detour, not required power or a deadline. When a lot is inaccessible show why, not a fake countdown.
- Only consider a genuine auction later if players can actually list goods and transact through a shared, authoritative service with ownership guarantees and escrow; the local ledger intentionally does none of that.

## Acceptance and follow-on checks

- **Travel:** fresh A’jol → Stillwater, adventure Pootal → Stillwater, Stillwater → A’jol; no direct travel between Guardian realms. Spot-check active Missing Minute with and without evidence and all three Fragment counts.
- **Walking and targetability:** walk from the arrival Pootal to the ramp, touch each counter from the aisle, turn around, return to shore. Test straight and diagonal movement, rail/counter contact, camera from both ends, and height along the deck seam. Verify high front geometry never hides the player or interaction prompt.
- **Trade:** baseline purchases; rare purchase persists across leave/re-enter/reload; sold lot rejects another purchase; insufficient Croaks/full bag do not charge; stack fitting still works; old-save wallet and gear survive the first market purchase; failed persistence is surfaced; action on an exact lot stays valid across a tide or refreshes explicitly. Test wrong level and absence of protected stock, and attempt same-browser multi-tab purchase before any wider rollout.
- **Visual:** main transit route, close counters and far-side balcony from Standard and Retro Fine. Narrow phone width should show identity, price, stock and a clear close action without horizontal scrolling. Prefer touch-sized actions and readable status text over hover-only cues.
- **Preview:** test buys with a clearly temporary character/wallet, no real saved inventory. Test regular character mode separately and do not claim mobile hardware or online multiplayer unless verified.

## Repository evidence

- [Stillwater first playable blockout](STILLWATER_2.5.6_NOTES.md), [static-water performance patch](STILLWATER_2.5.7_NOTES.md), and [realm soundtrack](STILLWATER_MUSIC_UPDATE.md).
- Zone, pier and water baselines: [the world engine](assets/world3d.js), in `ZONES.stillwater`, `bayouDeckAt`, `buildStillwaterPier` and `buildStillwaterWater`. [Pootal rules](assets/pootal-progression.js) and [2.9 travel notes](ALPHA_2.9.0_NOTES.md) distinguish the authored sanctuary from random adventure passages.
- [Missing Minute rules](assets/missing-minute.js) and [2.11.0 story notes](ALPHA_2.11.0_NOTES.md) keep the real return tied to A’jol, not exchange or market interactions.
- [Current Bazaar listings and rules](assets/bayou-market.js), [catalog and rarity/resale tiers](assets/items.js), [A’jol consumable prices and effects](assets/item-data-trader.js), [reward bands and realm resin](assets/realm-gen.js), and [current wallet/gear/bag integrations](app.js) are the economic baselines.
