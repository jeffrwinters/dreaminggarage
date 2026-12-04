# Interactive builder UX backlog

Owner: Jeff · Implementation started December 2, 2026

## Product direction

Make Garage Dreaming feel like the QSI interactive designer: a large live model, understandable building controls, direct selection, precise placement, and useful views of the space. Keep the existing fun, non-commercial planning purpose. Measurements are planning aids, not engineered construction drawings.

This backlog supersedes the ordering in `garage-dreaming-roadmap.md`. That file remains the source of longer-term inspiration. Progress and evidence live in `ux-progress.md`.

## First delivery: ten major features

**UX-01 through UX-10 are implemented.** See `ux-progress.md` for verification, review fixes and limits.

| ID | Feature / user outcome | Acceptance criteria | Dependencies |
|---|---|---|---|
| UX-01 | A clear responsive designer workspace | Persistent desktop inspector; mobile panel drawer; named navigation sections; visible selection and status; help; canvas remains usable when panels close. | — |
| UX-02 | Size the building live | Width, depth, wall height, roof style, and pitch edit the model; footprint presets; invalid values show inline errors and do not corrupt the design. | 01 |
| UX-03 | Explore finishes and surroundings | Separate wall, roof, trim, and wainscot colors; wainscot height; ground presets; model reflects choices immediately after Apply. | 02 |
| UX-04 | Place doors and windows precisely | Add openings; choose any wall; edit offset, opening width/height and window sill; drag in plan; clamp to wall and report invalid sizes; select from an accessible object list. | 02 |
| UX-05 | Furnish the garage at scale | Search/category catalog; recognizable vehicles/equipment; add, select, edit footprint/position/name/color, rotate, duplicate, delete; room/property items retained. | 01 |
| UX-06 | Navigate the model confidently | Plan and 3D modes; drag empty space to orbit in 3D; explicit pan tool; wheel/pinch zoom; fit/reset; front/right/back/left camera presets. | 02,05 |
| UX-07 | Understand the inside | Exterior, roof-off, frame, and interior cutaway views; equipment/openings remain visible; clear view names and explanation. Interior is a planning cutaway in this delivery, not first-person walking. | 06 |
| UX-08 | Add useful extensions | Independently enable a lean-to on each wall; depth, roof pitch, drop, inset and enclosure controls; rendered geometry; validation. | 02,06 |
| UX-09 | Experiment safely | Undo/redo for model edits including drag; keyboard shortcuts ignore typing fields; selection inspector with descriptive actions; help distinguishes object editing from camera movement. | 02–08 |
| UX-10 | Return to and share a design | Local autosave with visible status and restore; explicit save; versioned JSON export/import with validation and legacy import; URL share that works without a backend; PNG download; storage/import failures leave current design intact. | 09 |

## Second delivery: practical planning

**UX-11 through UX-15 are implemented.** See `planning-experience-plan.md` and the second-delivery ledger in `ux-progress.md` for scope and verification. UX-16–19 now have a third-delivery milestone; UX-20 has a local foundation with cloud capabilities still queued. See `immersive-experience-plan.md`.

| ID | Feature | Acceptance direction |
|---|---|---|
| UX-11 | Clearance and fit warnings | Object overlaps, boundary violations, door access zones; actionable selection of conflicts. |
| UX-12 | Measurements and alignment | Two-point measurements, wall clearances, edge/center snapping and guides. |
| UX-13 | Layers | Show/hide/lock, order objects, per-layer selection. |
| UX-14 | Guided footprint wizard | Requirements generate suggested dimensions and an editable starter layout. |
| UX-15 | Inspiration starters | Curated garage/shop/boat layouts; preview and replace confirmation. |
| UX-16 | First-person interior navigation | Walkthrough camera, accessible movement controls and collision boundaries. |
| UX-17 | Richer 3D assets | Detailed vehicle/equipment models and material textures; performance budgets. |
| UX-18 | Porch and wraparound geometry | Attached porch types, posts and corner connections. |
| UX-19 | Lighting and day/night | Interior lights, outdoor lighting, emissive signs and firepits. |
| UX-20 | Cloud library and collaboration | Named designs, thumbnails, short share links and remixing. |
| UX-21 | Cost and AI integration | Unify shell/extension configuration with existing estimate and Worker; user-configured endpoint retained. |
| UX-22 | Floorplan-driven presentation renderings | Produce coherent exterior/interior views at the user's supplied rendering-quality target. See `rendering-vision.md` for shared-scene, architectural detail, PBR materials/assets, lighting and render-output milestones. |

## Reference parity follow-up

UX-23–28 cover per-wall assemblies, roof accessories, opening variants, direct 3D manipulation, extension detail and expanded catalog. Acceptance directions and verified/discovered distinctions are in [the reference audit](reference-ux-audit.md). UX-22/R-01–09 track the supplied presentation-rendering target.

## Questions queued for later

These are intentionally nonblocking; current assumptions are implementation decisions, not user-approved requirements.

1. Is the main audience planning an actual build, daydreaming, or both? Assume both with planning-level accuracy.
2. Which building styles and manufacturer constraints matter? Begin with gabled and single-slope shells, four simple lean-tos.
3. Should finished interior rooms affect shell construction costs? Keep existing estimator separate until pricing rules are defined.
4. Is an enclosed lean-to, open equipment cover, or porch most important? Support open/enclosed lean-tos first.
5. Should designs be account-based or anonymous? Begin with browser storage and self-contained share links.
6. What real vehicle/equipment dimensions and clearance rules should we ship? Preserve existing defaults and allow editing.
7. Which device deserves the most polish? Support desktop and touch; prioritize desktop precision for this batch.
8. The user confirmed presentation-quality rendering as the ultimate target with two supplied images. Keep the fast preview and build toward a shared scene/PBR/asset pipeline; resolution, latency and render budget remain queued.

## Boundaries

No external quote submission, email sending, new accounts, or pricing commitments are part of these feature batches. The user authorized deployment after the first batch and continued the same delivery workflow for the second. Existing cost tools stay available through a preserved classic planner. A self-contained share URL includes the design and should be treated as public to anyone receiving it.

## Fourth delivery: floorplan-driven presentation

GPU Render studio and the After-hours retreat starter are implemented. This advances UX-22/R-01–07: shared geometry adapter, architectural detail, procedural PBR finishes/objects, shadows/reflections, saved cameras and high-resolution PNG. Detailed acceptance limits and verification are in `ux-progress.md`; full photorealistic output remains open.

Next rendering priorities: editable room topology and upper levels/stairs; stable object identities and shared asset transforms; higher-quality licensed furnishings/vehicles; improved soft/indirect illumination; lens/exposure/material controls; optional progressive final-quality still rendering. Questions about hosting, budget and assets remain queued.

## Fifth delivery: upper levels, asset detail and lighting

Implemented one configurable mezzanine with upstairs office/lounge/open deck, stairs/guards, floor-level plan views and upstairs cameras. Added local detailed furniture with licenses/manifests and area lighting with temperature/brightness/softness controls. See `ux-progress.md` for scope and verification. This advances R-02–05; multi-room topology, production-quality vehicle assets and full indirect lighting remain open.

Additional queued questions: preferred real vehicle models, upper-room partition workflow, stair/manufacturer constraints and lower-powered device quality defaults. Current defaults favor one saved loft, uniform asset fitting and locally hosted modest-size textures.

## Interaction clarity follow-up

Browser testing identified excessive navigation, plan-only object dragging, hidden Apply/item actions, camera resets and overlapping-object picking. The fixes and remaining UX gaps are recorded in `usability-interactions-audit.md`. Direct3D editing advances UX-26; the realistic Preview now supports direct object dragging, and lofts have plan move/resize handles. Independent upstairs furnishings and Preview door/window editing are now implemented. Next interaction priorities are persistent/live form edits, direct opening resize handles, multiple upper rooms and broader keyboard accessibility.
