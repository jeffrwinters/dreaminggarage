# Public source and rendering references

Verified 2026-12-02 against primary vendor, repository, license and documentation sources. Research only: no external code/assets copied, packages installed, images generated, or user reference images uploaded. Repository branches and upstream requirements can change; pin and recheck selected revisions before adoption.

## Exact QSI builder

The [supplied QSI design](https://qsi.custom3dbuilder.com/?id=uydcNnmeHTYMwe4&dt=2026-07-16) could not be read by the web text tool. No exact-project public repository or source download was found in this search. That is an availability finding, not proof that the code is proprietary or that source licensing cannot be arranged.

[ON THE Z's official site](https://onthez.com/) offers custom built configurators and 3D designers through a quote/contact process. The inspected public page contains no source download or public software license. Vendor-specific licensing remains unconfirmed.

The [Worldwide Steel designer](https://www.worldwidesteelbuildings.com/designer/) credits ON THE Z and exposes numeric opening coordinates from building center, North wall and ground; opening dimensions; door swing/rotation; porch dimensions; and separate quote/share/save-email flows. The page says it is a development version. [Waynes Building Supply's designer](https://waynesbuildingsupply.custom3dbuilder.com/) corroborates touch gestures and contextual door/window editing. These are useful follow-up audit targets, not verified omissions in QSI: precise opening placement, persistent direction labels, handing, editable extensions, and clear save/share/quote outcomes.

## Building/editor source references

| Project | Verified license and source | Relevance and limits |
|---|---|---|
| [Smart Carport](https://github.com/jacktoptal/smart-carport) | [GPL-3.0 license](https://github.com/jacktoptal/smart-carport/blob/master/LICENSE); README specifies GPL-3.0-or-later. Actual source verified at [generator.js](https://github.com/jacktoptal/smart-carport/blob/master/client/static_src/generators/generator.js), [useConfigSync.js](https://github.com/jacktoptal/smart-carport/blob/master/client/static_src/hooks/useConfigSync.js), [building.py](https://github.com/jacktoptal/smart-carport/blob/master/api/configurations/utils/building.py). | Closest domain fit: procedural garage/carport/barn subassemblies, lean-tos, openings and saved configurations. Reference patterns before considering copying. GPL compatibility requires review before incorporation. Three commits displayed; latest default-branch commit June 18, 2026, verified through GitHub API. Limited history does not establish production maturity. |
| [Aedifex](https://github.com/TangSY/aedifex) | [MIT license](https://github.com/TangSY/aedifex/blob/main/LICENSE). [README](https://github.com/TangSY/aedifex/blob/main/README.md); actual [scene store](https://github.com/TangSY/aedifex/blob/main/packages/core/src/store/use-scene.ts). | Best modern architectural editor reference here: typed scene graph, undo/redo, constrained placement, doors/windows, lean-tos, 2D/3D views and ghost previews. Broader than the garage planner; WebGPU requirements need evaluation. [Latest verified commit](https://github.com/TangSY/aedifex/commit/198dfe55f6912fcb333962396d92c84bd754af87) Dec. 1, 2026. |
| [Blueprint3D](https://github.com/furnishup/blueprint3d) | [MIT license](https://github.com/furnishup/blueprint3d/blob/master/LICENSE.txt); actual [floorplan.ts](https://github.com/furnishup/blueprint3d/blob/master/src/model/floorplan.ts). | Useful historical separation of floorplan model, 2D editor and 3D item placement. Interior planning rather than parametric garage shells. [README](https://github.com/furnishup/blueprint3d/blob/master/README.md) acknowledges prototype/refactoring and test gaps. Latest default-branch commit July 10, 2016, verified through GitHub API. Prefer patterns over adopting its old stack. |

Excluded from reusable open-source candidates: [ArcaneSK/cabinet-configurator-interface](https://github.com/ArcaneSK/cabinet-configurator-interface) is publicly readable, but its README labels the license **Private**. Its interactions can inform a UX comparison; no reuse permission was verified.

## Rendering source and license checks

| Component | Primary evidence | Proposed role and tradeoff |
|---|---|---|
| Three.js | [MIT license](https://github.com/mrdoob/three.js/blob/dev/LICENSE); [material source](https://github.com/mrdoob/three.js/blob/dev/src/materials/MeshPhysicalMaterial.js); [official material documentation](https://threejs.org/docs/pages/MeshPhysicalMaterial.html) | Candidate GPU/PBR preview adapter. Physical materials support clearcoat for car paint/wet surfaces and transmission for glass, at additional rendering cost. Environment lighting matters. A PBR material alone does not supply realistic interior indirect illumination. |
| three-gpu-pathtracer | [MIT license](https://github.com/gkjohnson/three-gpu-pathtracer/blob/main/LICENSE); [current README and examples](https://github.com/gkjohnson/three-gpu-pathtracer/blob/main/README.md); [source tree](https://github.com/gkjohnson/three-gpu-pathtracer/tree/main/src) | Optional browser quality mode after the scene exists. Current main requires **WebGPU**, warns of unstable BVH APIs and recommends locking three-mesh-bvh. It supports Standard/Physical materials; punctual lights require MIS and emissive surfaces lack MIS. Progressive sampling means a quality/wait-time tradeoff. Do not assume older WebGL integration examples match current main. |
| Blender application | [Official source mirror](https://github.com/blender/blender), [COPYING](https://github.com/blender/blender/blob/main/COPYING), [referenced GPL text](https://github.com/blender/blender/blob/main/doc/license/GPL-license.txt), [background rendering manual](https://docs.blender.org/manual/en/latest/advanced/command_line/render.html) | Optional offline still worker using Blender/Cycles. CLI background rendering is documented. This adds a render queue, GPU/CPU provisioning, job progress, cancellation, asset storage and reproducibility work. Blender's application license is GPL; avoid treating it as MIT merely because the renderer has a different license. |
| Standalone Cycles | [Official repository](https://projects.blender.org/blender/cycles), [official GitHub mirror](https://github.com/blender/cycles), [Apache-2.0 license](https://github.com/blender/cycles/blob/main/LICENSE) | Separate renderer integration is possible; upstream documents standalone application and Hydra builds. It avoids requiring the whole Blender UI but entails more scene/material translation and build/runtime work. Blender's existing scene tooling makes a Blender worker the simpler first offline experiment. |

Software licenses do not establish rights to vehicle models, furniture, textures or HDR environments. Track each selected asset's source, license, attribution, scale and redistribution rules in a manifest.

## Architecture recommendation

Keep the present planner and finish its interaction work. The next rendering milestone should be a small scene-adapter experiment, not a wholesale editor migration:

1. Normalize the saved design once; create a versioned scene description with explicit units, coordinate axes, stable object IDs, real dimensions, transforms and material slots.
2. Derive existing canvas geometry and a future Three.js scene from that description. Never independently reconstruct the floorplan from a beauty image.
3. Use GPU raster rendering while editing, then optionally accumulate path-traced samples when the camera stops. Retain a planning fallback for unsupported devices. Test one exterior night camera and one interior camera on the same saved revision.
4. Export a geometry/material/camera package for an optional offline worker. Three.js [GLTFExporter](https://threejs.org/docs/pages/GLTFExporter.html) supports GLB, cameras, punctual lights and multiple PBR extensions. Treat GLB as delivery geometry; retain design semantics, renderer-specific area lights, environment, exposure and quality settings in a sidecar manifest. Verify material/light round trips rather than assuming pixel-equivalent output.
5. Only select render hosting after measuring representative scene memory, output resolution, acceptable latency and per-image cost. No service or account is selected by this research.

This direction is an engineering recommendation based on the documented capabilities above. It does not claim the desired image quality is available in the current canvas preview.

## Current model gaps for the reference quality target

Inspection of `designer-model.js` and `designer-scene.js` shows a useful starting point: validated shell dimensions, roof pitch/type, openings with offset/height/sill, lean-tos, porches, item footprints, procedural scene geometry and coarse day/dusk/night toggles. The scene already sketches framing, vehicles and fixtures. The remaining gap is editable, reproducible detail rather than just adding a rendering library:

- **Identity and transforms:** general items currently normalize type, x/y footprint, width/depth and color. Add persistent IDs, elevation, true height, rotation/scale, asset references and explicit unit/axis metadata.
- **Architecture:** add actual wall assemblies/thickness, partitions and glazing, levels/slabs, stairs, upper-office geometry, truss/post material and section choices, and overhead-door tracks/open state. Office/bath footprint objects do not encode this topology.
- **Materials:** replace color-only slots with material IDs and scale-aware PBR maps/properties, including concrete roughness/wetness, timber grain, metal panels, glazing thickness/transmission and car finishes.
- **Lighting/environment:** current fixtures are procedurally positioned and category toggles control preview shading. Persist fixture placement, orientation, intensity, color temperature and beam shape; add HDR/environment selection, exterior ground and reflection context.
- **Assets:** use licensed detailed car, motorcycle, lounge, kitchen and workshop models with real dimensions, consistent pivots and preview/detail variants. Preserve footprint alignment when swapping detail levels.
- **Cameras and jobs:** persist camera pose, lens, target, exposure, output size, design revision, renderer/version, sample/denoise settings and asset hashes. This makes exterior/interior image sets reproducible and traceable to one design.

These findings extend [the rendering vision](rendering-vision.md); implementation and any source incorporation remain separate work.
