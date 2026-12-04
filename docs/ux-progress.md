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

## Fourth delivery: presentation renderer

Delivered a local GPU preview adapter, not a final photorealistic renderer. This batch advances R-01–07 using the same saved shell/item dimensions: deterministic primitive scene descriptions, detailed shell/openings/framing, procedural PBR materials/assets, direct lighting/shadows and planar reflections, named camera compositions and 2560×1707 PNG output. Persistent scene object IDs across reorder, upper floors/stairs, licensed production models, indirect illumination/path tracing and cloud render jobs remain open.

| Capability | Evidence and limits |
|---|---|
| Render studio | Lazy-loaded self-hosted Three.js0.187.0 WebGL view; original canvas planner/walkthrough remain available. GPU failure displays retry/return controls. Rendering runs on camera change rather than continuously redrawing a static view. |
| Architecture | True wall holes, independent exterior/inside lining, timber/steel trusses/purlins/posts, glazing/mullions, open/closed overhead doors and tracks; roofs can be hidden. Dimensions derived from document feet. |
| Materials and light | Procedural wood/metal/concrete, glass, glossy vehicle paint, day/dusk/night, bounded practical lights and shadow maps, polished floor/driveway reflection. Matte disables planar reflection. This is raster lighting with an environment map; no solved indirect light. |
| Furnishings and vehicles | Glazed office with desk/chair/shelves; bath fixtures; kitchenette/fridge; sofa; curved cars/pickups and motorcycles/SXS. Geometry scales to saved footprints and follows hidden layers. Still procedural, not production asset models. |
| Cameras and export | Four presets, orbit/pan/zoom, up to8 named views in design history/JSON/share/library; PNG changes output aspect to3:2 without changing the saved view. Source refresh before export prevents stale-design images. |
| After-hours retreat | Fifth curated starter: red coupe, motorcycles, lounge/kitchenette, bathroom and glazed office in a night-lit open-front garage. Preview/apply/Undo use existing flow. No upper office is implied. |

Lean verification: only **8 new focused tests**, full suite **145 passed, 0 failed**. Geometry bounds/holes/visibility, footprint/rotation consistency and presentation/camera persistence covered; existing tests retained. Chrome desktop and390×844 mobile inspected GPU exteriors/interiors, material and roof/door toggles, day/night, saved-camera reload/restore, Undo and editor transitions. Native PNG download independently read from Downloads: **2560×1707**,3,706,488bytes; image visually inspected. Extension download-event reporting remained unavailable; the file itself was verified. Extension messaging errors followed download automation; no app-script or shader failures were found. A removed Three.js soft-shadow constant was replaced with supported PCFShadowMap.

Independent review found stale exports after leaving studio and editing; fixed by updating from the current document immediately before capture. Questions remain queued in the rendering vision and presentation plan. No reference images or external model/texture assets were uploaded or copied into the public repository.

## Fifth delivery: lofts, detailed furnishings and light

Plan: `loft-assets-lighting-plan.md`. Source/license/author and download checksums: `asset-sources.md` plus per-model manifests in `assets/curated/polyhaven`.

- Configurable mezzanine position/size/elevation; office, lounge or open deck; left/right straight stairs; glass or steel guards; structural posts/beams and lighting above/below the deck. A dedicated Add action raises walls if needed. Enabled geometry validates stairs/platform inside the shell and upper-room clearance. Normal invalid changes leave the document intact.
- Ground/upper plan switch, read-only upper-room plan preview with dimensional controls, upstairs presentation preset, saved cameras/history/share/library persistence. Canvas overview and ground walkthrough show the loft; walking blocks stairs/posts and remains at ground level. Planning flags stair/support conflicts and coarse under-loft height problems.
- Three detailed CC0 furniture models from Poly Haven: leather sofa, armchair and industrial desk, using local PBR textures. Total runtime payload4.51MiB. Models are uniformly fitted into saved footprints; repeated instances share GPU resources. Asynchronous arrivals rebuild the current document, preserve the camera and retain proxies on failure. Detailed/lightweight choice is saved. Vehicle models remain procedural.
- Warm/cool Kelvin control, fixture brightness and soft/crisp shadow control; up to8 area sources,2 practical shadow spots plus sun/moon, bounded exterior/accent sources and restrained fill. Upper/lower fixtures are considered explicitly. This approximates indoor bounce and does not solve global illumination.
- After-hours retreat now includes the upper office and stairs with18ft walls. Ground items remain editable independently. This is one mezzanine configuration, not an arbitrary multi-storey CAD editor or construction design.

Verification: **149 automated tests pass**, only **4 new focused checks**. Browser desktop and390×844 mobile checked Add loft/wall raise, ground/upper plan, upstairs camera, glazed office and lounge, left/right stairs/rail styles, invalid layout errors, Undo, saved camera reload, light controls and detailed/lightweight switching. Local models loaded with no application/shader failures. Exported upper-office PNG independently read and viewed: **2560×1707**,2,605,222bytes. Extension messaging errors followed download automation; no app-script failures were observed after fixing an initial missing loader dependency. Module graph, syntax and whitespace checks pass.

Independent review found no blocking issues in model validation, shared layout, asset cache/disposal, late-load handling, light limits or export guards. A clearance error-message mismatch was corrected. Fallbacks retain procedural furniture if an asset fails; export waits for currently requested assets (up to15seconds), then can capture the fallback. Full network-failure appearance and diverse device GPU performance remain practical limits of this lean pass.

Queued: multiple independent upper rooms, internal partition editing, stairs/structural manufacturer rules, floor-specific measurements, licensed detailed vehicles, richer environment/landscaping, improved indirect light and final-quality rendering. No provider, paid asset account, cloud job or reference-image upload was introduced.

## Usability follow-up: interaction clarity

Task-oriented Chrome findings and before/after evidence: `usability-interactions-audit.md`. This pass responds to the user's report that the existing interactions were unintuitive.

Delivered compact workflow navigation; persistent Apply/draft/Revert controls; first-position item actions and Place on canvas/Add another item; direct3D dragging with wall-constrained openings, snap, locks and Undo; frame-aware lift picking plus selected-item hit priority; clearer camera-preview/editing labels; per-mode camera/zoom/pan preservation; open initial item placement; automatic mobile reveal; and roof-off loft creation feedback.

Independent review found and reproduced a cancellation bug: mode changes/Escape could leave an unsaved transient move that a later edit committed. Fixed with rollback on cancellation, Escape and blur, and a regression covering late pointerup. Full suite **153 passes**, only **4 new tests**. Desktop/mobile browser re-ran add/place/drag/Undo, intentional car-on-lift overlap, Apply/Revert, camera round trips and loft visibility. No final-pass application-script errors observed.

Still queued: GPU-preview direct editing, loft drag handles, live field updates/persistent drafts and broader keyboard/focus/onboarding testing. This improves the current flow without claiming all usability issues are resolved.


## Direct editing: loft footprints and Preview objects

Preview now picks the actual rendered object geometry, including detailed local furniture and legacy workshop objects. Each object moves as a group while dragging; the validated document saves once on release with Undo. Solid walls block picking; glass and floor reflections do not. Selection outlines and Edit details remain available in Preview. Shift-drag pans over objects; empty space orbits. Locked layers, pointer cancellation, Escape, blur and mode changes protect unfinished moves. Selection outlines are excluded from presentation exports.

Loft footprint editing adds an explicit plan action, move target and four resize corners, keeping platform and stairs within the shell. Upstairs furniture and stair geometry follow the resulting footprint.

Preview object moves are horizontal ground-plan edits. Loft furnishings still belong to the configured upper-room layout; independent upstairs object placement and wall/opening editing in Preview remain queued.

Validation: **157 tests pass**, with only **4 focused new checks** for loft and Preview gestures. Chrome desktop exercised car and detailed sofa dragging, one-step Undo, inspector coordinate continuity, ground-plan loft movement, upper-plan corner resizing and Undo. A 390×844 viewport exercised the loft corner resize and checked Preview selection/inspector controls. Export was downloaded, read and visually inspected: **2560×1707**, 3,846,083 bytes, without selection outlines. No final application errors were observed in Chrome. Agnes reviewed Preview ownership, coordinate conversion, cancellation and picking; doors/windows and independent upstairs furnishings remain layout-editor scope. Multi-touch camera takeover when a gesture starts on an object needs a fresh pinch and remains a mobile refinement.


## Independent loft furniture and Preview openings

Loft & levels now offers Customize furnishings to turn the automatic office/lounge arrangement into independent upper-floor pieces. Add desks, chairs, tables, sofas and kitchenettes; the upper plan and Preview both support dragging. The inspector provides floor, size and position controls. Upper items remain attached to the loft when it moves, clamp to its footprint during moves/resizes, retain their elevation and respect floor/layer visibility and locks. Shrinking below an existing item footprint rejects atomically. Ground walking, overlap/access checks and floor-specific catalogs do not treat upstairs furniture as ground objects. Desk/chair models reuse the locally hosted assets.

Doors and windows now have selectable Preview geometry, including window glass. Drag openings on the host wall plane; doors stay at floor level and windows also move vertically. Offsets and sills clamp to the wall, exact dimensions and wall assignment use the opening inspector, and each drag is one Undo step. Wall cutouts are rebuilt on release.

Validation: **162 tests pass**, with **5 new focused tests** covering upper persistence/geometry/floor ownership/dragging and opening movement on all four walls. Chrome desktop verified door movement and dimension edits, changing a window wall, glass dragging from offset44/sill4 to offset45/sill6, and Undo restoration. Loft checks covered template customization, adding a sofa, plan dragging, detailed Preview dragging through the upper glazing, inspector continuity, moving loftX2→4 with sofaX10→12, and saved-layout reload. Phone-width390×844 checked adding/dragging a chair and Undo. No final Chrome application errors observed. Browser testing also found and fixed competing furniture/loft forms and floating-point coordinate display. Agnes reviewed elevation ownership and preservation when moving/resizing.

Queued: multiple independent loft rooms/partitions, full object orientation beyond footprint rotation, direct opening resize handles, richer stair/landing clearance guidance and seamless multi-touch camera takeover when starting on an object. Existing automatic layouts remain compatible; reference photos remain outside the public repository.


## Window height dragging consistency

Reproduced the reported issue in production Chrome: a straight upward drag in the default 3D edit changed a window offset while its sill stayed at4ft. Preview had wall-plane dragging, but 3D edit still used the horizontal floor transform. Adding an item from Preview also silently returned to 3D edit.

Fixed 3D opening movement with inverse wall-plane projection, including vertical sill adjustment, wall-height clamps and door floor constraints. Pure vertical movement preserves fractional wall offsets. Preview additions now stay in Preview. Window selection displays its sill height and the editor explains the up/down gesture. One focused regression covers allfourwalls, height limits, Undo and cancellation. Agnes independently verified78projection cases. Local Chrome verified a newlyaddedwindow raised from3ftto8ft with offset3ft unchanged, Undo, and adding anotherwindow withoutleavingPreview.
