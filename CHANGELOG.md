# Release history

Meaningful updates to Buddyfight Duel Simulator: what changed for players, why I made the change and how I checked it. Smaller implementation details remain in the Git history. Card-set coverage is tracked separately in [RELEASES.md](RELEASES.md) and [HUNDRED.md](HUNDRED.md).

## Unreleased

No pending software updates recorded here.

## 2027-01-02 — Deck-builder usability

- **Changed:** Added exact attribute, monster-size and printed gauge-cost filters, grouped under an expandable section with an active-filter count. Copy-limit and incompatible-world explanations appear beside catalogue cards; incomplete decks show the checks needed before fighting. Ready decks are explicitly labelled for computer and multiplayer use.
- **Editing and saved decks:** Recipe quantities can be entered directly (zero removes a card), with atomic validation and undo/redo for quantities, names, flags and buddy selection. Save feedback distinguishes the current draft from the saved deck, including after resuming an edited draft. Saved decks can be searched by name/world and filtered by readiness; draft issues expand inline. Deletion has an inline confirmation and a clearly limited session undo that preserves the original recipe.
- **Why:** Disabled add controls gave little explanation, edits had no reversal, and the saved-deck list lacked search/readiness filtering. Browser review also showed that displaying every filter at once pushed the catalogue down; advanced filters now collapse without discarding their values. A resumed draft was compared against itself instead of its saved counterpart; this is now checked against the actual saved recipe.
- **Checked:** Focused tests cover combined filters (including size/cost zero and exact attributes), printing/name limits, off-world Omni Lord and My Buddy limits, rejected atomic quantity changes, undo/redo, flag/buddy restoration, saved-baseline state, draft exclusion from fights, searching/filtering and delete/restore with failed writes or identity conflicts. Local Chromium UI checks exercised saving, quantity changes, Undo/Redo, combined filters, draft readiness, deletion cancellation and restoration. Desktop and 390×844 mobile layouts were inspected; the mobile editor had no horizontal overflow. Original artwork, gameplay rules and multiplayer commands are unchanged. `npm run build` passed and `npm test` passed 577/577 with no skips. A keyboard regression also checks that quantity commits retain the native input instead of dropping focus. A repaired saved deck started a computer fight through the UI; existing multiplayer custom-recipe tests passed. The build produced no generated-rule or card-data content changes. Evidence: local report and screenshots in `artifacts/builder-usability/` (not published).
- **Published:** [0040f95](https://github.com/AlbieTan/buddyfight-duel-simulator/commit/0040f957ecc8fbd64c51c8fadd8cd49258d791b5) was pushed to main on 2027-01-02. The existing Vercel pipeline [deployed successfully](https://vercel.com/albie5/buddyfight-duel-simulator/G5pd1kj14SdEMCKxvNySTXZwNyh8). All four changed builder assets served by the public domain matched the commit. A live smoke test opened Your decks, created a starter copy and confirmed readiness and undo/save controls with no browser runtime errors. No Supabase changes were required.

## 2027-01-02 — Multiplayer connection feedback and safe recovery

- **Changed:** Online duels distinguish Connected, Offline, Reconnecting, Sending and Confirming states. Interrupted actions pause gameplay controls while inspection stays available; the command prompt explains recovery and offers Retry connection. A saved guest seat has a direct Rejoin duel button on the home page. Successful polling, returning online and refocusing the browser refresh the authoritative match without rebuilding unchanged healthy positions.
- **Why:** A failed poll could leave the interface stuck on Reconnecting after a successful refresh. A lost command response left its acceptance uncertain, and an in-flight response could leave Offline feedback stale after the browser returned online. Recovery instructions were also hidden by the existing response-panel layout on compact windows.
- **Reliability:** Calls, attacks and impacts retain their original command ID and version until confirmed, including across a same-tab refresh. Recovery uses the existing server deduplication; stale unaccepted moves are not replayed against a new position. Duplicate clicks are blocked while confirmation is pending, requests have a bounded timeout, and late responses cannot revive a room after leaving. Server gameplay rules and private-card projections are unchanged.
- **Checked:** `npm run build` and `npm test` passed (567/567, no skips). New tests cover lost replies, same-ID recovery, reload/rejoin, stale versions, concurrent retry clicks, offline/online races, timeouts, unchanged polling, selection preservation and server-side exactly-once call/attack/impact acceptance. Two isolated Chromium identities used the local frontend against the existing live Supabase server: interrupted call, attack and impact submissions recovered; opponent call/attack/impact responses survived offline/online transitions; the interrupted attack survived refresh/rejoin; a paid Dragonic Punisher response survived defender refresh/rejoin and resolved to matching victory/defeat. A rematch started normally. Recovery feedback and separate rail/tool bounds were checked at 1254×564, 1024×600 and 844×390; runtime-error lists were empty.
- **Published checks:** [GitHub CI](https://github.com/AlbieTan/buddyfight-duel-simulator/actions/runs/53183060203) passed for [5781629](https://github.com/AlbieTan/buddyfight-duel-simulator/commit/5781629ab61cb6e5eef487423079c5f1ce357990). Vercel marked its [production deployment](https://vercel.com/albie5/buddyfight-duel-simulator/2GLd7ffhMF9vvK5n2RxcdeEUkuKG) Ready and Current. The public app, multiplayer bundle and recovery CSS matched the committed release. A live private-room smoke test confirmed Offline feedback, disabled lobby actions, automatic reconnection and home-page Rejoin duel restoring the same guest seat after refresh; no browser runtime errors were reported. The full build/regression checks above were rerun before publication.
- **Evidence and limits:** Local screenshots and a reproduction report are in `artifacts/recovery/` (not published). Browser submission failures were simulated before server acceptance; deterministic client/server tests separately cover an accepted move whose reply is lost. This does not establish separate-device/network coverage or every card interaction. Published to production on 2027-01-02; no Supabase deployment was needed because server rules are unchanged. `dist/multiplayer.js` is the intentional generated bundle change; generated card data and shared rules have no content changes.

## 2027-01-02 — Compact duel layout and multiplayer verification

### Ride, Omni Lord and impact verification; compact-window dock fix

- **Changed:** On short desktop windows, the control dock uses a compact grid and the fighter-status rail reserves its measured height. Long names can scroll within the rail rather than placing deck/hand information behind the dock.
- **Why:** Two production attempts to open the own-status deck button were blocked by the overlapping control dock at 1254×564. An online check with long names showed that compacting buttons alone still left an overlap, so the reservation uses the actual dock height, including Concede.
- **Checked live:** A legal custom Hero World deck tested Card Burn Ride from hand (two gauge, opponent Counter, equip as item, 4,000-power / one-critical attack and rest); an off-world Variable Cord call (one chosen hand card into soul, two gauge, opponent Counter) and Penetrate destroying a center monster and dealing three damage; and Winning Formula rejected without costs at four opposing life, then legally cast in Final with its Superhero/no-opposing-monster conditions met. The paid impact survived opponent refresh/rejoin and resolved to matching lethal results. No gameplay or Supabase rule fix was needed for these paths.
- **Checked locally:** The layout fix was exercised in computer and online duels. With long online fighter names and Concede present, deck-button clicks and non-overlapping rail/dock bounds passed at 1254×564, 1280×720, 1024×600 and 844×390. Browser runtime-error lists were empty. This does not establish every Ride card, Omni Lord, impact or Counter combination, or separate-device/network coverage.
- **Build and regression:** `npm run build` passed; `npm test` passed 553/553 with no skipped tests. The build introduced no generated-file content differences. Existing parked prototype files were retained unchanged.
- **Published checks:** GitHub CI passed for the layout commit. Vercel marked its production deployment Ready. After publication, the public site served the compact grid and measured tool height; the own-status deck button opened at 1254×564 and 844×390, with no rail/dock overlap or browser runtime errors.
- **Evidence:** [Layout commit b9bc038](https://github.com/AlbieTan/buddyfight-duel-simulator/commit/b9bc038515c7df2eefd5231efc1e38010768e350), [production deployment](https://vercel.com/albie5/buddyfight-duel-simulator/CvHzkLUNqzmBNWpJDLK2ck3v38Xk), and local report/screenshots in `artifacts/ride-omni-impact/` (not published).

### Hundred multiplayer verification (no gameplay change)

- **Investigated:** Played two production matchups with isolated browser identities: Crimson Fist versus Radiant Force, then Dragonic Star versus Malicious Demons. No confirmed application defect was found in the exercised interactions, so no gameplay or Supabase fix was made.
- **Why:** Extend the original-deck online checks to Hundred's starter presets and their additional mechanics.
- **Checked:** All four presets started with their correct flags and buddies. Checks covered invalid and legal Greatest General call costs, individual soul-material selection, buddy gift, call-over replacement, Maintenance Kid's automatic-ability Counter window, Vier Transform, Launch! Buddy Police, Maxstorm combat, both combat Counter opportunities, Soulguard with refresh/rejoin and a chosen soul discard, mixed-world Hundred Demons calls and equipment, Cavalier Crossnize into Astrojet, and Ryubokushihai destroying that monster and its soul before Basin's interrupted call resumed. Both clients agreed on resource changes and results. These two desktop matchups do not establish exhaustive card, Ride, Omni Lord, impact, mobile or separate-network coverage.
- **Local checks:** `npm run build` passed; `npm test` passed 553/553 with no skipped tests. The build introduced no generated-file content differences.
- **Evidence:** Local report and screenshots in `artifacts/hundred-multiplayer/` (not published). Verification only; no gameplay changes were made for this check.

### Live two-player verification (no gameplay change)

- **Investigated:** Exercised the production game with two isolated browser identities after the battlefield release. No confirmed application defect was found in the tested flows; no gameplay, multiplayer-server, visual or asset fix was made.
- **Why:** Verify the redesigned battlefield against real online room, priority and recovery interactions before further feature work.
- **Checked:** TD01 versus TD03 covered invite/join, concurrent Ready recovery, start-phase exchanges, charge/draw, call-response Dragon Breath, inspection preserving attacker selection, Green Dragon Shield, first-turn attack limits, refresh/rejoin (including a pending attack), temporary offline command failure and retry, concession, results, rematch resource reset and two distinct local-history records. The attacker-side Counter window was observed, but its boost was not cast. This desktop Chromium check does not establish mobile, separate-network or exhaustive card-effect coverage.
- **Local checks:** `npm run build` passed; `npm test` passed 553/553 with no skipped tests. The build introduced no generated-file content differences.
- **Evidence:** Local report and screenshots in `artifacts/multiplayer-live-2027-01-01/` (not published). Verification only; no gameplay changes were made for this check.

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
