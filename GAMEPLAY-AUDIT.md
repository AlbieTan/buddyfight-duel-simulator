# Browser duel audit

Scope: the existing DOM browser table, its controls, targeting, reactions and responsive layout. The original mat geometry, contextual field statistics, artwork, gameplay rules and multiplayer protocol are preserved. Unreal and Three.js remain parked.

## Findings addressed

| Finding | Result |
| --- | --- |
| Response prompts pushed the hand over the defending monster and its statistics. | The hand fan tucks away while response controls are shown, returning after resolution. Reaction buttons include inspectable card thumbnails. |
| Incoming attacks primarily described targets in text. | Declared attackers and defending monsters receive labelled outlines. Link attacks mark each source; multi-target attacks mark each target. Fighter attacks also mark the status panel. Labels sit inside the stat boxes to avoid covering numbers. |
| Unpayable offline monster calls appeared actionable. | Read-only engine queries disable call buttons when costs or conditions cannot be met, with a contextual hint. Online validation remains with the server. |
| Some selected cards offered no explanation for having no action. | Main/final phase hints explain when the selected card has no playable action in that window. |
| Touch users lost the selected-card Details control at narrow widths. | The selected-card summary remains available and wraps with the action strip. |
| A column-layout rule interpreted the prompt's flex basis as height on short screens. | The action strip explicitly uses rows and wraps, with no hand-dock height clamp pushing controls below the viewport. |
| Holding a phase activation key could repeat progression. | Repeated keydown events on phase progression buttons are suppressed. Normal clicks and presses remain available. |

## Verification

- Build completed and full automated suite passed: 546 tests.
- Targeted attack-label checks rerun after moving cues into the stat boxes: 4 passed.
- Actual browser inputs: resume a saved duel; resolve a monster attack; inspect a Counter from its thumbnail; dismiss details; cast Green Dragon Shield. Hand count changed from 5 to 4, life from 10 to 11, and the link attack was nullified. The hand returned and attack markers cleared.
- Layout checked at desktop, 1024×600, 390×844 and 844×390. The temporary viewport override was reset.
- No browser console warnings or errors observed.

No live two-person multiplayer match or physical phone performance test was conducted in this pass. Existing server/adapter regression tests were included in the full suite.
