# Garage Dreaming

A static, interactive garage and workshop planner. Open `dreamer.html` for the current designer or `classic.html` for the original planner and cost/AI tools.

## Run locally

Requires Node.js 20 or newer. No dependency installation is needed.

```sh
npm start
```

Open [the designer](http://127.0.0.1:4173/dreamer.html). The preview binds only to this computer. The site can also be served by any static host.

```sh
npm test
```

## Plan your space

- Use Build, Arrange, Style, Views and Save to find controls. Apply stays visible at the bottom of the active form; Revert clears unapplied field edits.
- Size the shell, choose finishes, and add lean-tos or connected porches.
- Add doors/windows and edit exact wall offsets and elevations.
- Search the scale-object catalog; edit, duplicate, rotate, or delete items.
- Drag objects in Floor plan or 3D edit to arrange them. Drag empty space in 3D to orbit. Preview is for cameras, materials and lighting; Edit layout returns to arranging. View changes preserve your camera.
- Open Planning for footprint/door-access conflicts, selected-object wall clearances, and saved two-point measurements. Nearby edges and centerlines snap while dragging; Planning can turn alignment off.
- Use Layers to hide or lock groups. Locked objects stay selectable for inspection. Reorder objects or assign a different design layer in the item inspector.
- Open Ideas for a footprint wizard or five curated starter layouts, including the night-lit After-hours retreat. Preview first; Apply replaces the design and Undo restores it.
- Open Loft & levels for a configurable mezzanine, stairs, railings, and an upstairs office/lounge/open deck. Switch between ground and upper plans or use the upstairs camera.
- Open Render studio for a GPU view with real wall openings, timber/steel framing, PBR finishes, glazing, shadows and polished floor reflections. Adjust light temperature/brightness/shadow softness, choose detailed or lightweight furnishings, save camera compositions, or export a 2560×1707 PNG.
- Changes autosave in this browser. Use undo/redo while experimenting. Export JSON for a portable backup, PNG for a picture, or a self-contained link to share a copy.

Walk inside for an eye-level perspective with collision, keyboard/touch navigation and reset/exit. Lighting offers day, dusk and night. My designs stores named snapshots with remix, explicit update and recoverable archive on this browser/device; cloud sync is not enabled. The canvas preview uses editable planning dimensions rather than CAD or engineering calculations. Render studio is a raster presentation preview with procedural assets; the supplied photorealistic target, full multi-storey room editing and final-quality rendering remain roadmap milestones. It requires WebGL2; the original planning tools remain available as a fallback. The classic cost estimator remains a separate workflow; it does not yet price the new shell/lean-to/loft settings. Existing classic named saves remain in their original browser storage.

## Product and implementation records

- [UX backlog and queued questions](docs/ux-backlog.md)
- [Design decisions](docs/ux-design.md)
- [Implementation plan](docs/ux-implementation-plan.md)
- [Delivery progress and verification](docs/ux-progress.md)
- [Browser usability audit and fixes](docs/usability-interactions-audit.md)
- [Loft, asset and lighting plan](docs/loft-assets-lighting-plan.md)
- [Detailed furniture sources and licenses](docs/asset-sources.md)
- [Presentation renderer plan](docs/presentation-renderer-plan.md)
- [Immersive delivery plan](docs/immersive-experience-plan.md)
- [Rendering quality target and roadmap](docs/rendering-vision.md)
- [Reference UX audit](docs/reference-ux-audit.md)
- [Public source and license research](docs/reference-source-research.md)
- [Original product roadmap](docs/garage-dreaming-roadmap.md)

## Code map

`designer-model.js` owns validated documents, opening geometry, migration, history and share encoding. `designer-scene.js` renders the 3D model without changing the document. `designer.js` connects controls and pointer interactions. `designer-tools.js` contains input/coordinate helpers. `designer-planning.js` owns warnings, distances, clearances and alignment; `designer-starters.js` owns curated/wizard layouts; `designer-panels.js` renders their semantic controls. `designer-walk.js` owns camera/collision/perspective rendering, `designer-library.js` owns atomic named-snapshot storage, and `designer-experience-panels.js` supplies their controls. `designer-presentation.js` is the GPU adapter; `designer-architecture.js`, `designer-furnishings.js` and `designer-vehicles.js` emit dimensioned scene primitives. `designer-loft.js` builds the upper level, `designer-assets.js` loads the local CC0 models, and `designer-light-rig.js` supplies bounded area/practical lights. Pinned Three.js runtime/license live in `vendor/three`. Tests use Node's built-in runner; no browser package is required for the automated suite. Desktop and mobile browser verification is recorded separately in the progress document.
