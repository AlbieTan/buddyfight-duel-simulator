# Browser battlefield release candidate

Branch: `design/raised-duel-table`. Original UI backup: `backup/centered-browser-ui` at `86401b0`.

## Scope
Raised DOM/CSS tabletop, larger field cards, layered hand, fighter portraits, phase track, action and Counter hierarchy. Original zone geometry, card scans, rule engine and multiplayer protocol are retained. No Unreal or Three.js runtime is introduced.

## Release fixes
- The real command-bar height reserves table/rail clearance when controls wrap.
- Measurement observers disconnect on render and lobby return; detached callbacks cannot overwrite current measurements.
- Empty hand space passes clicks through; actual cards remain interactive.
- Compact landscape fighter panels stay on screen, with utility controls below them.
- Narrow screens expose the complete battle log through a readable dialog.
- Fighter-target feedback no longer squeezes the status contents sideways.
- The first-time guide and Play controls fit in a standard laptop lobby.
- Response controls, card selection and end-of-fight results use consistent contrast.
- Motion honors the existing reduced-motion media rules; touch avoids sticky hover lifts.

## Verification
`npm run build`: passed.
`npm test`: 551 passed, zero failed (including seven local parked-prototype tests).
New regressions cover dynamic command height, fallback measurement, observer cleanup and read-only/escaped battle-log inspection.

Browser checks on isolated loopback origin `http://127.0.0.1:4176/`:
- 1280 x 720: lobby, normal opening hand, charge, call, attack selection, damage and end-turn handoff.
- Defensive Green Dragon Shield: life increased and the incoming link attack was nullified.
- Right-click card inspection, multi-target attack and sequential Move choices.
- Practice defeat result and Change decks return path.
- 390 x 844 portrait and 844 x 390 landscape: no horizontal overflow, readable utilities, expanded battle log and hand/rail interaction.
- No browser console warnings or errors observed in the checked journeys.

## Release boundary
This is a local release candidate. No new live deployment or Supabase migration was performed. A fresh two-client multiplayer browser smoke test remains to be done before calling the online release fully validated. Multiplayer command/projection tests passed; this presentation pass does not change server rules.
