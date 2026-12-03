---
name: Buddyfight · Duel Simulator
description: Original Buddyfight cards on a clear, flat tabletop interface.
colors:
  primary: "#df1d2c"
  primary-hover: "#bd1421"
  blue: "#007c9e"
  blue-text: "#00738f"
  bg: "#ffffff"
  panel: "#ffffff"
  mat: "#f3f3f3"
  ink: "#161616"
  muted: "#565b60"
  line: "#d5d5d5"
typography:
  display:
    fontFamily: "Barlow, Segoe UI, sans-serif"
    fontSize: "clamp(36px, 4.2vw, 58px)"
    lineHeight: 0.95
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Barlow, Segoe UI, sans-serif"
    fontSize: "2rem"
    lineHeight: 1.1
  body:
    fontFamily: "Segoe UI, sans-serif"
    fontSize: "16px"
    lineHeight: 1.45
rounded:
  button: "6px"
  hand-card: "4px"
  dialog: "14px"
  playmat: "0px"
spacing:
  button-padding: "9px 14px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.bg}"
    rounded: "{rounded.button}"
    padding: "{spacing.button-padding}"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-outline:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.ink}"
    rounded: "{rounded.button}"
    padding: "{spacing.button-padding}"
---
# Design System: Buddyfight · Duel Simulator

## Overview

**Creative North Star: "The Buddyfight Table"**

Original card scans and the supplied Buddyfight logo carry the game's character. A flat white interface keeps rules, choices, and cards readable, with red for committed actions and a small amount of blue for focus and player cues. The supplied logo and original artwork retain their own colors; interface surfaces have no gradients.

The authoritative theme is dist/brand.css, loaded after style.css, playmat.css, and arena.css. The older sheets provide structure and responsive geometry; the brand sheet owns the current palette and control treatment.

**Key Characteristics:**

- White surfaces and black text.
- Red actions and restrained blue cues.
- Original card artwork as the visual focus.
- Physical Buddyfight zone arrangement.
- Purposeful motion with reduced-motion support.

## Colors

Primary red marks main actions, the current phase, life totals, and the opponent's HUD edge. Blue marks keyboard focus, links, selected hand cards, and the player's HUD edge. White and pale neutral surfaces distinguish controls, the playmat, and the action dock. Muted text stays readable against these surfaces.

**The Artwork Rule.** Keep the supplied logo, official card back, and card scans unchanged; apply the flat palette to the interface around them.

## Typography

Locally bundled Barlow Condensed, registered as Barlow, supplies the condensed display voice. Segoe UI supplies body copy, controls, and rules. Lobby headings use upright condensed capitals; the arena retains italic phase headings. Statistics and pile counts use tabular numerals. Small arena labels remain subordinate to the card artwork and action prompt.

## Layout

The header holds the supplied logo, Duel Simulator title, and outlined controls. It is 92px tall on desktop and wraps into a 116px header at 600px and below. The matchup page pairs independently selected buddy scans around a red VS, with native deck selectors above and actions below. Each side retains its own deck-preview control.

The arena preserves the raised center, side monster hexagons, gauge left, flag/item and buddy behind the monsters, and deck/drop right. The whole opposing mat rotates 180 degrees. Corner HUDs and phase controls sit around the mat; the hand dock and contextual actions sit below it. At small widths the hand scrolls horizontally and the action bar stacks. The 600px and 1000px breakpoints adapt the board and HUD spacing rather than changing the rules' spatial arrangement.

Online setup uses full-page create/join forms and a paired room lobby. Small screens stack entry forms while retaining side-by-side fighter previews. The invite field and readiness controls stay near the deck choices.

## Elevation & Depth

Flat white and pale neutral surfaces establish the default. Fine borders divide controls and zones. Original cards receive a soft offset shadow in the matchup preview; HUD shadows are restrained. Dialogs use a larger offset shadow and a dark, unblurred backdrop. No radial lighting or gradient surfaces belong to the current identity.

## Shapes

Buttons have gently curved compact corners. Dialogs use broader corners around their padded contents; preserve the user's outer-radius relationship when adding nested surfaces. Monster hexagons and the reference mat arrangement remain structural game shapes. Portrait scans keep their rectangular proportions. Rested cards rotate inside their zones.

## Components

Primary buttons are red with white text. Secondary controls are white with black text and a gray outline; hover darkens the outline. Blue focus rings remain distinct from hover. Pressed controls scale to 0.97 immediately, without tweening while held. Disabled controls retain their form with reduced opacity.

Native selects and browser scrolling retain their platform behavior. Do not invent a moving knob, custom dropdown, or elastic scroll layer solely to demonstrate a motion rule.

The deck viewer uses a white dialog, type filters, labeled counts, setup cards, and a search field. A selected type filter is black with white text; the active deck tab uses red. Card details remain readable without changing the scans. Online views preserve hidden information.

Future motion changes consult MOTION.md. Dialogs enter from the active trigger's transform origin at scale 0.95 over 200ms with ease-out; their 160ms exit is 20% shorter. New detail rows stagger by 30ms, capped after eight rows. Stable card UIDs support curved shared-card movement with ease-in-out. Dialog content crossfades during changes; success feedback uses a brief pulse. Reduced motion removes animation and transition interpolation.

## Do's and Don'ts

- Do keep original scans prominent and unchanged.
- Do preserve the reference playmat geometry and opposing orientation.
- Do keep blue restrained and use red to clarify committed actions.
- Do preserve visible keyboard focus and reduced-motion behavior.
- Do consult MOTION.md before future motion changes.
- Don't add gradients to interface surfaces.
- Don't restore the superseded navy-and-gold theme.
- Don't add decorative motion controls where no interaction needs them.
- Don't reveal draw order or an opponent's hidden cards.

## Full-screen duel

`dist/duel.css` owns the duel composition after brand.css. During play, the regular header is reduced to the unchanged logo at the top left; its title and navigation are hidden. The arena fills 100dvh without page scrolling. Top and bottom status rails frame the two mats, with phase controls above and a dedicated hand/action dock below. Preserve opposing mat rotation and all Buddyfight zone positions. The cover uses automatic inline margins to center the complete selection layout at wide viewports.

Clicking a hand card immediately opens its details, correct world, and legal action buttons. Actions close the viewer and continue charge/call/equip/cast on the board. Clicking an occupied field card opens its details too; placement and attack target clicks retain their gameplay meaning. The old bottom Card details button is removed.
