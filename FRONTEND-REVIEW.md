# Centered Buddyfight table

## Design direction

Retain the recognizable mirrored Buddyfight playmat and original card art. The cards and zone geometry carry the visual character. Controls use flat surfaces, restrained borders and one clear hierarchy, rather than adding another arena skin.

Core tokens: card white `#ffffff`, table gray `#f3f3f3`, ink `#161616`, logo red `#df1d2c`, response blue `#007c9e`, divider gray `#d5d5d5`. Existing Barlow handles game headings and zone names; Segoe UI handles controls and rules copy. Spacing uses 4, 8, 12 and 16 pixels. Small controls use 6px corners; information panels use 8px corners. Text labels use sentence case.

```text
 phase rail        opponent mat          opponent status
                   center x = 50%
                 -------- seam --------
 recent actions     player mat           player status
                   center x = 50%        Exit fight / Decks
                     hand
                 action / response strip
```

Review against the brief: keep the white/red/black/blue palette, vertical phases, rotated opponent mat, raised hand and contextual field statistics. Center the table instead of compensating for the opponent with another translation. Preserve the reference's Buddyfight-specific zone arrangement; avoid gradients, generic decorative cards and extra UI labels.

## Root cause

The two mat containers had equal bounds, but the center monster was at 51.8% of its own mat and the flag was at 51.5%. Rotating the opponent moved those positions to 48.2% and 48.5%. At 1280px wide, the corresponding monster lanes differed by about 35px. Unequal outer gutters also placed the whole mat left of the viewport center.

The SVG and interactive hit areas now share a 50% center. Left/right monster areas are symmetric around it. Both outer gutters, the hand and response panels use shared layout variables. Moving the side monsters forward gives their stat boxes clearance above the buddy area.

## Consistency changes

- Replaced the accumulated duel layout overrides with one organized stylesheet and breakpoint-specific variables.
- Removed the obsolete side inspector's layout rules and the conflicting practice-mode control offset.
- Aligned status panels around the playmat seam, with common rail widths.
- Kept log entries fully wrapped and scrollable; widened the desktop log rail.
- Removed duplicate response labels, all-caps field stat labels, and the arrow on the internal Card details button.
- Removed duplicate padding around the card popup and normalized its close control.
- Omitted the non-applicable Defense statistic from weapon details.
- Changed the battlefield Decks button to open the deck viewer without leaving the duel.
- Organized flag/item cards into two columns, or three for dual weapons, with compact item-stat boxes.

## Verification

Desktop baseline: viewport, mat, center monster lanes and flag area align at x=640px in a 1280px viewport (rounding within 0.02px). The right monster's stat box clears the buddy area by about 22px.

Final browser measurements (less than 0.02px rounding between paired centers):

| Viewport | Shared horizontal center | Status-to-tools clearance | Action strip bottom |
| --- | --- | --- | --- |
| 1280×720 | 640px | 79px | 720px |
| 1024×600 | 512px | 8px | 600px |
| 390×844 | 195px | 8px | 844px |
| 844×390 | 422px | 5px | 390px |

Both mats have equal widths at each size, with no document horizontal overflow. A 1920×1080 check also aligned both sides at x=960px. Temporary viewport overrides were reset after testing.

Ordinary-input journeys: completed the two separate Move prompts; equipped both Hundred weapons; opened card details with right-click; closed the popup; opened Decks and returned to the same populated board. The new deck-view regression verifies the duel state is preserved. Build completed, the full 547-test suite passed, and no browser console errors or warnings were observed.

No gameplay rules, hidden-state projections, multiplayer commands or original raster card scans were changed. Unreal and Three.js remain parked. This review is local until a release is requested.
