# Interactive Designer Implementation Plan

**Goal:** Deliver UX-01 through UX-10 in `ux-backlog.md`.

**Architecture:** Static vanilla JavaScript. Separate pure document model, canvas renderer and UI controller. Preserve original planner at `classic.html`.

**Spec:** `docs/ux-design.md`.

## Global constraints

- No third-party runtime dependency or backend needed.
- Validate changes before replacing the current document.
- Preserve classic planner, AI estimator and legacy import.
- Queue product questions in the backlog; do not block implementation.

## Review focus

Storage failures must preserve work; malformed/hostile imports cannot corrupt the document or execute markup; opening dimensions must fit each wall; keyboard shortcuts cannot capture text entry; mobile panels must leave navigation reachable.

## Tasks

- [x] Task 1 / UX-01: preserve classic planner and build responsive semantic shell in `dreamer.html`, `designer.css`, `designer.js`. Verify navigation, help and canvas at desktop/mobile sizes.
- [x] Task 2 / UX-02: document defaults and atomic building validation in `designer-model.js`; connect live dimension controls. Tests cover invalid/extreme values and presets.
- [x] Task 3 / UX-03: finish/ground controls; model validation and renderer consume state colors. Verify palette changes visually.
- [x] Task 4 / UX-04: normalized four-wall opening placement and dimension/sill validation; connect inspector and drag. Tests cover each wall and building resize.
- [x] Task 5 / UX-05: searchable catalog and editable object inspector/list. Verify add/edit/rotate/duplicate/delete and user text escaping.
- [x] Task 6 / UX-06: yaw projection, hit regions, orbit/pan/zoom/presets and touch gestures in `designer-scene.js` and controller. Test geometry, then interact in Chrome.
- [x] Task 7 / UX-07: four visibility modes, including interior cutaway, with model-independent camera state. Verify contents remain selectable and visible.
- [x] Task 8 / UX-08: validated per-wall lean-to state, controls and scene geometry. Test geometry on all walls and invalid configurations.
- [x] Task 9 / UX-09: bounded history, atomic commands, drag boundaries and typing-safe shortcuts. Tests cover undo/redo and new edits after undo.
- [x] Task 10 / UX-10: autosave, explicit save, JSON import/export, legacy migration, URL sharing and PNG export. Test serialization, malformed data, history reset, failed storage; verify browser restore.

## Execution and validation

Agnes owns the pure model and its tests; renderer work can proceed independently against the documented state contract; primary agent owns UI integration. Write behavior tests before model/geometry implementation and observe failures. Run `node --test tests/*.test.cjs` and syntax checks; exercise Chrome end-to-end. Request an independent review, fix material findings, and update `ux-progress.md` with evidence. Keep changes on `codex/interactive-builder-ux` for review.
