// Block type IDs
export const BlockType = {
  AIR: 0,
  GRASS: 1,
  DIRT: 2,
  STONE: 3,
  WOOD: 4,
  SAND: 5,
  COBBLESTONE: 6,
  BEDROCK: 7,
  LEAVES: 8,
  PLANKS: 9,
  SANDSTONE: 10,
  STONE_BRICKS: 11,
};

// Atlas is 4x4 grid of 16px tiles. UV coords reference tile (col, row).
// Each block has faces: [top, bottom, front, back, left, right]
// Each face is [col, row] in the atlas.
const T = {
  GRASS_TOP:    [0, 0],
  GRASS_SIDE:   [1, 0],
  DIRT:         [2, 0],
  STONE:        [3, 0],
  WOOD_TOP:     [0, 1],
  WOOD_SIDE:    [1, 1],
  SAND:         [2, 1],
  COBBLESTONE:  [3, 1],
  BEDROCK:      [0, 2],
  LEAVES:       [1, 2],
  PLANKS:       [2, 2],
  SANDSTONE:    [3, 2],
  STONE_BRICKS: [0, 3],
};

// Face order: +Y (top), -Y (bottom), +Z (front), -Z (back), -X (left), +X (right)
export const blockFaces = {
  [BlockType.GRASS]:       [T.GRASS_TOP, T.DIRT,     T.GRASS_SIDE, T.GRASS_SIDE, T.GRASS_SIDE, T.GRASS_SIDE],
  [BlockType.DIRT]:        [T.DIRT,      T.DIRT,      T.DIRT,       T.DIRT,       T.DIRT,       T.DIRT],
  [BlockType.STONE]:       [T.STONE,     T.STONE,     T.STONE,      T.STONE,      T.STONE,      T.STONE],
  [BlockType.WOOD]:        [T.WOOD_TOP,  T.WOOD_TOP,  T.WOOD_SIDE,  T.WOOD_SIDE,  T.WOOD_SIDE,  T.WOOD_SIDE],
  [BlockType.SAND]:        [T.SAND,      T.SAND,      T.SAND,       T.SAND,       T.SAND,       T.SAND],
  [BlockType.COBBLESTONE]: [T.COBBLESTONE, T.COBBLESTONE, T.COBBLESTONE, T.COBBLESTONE, T.COBBLESTONE, T.COBBLESTONE],
  [BlockType.BEDROCK]:     [T.BEDROCK,   T.BEDROCK,   T.BEDROCK,    T.BEDROCK,    T.BEDROCK,    T.BEDROCK],
  [BlockType.LEAVES]:      [T.LEAVES,    T.LEAVES,    T.LEAVES,     T.LEAVES,     T.LEAVES,     T.LEAVES],
  [BlockType.PLANKS]:      [T.PLANKS,    T.PLANKS,    T.PLANKS,     T.PLANKS,     T.PLANKS,     T.PLANKS],
  [BlockType.SANDSTONE]:   [T.SANDSTONE, T.SANDSTONE, T.SANDSTONE,  T.SANDSTONE,  T.SANDSTONE,  T.SANDSTONE],
  [BlockType.STONE_BRICKS]:[T.STONE_BRICKS, T.STONE_BRICKS, T.STONE_BRICKS, T.STONE_BRICKS, T.STONE_BRICKS, T.STONE_BRICKS],
};

export const PLACEABLE_BLOCKS = [
  BlockType.GRASS,
  BlockType.DIRT,
  BlockType.STONE,
  BlockType.WOOD,
  BlockType.SAND,
  BlockType.COBBLESTONE,
  BlockType.LEAVES,
  BlockType.PLANKS,
  BlockType.SANDSTONE,
];

export const BLOCK_NAMES = {
  [BlockType.GRASS]: 'Grass',
  [BlockType.DIRT]: 'Dirt',
  [BlockType.STONE]: 'Stone',
  [BlockType.WOOD]: 'Wood',
  [BlockType.SAND]: 'Sand',
  [BlockType.COBBLESTONE]: 'Cobblestone',
  [BlockType.LEAVES]: 'Leaves',
  [BlockType.PLANKS]: 'Planks',
  [BlockType.SANDSTONE]: 'Sandstone',
  [BlockType.STONE_BRICKS]: 'Stone Bricks',
};

export function isSolid(blockType) {
  return blockType !== BlockType.AIR;
}
