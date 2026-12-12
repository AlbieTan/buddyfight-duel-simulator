# Original-season effect review

Reviewed 13 December 2026. This review checks structural coverage and selected rule interactions, not every possible card combination or full tournament timing.

The pool contains 891 numbered printings, representing 819 distinct cards (810 non-flag choices). All 608 booster-manifest entries are marked `ready`; no numbered printing is marked `pending`. Every one of the 105 declared action kinds has a handler, and every top-level rule key is referenced by the engine. The earlier `ready` labels mean a rule mapping exists, rather than proving every interaction correct.

Run `npm run audit:effects` to reproduce the structural inventory and update [the machine-readable report](tools/research/engine-coverage-audit.json). Run `npm test` for directed interaction and shared-server regressions. Three new practice tests first failed against the previous engine, then passed after the fixes below.

## Fixed interactions

| Card | Previous gap | Result now |
| --- | --- | --- |
| BT04/0034EN · Decree of Dullahan | Only monsters already on the field received Double Attack. | Matching Wydar Sarkal monsters called later that turn also receive it. The effect survives save/restore and expires at the next turn. |
| BT04/0059EN · Great Spell, Fimbulwinter | Removing its last soul with Zanzara did not cause a draw. | Its controller draws when that removal takes the soul count from one to zero. Removing a non-final soul does not draw; an already-empty set does not repeatedly draw. |
| BT04/0032EN · Great Spell, Ragnarok | A protected survivor remained ability-nullified after resolution. | Nullification is scoped to the spell’s resolution. Surviving monsters regain their abilities; destroyed monsters still cannot use Soulguard, destruction triggers or Lifelink during the wipe. |

The cleanup and turn effects use serialized state in the shared engine, rather than client-only callbacks. Regression tests run all five new scenarios using the generated server rules as well as the browser engine, with legal recipes and conservation of all 100 draw-deck cards.

## Tester scenarios

Practice remains unlisted at `/#practice`. The selector now has 21 scenarios. New additions:

1. **Dullahan: call after the spell** — cast Decree at 6 life, call Cetus, then attack. Cetus stands after its first battle.
2. **Fimbulwinter: remove the last soul** — call Zanzara and choose the opposing set’s soul. Its controller draws one card.
3. **Ragnarok: a protected survivor** — cast Ragnarok and inspect Drum. It keeps its soul and regains Soulguard after resolution.
4. **Ragnarok: no Soulguard or Lifelink** — cast Ragnarok against Duel Sieger. It leaves with its soul; its controller stays at 10 life.
5. **Prydwen: equip during damage** — equip Prydwen in the prepared damage window, then use its protection for 2 gauge. The attack deals no damage.

The Ragnarok survivor fixture deliberately starts with Dragon Barrier’s protection already applied. It isolates nullification expiry; it does **not** demonstrate casting Dragon Barrier in response to Ragnarok, which remains outside the current general Counter timing support. All setups are offline, use the real production engine, and retain Undo and Restart. Normal saves and saved decks are unaffected.

## Free-timing Counter exchanges

The shared engine now offers **Offer Counter** during Main, Attack and Final. Before a phase ends, the other fighter may play a legal Counter or pass. A Counter played at that opportunity keeps the current phase open; passing permits the requested phase change. Unrestricted Counter spells can also be initiated during your own Attack and Final phases. Printed battle, event, target, cost and once-per-turn requirements still apply.

Calls, spells, equips, impacts and supported Act declarations hold their paid action while the opponent chooses one response. The Counter resolves first, then the original action resolves once. Nullification leaves costs paid. Aura Boost, Dragon’s Seal and Dragonic Thunder use the expanded timing alongside expansion Counter Acts. A call made while resolving another card is part of that effect and does not open another declaration window halfway through resolution.

The earlier reference to “nested Counter exchanges” was inaccurate: the official basic rules prohibit using another Counter against the responding Counter before it resolves. This is a single-response system, not an unlimited stack.

Multiplayer always offers these declaration and phase-end windows even when the other hand contains no legal response. Window availability therefore does not reveal whether that hand contains a Counter. The server checks the responding seat and strips held declarations, ability continuations and Counter exchange state from both client projections. Reconnects and Undo retain the authoritative continuation.

Three new unlisted scenarios at /#practice:

1. **Counter: Speed Summon before battle** — play Speed Summon during the opponent’s idle Main phase; call the monster with its printed costs and turn bonus.
2. **Counter: Dragon Barrier against Ragnarok** — cast Barrier in the actual declaration window. Drum survives with its soul and restored Soulguard.
3. **Counter Act: Muraku outside battle** — discard a monster to apply Muraku’s turn bonus during the opponent’s Main phase, spending its once-per-turn ability.

The older Ragnarok survivor fixture remains pre-protected to isolate nullification cleanup. The new Counter fixture exercises the full exchange.

## Start-phase and automatic-trigger timing

The start phase now separates **before standing → after standing → after normal draw → charge decision → after charge-and-draw → Main**. Each opportunity gives the turn fighter priority first, then the other fighter. A Counter exchange returns to the same opportunity; standing and normal drawing are each performed only once. The first fighter still skips the first normal draw. Offline play skips opportunities where neither fighter has a legal response; online games always retain the pass window so a hand’s contents cannot be inferred. The start-step practice fixture deliberately pauses at every checkpoint.

Automatic abilities enter a serialized standby queue. The turn fighter resolves their waiting abilities before the other fighter; a fighter with several waiting abilities chooses their order. Physical sources are identified by area. One automatic ability receives one Counter response, then all its instructions resolve together. Triggers created during a Counter/effect wait until that exchange completes. Public field targets are declared before the response and checked by card UID at resolution. A departed target does not cancel later independent instructions, and a source leaving the field does not by itself erase an already-triggered ability.

The queue covers the engine’s entry, start-step/phase, attack, rest, battle-end, damage, destruction, discard, spell-cast and life-gain trigger handlers, plus Lifelink and delayed expiration. Legacy entry handlers, including Rising Flare, Demon Lord Asmodai, Inferno and Hammurabi, use the same declaration flow. Buer-style expiration finishes before the next turn begins. Replacement and keyword operations that do not allow Counters, including Soulguard and Counterattack, retain their separate rule handling.

Continuation frames, pending automatic jobs and hidden cost choices are removed from multiplayer projections. The server retains them for reconnects; local saves retain them for Undo. Strict start timing is enabled in the multiplayer constructor before opening a match, rather than after inspecting opening hands. The shared server rules are generated by npm run build and released alongside the website. Friend-to-friend multiplayer acceptance testing remains a separate follow-up.

Four more unlisted practice scenarios:

1. **Start phase: stand, draw, charge** — cast Clear Serenity while Hayate is rested; pass through all start steps and observe one normal draw.
2. **Automatic ability: source returns to hand** — choose Rising Flare’s target; Magical Goodbye returns Flare, but its declared ability still destroys the target.
3. **Automatic ability: target leaves first** — The Skies in your Hand removes Bonblade’s target; the remaining instruction still gains 1 life.
4. **Automatic abilities: choose their order** — choose Left or Right Motonari first; each physical copy adds 1 gauge once.

## Remaining timing boundaries

Dragoenergy now supports its explicit simultaneous-casting exception across all three printings: select physical copies, choose an Armordragon in battle for each, and resolve the declaration after one opposing Counter. A spell-nullifying Counter cancels one selected copy, with the remaining copies resolving normally. Each fighter’s battle Counter limit remains enforced. This permission does not apply to Knightenergy or other similarly worded buffs.

Two hidden practice scenarios cover casting two copies and nullifying one copy. The browser picker, Undo, save/restore, field nullification costs and server seat projection are covered by regression tests.

Other card-specific simultaneous exceptions have not been generalized. The structural catalogue audit and seeded fights do not certify every combination or replace a two-person multiplayer acceptance test. That multiplayer session remains the next user testing follow-up.

## Rule references

- [Official basic rules, Counter Q&A](https://en.fc-buddyfight.com/wordpress/wp-content/uploads/buddyfight_rule.pdf): one response and no Counter back before that response resolves.
- [Official detailed rules v3.01](https://en.fc-buddyfight.com/wordpress/wp-content/uploads/%E3%80%90Detailed-Rules%E3%80%91Buddyfight_ver.3.01.pdf): play timings, paid declarations and returning to the phase after a Counter.

- [Official Q&A, Q354–Q359](https://en.fc-buddyfight.com/rules/question/search?page=160): Ragnarok’s duration, protected survivors, Soulguard/Lifelink suppression, and Dullahan’s application to later calls.
- [Official card list, Fimbulwinter](https://en.fc-buddyfight.com/cardlist/cardsearch/exec?page=111): drawing when the soul count becomes zero.
- [Official Ragnarok card text](https://en.fc-buddyfight.com/cardlist/cardDetail/?cardno=BT04%2F0032EN): costs and effect order.

- [Official errata: Dragoenergy, effective 17 May 2014](https://en.fc-buddyfight.com/rules/errata/).
- [Official Q&A Q185: one Dragoenergy nullified from a simultaneous group](https://en.fc-buddyfight.com/rules/question/search?page=178).
