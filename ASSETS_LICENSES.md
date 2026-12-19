# ROVANT V43 · Asset register
Three.js r160 is bundled unmodified in vendor/build/three.module.min.js. Copyright Three.js Authors, MIT. The notice is included in vendor/LICENSE.

## Poly Haven
The textures below are distributed under [CC0 1.0](https://polyhaven.com/license). Commercial use and redistribution are permitted, with no required attribution. The links credit the original assets. The source downloads were checked against the digests in the Poly Haven files API. Only local WebP derivatives ship in the game.

- [Kloofendal 48d Partly Cloudy Pure Sky](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) → day.webp. Tonemapped panorama resized to 2048×1024, encoded as WebP. Cloud opacity and atmospheric colour are shaded at runtime.

## Existing and in-project art
The original project supplies rovant.png and its ROVANT identity. Their use here is limited to this game. No additional rights to the existing project art are granted by this register. All other new meshes and effects are constructed in the game code unless listed above. No third-party game models, music, screenshots or reference-image backdrops were imported.

### Ground atlas
Each source uses the same CC0 terms. The atlas combines eight 512-pixel cells from [Grass Ground](https://polyhaven.com/a/grass_ground), [Withered Grass](https://polyhaven.com/a/withered_grass), [Brown Mud Rocks 01](https://polyhaven.com/a/brown_mud_rocks_01), [Gravel Ground 01](https://polyhaven.com/a/gravel_ground_01), [Rock Face 03](https://polyhaven.com/a/rock_face_03) including its OpenGL normals, [Coast Sand 01](https://polyhaven.com/a/coast_sand_01) and [Snow 01](https://polyhaven.com/a/snow_01). The grass normal is also downsampled separately to field-normal.webp. Blending and tints are applied at runtime.
- [rock_face_03](https://polyhaven.com/a/rock_face_03) · Poly Haven CC0 · cliff.webp · diff map, resized 512² WebP · no attribution required.
- [bark_brown_01](https://polyhaven.com/a/bark_brown_01) · Poly Haven CC0 · bark.webp · diff map, resized 512² WebP · no attribution required.
- [asphalt_02](https://polyhaven.com/a/asphalt_02) · Poly Haven CC0 · asphalt.webp · diff map, resized 512² WebP · no attribution required.
- [asphalt_02](https://polyhaven.com/a/asphalt_02) · Poly Haven CC0 · road-normal.webp · nor_gl map, resized 512² WebP · no attribution required.
- [clay_roof_tiles_02](https://polyhaven.com/a/clay_roof_tiles_02) · Poly Haven CC0 · tiles.webp · diff map, resized 512² WebP · no attribution required.
- [plastered_wall_02](https://polyhaven.com/a/plastered_wall_02) · Poly Haven CC0 · stucco.webp · diff map, resized 512² WebP · no attribution required.
- [wood_floor](https://polyhaven.com/a/wood_floor) · Poly Haven CC0 · oak.webp · diff map, resized 512² WebP · no attribution required.
- [brick_wall_003](https://polyhaven.com/a/brick_wall_003) · Poly Haven CC0 · bricks.webp · diffuse map, resized 512² WebP · no attribution required.

## V43 · Field detail

[Grass Ground](https://polyhaven.com/a/grass_ground), [Rock Face 03](https://polyhaven.com/a/rock_face_03), [Brown Mud Rocks 01](https://polyhaven.com/a/brown_mud_rocks_01) from Poly Haven, CC0 1.0. 1k roughness maps checked against the source manifest and packed in the RGB channels of rough.webp at 512². No attribution required. Plant cards, branch patterns and field meshes generated locally.

### Scout model and animation
- [MakeHuman HM08](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj) and [young adult male target](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/targets/macrodetails/caucasian-male-young.target). Both source headers explicitly dedicate these assets to [CC0](https://creativecommons.org/publicdomain/zero/1.0/) in September 2020. Data Collection AB, Joel Palmius, Jonas Hauquier, original target by Manuel Bastioni. Attribution optional. Morph applied, scaled to metres, reshaped, clothed, equipped, rigged with custom skin weights and exported as models/scout.glb. Pack and locomotion authored in avatar.js.
- Three.js r160 examples/jsm [GLTFLoader](https://github.com/mrdoob/three.js/blob/r160/examples/jsm/loaders/GLTFLoader.js), [BufferGeometryUtils](https://github.com/mrdoob/three.js/blob/r160/examples/jsm/utils/BufferGeometryUtils.js), [SkeletonUtils](https://github.com/mrdoob/three.js/blob/r160/examples/jsm/utils/SkeletonUtils.js) under vendor. MIT, notice in vendor/LICENSE. Trailing whitespace trimmed.

Source checksums (SHA-256) for future art passes

| Source | SHA-256 |
| --- | --- |
| HM08 base.obj | `8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c` |
| caucasian-male-young.target | `70e228ba7164737dae664454394536fc5935fa48d333c1a97d77e2dc6eacc5f5` |

Vehicle bodywork, wheels, portable equipment and weapons in V43 use original in-project geometry, vertex colours and shaders. They introduce no asset downloads or runtime services.

- `textures/arrival.webp` إعادة ترميز محلية لصورة المشروع الأصلية `rovant.png` بدقة 1672×941، بنفس حقوق الأصل وبدون مصدر خارجي.
- Scout GLB retains the MakeHuman base license above. Added a per-vertex garment index to the clothed mesh. Field vest, eyewear, stitching and fabric patterns are original project geometry and shader code.

### Field fleet and lobby
All five expedition bodies, glazing, tyres and trim in `expedition.js` are original procedural meshes and shader effects authored for ROVANT. The five user-supplied reference images guided art direction only. No reference photographs or third-party vehicle assets are packaged. The illustrated hangar, garment thumbnails and lobby controls are drawn locally using Canvas and inline SVG.
