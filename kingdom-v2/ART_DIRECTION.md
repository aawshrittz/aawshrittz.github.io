# The Kingdom of Ashes — art direction (v2)

## Look
- Painterly anime fantasy, side-on 2D. Clean outlines, soft cel shading, gentle rim light.
- A warm dusk palette for the world, deep violet shadows, gold for magic and treasure, ember orange for fire.
- Characters are original. Nothing is copied from existing games or artwork.

## Palette
| role | colour | use |
|---|---|---|
| ink | #1b1024 | outlines, deep shadow, panels |
| panel | #2a1838 | menu and dialogue panels |
| edge | #f2d7ff | panel borders |
| gold | #ffd23f | titles, treasure, prompts |
| pink | #ff8fb8 | Aishal, hearts, highlights |
| ember | #ff6a3d | fire, enemy sparks |
| forest | #3f7a3a / moss #6fae4f | grass and trees |
| dirt | #6e4a2a | ground and platforms |
| cave | #17111f | cave walls |
| crack | #5c5468 | cracked stone |

## Characters (sprite sheets)
- Source frames about 600 px tall, facing right, on a plain green (#00FF00) or flat light background.
- Consistent outfit and colours in every frame. Generate the base character first, then each pose from it.
- Required states (see `js/hero.js`): idle, run (4 frames), jump, fall, attack (2 frames), hurt, inhale, eat, dead.
- Aawshrit: small, brave male knight, spiky brown hair, silver armour, red cape, gold belt, short sword.
- Aishal: kind girl, long dark hair, bright pink dress, gold tiara.
- King Kirito: evil bearded king, dark royal outfit, intimidating crown, sinister expression.

## Environments (Level 1: The Forgotten Forest)
- Layers: sky, far hills, mid trees, near trees, foreground. Each tileable and 480 px wide at this screen size.
- Forest: golden dusk light, blackened trunks, ember moss.
- Village (Warden Maro): wooden huts and a campfire near the road.
- Cave: dark walls, cracked stone walls, ember glow in the cracks.
- Boss arena: scorched ground, roots breaking through, the Ashroot Guardian's ember heart.

## Monsters and boss
- Mossling: mossy stone creature that walks.
- Ember Slime: bouncing ember blob.
- Ember Bat: flying ember bat, swoops at you.
- Ashroot Guardian: burnt tree boss with an ember heart. Attacks: stomp (ground shock), spit (three fireballs), roots (spikes under you).

## Asset manifest
Every image is listed in `js/config.js`. Each entry is either a real file or a marked PLACEHOLDER, which the game draws in code with stripes so it is obvious. Replacing an entry swaps the artwork without changing gameplay.

## Current status
- Aawshrit: the two original low-resolution frames (idle, run1) are used temporarily. The higher-resolution sheet replaces them when image generation works again.
- Everything else is a PLACEHOLDER.
