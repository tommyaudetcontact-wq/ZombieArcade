# Enemy art and articulated models

Original artwork generated with the built-in ImageGen tool on 2026-12-05.

`enemy-design-reference.png` is the visual reference sheet. `enemy-atlas.png` is the transparent front-view atlas used by the live game and theme previews. No franchise characters or logos were copied. The bunker and orbital settings are original military-survival and science-fiction interpretations.

## Final prompt set

Reference sheet: wide three-column original enemy sheet on a clean studio backdrop. Each character has a front three-quarter and a small side view. Left: lovable green zombie, large rounded-square head, enormous white eyes, crooked tooth, coral knit beanie, purple varsity shirt, navy trousers, cream sneakers. Center: military infected soldier, gray-green skin, glowing amber eyes, olive helmet and tactical vest, worn charcoal uniform, combat boots. Right: green angular alien with teal/navy segmented space armor, amber visor, cyan chest light, armored gauntlets and boots. Consistent stylized sculpted 3D-rendered aesthetic, practical shapes for articulated game models. Full body, neutral pose, no guns, no text or logos.

Final atlas edit: use the reference designs to produce exactly three full-body front orthographic characters in equal-width columns, on a genuinely transparent background with no ground shadows. Keep the same designs and textures. Symmetric relaxed A pose, separated arms and legs, feet aligned, generous transparent gaps, no objects or text. Rich sculpted shading and bevels; suitable for an articulated 2D sprite rig.

## Implementation and limits

The game uses articulated **2D models**, not 3D meshes. `sprite-models.mjs` stores the source polygons and measured source pivots for each atlas character. Live sprites retain the original artwork and move with a restrained walk bob. Ragdoll nodes are initialized from the same theme-specific pivots, then the head, torso and limb patches follow the simulated joints. These are game art approximations, not exact geometric reconstructions of the reference sheet. The same three-second ragdoll lifetime applies to every theme.

## Bosses and flyers (2026-12-07)

Built-in ImageGen generated `special-enemies-reference.png`, a three-column/two-row atlas: bulky cartoon zombie boss in beanie and purple varsity jacket; olive-armored infected military commander; teal/navy alien juggernaut with cyan reactor; and a corresponding nimble winged enemy for each theme. Full front-view silhouettes, clear cell margins, no gore. A second ImageGen edit removed backdrop/grid/shadows while preserving the six designs and their positions, producing `special-enemies.png` used by the game.

Final prompt set: original sculpted game sprites, three bulky bosses on the top row and three flying creatures on the bottom, coordinated theme palettes, full bodies and wings visible, no text, separated cells. Background-removal edit: change only the backdrop, keep each character and the atlas layout unchanged, replace background pixels with transparent alpha, preserve feet and wing tips. `enemies.mjs` defines each model’s head, torso, arm/wing and leg masks and source pivots. Boss and flyer deaths use the same thirteen-node articulated physics as normal enemies, with theme-specific sprite patches.
