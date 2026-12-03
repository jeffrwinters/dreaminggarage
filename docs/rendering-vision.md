# Floorplan-driven presentation rendering

## Quality target

The user supplied two night-time garage images as the ultimate quality reference. They show a metal/post-frame shell with exposed timber trusses, large operable overhead openings, warm ceiling/downlights, a polished concrete slab and wet driveway reflections, detailed vehicles and motorcycles, a furnished lounge/kitchenette, a glazed workshop separation, bathroom and an upper office overlooking the garage. The reference images are not copied into this public repo.

The desired output is a coherent rendering of the user's actual design: dimensions, wall/opening positions, room layout, equipment and camera viewpoints must agree across exterior and interior images. Rendering quality is a product goal beyond the current canvas preview, not a claim that the preview is photorealistic.

## Architecture direction

Keep one validated design document as the source of truth. Separate fast interactive planning, a shared scene-building representation, and presentation rendering. The same shell, roof, openings, extensions and object transforms must feed every view. Rich materials and replaceable assets augment that geometry rather than rewriting it.

The current dependency-free renderer supports planning and interaction validation. Reaching the supplied target requires a dedicated physically based rendering pipeline: a GPU-backed interactive view and/or a higher-quality still renderer. Evaluate a licensed Three.js/PBR scene pipeline plus an export path to an offline renderer before committing to a wholesale editor rewrite. Public-source candidates and license notes are tracked separately in reference research.

## Rendering backlog

| ID | Milestone | Acceptance criteria |
|---|---|---|
| R-01 | Shared scene representation | Stable IDs, explicit units, wall/opening geometry, levels, transforms and material slots; one scene builds from a saved floorplan without moving its contents. |
| R-02 | Architectural completeness | Trusses, posts, wall assemblies, overhangs, door tracks and opening states; interior partitions, glazing, stairs and loft/office levels are editable model data. |
| R-03 | Asset library | Licensed vehicle/motorcycle/furniture/equipment models with known real dimensions, pivot/orientation standards and LODs; footprints stay aligned to actual geometry. |
| R-04 | Material system | Steel panels, timber, painted drywall, concrete, glass and metal use repeatable PBR materials with correct scale, roughness and normal detail. |
| R-05 | Real lighting and environment | Fixture positions/intensities/color temperature, daylight/HDR environment, shadows, indirect light and emissive accents; day/night presets remain editable. |
| R-06 | Saved camera compositions | Named exterior/interior views, eye height, focal length, exposure and framing; changes can be reproduced from the same document. |
| R-07 | Presentation still output | Preview/final quality controls, render progress/cancel, high-resolution exports and reproducible render metadata; reflections and glazing match the model. |
| R-08 | Export/render service | Versioned scene export, asset/material manifest, worker/server rendering if needed, job failure recovery and cost controls. Provider and account questions stay queued. |
| R-09 | Design consistency verification | Test fixtures compare floorplan and scene coordinates, opening dimensions, room boundaries and asset bounds; camera/image sets identify their source design revision. |

## Product implications

UX parity with the QSI configurator remains valuable, especially precise editing and predictable navigation. The supplied images also require architectural and furnishing capabilities beyond that reference: multi-level interiors, glazed room boundaries, kitchen/bath fixtures and carefully controlled lighting.

The third feature batch advances eye-level navigation, richer procedural geometry, porches, night previews and named local designs. These are foundations for interaction and document fidelity. Full presentation-quality rendering remains the explicit next architectural track.

## Questions queued for later

- Should final output prioritize fast browser rendering, offline still quality, or both?
- What image resolution, wait time and rendering budget are acceptable?
- Which asset licenses and specific vehicles/equipment are needed?
- Are lofts/offices and finished interiors required in the first presentation-rendering release?
- How should render jobs and assets be stored and shared across devices?
- Should AI-assisted finishing be available as an optional presentation mode? Any such mode must preserve design identity and disclose its consistency limits.

## Presentation preview milestone delivered

The fourth batch implements a GPU scene adapter in `designer-presentation.js`, backed by `designer-architecture.js`, `designer-furnishings.js` and `designer-vehicles.js`. It adds real openings/open overhead doors, exposed framing, separate interior lining, procedural PBR materials, raster shadows, planar floor/driveway reflections, saved cameras and PNG output. “After-hours retreat” provides a reference-inspired layout to explore.

This advances R-01–07 without closing every acceptance criterion: stable document object IDs and a fully unified editable scene remain to do; no loft/stairs, production asset catalog, indirect lighting, progressive rendering, render queue or cloud jobs yet. The renderer uses the same floorplan dimensions rather than inventing details through image generation. The normal planner remains available on devices without WebGL2.

## Loft and detailed-asset milestone delivered

The fifth batch adds a saved, dimensioned mezzanine with office/lounge/open-deck options, stairs/guardrails/supports, ground and upper plan views, an elevated camera and lighting on both levels. It also adds three locally hosted CC0 furniture models with PBR textures and procedural fallbacks, plus area lights and temperature/brightness/shadow controls. See `loft-assets-lighting-plan.md`, `asset-sources.md` and the delivery ledger for evidence.

Next: independently editable upper rooms/partitions, persistent object identity, more detailed vehicles and exterior context, material/lens refinements and better indirect/final-quality lighting. Walking remains on the ground floor; upstairs uses orbit/saved camera views. Structural/stair design remains outside the planning model.
