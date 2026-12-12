# Original-season effect review

Reviewed 12 December 2026. This review checks structural coverage and selected rule interactions, not every possible card combination or full tournament timing.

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

Practice remains unlisted at `/#practice`. The selector now has 17 scenarios. New additions:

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

## Remaining timing boundaries

This change covers ordinary phase opportunities and the declaration handlers above. The start phase still groups standing and normal drawing rather than exposing a separate manual pause around every start-step operation. Existing automatic-effect handlers retain their own event-specific choices; this is not certification that every automatic ability has a general declaration response. Simultaneous multi-card exceptions such as casting several Dragoenergy together are not introduced by this change. These finer timing cases need directed rules work rather than recursive Counter chains.

## Rule references

- [Official basic rules, Counter Q&A](https://en.fc-buddyfight.com/wordpress/wp-content/uploads/buddyfight_rule.pdf): one response and no Counter back before that response resolves.
- [Official detailed rules v3.01](https://en.fc-buddyfight.com/wordpress/wp-content/uploads/%E3%80%90Detailed-Rules%E3%80%91Buddyfight_ver.3.01.pdf): play timings, paid declarations and returning to the phase after a Counter.

- [Official Q&A, Q354–Q359](https://en.fc-buddyfight.com/rules/question/search?page=160): Ragnarok’s duration, protected survivors, Soulguard/Lifelink suppression, and Dullahan’s application to later calls.
- [Official card list, Fimbulwinter](https://en.fc-buddyfight.com/cardlist/cardsearch/exec?page=111): drawing when the soul count becomes zero.
- [Official Ragnarok card text](https://en.fc-buddyfight.com/cardlist/cardDetail/?cardno=BT04%2F0032EN): costs and effect order.
