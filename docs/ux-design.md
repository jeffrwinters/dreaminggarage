# Garage Dreaming interactive designer design

## Intent and assumptions

Deliver the first ten outcomes in `ux-backlog.md`, using the reference designer's live-model workflow. The user explicitly asked to proceed and queue questions. The defaults and limitations below are implementation calls.

## Approach

Extend the existing static site with a modular, dependency-free vanilla JavaScript designer at `dreamer.html`. Preserve the previous planner as `classic.html`, including its cost/AI endpoint workflow and old local saves. This avoids deleting working functionality while allowing a coherent new workspace. A separate document model owns normalization, opening placement, extensions, serialization, and history; a renderer owns scene projection and drawing; a controller owns DOM and pointer interactions.

A WebGL rebuild would improve eventual realism but introduce a dependency/asset pipeline before core editing behavior is proven. Patching all features into the compressed original inline script would make state and undo harder to validate. We choose modular canvas rendering for this delivery.

## User experience

Header: home, plan/3D, undo/redo, save and share. Left: Building, Finishes, Openings, Objects, Extensions, Save. Right/within panel: object selection and precise inspector. Canvas: camera tools, orientation presets, view mode and short interaction guidance. Mobile uses a closable editing drawer with reachable controls. Inputs have labels, validation, visible focus and readable errors. Selection also works from an HTML object list.

Plan mode supports direct object dragging. In 3D, scene hit regions select objects while drag in orbit mode moves the camera; precise edits use the inspector. Visibility modes are exterior, roof-off, framing, and interior cutaway. The interior cutaway exposes contents from above; immersive walking is UX-16.

## Contracts and constraints

- Document: `{version: 2, state, items}`. State extends old `shopW`, `shopD`, `lotW`, `lotD`, `labels`, `snap`, and `cost` with height, roof, colors, surroundings and lean-tos.
- Objects retain `t,x,y,w,h,layer,text,color`; openings additionally use `wall,offset,openingHeight,sill`. Unknown types and invalid numbers are rejected on import. Legacy planner documents migrate.
- Model changes are validated atomically, recorded in bounded history, redrawn, and autosaved. Camera/selection do not enter model history.
- Imported or shared documents are validated before replacing current work. Storage failures never erase the in-memory document.
- DOM text is escaped; user names never become executable markup. Share URLs contain data only, and no server calls.
- Existing static hosting remains sufficient. No production deployment in this task. Classic estimator stays accessible.

## Verification

Node's built-in test runner exercises normalization, opening geometry, schema validation, history branching, share round trips and renderer geometry. Browser checks exercise the end-to-end workflow at desktop and mobile sizes, persistence, camera changes, editing and invalid input. Final fresh review checks data loss, typing shortcuts, imported markup, geometry at extreme valid sizes, and mobile access.
