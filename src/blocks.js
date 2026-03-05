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

// Unified block registry — single source of truth
// Face order: +Y (top), -Y (bottom), +Z (front), -Z (back), -X (left), +X (right)
export const BLOCK_REGISTRY = {
  [BlockType.GRASS]:       { name: 'Grass',        solid: true, placeable: true,  color: '#5a8c28', faces: [T.GRASS_TOP, T.DIRT, T.GRASS_SIDE, T.GRASS_SIDE, T.GRASS_SIDE, T.GRASS_SIDE] },
  [BlockType.DIRT]:        { name: 'Dirt',         solid: true, placeable: true,  color: '#8b6914', faces: [T.DIRT, T.DIRT, T.DIRT, T.DIRT, T.DIRT, T.DIRT] },
  [BlockType.STONE]:       { name: 'Stone',        solid: true, placeable: true,  color: '#888888', faces: [T.STONE, T.STONE, T.STONE, T.STONE, T.STONE, T.STONE] },
  [BlockType.WOOD]:        { name: 'Wood',         solid: true, placeable: true,  color: '#6b4c2a', faces: [T.WOOD_TOP, T.WOOD_TOP, T.WOOD_SIDE, T.WOOD_SIDE, T.WOOD_SIDE, T.WOOD_SIDE] },
  [BlockType.SAND]:        { name: 'Sand',         solid: true, placeable: true,  color: '#e0c880', faces: [T.SAND, T.SAND, T.SAND, T.SAND, T.SAND, T.SAND] },
  [BlockType.COBBLESTONE]: { name: 'Cobblestone',  solid: true, placeable: true,  color: '#777777', faces: [T.COBBLESTONE, T.COBBLESTONE, T.COBBLESTONE, T.COBBLESTONE, T.COBBLESTONE, T.COBBLESTONE] },
  [BlockType.BEDROCK]:     { name: 'Bedrock',      solid: true, placeable: false, color: '#444444', faces: [T.BEDROCK, T.BEDROCK, T.BEDROCK, T.BEDROCK, T.BEDROCK, T.BEDROCK] },
  [BlockType.LEAVES]:      { name: 'Leaves',       solid: true, placeable: true,  color: '#2d6b1e', faces: [T.LEAVES, T.LEAVES, T.LEAVES, T.LEAVES, T.LEAVES, T.LEAVES] },
  [BlockType.PLANKS]:      { name: 'Planks',       solid: true, placeable: true,  color: '#b89455', faces: [T.PLANKS, T.PLANKS, T.PLANKS, T.PLANKS, T.PLANKS, T.PLANKS] },
  [BlockType.SANDSTONE]:   { name: 'Sandstone',    solid: true, placeable: true,  color: '#d4b86a', faces: [T.SANDSTONE, T.SANDSTONE, T.SANDSTONE, T.SANDSTONE, T.SANDSTONE, T.SANDSTONE] },
  [BlockType.STONE_BRICKS]:{ name: 'Stone Bricks', solid: true, placeable: true,  color: '#888888', faces: [T.STONE_BRICKS, T.STONE_BRICKS, T.STONE_BRICKS, T.STONE_BRICKS, T.STONE_BRICKS, T.STONE_BRICKS] },
};

// Backward-compatible derived exports
export const blockFaces = Object.fromEntries(
  Object.entries(BLOCK_REGISTRY).map(([id, b]) => [id, b.faces])
);

export const BLOCK_NAMES = Object.fromEntries(
  Object.entries(BLOCK_REGISTRY).map(([id, b]) => [id, b.name])
);

export const PLACEABLE_BLOCKS = Object.entries(BLOCK_REGISTRY)
  .filter(([, b]) => b.placeable)
  .map(([id]) => +id);

export function isSolid(blockType) {
  return blockType !== BlockType.AIR && !!BLOCK_REGISTRY[blockType]?.solid;
}
