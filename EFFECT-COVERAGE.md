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

Practice remains unlisted at `/#practice`. The selector now has 14 scenarios. New additions:

1. **Dullahan: call after the spell** — cast Decree at 6 life, call Cetus, then attack. Cetus stands after its first battle.
2. **Fimbulwinter: remove the last soul** — call Zanzara and choose the opposing set’s soul. Its controller draws one card.
3. **Ragnarok: a protected survivor** — cast Ragnarok and inspect Drum. It keeps its soul and regains Soulguard after resolution.
4. **Ragnarok: no Soulguard or Lifelink** — cast Ragnarok against Duel Sieger. It leaves with its soul; its controller stays at 10 life.
5. **Prydwen: equip during damage** — equip Prydwen in the prepared damage window, then use its protection for 2 gauge. The attack deals no damage.

The Ragnarok survivor fixture deliberately starts with Dragon Barrier’s protection already applied. It isolates nullification expiry; it does **not** demonstrate casting Dragon Barrier in response to Ragnarok, which remains outside the current general Counter timing support. All setups are offline, use the real production engine, and retain Undo and Restart. Normal saves and saved decks are unaffected.

## Remaining partial support

**General free-timing Counter priority and nested Counter exchanges remain incomplete.** The engine offers event-specific windows, not an explicit general pass/priority system. For example, Speed Summon works in a supported incoming-attack window, but the opponent cannot independently open a response during an otherwise idle main phase. Dragon Barrier cannot currently be selected as a general response to Ragnarok’s spell declaration.

These are timing restrictions on otherwise implemented cards, not missing scan imports. The next engine project should introduce explicit priority/pass actions, nested serialized continuations, player ownership checks, UI prompts and reconnect/privacy tests together. Merely accepting a card in `canSpell` would leave the rest of the flow incomplete.

The README’s older statement that the full booster catalogue was unavailable has been removed. Its old overcall/Soulguard limitation was not carried forward as a verified finding: it needs a separate rules check before being treated as an implementation requirement.

## Rule references

- [Official Q&A, Q354–Q359](https://en.fc-buddyfight.com/rules/question/search?page=160): Ragnarok’s duration, protected survivors, Soulguard/Lifelink suppression, and Dullahan’s application to later calls.
- [Official card list, Fimbulwinter](https://en.fc-buddyfight.com/cardlist/cardsearch/exec?page=111): drawing when the soul count becomes zero.
- [Official Ragnarok card text](https://en.fc-buddyfight.com/cardlist/cardDetail/?cardno=BT04%2F0032EN): costs and effect order.
