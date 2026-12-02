# Buddyfight · Duel Simulator

An unofficial browser simulator for the first five original English trial decks (TD01–TD05). Player and computer decks can be chosen independently. The trial catalogue contains 93 printing entries with publisher statistics, effect text, and unchanged scans stored locally. Each retail 52-card setup separates its flag and one chosen monster buddy from the printed quantities, leaving 50 draw cards. No extra buddy is added.

## Play locally

Open `dist/index.html` in a browser, or run `npm start` and open http://127.0.0.1:4173. No dependency installation is needed. Save data stays in this browser's local storage. In restricted environments the server may need ordinary host network permission.

Choose each side’s deck from the native selectors and preview its setup before starting. Resume saved duel loads the existing fight, including legacy saves. Select a hand card to inspect it. Charge & draw once, call monsters / equip / cast in Main, select field attackers and targets in Attack, then cast an impact or end the turn in Final. Multiple attackers make a link attack. Counter and Soulguard responses appear below your hand. Help and Decks are available in the top bar; the battle log opens from the arena tools.

## Arena and deck viewer

A matchup cover leads into a full blue/red/white/gold arena with corner player HUDs, phase display, and a bottom hand dock. The official logo and card back are local, unchanged publisher assets. The mat keeps gauge left, a raised center and lower side hexagons, actual flag/item and buddy below, and drop/deck right. The entire opponent mat rotates 180 degrees. Zones and piles are interactive; details and battle history open in dialogs.

Choose **Decks** or either deck pile to inspect the current lobby selections or active fight’s 52-card setups: a complete 50-card starting recipe plus a flag and buddy separated from the retail list. Copy counts, type totals, search, filters, and card details are available. Hidden draw order and identities of remaining hidden cards are never exposed. Dialogs pause the computer; closing them resumes it. Arrow keys switch deck tabs.

Card motion follows stable identities; interrupted dialog transitions continue from their current presentation. Reduced motion skips movement. Contextual actions remain near the hand, including on mobile. Original scans remain unchanged.

CSS loads in order: style.css, playmat.css, then authoritative arena.css overrides. The active board is dist/assets/arena-mat.svg; official-logo.png and official-cardback.png are stored locally. The 93 trial scans, including each world flag, are local files under dist/assets/trial-cards, downloaded unchanged from publisher card-detail image URLs. Legacy saved fights retain the older artwork references.

## Scope and rules

- Early opening rules: 10 life, 6 cards in hand, 2 gauge; first player skips the first normal draw and has one attack with no linking. Normal charge and draw is still allowed.
- Buddy gift once per game; size limit 3; overcalls and explicit size-overflow choices; center protection; item attacks; link power and critical; deck-out loss.
- Trial-card effects are implemented through dist/trial-engine.js, including effect choices, movement, Adventurer missions, and hidden Secret Swords. Printed effects and statistics are preserved in dist/trial-data.js.
- Counter windows are provided during attacks. Free timing counters outside the supported response events, voluntary Soulguard on overcall, deck building, multiplayer, and the full card catalogue are not implemented.
- AI uses only its own hand, deck, and public field state. It does not inspect the player's hidden hand or gauge. It is an introductory opponent, not a competitive search engine.

This remains a focused simulator; it does not implement every TCG timing window or claim complete rules coverage.

## Trial decks and sources

- **TD01 · Dominant Dragons** — buddy: Gigant Sword Dragon. [Publisher product](https://en.fc-buddyfight.com/products/td01td02/). Quantities: publisher product list.
- **TD02 · Savage Steel** — buddy: Armorknight Black Drake. [Publisher product](https://en.fc-buddyfight.com/products/td01td02/). Quantities: publisher product list.
- **TD03 · Dragonic Force** — buddy: Jackknife Dragon. [Publisher product](https://en.fc-buddyfight.com/products/td03/). Quantities: publisher product list.
- **TD04 · Braves Explosion** — buddy: Legendary Warrior, Gao. [Publisher product](https://en.fc-buddyfight.com/products/td04/). [Quantity verification](https://buddyfight.fandom.com/wiki/Trial_Deck_4%3A_Braves_Explosion).
- **TD05 · Ninja Onslaught** — buddy: Tsukikage, Blademaster Mode. [Publisher product](https://en.fc-buddyfight.com/products/td05/). [Quantity verification](https://buddyfight.fandom.com/wiki/Trial_Deck_5%3A_Ninja_Onslaught).

TD01–TD03 quantities come from official product recipes; TD04–TD05 quantities were verified against the linked Wiki lists. All 93 printing entries use publisher card-detail pages for card statistics, text, and image origins. Per-printing sources are recorded in artwork-sources.json.

## Verification

Run `npm test`. Engine rules tests include 200 complete simulated fights with card conservation checks. Controller tests cover rendering, charge selection, autosave recovery, 50 legacy fights against the actual computer controller, and 75 trial-deck fights spanning all 25 matchups. Trial tests cover setup quantities, local artwork, effect targeting, entry traps, movement, souls, missions, Secret Swords, and attack interruption.

`dist/engine.js` contains the base rules; `dist/trial-engine.js` adds trial effects, movement, missions, and secrets. `dist/trial-data.js` contains generated printing records and recipes; `dist/cards.js` retains compatibility definitions; `dist/app.js` contains the UI and AI. `artwork-sources.json` records per-printing artwork origins and quantity-source links.

## References and artwork

- [Future Card Buddyfight Wiki](https://buddyfight.fandom.com/wiki/Future_Card_Buddyfight_Wiki)
- [Wiki gameplay reference](https://buddyfight.fandom.com/wiki/Gameplay)
- [Official how to play](https://en.fc-buddyfight.com/beginner/how-to-play/)
- [Official card database](https://en.fc-buddyfight.com/cardlist/)
- [Official media kit](https://en.fc-buddyfight.com/business/media/)

All card artwork, names, card designs and related properties belong to Bushiroad and their respective illustrators. This is an unofficial personal fan recreation, with no affiliation or endorsement. Original illustrations are displayed unchanged. Barlow Condensed is by Jeremy Tribby, licensed under the SIL Open Font License; license included in `dist/assets/OFL.txt`.
