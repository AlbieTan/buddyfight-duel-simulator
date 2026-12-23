# Buddyfight Hundred

All thirteen English Hundred retail releases are imported: H-SD01–02, H-TD01–02, H-BT01–04, H-EB01–04 and H-PP01. This includes 950 numbered, secret, Buddy Rare and flag printings. Parallel foil finishes do not create separate gameplay identities. Promotional releases and Triple D are outside this inventory.

**Status: 950 printings have rule mappings and are enabled in the deck builder. No imported Hundred cards remain gated for missing effects.** Same-name reprints retain a shared gameplay identity and copy limit.

## Engine support

- Crossnize and inherited Dragonarms abilities, including soul Acts, native keyword grants and Thunder Mines. Once-per-turn tracking distinguishes physical sources and named abilities.
- Transform/Ride from hand or field, opposing Counter opportunities, return costs, inherited abilities on ridden cards, and Card Burn’s combination costs.
- Dragon Ein and Parade of Hundred Demons permissions, Omni Lord limits, Dragon Throne’s size-four field, Azi Dahaka and Aqulta Gwaneff.
- Life-zero replacements, Burn Nova’s emergency call, Kaizer Drum’s soul payment, once-per-game rescues and paid-effect continuation after a rescue.
- Multiple equipped weapons, Set Impacts, ordered soul recycling, drop-zone Acts, copied abilities, protection and temporary ability nullification.
- Destruction payments allow Soulguard and finish before the opposing Counter opportunity. A saved payment choice resumes through the serialized cost state.
- Additional attack phases, extra turns, main-start-only spells, phase skips and Counter restrictions.
- Simultaneous calls choose separate areas and share a cost budget. Costs are paid before any selected monster enters. Chosen monsters cannot also pay another call’s costs.
- Damage, destruction, draw, entry, return, discard and phase triggers use the shared serialized automatic-ability queue. Effect targets retain physical card identities across Counters and save/restore.
- Perfect Pack effects include the INV Omni Lords, BAR King Solomon’s hidden hand selection, Castor’s hand-only entry trigger, soul attachments, Deadly Boost’s delayed gauge loss and independent Whassup choices.

The seven original trial presets and four Hundred starter presets are selectable for CPU and multiplayer matches, and can be copied in the deck builder. All four Hundred retail starter recipes are verified in [hundred-retail-recipes.json](tools/research/hundred-retail-recipes.json), with fifty draw cards, a separate flag and a chosen buddy. Hundred cards can also be added to saved custom decks for CPU or multiplayer play.

## Testing

The hidden tester route is `#practice`. Eight Hundred scenarios cover Crossnize, Thunder Mine, Transform, Burn Nova, Gratos, dual weapons, main-start timing and simultaneous Hell Gate calls. They run against both client and generated multiplayer rules. Existing practice scenarios remain available.

Focused suites in `tests/hundred*.test.cjs` exercise inventory and deck validation, timing, costs, destruction replacements, inherited abilities, hidden choices, physical target identity and restoration. Complete seeded CPU matches cover the four retail starter recipes and mixed Hundred decks for all twelve flags. Automated coverage is evidence for the tested interactions; it is not a substitute for player testing every possible deck combination.

Run `npm run build` to synchronize the multiplayer rules and `npm test` for the full regression suite. The imported-card rule inventory is [hundred-rule-coverage.json](tools/research/hundred-rule-coverage.json).

The 608 original expansion printing fights run in eight parallel groups of 76. Each printing still gets a fresh duel-controller fixture, including card-conservation and save/resume checks.

## Sources and corrections

- [Official season products](https://en.fc-buddyfight.com/products/past-seasons/)
- [Official detailed rules](https://en.fc-buddyfight.com/wordpress/wp-content/uploads/%E3%80%90Detailed-Rules%E3%80%91Buddyfight_ver.2.01_20160418.pdf), [errata](https://en.fc-buddyfight.com/rules/errata/) and card FAQ.
- Each card retains its publisher or wiki source. Cached TCGplayer records cross-check English numbering. Wiki contributors: CC BY-SA; linked pages contain revision histories.
- Explicit source corrections in `tools/hundred-text-corrections.mjs` repair Dragoundertake’s mismatched ability, Dark Fog’s appended unrelated text and Meteor Fallen’s flavor text stored as an ability. English and Japanese Allstars+ numbers are matched by English product identity.
- Import normalization repairs Hold Star, Envelope’s missing cost bracket and preserves Ultimate Card Burn’s native Double Attack beside its costless Ride keyword.
- Shoraiabare declares its physical targets before the opposing Counter. Its simultaneous destruction count follows [official FAQ Q882–883](https://en.fc-buddyfight.com/rules/question/search?page=107).
- All scans remain unchanged. Landscape Impact scans use presentation wrappers with the original image bytes embedded. Artwork replacement provenance is recorded in `hundred-artwork-repairs.json`.

Release verification: `npm run build` and all 517 regression checks passed. Publish the website and the generated Supabase duel function together.
