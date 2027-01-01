# Buddyfight Duel Simulator

An unofficial Future Card Buddyfight browser simulator with computer duels, invite-only multiplayer, a deck builder, and cards from the original season and Buddyfight Hundred.

**[Play online](https://buddyfight-duel-simulator.vercel.app/)**

**Status:** In active development.

[![Buddyfight gameplay showing the mirrored playmat, player hand and CPU opponent](https://github.com/user-attachments/assets/94ac7f9a-1b1a-4352-8c3d-202396fceb39)](https://buddyfight-duel-simulator.vercel.app/)

*Gameplay preview from a local duel against the computer.*

## Why I built this

Buddyfight was part of my childhood, and I wanted to revisit it by building something I could actually play. This started as a fun side project in my free time and grew into a browser-based simulator with CPU opponents, custom decks and online multiplayer.

## My contribution

This is my personal project, which I developed with AI assistance across the gameplay rules, interface, deck builder and multiplayer system. I decided what to build, tested how the game played and iterated on features and bugs as the project grew.

## Product decisions and learnings

**Making it easy to start.** CPU opponents and ready-made trial decks let players try a duel without finding an opponent or building a deck first. Custom decks and invite-only multiplayer offer more ways to play.

**Handling interruptions.** Offline saves and multiplayer rejoining help players return after leaving or refreshing, rather than assuming every duel will be uninterrupted.

**Balancing coverage with reliability.** More cards introduce more combinations of effects and timing rules to check. I’m expanding coverage alongside regression tests and documentation of supported mechanics and remaining limitations.

**Verifying AI-assisted work.** Code that runs can still resolve a card interaction incorrectly. I check specific gameplay scenarios and use regression tests to help distinguish implementation errors from unclear rules or interface behaviour.

**Translating my understanding of the rules into an online flow.** Building the simulator made me realise how many steps I took for granted when playing the physical game. Working from my understanding of Buddyfight, I had to turn phase changes, ability timing and opportunities to respond into explicit game logic and interface choices. It pushed me to revisit familiar interactions and work through what should happen next, rather than assuming the flow was obvious. This is an ongoing learning process as I expand and refine the simulator.

## Ongoing development

I'm continuing to expand this project in my free time. Next, I want to add more cards, improve the gameplay and polish the overall experience. I'm also exploring whether integrating a game engine could make the visuals, animations and interactions more engaging. That is a possible future direction, rather than part of the current implementation.

See the [release history](CHANGELOG.md) for meaningful updates, why I made them and how I checked them.

## What you can do

- Duel against the computer or invite a friend to a private room.
- Choose from seven original trial decks and four Hundred starters, or build and save your own decks.
- Search the card catalogue by name, effect, world, type and release; inspect original card scans without interrupting play.
- Play on mirrored Buddyfight mats with contextual actions, Counter responses and automatic-ability choices.
- Learn through the first-time player guide, resume an offline duel, and review local match results and history.
- Enable music and duel audio through the sound control.

## Included cards

| Collection | Included releases |
| --- | --- |
| Original trial decks | TD01–TD07 |
| Original booster and extra releases | BT01–BT05, CP01, EB01–EB02, PP01 |
| Buddyfight Hundred | H-SD01–02, H-TD01–02, H-BT01–04, H-EB01–04, H-PP01 |

All 950 imported Hundred printings are enabled in the deck builder. Supported mechanics include Crossnize, Thunder Mine, Transform/Ride, Omni Lords, special flags, dual weapons, Set Impacts and life-zero replacements. Same-name reprints share their copy limit; parallel foil finishes do not create additional gameplay identities.

The seven original trial decks and four Hundred starters are built-in presets: Crimson Fist, Radiant Force, Dragonic Star and Malicious Demons. Choose them for either side of a computer match, in multiplayer rooms, or as a starting point in the deck builder. Verified retail quantities are recorded in the research files. Promotional releases and Triple D are outside the current collection.

See [original-season releases](RELEASES.md), [Hundred coverage](HUNDRED.md) and [effect coverage and timing boundaries](EFFECT-COVERAGE.md) for details. This is an automated fan simulator with tested interactions, not a complete tournament adjudicator.

## Start a duel

1. Choose your deck and the computer's deck, then select **Play computer**. Use **Decks** to build or edit a custom recipe.
2. For multiplayer, select **Play with a friend**, create a room and share its invite link. Both players choose a deck and ready up.
3. Use the battlefield controls to charge, call, equip, cast and attack. Card details stay separate from gameplay actions.
4. After a duel, review the result, rematch or return to deck selection.

A normal retail setup has 50 draw cards, a separate flag and a separate buddy: 52 cards in total. Custom draw decks may contain 50 or more cards, subject to their flag and card restrictions. The builder checks legality before a saved deck can be selected for play.

## Saves and multiplayer

Custom decks, builder drafts, offline duels and match history are saved in this browser. Export decks to keep a backup or move them to another browser. Clearing site data removes local saves.

Multiplayer uses Supabase anonymous guest sign-in; no email account is required. Guest identity and the last room are remembered locally. **Rejoin last room** restores the seat after a refresh, provided browser data is still available. Exiting an online fight concedes; exiting an offline fight preserves its save.

The server validates moves and deck recipes, owns the match state and sends each player only their permitted view. Opponent hands, hidden souls, gauge identities and shuffled deck order remain private. Rooms store selected recipe snapshots, rather than a cloud copy of the player's saved deck library.

## Run locally

Use a current Node.js LTS release and npm.

```sh
git clone https://github.com/AlbieTan/buddyfight-duel-simulator.git
cd buddyfight-duel-simulator
npm ci
npm start
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). The local server serves the checked-in `dist/` files. Computer matches work without a Supabase account; online rooms use the configured backend.

## Development and testing

```sh
npm run build
npm test
```

The build synchronizes the browser multiplayer client and the Supabase rules bundle. Tests cover card effects, timing, controller behavior, deck validation, save restoration, CPU matches and multiplayer privacy. Publish the website and server rules together whenever gameplay rules change.

The unlisted `/#practice` route provides ready-made mechanic scenarios, including eight Hundred exercises. It is a tester page hidden from navigation, not an authenticated private page. Use its instructions, Undo and Restart to check interactions without assembling a deck or replacing a normal saved duel.

| Location | Purpose |
| --- | --- |
| `dist/` | Browser game, card data, rules and local assets |
| `src/multiplayer.js` | Browser multiplayer entry point |
| `supabase/functions/` | Authoritative multiplayer function and shared rules |
| `supabase/migrations/` | Versioned database and access-policy changes |
| `tests/` | Automated regression suites |
| `tools/` | Build, card import, research and verification tools |

Read [AGENTS.md](AGENTS.md) before contributing, [MOTION.md](MOTION.md) before changing motion, and [DESIGN.md](DESIGN.md) for interface conventions.

### Host your own multiplayer backend

1. Create a Supabase project and enable **Anonymous sign-ins**.
2. Apply all versioned migrations in `supabase/migrations/` in order.
3. Set your project URL and public publishable key in `dist/multiplayer-config.js`. Keep secret and service-role keys out of browser code and Git.
4. Run `npm ci` and `npm run build`.
5. Deploy the `duel` Edge Function with its `deno.json` and `_shared` dependencies. Preserve `verify_jwt = false` in the gateway configuration: the function performs mandatory Supabase Auth verification itself on every request.
6. Serve `dist/` over HTTPS and verify creating, joining, playing, reconnecting and rematching with two separate browser identities.

`node tools/verify-live-multiplayer.mjs` checks the configured live backend. It creates guest accounts and room records, so run it deliberately against your intended project.

## Credits

This is an unofficial fan project, unaffiliated with and not endorsed by Bushiroad. Future Card Buddyfight, its card names, artwork, logos and related media belong to Bushiroad and their respective owners. Original card scans are retained unchanged; source and correction records are kept in `tools/research/`. Inclusion in this repository does not grant rights to third-party media.

References: [official Buddyfight website](https://en.fc-buddyfight.com/) and [Future Card Buddyfight Wiki](https://buddyfight.fandom.com/wiki/Future_Card_Buddyfight_Wiki).

Barlow Condensed is by Jeremy Tribby, licensed under the SIL Open Font License; see [the included license](dist/assets/OFL.txt).
