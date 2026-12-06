# Enemy art and articulated models

Original artwork generated with the built-in ImageGen tool on 2026-12-05.

`enemy-design-reference.png` is the visual reference sheet. `enemy-atlas.png` is the transparent front-view atlas used by the live game and theme previews. No franchise characters or logos were copied. The bunker and orbital settings are original military-survival and science-fiction interpretations.

## Final prompt set

Reference sheet: wide three-column original enemy sheet on a clean studio backdrop. Each character has a front three-quarter and a small side view. Left: lovable green zombie, large rounded-square head, enormous white eyes, crooked tooth, coral knit beanie, purple varsity shirt, navy trousers, cream sneakers. Center: military infected soldier, gray-green skin, glowing amber eyes, olive helmet and tactical vest, worn charcoal uniform, combat boots. Right: green angular alien with teal/navy segmented space armor, amber visor, cyan chest light, armored gauntlets and boots. Consistent stylized sculpted 3D-rendered aesthetic, practical shapes for articulated game models. Full body, neutral pose, no guns, no text or logos.

Final atlas edit: use the reference designs to produce exactly three full-body front orthographic characters in equal-width columns, on a genuinely transparent background with no ground shadows. Keep the same designs and textures. Symmetric relaxed A pose, separated arms and legs, feet aligned, generous transparent gaps, no objects or text. Rich sculpted shading and bevels; suitable for an articulated 2D sprite rig.

## Implementation and limits

The game uses articulated **2D models**, not 3D meshes. `sprite-models.mjs` stores the source polygons and measured source pivots for each atlas character. Live sprites retain the original artwork and move with a restrained walk bob. Ragdoll nodes are initialized from the same theme-specific pivots, then the head, torso and limb patches follow the simulated joints. These are game art approximations, not exact geometric reconstructions of the reference sheet. The same three-second ragdoll lifetime applies to every theme.
