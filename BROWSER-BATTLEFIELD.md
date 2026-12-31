# Browser presentation

The active game uses the original browser playmat, white/red/black/blue palette, right-side player panels, vertical phases and overlapping hand. `dist/polish.css` adds restrained targeting, focus, spacing and card-motion refinements.

The first presentation slice lives in `dist/duel-presentation.js`: confirmed call/equip notices, selected attack paths, public life deltas and movement to Drop. It compares public DOM snapshots and never issues game commands. Effects are bounded, non-blocking, cleared on resets/navigation, and shortened or made static for reduced motion. A replacement is described as leaving the field, not falsely labeled as destruction. The rule model has separate tests for rejected attacks, stable card identity, public response targets and life deltas.

Run `npm run build`, then `npm start`, and open http://127.0.0.1:4173/.

The Three.js experiment is parked in `experiments/three/`; Unreal remains paused in `experiments/unreal/`. Neither prototype loads or builds with the website. The saved Three.js view preference is ignored, so everyone gets the original browser table. Original card artwork is unchanged.

Gameplay, decks, saved duels, CPU logic and multiplayer commands continue through the existing controller and rules. This presentation pass adds no database migration or multiplayer protocol change. Publishing and live two-browser verification remain separate steps.

## Card controls and readability

Left-click selects hand cards and attackers; it no longer opens the side inspector. Right-click any exposed face-up card, or focus it and press I, for the large centered details dialog. The selected-card Details button supports touch. X or Escape closes details; Escape on the battlefield clears targeting without issuing a command. Field previews use live calculated values: Size and Power on the active fighter's cards, Defense on the other fighter's monsters. Hand cards have no stat overlays. Items show Power only on their owner's turn. The details popup retains the full printed statistics. Existing verified detail scans now also render on hand/field cards.

`tools/upgrade-trial-art.mjs` compares exact-printing wiki originals before replacing an image. The current audit found larger originals but the image CDN returned an access challenge; no unavailable replacement was installed. See `tools/research/card-resolution-upgrades.json`. Original image pixels remain unchanged.

## Enhanced display scans

The user approved conventional enlargement and sharpening. `tools/prepare-card-clarity.mjs` resolves the best existing local scan, then `tools/enhance-card-scans.py` makes separate display copies: Lanczos resize (up to 4x, targeting an 800-pixel long edge), mild unsharp masking, and WebP quality 95. Original assets remain untouched. The browser loads `card-clarity.js` for both gameplay and card popups; missing or vector-only sources retain their existing fallback. No AI-generated reconstruction is used. Repeated printings with identical image content share a derived asset. The processing report is `tools/research/card-clarity-report.json`.

Current enhancement coverage: 1,858 card entries, sharing 1,793 derived scans. All entries have a local enhanced display image, including the 16 legacy practice aliases mapped by matching English card name/type. Transparency and existing Impact orientation are preserved.

Face-down Shikigami deliberately retains the unchanged official card back; its derived back image is not used.

## Duel presentation audit

`duel-refinement.js` adds read-only action availability hints, declared attack source/target markers and compact response controls with inspectable Counter thumbnails. The hand tucks away while a response panel is visible. See `GAMEPLAY-AUDIT.md` for findings and verification.
