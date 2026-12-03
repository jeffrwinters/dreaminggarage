# Direct editing implementation plan

**Goal:** Resize and reposition lofts visually and move floorplan objects directly in Preview.

**Architecture:** Keep the validated document and undo history in the workspace controller. Loft handles operate in plan coordinates. Preview raycasts rendered object geometry and translates its group during a gesture, then commits one document change. Empty space retains camera orbit. Locked objects remain fixed; Escape, interrupted gestures, and view changes cancel edits.

**Tech stack:** Canvas plan editor, Three.js Preview, existing Node tests and Chrome.

- [x] Agnes: implement discoverable loft move/corner handles with validated extents, snap, cancellation and one undo.
- [x] Implement rendered object picking, transient group movement, selection outline and controller commit callbacks in Preview.
- [x] Run lean existing checks and focused regression coverage; exercise both interactions in Chrome.
- [ ] Record observed results, publish to GitHub Pages, and verify production.

Product questions remain queued as requested. Ground-floor objects move horizontally; upper-room furnishings still follow the loft's room layout.
