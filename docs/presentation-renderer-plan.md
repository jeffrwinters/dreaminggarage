# Presentation renderer: fourth delivery

The user wants floorplan-driven views approaching the two supplied garage images, with questions deferred and lean tests. Build a GPU presentation mode alongside the working plan/canvas tools. This is a visible quality milestone, not a claim of photographic quality or an offline path tracer.

Approaches: further canvas polish cannot supply real shadows/glass/PBR; a complete editor rewrite would delay useful output. Choose a self-hosted, pinned Three.js WebGL renderer consuming a deterministic scene description in feet. Preserve the existing editor and fallback; add no hosted service or external model/texture assets. Procedural materials avoid unverified asset licenses.

Files: designer-architecture.js builds shell/openings/framing/fixtures (Agnes); designer-furnishings.js builds footprint-based detailed rooms/furniture (scene agent); designer-presentation.js adapts both plus legacy object/extension geometry into GPU meshes, materials, lighting and camera controls (primary). designer-model.js and designer.js persist presentation settings/cameras and integrate mode/panel; vendor/three contains pinned runtime/license.

Contract: primitives in design coordinates X across, Y back, Z up, feet. Meshes have stable deterministic ids and kind/material/color, with type box(center position,size), beam(a,b,width,depth), polygon(points), cylinder(position,radius,height,axis), sphere(position,size). build(doc,options) returns meshes/lights. Legacy item geometry uses the same saved footprint. Convert axes only at renderer boundary. No independent reconstruction from the reference images.

Scope: real wall holes and open overhead doors; structural timber/steel framing; PBR steel/wood/concrete/glass and reflective car finishes; day/dusk/night lights and shadows; eye-level/exterior camera compositions; saved views; high-resolution PNG output; graceful fallback if GPU fails. Upper levels, stairs, licensed production assets, progressive/offline rendering and cloud jobs remain queued.

Implementation is tested locally; production deployment is the final step.

## Plan

- [x] Pin/self-host Three.js0.187.0 and preserve MIT license; add a codex feature branch.
- [x] Agnes: architecture builder and 2-3 geometry checks. Scene agent: furniture builder and at most2 checks.
- [x] Primary: GPU adapter, procedural materials/environment, bounded shadows/lights, orbit/pan/zoom and view presets. Dispose replaced GPU resources.
- [x] Add saved presentation settings and named cameras; integrate Render studio controls and export; keep JSON/share/library/history round trips.
- [x] Run existing suite plus only meaningful new model/geometry smoke checks. Chrome desktop/mobile validate visual output, controls, edits/history/save, export and GPU fallback. Fix observed defects.
- [x] Update backlog/README/evidence/questions, review, commit/push/deploy; verify production.

Questions queued: final asset brands/licenses, target resolution/wait/budget, loft topology, renderer hosting. Current call: local GPU, one existing document, procedural assets, no cloud spend.
