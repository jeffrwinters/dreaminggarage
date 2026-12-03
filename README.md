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

- Size the shell, choose finishes, and add lean-tos.
- Add doors/windows and edit exact wall offsets and elevations.
- Search the scale-object catalog; edit, duplicate, rotate, or delete items.
- Use Floor plan to drag objects; use 3D to orbit and inspect exterior, roof-off, framing, or interior cutaway views.
- Open Planning for footprint/door-access conflicts, selected-object wall clearances, and saved two-point measurements. Nearby edges and centerlines snap while dragging; Planning can turn alignment off.
- Use Layers to hide or lock groups. Locked objects stay selectable for inspection. Reorder objects or assign a different design layer in the item inspector.
- Open Ideas for a footprint wizard or four curated starter layouts. Preview first; Apply replaces the design and Undo restores it.
- Changes autosave in this browser. Use undo/redo while experimenting. Export JSON for a portable backup, PNG for a picture, or a self-contained link to share a copy.

The interior is a cutaway planning view, not a first-person walkthrough. The model uses axonometric canvas rendering and editable planning dimensions rather than CAD or engineering calculations. The classic cost estimator remains a separate workflow; it does not yet price the new shell/lean-to settings. Existing classic named saves remain in their original browser storage.

## Product and implementation records

- [UX backlog and queued questions](docs/ux-backlog.md)
- [Design decisions](docs/ux-design.md)
- [Implementation plan](docs/ux-implementation-plan.md)
- [Delivery progress and verification](docs/ux-progress.md)
- [Original product roadmap](docs/garage-dreaming-roadmap.md)

## Code map

`designer-model.js` owns validated documents, opening geometry, migration, history and share encoding. `designer-scene.js` renders the 3D model without changing the document. `designer.js` connects controls and pointer interactions. `designer-tools.js` contains input/coordinate helpers. `designer-planning.js` owns warnings, distances, clearances and alignment; `designer-starters.js` owns curated/wizard layouts; `designer-panels.js` renders their semantic controls. Tests use Node's built-in runner; no browser package is required for the automated suite. Desktop and mobile browser verification is recorded separately in the progress document.
