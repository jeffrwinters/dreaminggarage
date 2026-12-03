# Planning experience: next feature-matching batch

## Intent

Continue the QSI-inspired interactive experience with the next five items in the repo backlog: UX-11 clearance/fit warnings, UX-12 measurement/alignment, UX-13 layers, UX-14 footprint wizard, UX-15 inspiration starters. User requested continued autonomous work; questions remain queued. Previous delivery remains the compatibility baseline.

## Design decisions

Keep the existing static, dependency-free model/renderer/controller approach. Add pure planning and starter modules. A WebGL or backend migration would interrupt feature parity work without improving these planning interactions. Build a reviewable batch, run tests and Chrome workflows, then use the existing GitHub Pages deployment path.

- Warnings are planning guidance: boundary violations, overlapping footprints, blocked overhead-door approach zones. Intentional vehicle-on-lift placement is exempt. Highlight/select affected items. User can hide overlays; the warning list remains available.
- Measure in plan view using two clicks/taps. Show live distance before the second click, persist finished measurements, provide list/delete/clear. Show selected-object wall distances. Enable edge/center alignment with visible guides and a world-space tolerance that scales with zoom.
- Layers separate visibility and editing locks from inside/outside placement. Shell, openings, vehicles, workshop, rooms, landscaping, property, dimensions. Hide removes objects from rendering/picking. Lock keeps visible but prevents edits/drags. Reordering objects persists and is undoable; per-item layer assignment is available.
- Wizard asks for vehicle count, boat/trailer length, lift, workshop, office, bath, lounge. Show suggested footprint, assumptions and preview before replacing. Applying is undoable.
- Inspiration provides four curated layouts, plan thumbnails, capacity/size descriptions and explicit preview/apply. Keep current work until Apply; undo restores it.

## Interfaces

- `designer-planning.js`: pure geometry/warning/snap/measurement helpers; output indices refer to original document items.
- `designer-starters.js`: curated templates and validated wizard suggestions returning full version-2 documents.
- `designer-model.js`: backward-compatible optional `state.layers`, `state.measurements`, and item `group`; pure `layerKey`, `isVisible`, `isLocked` helpers.
- `designer-scene.js`: respects layer visibility without changing documents. Controller keeps original indices in hit regions.
- `designer.js` / `designer.css` / `dreamer.html`: new Planning, Layers and Ideas panels; overlays, wizard previews, measuring gestures and guardrails.

## Execution

- [x] UX-11: Agnes implements warning geometry and tests; controller renders actionable warning panel and plan overlays.
- [x] UX-12: Agnes implements snapping/distance helpers and tests; controller adds measuring tool, guides and clearances. Model persists measurements.
- [x] UX-13: layer-aware model/renderer and tests; controller adds toggles, edit locks, assignment and stacking controls.
- [x] UX-14: starter module implements deterministic wizard, tests fit and input constraints; controller previews before Apply.
- [x] UX-15: four curated, independently editable starter documents and preview/apply UX; undo before replacement.
- [x] Integration: existing suite stays green; add controller regressions for layer locks, hidden picking, measurement history and atomic Apply.
- [x] Verify in Chrome at desktop and mobile sizes; independent code review; fix material findings; record evidence. Release through the existing GitHub Pages path after this verification gate.

## Review focus

Hidden items must not be pickable or produce invisible warnings. Locked objects must resist keyboard, inspector and drag edits. Aborted measurement/preview must preserve work. Invalid wizard/import input must not replace current work. Undo must restore layers, measurements and template replacement. Units, wall names and measurement orientation must stay consistent.

## Deferred questions

Which clearance margins should be manufacturer-specific? Start with explicit 3 ft planning access zones. Should layers travel with share links? Yes. Should wizard prioritize smallest possible building or comfort? Use comfortable bays and clearly state assumptions. Should hidden objects count for footprint capacity? Include them in saved design but omit them from visible warnings. No new account, external service or quote submission is needed.
