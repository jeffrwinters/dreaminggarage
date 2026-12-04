# Loft furniture and Preview openings

**Goal:** Arrange upstairs furniture independently and edit doors/windows directly in Preview.

**Architecture:** Upper items share the saved document and undo history, with explicit floor ownership and elevation derived from the loft. Existing automatic room furnishings can be converted to independent pieces. Loft movement carries them along; upper and ground editors filter by floor. Preview opening meshes retain original item ownership and drag on the host wall plane. Windows support vertical sill movement, while overhead doors remain at floor level. Exact dimensions use the existing inspector.

- [x] Agnes: model, loft furnishing controls, floor-aware plan editing, furniture geometry and focused regression checks.
- [x] Add Preview opening ownership, wall-plane gestures, selection/inspector continuity and elevation-aware item groups.
- [ ] Test in Chrome, run the lean suite, update UX notes and publish to GitHub Pages.

Questions remain queued. Independent wall topology, stair customization and photorealistic final rendering remain later work.
