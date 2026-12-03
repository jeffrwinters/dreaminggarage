# Interactive designer progress

Plan: `ux-implementation-plan.md`; spec: `ux-design.md`.

## Decisions

- User requested autonomous implementation and deferred questions. Work proceeds on a feature branch in the existing workspace to keep the requested repo directly reviewable.
- Preserve the original app at `classic.html`; new designer is the default `dreamer.html` entry.
- Interior view in this batch is a cutaway; first-person navigation remains UX-16.

## Delivery ledger

All ten first-delivery outcomes are implemented on `codex/interactive-builder-ux`.

| Item | Status | Evidence |
|---|---|---|
| UX-01 Responsive workspace | Complete | Chrome desktop 1536px and mobile 390×844 checks; drawer opens/closes; sections and inspector remain reachable. |
| UX-02 Building dimensions | Complete | Live 40→48 ft width update; undo restores 40 ft; model tests cover minimum/maximum dimensions and resize reconciliation. |
| UX-03 Finishes & surroundings | Complete | Classic barn palette updates the shell in Chrome; validated color/environment controls and wainscot geometry. |
| UX-04 Openings | Complete | Front door moved to left wall at 12 ft offset in Chrome; 90 ft width rejected inline without changing the document; four-wall geometry tests. |
| UX-05 Scale objects | Complete | Catalog search for boat, add, duplicate and undo verified in Chrome; edit/rotate/delete round trips and escaped labels covered by workspace tests. |
| UX-06 Camera navigation | Complete | Chrome plan/3D switching, orbit drag and front preset; corrected all four preset yaw directions; projection and picking tests. |
| UX-07 Interior & structure views | Complete | Exterior, roof-off and frame visually inspected; four modes exercised at extreme sizes; interior is an intentionally scoped cutaway. |
| UX-08 Lean-tos | Complete | Right lean-to enabled in Chrome; all four walls, enclosure geometry and impossible-eave validation covered by tests. |
| UX-09 Undo/redo & help | Complete | Door edits, plan drag, duplicate and starter replacement undone; touch-accessible mobile undo verified; typing-safe shortcut tests. |
| UX-10 Save/import/share/export | Complete | Reload restores autosave; generated share link opened, edited to 50×80 and reloaded without losing edits; legacy JSON paste imported; malformed JSON rejected with model intact. File handler migration/size limits are automated tests. Export controls generate JSON/PNG through browser download APIs. |

## Final verification

- `npm test`: **49 passed, 0 failed**.
- `node --check` on all designer modules and preview server: passed.
- `git diff --check`: passed.
- Independent review identified shared-link reload data loss, wrong preset labels, missing mobile undo, stale label preference and opening occlusion. All were addressed. Relevant model/controller/rendering regressions were observed failing before fixes and passing afterward. No review findings remain deferred.
- Renderer follow-up: composite wall surfaces so the host wall cannot paint over either front door; draw panel seams below openings; keep cutaway far walls behind corner equipment. Browser refresh visually confirmed both front doors.

## Browser verification limits

The Chrome extension's file chooser automation requires its file-URL permission, which is disabled. No browser settings were changed. A tested paste-JSON import is available as an alternative; the file import handler is exercised in automated workspace tests. The extension did not report a download event after the JSON export action, so native download completion was not independently confirmed. Browser-internal download inspection is blocked by browser policy and was not bypassed. Core interaction passes produced no application-script failures; extension messaging errors appeared after the upload attempt.

## Scope decisions and costs

- Work stays in the existing repo on a feature branch. No worktree was created because the user asked to defer questions; main is preserved. Cost: the user's current checkout is the feature branch.
- Use dependency-free axonometric canvas rendering. Cost: stylized assets and fixed elevation rather than photorealistic perspective.
- Ship interior as a cutaway. Cost: first-person walking remains UX-16.
- Preserve costs/AI in `classic.html`. Cost: new shell/lean-to settings are not yet part of pricing; integration remains UX-21.
- Use one local autosave and self-contained share snapshots. Cost: no account sync or named cloud library; large designs should use JSON backups.

Remaining product questions are queued in `ux-backlog.md`. After this first-delivery record, the user authorized deployment: commit `0353180` was fast-forwarded to main, pushed, and successfully deployed by GitHub Pages. Live Chrome verification passed.

## Second delivery: UX-11 through UX-15

Plan and decisions: `planning-experience-plan.md`. Work branch: `codex/planning-experience`.

| Item | Status | Evidence |
|---|---|---|
| UX-11 Clearance and fit warnings | Complete | Boundary/overlap/door-zone tests; intentional vehicle-on-lift exemption; Chrome moved a car into a 3 ft door approach and showed an actionable warning. Hidden items are omitted. |
| UX-12 Measurements and alignment | Complete | Two-point measure, cancel, delete, clear and undo; feet/inches labels; wall clearances; deterministic edge/center snapping with guide lines. Chrome saved a 30 ft aisle measurement. |
| UX-13 Layers | Complete | Eight visible/locked groups; independent placement/group assignment; order controls; history/share migration; hidden objects excluded from rendering/picking/fitting; Chrome hid/showed vehicles and inspected a locked car with disabled controls. |
| UX-14 Footprint wizard | Complete | Inputs for cars, boat/trailer, lift, woodworking, office, bath and lounge. 512 generated combinations tested for capacity/bounds/overlaps; preview/apply/undo controller tests. Chrome previewed and applied 70×70 for 4 cars, a 30 ft boat/trailer and office. |
| UX-15 Inspiration starters | Complete | Four independent templates with SVG previews: weekend workshop, lake toy barn, woodworking studio and enthusiast auto shop. Chrome desktop/mobile preview, explicit Apply and Undo verified. |

Verification: expanded suite **89 passed, 0 failed**; all first-delivery tests remain green. Syntax checks and whitespace checks pass. Desktop and 390×844 Chrome workflows exercised all three new panels, measuring, warning generation, locks and previews. Review identified an active-measurement lock bypass after Undo and stale pointer completion after Escape; both reproduced RED→GREEN. No material review findings remain open.

Assumptions carried forward: 3 ft door approach is editable-code planning guidance, not a certified clearance; snapping tolerance is visual and capped at 1 ft; wizard favors comfortable single-row bays and may suggest a wide building; no structural engineering, immersive walking or account system is implied. These are documented implementation choices, not answers to the user's queued product questions.

## Third delivery: UX-16 through UX-20 foundation

Plan: `immersive-experience-plan.md`. Rendering target: `rendering-vision.md`. Reference audit and source/license research: `reference-ux-audit.md` and `reference-source-research.md`.

| Item | Status | Evidence and scope |
|---|---|---|
| UX-16 First-person navigation | Implemented | Real perspective with near clipping, inside-shell camera, footprint collision, WASD/arrows, pointer look, touch buttons, reset/exit and minimap. Camera changes do not edit the document. Main building only. |
| UX-17 Richer models | Implemented procedural milestone | Cars/trucks with wheels/glass/detail, boats with cockpit/seats, lift columns/arms, detailed workshop/lifestyle geometry. Bounded geometry/light counts tested with 500 objects. Licensed textured production assets remain R-03/04. |
| UX-18 Porches | Implemented | Four-wall decks/posts/roofs/railings; saved corner connections and asymmetric-drop transition closures; headroom and lean-to conflict validation; plan extents. Manufacturer-specific hip geometry remains queued. |
| UX-19 Day/night | Implemented preview milestone | Day/dusk/night, interior/exterior/accent toggles, fixture/emissive hints and night shading in both model and walkthrough. Not physically calculated illumination. |
| UX-20 Library | Local foundation implemented; cloud incomplete | Named snapshots, thumbnails, explicit update, open/remix, rename/duplicate and recoverable archive. Atomic storage failures, unique names and 50-record bound. No account/sync/short hosted URL service. |

Verification: `npm test` **137 passed, 0 failed**. Independent review found saved-design identity mismatched after Undo, invisible outside-center objects blocking movement and a mismatched-drop porch roof gap; all reproduced with failing regressions and fixed. Identity now follows the document history and resolves renamed/archived records safely. All previous tests remain green.

Chrome desktop checked perspective navigation, movement/look controls, night lighting, front/right joined porches with railings, named save, remix and archive/restore. Mobile 390×844 checked reachable mode, movement/look/reset/exit controls and layout. Viewport override reset afterward. No application errors reported during these checks. File/download automation limits from previous delivery remain unchanged.

Rendering images supplied by the user are documented as the ultimate target; this release does not claim photorealistic output. Next architectural work is the shared scene/material/asset pipeline, with floorplan consistency preserved across interior and exterior views.
