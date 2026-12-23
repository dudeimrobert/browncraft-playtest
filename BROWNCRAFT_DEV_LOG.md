# Browncraft Dev Log

Last updated: 2026-12-22
Current live build: Alpha 2.13.0 · The Drowned Sluice
Staging: Retro Soft, playable A’jol prologue, illustrated Bazaar deck maps, and Burden Gauge
Local build awaiting review: Last Wick Refuge
Next campaign milestone: the Underwell finale

This is the running record of where Browncraft stands. It is updated with every release: pending work moves to Released, and new work is added to Pending. Full detail for each release is in that version's ALPHA_<version>_NOTES.md, inside its folder under BROWNCRAFT/_Alpha. The Google Doc "Browncraft Dev Log" in BROWNCRAFT/_Alpha is the live copy.

## Dec. 22 local build · Last Wick Refuge

Walkable Emberpood field site on a fixed route from A’jol. Watch the draught lamps, shut the vent, carry the last spore tray between surges, read the hearth tally and light the cinder road home. Heat never damages. Checkpoints save per character and the tally counts as one Emberpood reach. A Blender art pass on Dec. 23 replaced the block geometry with a modeled kit. See LAST_WICK_REFUGE_NOTES.md.

## Dec. 21 staging · Retro Soft

Settings → World render adds Retro Soft between Standard and Retro Fine. Soft renders the world at 60% of the viewport’s CSS resolution, up to 2304 px on the long edge, with gentle edge blending and lighter dither. It keeps the retro color grade without big blocks on desktop. The HUD and combat text stay at their normal resolution. Fine, Chunky and the Standard default are unchanged. Both no-save tours offer the same render controls.

## Dec. 20 staging · The Burden Gauge

An optional, walkable Assfall Steppes survey station on a fixed route from A’jol. After returning the first Missing Minute proof, collect two distinct Assfall chart scraps or the Fragment of Pressure to chart the destination. Compare the instruments, open the terrace relief, read the upstream dial and stonecutters’ board, and unlatch the return ramp. Checkpoints persist per character. The station provides an Assfall field observation; it does not count twice with the Assfall Guardian or make optional sites mandatory. No sealed Library manuscript is part of this build.

Under this staged change sit the new-character A’jol prologue and Ochre’s illustrated Gullet and Lantern Hold maps. No production changes.

## Status by version

| Version | Status | Title | Date |
|---|---|---|---|
| 2.13.0 | Live alpha | The Drowned Sluice, Ancestral Atlas, Mage and Guardian updates | 2026-12-19 |
| 2.12.5 | Alpha release | The Lantern Hold: dry stairs, Brindle, and shelter rest fades | 2026-12-14 |
| 2.12.4 | Playtest | Walkable Lantern Hold and five dressed stallkeepers | 2026-12-14 |
| 2.12.3 | Playtest | Port rail junction and continuous deck runner | 2026-12-14 |
| 2.12.2 | Playtest | Bayou Bazaar finish and boarding passes | 2026-12-13 |
| 2.11.2 | Released | All 130 fitted equipment models | Dec. 2026 |
| 2.11.1 | Released | Knight Ability Art | 2026-11-29 |
| 2.11.0 | Released | The Missing Minute | 2026-11-29 |
| 2.10.1 | Released | The Action Bar | 2026-11-28 |
| 2.10.0 | Released | The Disciplined Vessel | 2026-11-27 |
| 2.9.5 | Released | Layout fixes | 2026-11-26 |
| 2.9.4 | Released | A'jol at dusk | 2026-11-26 |
| 2.9.3 | Released | Resin art | 2026-11-26 |
| 2.9.2 | Released | Attunement art | 2026-11-26 |
| 2.9.1 | Released | Standard item IDs | 2026-11-25 |
| 2.9.0 | Released | Pootal Progression | 2026-11-25 |
| 2.8.1 | Released | Loot Tiers & A'jol Trader | 2026-11-25 |
| 2.8.0 | Released | Bag | 2026-11-24 |

## Pending

### Art and item tracking
- [ ] Item Vault loads the Items tab instead of its own saved copy, and adds the 26 items it is missing, using the new BC-STR and BC-RSN IDs.

### Backlog (not scheduled)
- [ ] Talent trees for the Warlock, Rogue and Shaman (points banked).
- [ ] The Diarrhea as an encounter (planned as the fourth Guardian tier).
- [ ] Class loot tables: tag every item with classes and weight drops toward the player's class. Every item stays usable by every class.
- [ ] Item level from realm depth, so the same tier drops stronger deeper in.
- [ ] Armor models and visuals (separate track, later).


## Open decisions (Rob)
- None right now.

## Released

### 2.11.1 · Knight Ability Art (2026-11-29)
- Painted, ochre-framed icons for Fart Charge, Brown Strike and Brown Shield.
- The action bar and ability picker use the same art. Brownquake and Return to Soil retain their approved talent icons.
- Art-only patch. Combat behavior and saves are unchanged.

### 2.11.0 · The Missing Minute (2026-11-29)
- The Brownwell falters on the first arrival in A'jol. A guaranteed clue appears on the first realm landing, and the first evidence-backed return changes the well and sets a lead.
- Progress persists per character. Routing, loot and Guardian odds are unchanged.

### 2.10.1 · The Action Bar (2026-11-28)
- One 8-slot action bar on keys 1-8 for abilities, usable items and the Brown Flask. F still drinks.
- Customizable per character: click or right-click a slot to choose, drag to swap, drag consumables from the bag, long-press on phones.
- Dodge and Guard sit beside the bar. Q no longer raises Brown Shield.
- Traverse the Brown and the Guardian health bar moved above the bar. Phones get two rows of four.

### 2.10.0 · The Disciplined Vessel (2026-11-27)
- Knight keys 1 Fart Charge, 2 Brown Strike, 3/Q Brown Shield; talents add 4 and 5. Cooldowns.
- Auto-attack for every class. Knight Pressure (5 max) released by Brown Strike.
- Automatic leveling, 1 Talent Point per level spent at the Brownwell, cap 30.
- Knight tree: Pressure, Release, Return. 23 talents, 40 ranks. Balance model in tools/knight-balance.mjs.
- Guardian base 420 HP, 20-26 damage. Realm foes 2.5% per level.
- Trader and character creator rebuilt.
- Art lead's painted icons on all 23 talents and keys 4-5 (added 2026-11-28).

### 2.9.5 · Layout fixes (2026-11-26)
- Phone character select: list below the frog, two whole rows, scrolls to the selected wanderer.
- Phones sideways: Enter the Realm stays on screen.
- Realm Workshop link in the top bar, hidden in game.
- Soft shadow instead of a dark floor disc under the frog.

### 2.9.4 · A'jol at dusk (2026-11-26)
- Character select uses the A'jol at dusk scene with a scoped stylesheet.

### 2.9.3 · Resin art (2026-11-26)
- Final icons for BC-RSN-0001 to 0003. No placeholder art is left.

### 2.9.2 · Attunement art (2026-11-26)
- Final icons from the art lead for BC-ATN-0001 to 0006, replacing the placeholders.
- Placeholder PNGs in the Drive art folder moved to the trash.

### 2.9.1 · Standard item IDs (2026-11-25)
- Starter gear uses BC-STR-0001 to 0011 and realm resin uses BC-RSN-0001 to 0003.
- Old saves convert on load.
- Resin art moved into assets/items. All 197 items have an icon there.
- Placeholder PNGs for the attunement items and resins added to the Drive art folder. The 11 starter PNGs were renamed to their BC-STR IDs.

### 2.9.0 · Pootal Progression (2026-11-25)
- Traverse the Brown from A'jol lands in Weeping Fjarts, Assfall Steppes or Emberpood at random. Realm Pootals lead back to A'jol or Bayou Bazaar.
- No fixed realm order. Enemy and Guardian strength scale with Fragments held, not with the realm.
- 5% of traverses open a Guardian domain. Other landings have no Guardian and a hoard chest instead, and 40% of them blend in a second realm's creatures.
- Realm resin drops: 15% from common enemies and trash, 60% from elites (1 to 2), 2 to 4 from chests, 3 to 5 from Guardians.
- New Attune tab at the A'jol trader. 10 resin makes an Attunement Shard (+10%, 50% pull to its realm). 5 shards make a Resonant Lodestone (+50%, and the Guardian is that realm's).
- The Pootal dialog has an attunement picker and shows the Guardian odds before you go. Pity guarantees a Guardian after 10 traverses without one.
- Teammate art in the build: final icons for the 6 trader items and all 11 starter items, including Warped Wand and Carved Branch.
- Sell all Worn removed from the trader. Junk is the only bulk sale.

Earlier releases: see the Google Doc and each version's notes file.

### Staging: The Camp That Stayed
- New characters wake in the Wayfarer's Tent and learn A’jol on foot: the arch, the normally running Brownwell, trader, forge, and class-specific training.
- The Missing Minute begins only on the return to the Brownwell. Returning saves keep their existing quest progress, and Skip enters through the same handoff.
- Checkpoints and an interrupted well sequence resume on reload. No purchase, gear reward, or Guardian fight is required.
- Staging only; no production release. Playtest phone touch, timing and sightlines before promotion.

### Staging: Bayou Bazaar illustrated atlas
- Ochre redrew the Gullet market deck and Lantern Hold as matched ink-wash plans. The southwest pier, all five stalls, stair, tavern, table and rooms follow the actual world coordinates. No changes to traversal or market interactions.
