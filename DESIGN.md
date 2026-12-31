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

The active game uses the original browser presentation. `dist/polish.css` adds restrained target/focus cues, readable stat labels and consistent spacing. Three.js and Unreal are parked under `experiments/` and do not load or build with the playable website.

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

`dist/duel.css` owns the table composition. The logo stands alone at the upper left; native multiply compositing removes its white box against the arena while retaining the exact supplied raster. The arena fills 100dvh. A vertical Charge/Main/Attack/Final rail sits on the left, two mats fill the central area, and compact player status panels sit on the right. The original Buddyfight zone positions and opposing rotation are unchanged. Exit fight sits at the right below the own battlefield, with Decks below. Status panels straddle the playmat centre seam; each has one card back and a text hand count. The latest three public battle actions appear in a small left-side panel, fully wrapped without ellipses and scrollable when needed. The mat has neutral outlines without colored accent strokes. Offline exit keeps the save; online exit concedes before leaving.

The hand floats over the arena with a shallow fan, perspective tilt, and soft shadows. The hand lane is 30% shorter and resting cards are 10% smaller; hover/selection restores their former size and lifts them over the battlefield; press scales to .97 with no held tween. Native horizontal scrolling handles long hands. Reduced motion removes interpolated movement. Battlefield actions remain in the bottom action strip.

During a duel, clicking a card selects it or its attacker and opens a non-modal inspector in the right rail (the top status area on mobile). It leaves every action target available, never steals focus or pauses play, and dismisses on the next action or game update. Deck/library browsing retains the modal viewer. Both show: image, name, type/size, and description. An optional X is the only inspector control; no play buttons, source links, or extra stat rows. Closing it retains the selected hand card and its battlefield actions. Larger unchanged TCGplayer scans are selected for 123 exact trial printings in the viewer; other images retain the original publisher scan. Display size is restrained to avoid excessive enlargement of limited-resolution source images.

## Deck workbench

The Decks header entry and Build a deck cover action open a browser-only saved library. Saved decks use small original buddy scans with name, world, card total and Edit/Duplicate/Use deck controls. The editor keeps name/flag/buddy above two working columns: searchable/filterable original-card catalogue on the left and live recipe/checks on the right. Counts update in place with visible keyboard focus. On narrow screens the recipe moves before the pool with native scrolling. White surfaces, fine neutral rules, black type, red save/use actions and blue readiness feedback extend the existing identity. Invalid recipes remain savable drafts but are excluded from duel selection.

BT01 extends the existing workbench rather than adding a second catalogue. The Card set selector includes Dragon Chief; print-equivalent cards keep shared quantities while that filter displays the original BT01 scan. Booster acts use the existing Field abilities control and response strip; optional choices stay in the battlefield response panel. Card inspection remains non-blocking.

Original-season sets are registered through BuddySeason.sets. The workbench adds each released pack to its existing Card set selector and uses that pack’s original scan for equivalent printings. CP01 actions use the existing Field abilities menu and response strip; no separate booster navigation or new palette is introduced.

Expansion filters reuse the existing catalogue controls. Large offscreen catalogue scans load lazily; the arena and card inspection retain immediate artwork loading. Multi-step game choices appear in the existing battlefield response area. Face-down Shikigami use the official card back and public fixed combat stats.

## Duel action hierarchy

`controls.css` and `duel-controls.js` distinguish red committed card actions, blue outlined abilities/counters and destinations, black phase progression, and quiet underlined cancellation. Card actions and phase progression are separate labelled groups; a selected hand card has a compact name/type preview. Text and source-card cues accompany color. Existing arena type sizes remain compact (10–15px details/controls, 19–22px response headings); pale blue #e8f3f6 and pale red #fcebed are contextual tints of the existing palette, with #343434 as the neutral hover shade. Zone cues retain a small 3px radius; the response panel uses 8px around its padded contents.

Ability choices are grouped by the physical source card, with original thumbnail, full name and area. Rows settle 30ms apart. Consecutive effect prompts retain distinct serialized IDs; the previous prompt exits in 160ms and the next enters from scale .95 in 200ms, overlapping slightly. A short click guard prevents a double click from selecting an option for the next monster. Reduced motion removes animation while retaining that guard. Move shows source area and batch progress, highlights its source and legal destinations, and supports direct mat selection. During mandatory Move/choice/Soulguard decisions the hand temporarily yields space to the response; counter windows retain hand access. Inspection stays non-modal.

## Guided practice

The Practice scenarios title-screen action opens a focused selection page with a native scenario selector, unchanged original card scan, steps, expected outcome and one red Start scenario action. On mobile, the scan becomes a small side reference while instructions stay readable. The page extends existing white surfaces, Barlow headings and neutral rules; #a9a9a9 is the existing input-outline neutral, with 11–14px compact practice text and a 25px compact heading.

The duel keeps its existing mat and actions. A small white Practice controls strip adds the scenario goal, Steps, Undo, Restart and Scenarios, plus a red explicit opponent/test-attack action only when usable. An empty hand lane yields its space to the exercise. State-based completion replaces the goal with Scenario complete. No additional motion is introduced; existing response transitions and reduced-motion behavior apply. Practice never changes the browser’s saved duel or online room state.

The title screen now contains only play/resume actions; Decks in the header owns deck building. Tester scenarios stay unlisted at #practice. Multi-target attack selection outlines every affected monster in red and numbers its targets, with an explicit Attack all button. Pending responses list the collective targets. Occupied call zones say Replace monster. These cues preserve mat geometry and existing card-inspection behavior.

All Impact scans use the publisher’s readable landscape layout, rather than mixing that layout with sideways TCGplayer scans. Display art overrides replace SECRET previews with real same-card scans without modifying the files or game definitions. The official card back represents face-down Shikigami. Sound is opt-in, with one master toggle also available in the arena. Five recorded English calls replace the browser announcer, while other events retain generated feedback. Muting, leaving the duel or hiding the tab stops pending and active voice audio. Voices do not overlap or form a delayed queue.

## Audio settings

The existing Sound toggle retains its one-click mute behavior. A small outlined sliders button beside it opens the shared dialog for Music, Voices and Effects levels and the supplied looping soundtrack. The same pair fits beside Decks in the arena utility row. White surfaces, existing neutral borders, Barlow headings, Segoe UI labels and red native range accents inherit the current identity. There are no gradients, album-art placeholders, external players or new navigation bars.

Settings reuse the dialog’s trigger-origin entrance and shorter exit. Native sliders apply values immediately while held. One Play/Pause control manages the supplied English openings compilation; file import, library selection and removal controls are absent. Playback and retryable load/autoplay errors appear inline with wrapping text. The soundtrack loops behind the lobby and duel, pauses on mute or hidden tabs, and lowers during recorded calls. Sound starts off on each page load. The recording is prepared locally; public distribution is not part of this change.

## First-time player guide

A neutral, dismissible lobby invitation offers Show me how without blocking deck selection. How to play opens a seven-chapter guide in the existing dialog, with original buddy artwork, brief ordered instructions, a progress label, chapter buttons, Back/Next and a final Back to the game action. The duel action strip includes Guide, opening at the current phase or pending response. The selected chapter is black with white text and aria-current; forward actions remain red. Heading focus announces chapter changes. The guide reuses existing dialog motion and reduced-motion behavior. Mobile reduces the artwork to a small reference alongside wrapping text. No new navbar, gradients, generated art or gameplay commands are introduced.

## Builder browsing and portable decks

The catalogue keeps native search and selects, adds Ability / effect and Sort cards, and groups them into a compact three-column filter grid (two columns on narrow screens). Playable with this flag and Clear filters sit beneath the filters. Recipes are alphabetized within type groups. A native Deck breakdown disclosure in the recipe rail shows labelled counts and small flat blue proportion bars for monster sizes and printed base gauge costs; it remains open across quantity edits. Mobile keeps the recipe before the catalogue. Export sits with saved-deck or editor actions; Import deck lives on Your decks, with inline file errors and a reading state. Imported recipes open as new drafts for review and explicit saving. Existing colors, focus treatment, artwork, motion and legal-deck checks remain in effect.
