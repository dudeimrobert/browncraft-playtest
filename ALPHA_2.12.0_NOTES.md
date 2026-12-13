# Alpha 2.12.0 · Bayou Bazaar: The Gullet

- A walkable boat-house market replaces the Stillwater pontoon blockout. Follow the amber lanterns from the Pootal onto the ramp. The Gullet has an open-sided deck, display goods, modeled merchants, a roofed aft section, and visible safe walking boundaries.
- Five destinations: the Dock Register at Exchange, Towpath Provisions, Hook & Rivet salvage, The Reed Reliquary, and The Silt Ledger. The Register provides directions. Four stalls sell from the existing catalog.
- The Silt Ledger sells named, fixed-price rare lots rather than simulating a live auction. Every six hours, a deterministic new tide brings three Brownmarked pieces and a sealed Brownbound lot. Sealed lots require one earned Guardian Fragment, which is not spent. A rare lot stays sold for that character until the next tide. No blind purchases, real currency, or online trading.
- Each transaction checks stock, price, character level, Croaks and the existing bag’s stack capacity before one write commits purse, item and sold receipt. Legacy gear and Croaks carry forward on the first purchase. Special loot, quest objects, and Guardian progression remain outside the market.
- The advertised travel choice now works from adventure Pootals, as well as from A’jol. Stillwater’s exit goes back to A’jol; it does not open a shortcut between Guardian realms.
- The optional no-save Bazaar tour starts with a trial purse. It uses the same Three.js map, dock, shop and purchase rules without touching a game character.
- See [market design and verification checklist](BAYOU_BAZAAR_DESIGN.md).
