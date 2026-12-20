# Buddyfight · Duel Simulator

An unofficial browser simulator for the seven original English trial decks (TD01–TD07). Player and computer decks can be chosen independently. The trial catalogue contains 130 printing entries with publisher statistics, effect text, and unchanged scans stored locally. Each retail 52-card setup separates its flag and one chosen monster buddy from the printed quantities, leaving 50 draw cards. No extra buddy is added.

Play online at https://buddyfight-duel-simulator.vercel.app/.

## Play locally

Open `dist/index.html` in a browser, or run `npm start` and open http://127.0.0.1:4173. No dependency installation is needed. Save data stays in this browser's local storage. In restricted environments the server may need ordinary host network permission.

Choose each side’s deck from the native selectors and preview its setup before starting. Resume saved duel loads the existing fight, including legacy saves. Select a hand card to inspect it. Charge & draw once, call monsters / equip / cast in Main, select field attackers and targets in Attack, then cast an impact or end the turn in Final. Multiple attackers make a link attack. Counter and Soulguard responses appear below your hand. Help and Decks are available in the top bar; the latest three battle actions appear on the left without text truncation.

## Arena and deck viewer

A matchup cover leads into a flat white, black, logo-red and blue arena with corner player HUDs, phase display, and a bottom hand dock. During a duel, only the logo remains from the page header. Click a hand card for immediate read-only details; continue playing directly while the non-modal details inspector is open. The left phase rail is vertical, and the larger hand floats over the arena. Exit fight is on the right (online exit concedes; offline exit preserves the save). The user-supplied original-series logo and official card back are local, unchanged assets. The mat keeps gauge left, a raised center and lower side hexagons, actual flag/item and buddy below, and drop/deck right. The entire opponent mat rotates 180 degrees. Zones and piles are interactive; details and battle history open in dialogs.

Choose either deck pile to inspect the current lobby selections or active fight’s 52-card setups: a complete 50-card starting recipe plus a flag and buddy separated from the retail list. Copy counts, type totals, search, filters, and card details are available. Hidden draw order and identities of remaining hidden cards are never exposed. Dialogs pause the computer; closing them resumes it. Arrow keys switch deck tabs.

Card motion follows stable identities; interrupted dialog transitions continue from their current presentation. Reduced motion skips movement. Contextual actions remain near the hand, including on mobile. Original scans remain unchanged.

CSS loads in order: style.css, playmat.css, arena.css, brand.css, duel.css, then builder.css. The active board is dist/assets/arena-mat.svg; official-logo.png and official-cardback.png are stored locally. The 130 trial scans, including each world flag, are local files under dist/assets/trial-cards, downloaded unchanged from publisher card-detail image URLs. Legacy saved fights retain the older artwork references.

## Scope and rules

- Early opening rules: 10 life, 6 cards in hand, 2 gauge; first player skips the first normal draw and has one attack with no linking. Normal charge and draw is still allowed.
- Buddy gift once per game; size limit 3; overcalls and explicit size-overflow choices; center protection; item attacks; link power and critical; deck-out loss.
- Trial-card effects are implemented through dist/trial-engine.js, including effect choices, movement, Adventurer missions, and hidden Secret Swords. Printed effects and statistics are preserved in dist/trial-data.js.
- Start has separate opportunities before standing, after standing, after normal drawing and after charge-and-draw. Automatic abilities wait in an ordered queue with one response per whole ability. Main, Attack and Final support explicit Counter opportunities and phase-end passes, plus responses to calls, spells, equips, impacts and supported Act declarations. One response resolves before the original declaration; Counters are not recursively chained. See EFFECT-COVERAGE.md for timing boundaries and tester scenarios.
- AI uses only its own hand, deck, and public field state. It does not inspect the player's hidden hand or gauge. It is an introductory opponent, not a competitive search engine.

This remains a focused simulator; it does not implement every TCG timing window or claim complete rules coverage.

## Trial decks and sources

- **TD01 · Dominant Dragons** — buddy: Gigant Sword Dragon. [Publisher product](https://en.fc-buddyfight.com/products/td01td02/). Quantities: publisher product list.
- **TD02 · Savage Steel** — buddy: Armorknight Black Drake. [Publisher product](https://en.fc-buddyfight.com/products/td01td02/). Quantities: publisher product list.
- **TD03 · Dragonic Force** — buddy: Jackknife Dragon. [Publisher product](https://en.fc-buddyfight.com/products/td03/). Quantities: publisher product list.
- **TD04 · Braves Explosion** — buddy: Legendary Warrior, Gao. [Publisher product](https://en.fc-buddyfight.com/products/td04/). [Quantity verification](https://buddyfight.fandom.com/wiki/Trial_Deck_4%3A_Braves_Explosion).
- **TD05 · Ninja Onslaught** — buddy: Tsukikage, Blademaster Mode. [Publisher product](https://en.fc-buddyfight.com/products/td05/). [Quantity verification](https://buddyfight.fandom.com/wiki/Trial_Deck_5%3A_Ninja_Onslaught).

- **TD06 · Dark Pulse** — buddy: Death Ruler, Abriel. [Publisher product](https://en.fc-buddyfight.com/products/td06/). [Quantity verification](https://buddyfight.fandom.com/wiki/Trial_Deck_6%3A_Dark_Pulse).
- **TD07 · Tomorrow! Asmodai** — buddy: Let’s Play! Asmodai. [Publisher product](https://en.fc-buddyfight.com/products/td07/). [Quantity verification](https://buddyfighttheory.blogspot.com/2015/06/trial-decks.html).

TD01–TD03 quantities come from official product recipes; TD04–TD05 quantities were verified against the linked Wiki lists. All 130 printing entries use publisher card-detail pages for card statistics, text, and image origins. Per-printing sources are recorded in artwork-sources.json.

## Theme and motion

The supplied logo is unchanged. UI surfaces use white and black with logo-red actions and restrained blue focus/player cues. UI gradients have been removed. Future motion changes must consult [MOTION.md](MOTION.md). Native selects remain accessible native controls.

TD06 adds Darkness Dragon World with Shadow Dive and Spectral Strike. TD07 adds Magic World with 72 Pillars, Asmodai entry effects, bounce, Speed Summon, Gunrod, and the reveal/order impact. Their original 52-card recipes and scans are available in both local and online play. TD06 quantities follow the Wiki; TD07 quantities follow the period [trial deck list](https://buddyfighttheory.blogspot.com/2015/06/trial-decks.html). TD07 publisher table power/critical columns are reversed; the catalogue corrects them against the unchanged printed scans. This focused simulator retains its supported response-window timing; it does not claim complete tournament timing coverage.

## Verification

Run `npm test`. Engine rules tests include 200 complete simulated fights with card conservation checks. Controller tests cover rendering, charge selection, autosave recovery, 50 legacy fights against the actual computer controller, and 147 trial-deck fights spanning all 49 matchups. Trial tests cover setup quantities, local artwork, effect targeting, entry traps, movement, souls, missions, Secret Swords, and attack interruption.

`dist/engine.js` contains the base rules; `dist/trial-engine.js` adds trial effects, movement, missions, and secrets. `dist/trial-data.js` contains generated printing records and recipes; `dist/cards.js` retains compatibility definitions; `dist/app.js` contains the UI and AI. `artwork-sources.json` records per-printing artwork origins and quantity-source links.

## References and artwork

- [Future Card Buddyfight Wiki](https://buddyfight.fandom.com/wiki/Future_Card_Buddyfight_Wiki)
- [Wiki gameplay reference](https://buddyfight.fandom.com/wiki/Gameplay)
- [Official how to play](https://en.fc-buddyfight.com/beginner/how-to-play/)
- [Official card database](https://en.fc-buddyfight.com/cardlist/)
- [Official media kit](https://en.fc-buddyfight.com/business/media/)

All card artwork, names, card designs and related properties belong to Bushiroad and their respective illustrators. This is an unofficial personal fan recreation, with no affiliation or endorsement. Original illustrations are displayed unchanged. Barlow Condensed is by Jeremy Tribby, licensed under the SIL Open Font License; license included in `dist/assets/OFL.txt`.

## Online multiplayer

The public source repository is https://github.com/AlbieTan/buddyfight-duel-simulator.

Choose **Play with a friend**, enter a fighter name, and create a room. Copy its invite link to your friend. Both fighters choose one of TD01–TD07 and press **Ready to duel**. The first turn is selected by the server. Both players see their own side facing them. Guest identities and the last room are saved in the browser; use **Rejoin last room** after a refresh. Clearing browser data loses that guest seat. **Concede** ends a match; **Duel again** returns both players to deck selection and requires both to ready again.

Supabase stores the authoritative match in `duel_rooms`. Its rows are inaccessible to browser roles. `duel_room_members` grants each signed-in guest read access only to their own membership. The `duel` Edge Function verifies the user token with Supabase Auth on every request, validates room membership and turn ownership, and runs the same rules used by computer matches. The gateway JWT check is disabled because authentication is performed inside the function, supporting the project's signing-key format.

Every move includes a room version and an idempotency ID. Database writes use a compare-and-swap RPC, so simultaneous requests cannot overwrite one another. Realtime uses private, membership-authorized channels to send revision notifications; the browser then fetches its own filtered view. A five-second resync also handles missed notifications. Neither deck order, opponent hands, gauge identities, nor opponent hidden souls are sent to the client. Search choices are sorted to avoid exposing shuffled deck order.

### Supabase setup for another deployment

1. Create a dedicated Supabase project and enable **Anonymous sign-ins** in Authentication → Sign In / Providers. The game uses guest sign-in, without collecting email addresses.
2. Apply the SQL migration under `supabase/migrations/`. It creates the two tables, room-write RPC, and Realtime authorization policy. No client may directly write authoritative match state.
3. Set the project URL and **publishable** key in `dist/multiplayer-config.js`. These are public connection settings. Never put a secret key or service-role key in browser code, GitHub files, or that config.
4. Run `npm ci` and `npm run build`. The build generates the browser client and the server rules bundle from the same source rules.
5. Deploy the `duel` function with its `duel/index.ts`, `duel/deno.json`, and `_shared` dependencies. Keep `verify_jwt = false` as configured; the function's own Auth verification is mandatory.
6. Serve `dist/` over HTTPS, then verify two separate browser identities can create/join, select decks, take turns, reconnect, and rematch. The automated tests run without a live Supabase account.

The current project is **Random Games! / Buddyfight Simulator**, reference `cheufffmfxlyazytyjcy`. The checked-in configuration contains only its publishable client key. Supabase manages the server credentials used by the Edge Function; they are never included in the repository.

Run `npm test` for rules, controller, privacy, authorization, idempotency, seat projection, and online-adapter checks. GitHub Actions runs tests and builds on pushes and pull requests. Live verification passed on 3 December 2026: separate guest sessions, room creation/joining, independent deck selection, private card views, turn and stale-move rejection, private Realtime updates, reconnecting, concession, and rematches. Browser checks also covered a two-player attack and response. Run `node tools/verify-live-multiplayer.mjs` to repeat the live backend checks; this creates guest accounts and room records in the configured project.

The detail viewer uses 123 larger original TCGplayer scans, matched by printing number via cached [TCGCSV metadata](https://tcgcsv.com/docs); source dimensions are still modest. The remaining seven retain their original publisher images. No generated card text or artificial reconstruction is used. Scans remain unchanged.

## Browser-saved deck builder

Choose **Build a deck** on the cover or **Decks** in the header. Copy a trial deck, name it, choose a flag and buddy, and add/remove cards using the catalogue or recipe controls. Search names, attributes and effect text; filter by world, type and trial set. Different printings are combined by name for copy limits. Drafts may be saved before they are legal; only valid saved decks appear in computer and multiplayer selectors. Both sides of a computer match can use saved decks.

Draw decks require 50 or more cards, with a separate flag and monster buddy. The four-copy limit excludes the separate buddy; My Buddy! has its printed one-copy and fewer-than-four-buddies restrictions. This builder restricts recipes to cards playable with the chosen flag, even though the original rules permit off-world cards that cannot be played. Rules source: https://en.fc-buddyfight.com/wordpress/wp-content/uploads/BF_Rule_EN.pdf.

Recipes and the current draft are stored under buddyfight-custom-decks-v1 and buddyfight-builder-draft-v1 in this browser. Storage failures are reported; clearing site data loses these saves. No accounts or cloud deck library are included in this stage. Active fights carry a recipe snapshot, so later edits do not change the fight or its rematch. For online play, the server validates a submitted recipe, locks it when play begins, shuffles authoritatively and keeps the opponent recipe and hidden cards private. The room stores only the selected match recipes, not the player’s saved library.

## BT01 · Dragon Chief

All 105 numbered English BT01 cards are included. Parallel/SP artwork is not duplicated as separate playable cards. The builder has a BT01 filter, uses each printing’s original scan in that filter, and shares same-name copy limits with the trial cards. Cards are verified against publisher detail pages; unchanged artwork is recorded in artwork-sources.json under bt01Scans. tools/fetch-bt01.mjs caches primary records, and tools/import-bt01.mjs reproduces the data and image import.

BT01 adds cost-aware call/spell negation windows, optional entry choices, targeted recovery and buffs, set spells and their acts, hidden soul handling, rock-paper-scissors and Checkmate. These run in dist/bt01-engine.js with shared server rules. Existing simulator timing limits remain; this is not a claim of complete tournament rules support. Free counters are exposed in the supported main/battle/call/spell/damage/destruction windows, rather than every possible priority point. The original-season printed Ark/Dragon Seal behavior is used.

Run npm test for booster effects, privacy, snapshot/restore and complete mixed-deck computer fights. The opt-in live check supports RUN_LIVE_TESTS=1 and BT01_SMOKE=1 to submit a BT01 recipe to the deployed server.

## Stage three: original-season releases

CP01 Burning Valor is the first stage-three release: all 45 numbered cards, original scans and set filtering. Its rules include mandatory hand/field call costs, Dragon Knight/Armordragon auras, field acts, Dragonic Formation retargeting, soul stripping on weapon attacks, destruction triggers and final-phase impacts. Shared online rules use the same validation and choices. Both fighters’ counter abilities respect the battle counter limit.

The release order and remaining scope are recorded in RELEASES.md. Run SEASON_SMOKE=CP01 together with RUN_LIVE_TESTS=1 for the opt-in deployed multiplayer check.

### Remaining original-season releases

BT02 (105), EB01 (48), BT03 (105), EB02 (48), BT04 (105), BT05 (135) and PP01 (62) add 608 numbered printings, including same-name reprints. Original artwork and publisher records are retained in tools/research, and all seven sets appear in the builder. Ancient, Legend and Hero World flags are included; items whose text allows them to be a buddy are supported. The browser remains the saved-deck library, while online rooms receive only the selected, validated recipe snapshot. No new account system or database card catalogue is needed.

The shared effect runner implements optional and mandatory soul/field/hand costs, Lifelink, destruction successors, Triple Attack, extra turns, multi-target battles, size reduction, Equipment Change, soul-granted abilities, formation Secret Swords, Shinobi Scrolls, face-down Shikigami, Ride/Transform, damage prevention and revival. Multi-step choices are serialized and resume after reconnecting. Own souls may be inspected for costs; opponent souls, hand, deck order, face-down identities and unrevealed choices remain private. Public combat stats are projected by the authoritative server.

Hero cards in this pool include previews whose named combination pieces or equipment were released later. Their ordinary call/Ride/Transform and available effects work; a search or combination requiring an absent later card cannot produce that card. This does not expand the collection beyond the requested releases. Existing simulator timing limits still apply: this is an automated original-season game, not a complete tournament adjudicator exposing every priority handoff.

Reproduce the import with node tools/fetch-season.mjs, node tools/import-season.mjs and node tools/import-world-flags.mjs. The rule coverage manifest records every numbered printing. npm test includes a complete seeded fight featuring each of the 608 printings, cross-world controller matches, physical-card conservation, mechanic-specific tests and multiplayer privacy/validation tests. The large builder catalogue loads offscreen scans lazily.

The duel control strip separates card actions from phase progression. Ability menus identify each source card and area; repeated effect prompts transition individually and Move shows batch progress. Move destinations are clickable on the mat. Shared queued moves retain physical card IDs across repositioning and reconnection. Prompt sequence IDs distinguish otherwise identical consecutive choices without exposing private resolution context.

## Guided practice

Open the unlisted #practice tester route for nine ready-made situations: Move, granted Soulguard, multi-target attacks, Duel Sieger successors, Shikigami, Star Crusher, Hero Transform, Death Tallica and extra turns. Each supplies legal 50-card recipes, prepared hands/fields/souls, eight gauge, instructions and an expected result. Production rules resolve every action; completion is checked against the resulting game state. The offline opponent waits for Resolve opponent. Send test attack is available in the two defensive exercises after their setup effect is played. This page is hidden from public navigation; it is not an authenticated private page. Deck building remains available through the header’s Decks button.

Practice offers Steps, Undo (up to 40 state changes), Restart and a scenario picker. Its state is temporary and never overwrites the normal saved duel or saved decks. Reloading leaves the normal duel resumable. Practice controls do not run against online rooms, and no account or database changes are required. Tests play all nine exercises to their expected outcomes, verify recipe legality/card conservation and check undo/save isolation.

## Display art and audio

Display-only artwork is resolved through card-art.js. All 37 Impact printings use unchanged, readable landscape publisher scans. Seventeen SECRET previews use verified same-card artwork; Captain Answer uses the official H-BT01/0008EN scan with its PP01 gameplay definition unchanged. The original imported files are retained. tools/refresh-display-art.mjs reproduces these display choices and tools/research/display-art-sources.json records their provenance. Shikigami uses the official Buddyfight card back, including placement choices and field inspection.

Sound is off until explicitly enabled. Five short original English recordings replace browser speech for Raise the flag, Buddy call, Call, Attack and Impact. They are locally hosted MP3s under dist/assets/audio; complete episode audio and processing models are not shipped. UVR MDX-Net vocal separation reduces background music; fades, filtering and normalization prepare the individual calls. tools/research/duel-voice-sources.json records exact source cuts and processing, and tools/prepare-duel-voices.py contains the local preparation steps. Speech recognition checks word boundaries but does not substitute for a listening review; the processed clips may retain effects or separation artifacts from the original mix.

The five recordings preload only after enabling sound. Voices do not queue or overlap; flag raising, Buddy calls and impacts can interrupt an ordinary call. Muting, hiding the tab or leaving the duel stops voice playback and invalidates pending playback. A failed recording falls back to the existing short synthesized cue, never computer speech. Other events retain synthesized feedback; there are no spoken world names or phase announcements without corresponding original recordings. Audio uses visible game state and never changes rules or exposes private cards.

Audio settings, beside the existing Sound toggle, provide independent Music, Voices and Effects volumes. The user-supplied `All Future Card Buddyfight English Openings.mp3` is copied unchanged to `dist/assets/audio/english-openings.mp3` as one continuous looping soundtrack across the lobby and duels. Playback starts only after sound is explicitly enabled. Master mute and hidden tabs pause the music; resuming preserves the position. Music lowers to one quarter of its chosen volume during recorded calls, then returns smoothly. The music-file import, library selection and removal controls have been removed; only volume preferences and the music pause preference are stored in localStorage. Previously imported browser files are no longer read or played. No music files are uploaded to Supabase or included in multiplayer commands.

This local soundtrack integration does not establish redistribution rights. Do not publish the supplied recording without permission covering its public use. No soundtrack has been downloaded from a streaming service.

The optional first-time player guide offers seven short chapters through the existing How to play entry. A dismissible lobby invitation is remembered in this browser with `buddyfight-player-guide-v1`; storage failures fall back to visit-only memory. Guide beside duel actions opens the current phase (or response chapter). Chapter navigation does not mutate or save a duel. Offline AI pauses through the existing modal behavior; online opponents keep playing. Escape, close and Back to the game return to play.

Deck builder improvements add name/size/base-gauge-cost/power/card-number sorting, ability and printed-text filters, a flag-compatibility toggle and one-step filter reset. Cached printing references retain the chosen set’s original scan without rescanning the complete card pool for every card. Deck breakdown counts only draw cards: card types, monster sizes, base gauge-cost distribution and weighted average cost. It preserves its expanded state while quantities change.

Use Export on a saved deck or draft to download a versioned `buddyfight-deck` JSON file. Import deck on Your decks accepts exports up to 256 KB and opens a new browser draft with a fresh ID for review before saving. Incomplete or world-incompatible recipes remain drafts and existing shared validation prevents them from entering fights. Unknown cards, invalid quantities, duplicate counts above four, unsupported formats and corrupt JSON are rejected without modifying saved decks. Imports never restore hidden match data or upload files; importing cannot overwrite saved deck IDs or replace an editor opened while file reading was pending.

The December effect review is recorded in EFFECT-COVERAGE.md and tools/research/engine-coverage-audit.json; run npm run audit:effects to reproduce the structural inventory. Five added hidden practice scenarios cover Dullahan’s later calls, removing Fimbulwinter’s last soul, Ragnarok survivors, Ragnarok suppressing Soulguard/Lifelink and Prydwen counter-equipping during damage. The first three scenarios reproduced defects that are fixed in shared client/server rules. General free-timing Counter priority remains partial and is documented separately.

### Dragoenergy declarations

When multiple legal Dragoenergy cards are in hand during a battle, **Cast Dragoenergy** opens a picker. Choose the copies and a separate Armordragon target for each. All selected copies are spent as one declaration; an opposing spell-nullifying Counter nullifies one selected copy. This printed exception applies to Dragoenergy only. The hidden `/#practice` page includes **Dragoenergy: cast two together** and **Dragoenergy: nullify one copy**, with Undo and Restart. Local and generated multiplayer engines share the same rules; publication still requires deploying the updated website and Supabase function together.

### Computer opponent

The original-season CPU compares bounded simulations of legal spells, Counter abilities, calls and attacks instead of selecting the first available action. It weighs life, gauge, cards in hand, field value and remaining attackers. It can choose Dragoenergy quantities, reserve defensive cards, select removal targets, use link attacks, evolve Jackknife and prepare Cerberus’s Full Fire. It keeps center clear for a weapon when appropriate and can skip charging with ample gauge.

Planning uses a separate state copy: opposing hand/deck identities and hidden souls are replaced before comparisons, the CPU’s deck is sorted rather than inspected in shuffled order, and simulation logs are discarded. Multiplayer never invokes this local CPU. Hidden practice lessons retain their existing directed opponent responses. This is a heuristic opponent with short lookahead, not an optimal solver; it assumes no unknown opposing Counter when comparing outcomes. Candidate and continuation limits keep decisions bounded.

### Duel results and match history

Completed fights show their outcome, both deck snapshots, turn count, and the final three public battle-log actions. Use Rematch to play again or Change decks to return to deck selection. Online results return to the existing room controls. The lobby’s Match history button opens the most recent 50 completed computer/friend duels, mode filters, expandable recaps and per-deck win/loss/draw totals for those retained results. Names are captured at match completion, so renaming a custom deck does not rewrite old entries; its stable deck ID groups its record.

History stays in this browser under `buddyfight-match-history-v1`. It contains no hands, deck recipes, shuffled order or credentials. Offline saves retain a local match ID, so rendering or resuming a completed duel does not add it twice. Practice and abandoned offline fights do not count. Clearing history requires its own confirmation and leaves saved decks and the current duel untouched; cleared finished duels are not immediately re-added on resume. Storage failures keep new results for the session and show a persistence warning. Clearing browser data or changing browser/device removes access to these local records; no account or Supabase schema change is required.


### Buddyfight Hundred

All 950 imported printings across the thirteen English Hundred retail releases are enabled in the deck builder. The shared engine supports Crossnize, Thunder Mines, expanded Ride/Transform, special flags, Omni Lords, life-zero replacements, dual weapons, Set Impacts and the remaining retail-pack effects. Eight new hidden practice scenarios are available at `/#practice`. See [HUNDRED.md](HUNDRED.md) for release boundaries, verified starter recipes, source corrections and verification details.
