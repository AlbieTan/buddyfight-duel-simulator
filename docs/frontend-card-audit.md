# Card-game frontend audit: decision hierarchy

The existing Buddyfight rules, deck data, networking and private-state projections are retained. This pass applies the card-game skill to visible zones, costs, targeting and effect timing; it does not redesign balance, shuffling or resolution.

| Finding | Change |
| --- | --- |
| Empty zone labels dominated the artwork | Quieter mount labels and larger occupied field cards, with a smaller raised-center treatment to preserve seam clearance |
| Controls shared the same visual weight | Dark command dock, red commit buttons, white phase progression, quiet cancellation and help |
| Calling did not focus attention on destinations | Public presentation state highlights placement areas and reduces emphasis on the opposing field |
| Opposing target labels covered Defense | Decision captions are inside the stat badge; values remain visible; redundant battle captions are suppressed |
| Counter prompts stretched across the field | A centered response panel with a stronger heading and larger reaction thumbnails |
| Card details lacked information hierarchy | Dark artwork mount, larger heading, full-width printed stats and a dedicated rules column |
| Phone combat controls could clip on the right | Separate wrapping rows for card actions and phase progression |
| Short landscape crowded the HUD and gauge | Compact counters, smaller decorative gauge stack and tighter command controls |

## Verification
- `npm run build`: passed.
- `npm test`: 553 passed, zero failed. This includes seven local parked-prototype tests.
- New regression tests verify that decision rendering preserves the engine state and that target captions retain the Defense value.
- Browser: multi-target attack selection, declaration, Counter panel, explicit card inspection, ordinary hand selection, placement and cancellation.
- Browser sizes: default 1280 x 720, 390 x 844 portrait and 844 x 390 landscape. No action or utility buttons outside the checked viewport; compact landscape had 16 px between HUD and utility panel.
- No browser console warnings or errors observed in those journeys.

Saved on the local design branch. No deployment or multiplayer server update is part of this change. A two-client live multiplayer smoke test remains outstanding from the earlier release candidate.
