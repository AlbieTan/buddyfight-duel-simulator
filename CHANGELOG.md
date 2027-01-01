# Release history

Meaningful updates to Buddyfight Duel Simulator: what changed for players, why I made the change and how I checked it. Smaller implementation details remain in the Git history. Card-set coverage is tracked separately in [RELEASES.md](RELEASES.md) and [HUNDRED.md](HUNDRED.md).

## Unreleased

No updates recorded here yet.

## 2027-01-01 — Battlefield frontend and inspection-test reliability

### Clearer battlefield decisions

- **Changed:** Centered the opposing playmat, enlarged field cards, placed gauge cards horizontally, separated fighter names from buddy artwork, and refined the command dock, Counter panels and card inspector. Placement and attack targets now stand out without obscuring combat values; compact layouts keep controls reachable.
- **Why:** Player feedback identified a cramped battlefield, competing controls, overlapping artwork and text, and unclear targeting.
- **Checked:** Local browser scenarios covered multi-target attacks, Counter choices, card inspection, placement and cancellation, results and saved-duel recovery. Portrait and landscape checks covered 1280 × 720, 390 × 844 and 844 × 390. The frontend regression run passed 553 tests. After publication, a production practice check confirmed select attacker → right-click inspection → close details → declare attack, with selection preserved. A fresh two-client online smoke test has not been performed for this presentation release.
- **Evidence:** [Published commit f1de5f0](https://github.com/AlbieTan/buddyfight-duel-simulator/commit/f1de5f0) and [frontend audit commit 149b69b](https://github.com/AlbieTan/buddyfight-duel-simulator/commit/149b69b).

### Card-inspection regression investigation

- **Changed (test only):** Replaced a random-hand assumption with a seeded fixture and a known legal attacker moved from its deck. The test now explicitly opens and closes card details, verifies that selection and game state are preserved, then declares the next attack. No gameplay or inspection implementation was changed for this investigation.
- **Why:** Seed `92` reproduced the former setup failure in a fresh controller: the six-card opening hand contained only spells, leaving the field empty before the selection assertion. This is evidence of an unreliable fixture, not an inspection regression. The original failing run did not record its seed; the historical 538/539 result below remains unchanged.
- **Checked:** `npm run build` passed. Before the test change, the current full suite passed 553/553, the inspection test passed alone, and all 52 controller tests passed. A 100-seed probe reproduced the old failure at seed `92`. After the change, the full suite passed 553/553, the isolated test passed, and two controller-file runs each passed 52/52. Generated deck, shared-rule and multiplayer-bundle hashes were unchanged by the build. The release-history guideline was added to AGENTS.md; README and card-set coverage were retained unchanged.

## 2027-01-01 — Development baseline

This records the starting point for this changelog, based on [the existing game at commit 0014e16](https://github.com/AlbieTan/buddyfight-duel-simulator/commit/0014e16). It does not date when each feature first shipped or announce a new numbered game version.

- **Available to players:** CPU duels, invite-only multiplayer, a deck builder, original-season and Hundred cards, offline saves and multiplayer rejoining.
- **Development focus:** expand card coverage, improve gameplay and polish the experience while checking supported interactions.
- **Checks:** `npm run build` passed. The full regression run passed 538 of 539 tests, with one card-inspection interaction failure. A follow-up run of the controller test file against the unchanged game files passed all 52 tests. The initial failure still needs follow-up; it is not recorded as fixed.

<details>
<summary>How to record the next update</summary>

Add short notes under **Unreleased** as meaningful changes become ready. Once an update is available to players, move the notes into a dated entry above the baseline. Group related changes together; there is no need to document every small fix.

Copy this format:

```markdown
## YYYY-MM-DD — Short update title

- **Changed:** What a player can now do, or what works better.
- **Why:** The observation, feedback or issue that prompted it.
- **Checked:** The specific gameplay scenario, tests or player session used to check it.
- **Evidence:** Optional link to a screenshot, short clip, issue or commit.
```

Use actual observations and checks. If an improvement has not been tested with players, say how it was checked instead. Planned features belong in the README's ongoing-development section until they are implemented.

</details>
