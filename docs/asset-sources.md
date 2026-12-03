# Curated furniture assets

Downloaded and verified 2026-12-03. These are original Poly Haven glTF 2.0 assets with 1K JPEG PBR textures. No model conversion, geometry edits or texture edits were applied.

## License and source

All three assets are **CC0-1.0**. Poly Haven's [official license declaration](https://polyhaven.com/license) permits commercial use and redistribution without attribution. [CC0 terms](https://creativecommons.org/publicdomain/zero/1.0/). Credit is retained here voluntarily. Per-model `source-manifest.json` files record publisher URLs, authors, dimensions, downloaded file URLs, sizes and original MD5 checksums.

| Model and author | Local entry point | Download size | Measured W × H × D, metres |
|---|---|---:|---|
| [Sofa 02](https://polyhaven.com/a/sofa_02), Kirill Sannikov | `assets/curated/polyhaven/sofa_02/sofa_02_1k.gltf` | 427,171 bytes | 1.80717 × 0.70949 × 0.81775 |
| [Modern Arm Chair 01](https://polyhaven.com/a/modern_arm_chair_01), Vibrant Nordic | `assets/curated/polyhaven/modern_arm_chair_01/modern_arm_chair_01_1k.gltf` | 2,698,032 bytes | 0.82034 × 1.02285 × 0.98656 |
| [Metal Office Desk](https://polyhaven.com/a/metal_office_desk), Ulan Cabanilla | `assets/curated/polyhaven/metal_office_desk/metal_office_desk_1k.gltf` | 1,606,530 bytes | 2.00000 × 0.78750 × 0.94721 |

Total runtime payload: **4,731,733 bytes (4.51 MiB)**, excluding tiny source manifests. Each asset uses its original `.bin` plus relative `textures/*.jpg` files. Keep each folder intact when deploying. The API URLs used to obtain file manifests are `https://api.polyhaven.com/files/<asset-id>`; metadata is `https://api.polyhaven.com/info/<asset-id>`.

The sofa has tufted leather and a carved timber frame. The armchair has a timber frame and separate dark leather cushions. The desk has metal pedestals, drawers and handles; its weathered finish is deliberately industrial. These textured meshes supply detailed surface geometry/materials beyond the procedural planning proxies. Achieved lighting/appearance still depends on integration and the renderer; these downloads alone are not a photorealism guarantee.

## Loader and placement contract

- Load each entry with a standard glTF 2.0 loader. No required glTF extensions, Draco decoder, meshopt decoder or KTX transcoder are declared. External dependencies are local JPEG textures and a binary mesh buffer.
- Native coordinates are **metres, Y-up**. X is model width and Z is depth. Convert uniformly by `1 / 0.3048` for a scene measured in feet. Avoid stretching the model independently along each axis to match an arbitrary footprint.
- Recenter the loaded root using its complete world bounding box: subtract horizontal center `(center.x, center.z)` and bottom `min.y`. Keep actual material and mesh assignments; do not replace all materials with a flat item tint.
- Check front orientation visually during integration. The files contain no semantic front-facing metadata; do not infer front from the sign of a pivot offset. Planning footprints should be centered on the same normalized root and rotated together.
- Use the natural dimensions as the default footprint. Sofa footprint ≈ 5.93 × 2.68 ft, chair ≈ 2.69 × 3.24 ft, desk ≈ 6.56 × 3.11 ft. Heights ≈ 2.33, 3.36 and 2.58 ft respectively.
- For repeated copies, share geometry/textures and clone scene roots. Load on demand; retain the existing planning proxy while loading or after a recoverable failure. A top-down planner need not load these assets until the detailed view is opened.

## Measured original bounds

Bounds are from glTF POSITION accessor bounds with node translation applied. The selected mesh nodes have no rotation/scale/matrix transform requiring additional handling. Values are X/Y/Z in metres.

| Asset | Min | Max |
|---|---|---|
| Sofa | `[-0.903316, 0.000206, -0.477698]` | `[0.903851, 0.709695, 0.340053]` |
| Armchair | `[-0.406809, 0.000382, -0.575452]` | `[0.413536, 1.023234, 0.411110]` |
| Desk | `[-1.000001, 0, -0.469110]` | `[1.000000, 0.787500, 0.478103]` |

## Verification performed

Every downloaded model, mesh buffer and JPEG matched the MD5 in Poly Haven's official file manifest. Each glTF parses as JSON with `asset.version` equal to `2.0`; all referenced buffers/images exist locally, and all required-extension lists are empty. Measured dimensions agree with the publisher metadata after its millimetre-to-metre and Z-up-to-Y-up axis conversion. Renderer loading, visual front orientation, lighting and actual browser appearance remain integration checks.
