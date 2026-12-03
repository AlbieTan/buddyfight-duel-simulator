---
name: Buddyfight · Dragon Duel
description: A nostalgic Dragon World tabletop duel with original card scans.
colors:
  bg: "#06101e"
  panel: "#0c2037"
  line: "#345c80"
  ink: "#f4f8ff"
  muted: "#adc3db"
  red: "#e72d35"
  teal: "#65baff"
  gold: "#ffd36b"
typography:
  display:
    fontFamily: "Barlow, Segoe UI, sans-serif"
    fontSize: "clamp(3.2rem, 6vw, 6rem)"
    lineHeight: 0.95
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Barlow, Segoe UI, sans-serif"
    fontSize: "2rem"
    lineHeight: 1.1
  body:
    fontFamily: "Segoe UI, sans-serif"
    fontSize: "16px"
    lineHeight: 1.45
rounded:
  button: "5px"
  hand-card: "4px"
  zone: "6px"
  playmat: "0px"
spacing:
  button-padding: "9px 14px"
components:
  button-primary:
    backgroundColor: "#d92532"
    textColor: "#ffffff"
    rounded: "{rounded.button}"
    padding: "{spacing.button-padding}"
---
# Dragon Duel

## Overview

An unofficial Buddyfight duel simulator using the publisher's unchanged logo and card back, original card scans, and an energetic blue/red/white/gold arena. The matchup cover previews independently selected player and computer trial decks before the full arena. The authoritative visual overrides are in dist/arena.css, loaded after style.css and playmat.css.

## Colors

Deep blue supports bright white text, vivid red actions, blue player cues, and gold life totals and selections. The player HUD has a blue edge; the opponent HUD has a red edge. Active phase is red with white text. The previous parchment/bronze treatment is superseded by the blue arena artwork. The frontmatter records current reusable CSS tokens; the legacy teal variable now supplies sky blue.

## Typography

Barlow Condensed is locally bundled and registered as Barlow, with Segoe UI fallback. Matchup and phase headings use condensed italic capitals; rules and controls use system sans. Game statistics and pile counts use tabular numbers.

## Layout

The cover pairs two buddy scans around a gold VS, each with a labeled native deck selector, world, description, and setup preview. Start duel and optional Resume saved duel sit below. The official logo anchors the header. The duel fills the available width: phase display upper left, opponent HUD upper right, player HUD lower left, battle tools lower right. A centered two-part mat retains gauge left, raised center above side hexagons, flag/item and buddy below, and drop/deck right. The whole opponent mat rotates 180 degrees. The selected world’s actual flag occupies the fighter area; an equipped item overlaps it.

Desktop arena height follows the viewport below the 78px header, with a 760px minimum. A hand dock and contextual action bar sit beneath the battle stage; card details and battle log open as dialogs. At 1000px and below the mat has wider relative coverage and more clearance for HUDs. At 600px and below the header is 108px, the battle stage is 610px, the mat has 8px side insets, HUDs compact into opposite corners, and the hand scrolls horizontally. The action bar stacks prompt above wrapped actions. Desktop hand cards are 78px wide; at 600px they are 75px. Tall desktop viewports enlarge the hand.

## Elevation & Depth

Blue radial lighting, fine diagonal lines, and clipped arena borders establish the stage. Original scans remain unchanged with small shadows. Corner HUDs use opaque dark surfaces and restrained shadows; dialogs dim the arena behind them. The dock stays visually connected to the field rather than floating over it.

## Shapes

Raised hexagonal monster zones preserve the reference's physical arrangement. Navy HUDs and buttons have compact corners, while scans remain portrait rectangles. Rested cards rotate within their fixed zones. Gold selection and focus cues contrast with blue translucent legal-placement highlights.

## Components

Primary buttons use red fill and white text; secondary controls use pale blue. Buttons compress on press; card movement uses stable card identities for FLIP transitions, and interrupted dialog motion continues from its current presentation. Reduced motion removes animated movement.

The deck viewer follows the current lobby selections or active fight recipes. Each retail 52-card setup separates its flag and one chosen monster buddy, leaving 50 draw cards without inventing an added buddy copy. Both sides support copy counts, type totals, name search, type filters, details, and return navigation. Starting recipes and remaining totals are visible; draw order stays hidden. The computer pauses while dialogs are open. Contextual actions stay beside the hand; the battle log is available from the arena tools.

## Do's and Don'ts

- Do preserve the official logo and card back unchanged, with source and rights attribution.
- Do preserve the raised center, side hexagons, rotated opposing mat, and physical pile arrangement.
- Do keep original scans prominent and details readable in dialogs.
- Don't count the separate flag and buddy inside the 50-card draw deck.
- Don't reveal draw order or replace original artwork with generated art.

## Multiplayer surfaces

The title offers Play computer and Play with a friend. Online setup is a full page with a fighter name, Create room and Join room. Room setup pairs the two fighters, their buddy artwork, independent deck selectors and ready states. The invite link is a readonly field with Copy link. Once the server starts the duel, each player sees themselves on the lower mat; their friend is on the rotated upper mat. Keep the existing arena geometry and colors. Online status is quiet text; actions wait for server confirmation. Small screens stack entry forms and keep fighter previews side by side. Error text stays near the attempted action.
