# Release history

Meaningful updates to Buddyfight Duel Simulator: what changed for players, why I made the change and how I checked it. Smaller implementation details remain in the Git history. Card-set coverage is tracked separately in [RELEASES.md](RELEASES.md) and [HUNDRED.md](HUNDRED.md).

## Unreleased

No updates recorded here yet.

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
