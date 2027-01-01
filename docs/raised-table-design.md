# Raised browser battlefield
Backup: backup/centered-browser-ui at 86401b0.

Palette: paper #FFFFFF, black #000000, logo red #DF1D2C, logo blue #007C9E, mat #F3F3F3, edge #CACACA. No gradients.
Type: Barlow for phase and combat numbers; Segoe UI for rules and controls.
Layout: paired raised white mats on a black table, centered on one axis; portraits and life across the seam; phase track and wrapped log left; floating hand above a single command surface.

    logo      / opponent mat /    opponent portrait + life
    turn     /==============/     seam
    phases  / player mat   /      player portrait + life
    log         fanned hand       exit / decks
                prompt | selected card | action

Review against brief: replacing the dominant flat dashboard with a physical table spends boldness on the cards. Preserve official scans, Buddyfight zones, attack controls and multiplayer. Perspective applies to the actual paired board and its hit targets together. Narrow screens and reduced motion use a flat legible board. No idle particles or decorative meters.
Verify populated field, attack and Counter, right-click inspection, multi-item setup, narrow and short viewports and no overflow.


## Decision hierarchy pass
Reference frame remains the existing Buddyfight engine: 50-card starter draw piles plus separate flag and buddy, six-card opening hands, two starting gauge, ten life, retained hands and existing first-turn exceptions. Costs, timing and copy limits remain authoritative in the engine; no balance or shuffle changes are part of this frontend pass.

The audit found that large empty-zone labels competed with small card art; repeated full-width white panels flattened the hierarchy; opposite-facing target captions obscured Defense values. The new hierarchy puts card artwork first, then the current decision, then utility controls.

Palette and type remain the approved six tokens and Barlow/Segoe roles above. Layout: paired table -> larger occupied cards and quieter empty mounts -> dark command dock; a centered Counter panel appears only for a response. Player/deck names keep full width. Inspector uses a dark picture mount, larger printed values and a dedicated rules column.

    phase track | enlarged cards, legal targets | fighter stats
                      floating hand
    decision text | selected card | red commit / white phase advance

DOM scene attributes expose only public turn/phase and finite UI decision states. They do not determine legal actions. Target captions move into the stat badge so one view shows both identity and value. Targeting, inspection and cancellation remain read-only until the existing command commits. No game-engine, multiplayer or private-card changes.
