# Loft, assets and lighting: fifth delivery

User priority: editable upper-level rooms, more realistic assets and better lighting. Questions remain queued; tests stay lean and deployment is authorized after testing.

Approach: extend the existing version2 document and GPU renderer. Add one configurable mezzanine with stairs and an upper office/lounge/open deck; preserve the same dimensions in ground/upper plan, canvas overview and presentation view. A complete multi-storey CAD topology engine would delay this useful milestone and remains later work. Use a small CC0 furniture set with local files/attribution and procedural fallbacks; no paid service, private-image upload or asset-account setup. Add area lighting and adjustable temperature/intensity/softness using the pinned renderer.

Contract: state.loft {enabled:false,x,y,width,depth,elevation:9,roomHeight:7.5,room:'office'|'lounge'|'open',stairs:'left'|'right',railing:'glass'|'steel'}. M.loftLayout(doc) returns normalized platform, stair rectangle (3.5ft wide, steps=ceil(elevation/.6), run=steps*.8), four post coordinates. Enabled platform/stairs must fit building and elevation+roomHeight+.8<=wallHeight. This is planning geometry, not engineered stair/structural design. A dedicated Add loft action raises walls to the needed height; normal invalid edits reject atomically. Upper plan shows loft and room layout; direct model controls edit footprint/position/height. Existing ground-level items remain separate.

Ownership: primary model/controller/plan/asset loading/integration; Agnes designer-loft.js; scene agent designer-light-rig.js and area-light vendor addons; source agent assets/ and docs/asset-sources.md.

- [x] Schema, loft layout helper, lighting settings and saved-state migration; ≤2 focused model checks.
- [x] Agnes platform/stairs/rails/upperroom geometry; ≤2 geometry checks.
- [x] Ground/upper plan switch, editable loft inspector, elevated camera and refreshed inspiration starter.
- [x] CC0 furniture loading with versioned local source manifest, exact footprint placement, fallback, async stale-load/resource handling.
- [x] Area lighting, warm/cool/intensity/softness controls, under-loft illumination; bounded lights/shadows.
- [x] Chrome desktop/mobile: level editing and views, assets, lighting, save/Undo/reload/export; existing suite and lean new checks; review and fix important issues.
- [x] Update backlog/evidence/questions, commit, deploy, verify production.

Queued: multi-room upper-floor editing/loft structure constraints, specific brands/assets, access/clearance standards, asset-memory budgets and final render hosting. Renderer remains a raster preview; no full indirect/path-traced lighting claim.
