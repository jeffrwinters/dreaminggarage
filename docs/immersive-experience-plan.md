# Immersive garage experience: third delivery

## Intent and approach

Continue backlog UX-16 through UX-20, keeping questions queued and deploying after automated, review and Chrome checks. Extend the existing static canvas architecture rather than replacing the working editor or adding an unconfigured backend. User explicitly authorized autonomous work and deployment.

Deliver UX-16 first-person navigation, UX-17 richer procedural models, UX-18 porches with connected corners, UX-19 day/dusk/night lighting. Deliver the local library/remix foundation of UX-20; **cloud sync, accounts, and short hosted links remain incomplete and queued**. Existing public share snapshots remain portable.

## Contracts

- Version-2 documents gain optional `state.porches` with north/east/south/west `{enabled,depth:4..20,drop:0..4,pitch:1..4,inset:0..wallLength/2-2,railing}`; disabled defaults depth8/drop1/pitch1.5/inset0/railingfalse. Enabled outer roof edge must be at least 6.5ft high. A porch and lean-to cannot occupy the same wall. `state.porchCorners` has ne/nw/se/sw booleans, defaulttrue; adjacent enabled porches with zero inset can connect across their corner.
- `state.lighting`: `{time:'day'|'dusk'|'night',interior:true,exterior:true,landscape:true}`. Applies to model presentation and walkthrough, persists with undo/save/share. This is visual lighting, not a lux/illumination calculation.
- `GarageScene.geometry(doc,{visibility:'walk'})` includes all shell walls, roof and visible interior contents for perspective rendering. Other modes retain their existing behavior. Geometry remains nonmutating; original item hit indices remain stable.
- `designer-walk.js`: pure start/move/look/projection/clipping helpers and a canvas renderer consuming Scene geometry. Eye height defaults5.5ft. Movement bounded by building walls and visible solid item footprints; no movement while typing; pointer/touch look, WASD/arrows and accessible buttons; reset and exit always reachable. Camera state is temporary, not a model edit. Clip near plane rather than dropping intersecting wall polygons. Cache static scene geometry between camera frames.
- `designer-library.js`: one versioned storage key; named validated document snapshots, independent clones, bounded capacity, rename/duplicate/archive/restore, atomic writes and explicit failures. No reading unrelated storage, no network or credentials. Thumbnails are generated from validated docs, and loading/remixing is explicit and undoable.

## Tasks and ownership

- [x] UX-16: Agnes owns walkthrough camera/collision/render module and tests. Primary integrates mode, keyboard/touch controls and state transitions.
- [x] UX-17/19: renderer agent owns detailed vehicle/boat/workshop/lifestyle models, material cues, time-of-day palette and emissive details, plus renderer tests. Primary adds Lighting panel.
- [x] UX-18: primary owns validated porch schema and controls/plan footprints; renderer agent owns posts/deck/roof/railing/corner geometry.
- [x] UX-20 foundation: library agent owns pure storage transactions and tests; primary adds thumbnail library UI and explicit load/remix.
- [x] Integration: migration/history/share round trips; camera cancellation on import/undo; typing-safe keys; library failure safety; mobile walkthrough controls.
- [x] Verification: prior89 tests stay green, new regressions observed RED→GREEN, independent review, Chrome desktop/mobile workflow, clean diff/syntax checks; commit, deploy and verify GitHub Pages.

## Review focus

Walkthrough must never trap the user or leave a movement key held after blur/mode switch. Invalid camera data, near-plane intersections and tiny shells must remain finite. Hidden objects must not become invisible collision barriers. Porches must have validated dimensions and correct corner joins; no conflicting lean-to geometry. Named saves must not silently overwrite another name or corrupt the current design when storage fails. Share/import must preserve porch/lighting and old documents must load with defaults.

## Questions queued for later

Cloud storage/auth provider, collaboration/privacy model, manufacturer porch/railing rules, photorealistic assets versus fast stylized models, configurable walkthrough collision/eye height and certified lighting requirements. Current implementation assumes single-user browser storage and planning-only geometry.
