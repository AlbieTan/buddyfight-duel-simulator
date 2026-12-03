# UI motion rules

Future UI motion changes must consult this file. User supplied on 3 December 2026.

1. Ease-out for entrances.
2. Dropdowns at 150–250 ms.
3. Stagger list rows by 30 ms.
4. Scale to 0.97 on press.
5. Stretch moving knobs 12%.
6. Stagger as details settle.
7. Arcs for object movement.
8. Pulse to confirm success.
9. Ease-in-out for moves.
10. Start popovers at 0.95.
11. Enter from the trigger.
12. Exit to the trigger.
13. No bounce on everyday UI.
14. Don't tween while held.
15. Make exits 20% shorter.
16. Overlap old and new states.
17. Masks for reveals and colour.
18. Crossfade icons with blur.
19. Rubber band past bounds.
20. Reuse the same layoutId for shared objects where the framework supports it.
21. Curved corners: outer radius = inner radius + thickness/padding.

Apply only to relevant interactions. This plain JavaScript app uses stable card UIDs for shared card movement, native selects for accessible dropdowns, and native scroll boundaries. It has no moving knobs or icon toggles needing blur. Never introduce ornamental controls to exercise a rule. Reduced motion disables movement. Keep controls usable while animations run and suppress transition interpolation on held controls.
