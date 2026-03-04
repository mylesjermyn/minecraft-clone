import { CHUNK_SIZE, WORLD_HEIGHT } from './constants.js';
import { BlockType } from './blocks.js';

const TREE_CELL_SIZE = 7;
const TREE_DENSITY = 0.6;
const MIN_TRUNK = 3;
const MAX_TRUNK = 5;
const TREE_MARGIN = 3; // scan beyond chunk edges for cross-boundary trees

// Deterministic hash for tree placement
function hash(x, z) {
  let h = (x * 374761393 + z * 668265263) ^ 0x12345678;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return (h >>> 0) / 4294967296; // 0..1
}

function hashInt(x, z, salt) {
  let h = (x * 374761393 + z * 668265263 + salt * 1013904223) ^ 0x12345678;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return h >>> 0;
}

function getTreeForCell(cellX, cellZ, getHeight) {
  // Decide if this cell has a tree
  const h = hash(cellX, cellZ);
  if (h > TREE_DENSITY) return null;

  // Pick a position within the cell
  const localX = hashInt(cellX, cellZ, 1) % TREE_CELL_SIZE;
  const localZ = hashInt(cellX, cellZ, 2) % TREE_CELL_SIZE;
  const wx = cellX * TREE_CELL_SIZE + localX;
  const wz = cellZ * TREE_CELL_SIZE + localZ;

  const groundY = getHeight(wx, wz);

  // Skip sand biome (low terrain) and near world height cap
  if (groundY <= 20) return null;
  if (groundY + MAX_TRUNK + 3 >= WORLD_HEIGHT - 1) return null;

  // Trunk height from hash
  const trunkHeight = MIN_TRUNK + (hashInt(cellX, cellZ, 3) % (MAX_TRUNK - MIN_TRUNK + 1));

  return { wx, wz, groundY, trunkHeight };
}

function setIfInChunk(chunk, wx, wy, wz, blockType) {
  const chunkWorldX = chunk.cx * CHUNK_SIZE;
  const chunkWorldZ = chunk.cz * CHUNK_SIZE;
  const lx = wx - chunkWorldX;
  const lz = wz - chunkWorldZ;

  if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE) return;
  if (wy < 0 || wy >= WORLD_HEIGHT) return;

  // Only overwrite AIR
  if (chunk.getBlock(lx, wy, lz) !== BlockType.AIR) return;

  chunk.setBlock(lx, wy, lz, blockType);
}

function placeTree(chunk, wx, wz, groundY, trunkHeight) {
  const topY = groundY + trunkHeight;

  // Trunk
  for (let y = groundY + 1; y <= topY; y++) {
    setIfInChunk(chunk, wx, y, wz, BlockType.WOOD);
  }

  // Canopy: 5x5 layer at topY and topY-1
  for (let dy = -1; dy <= 0; dy++) {
    const y = topY + dy;
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        if (dx === 0 && dz === 0 && dy >= -1) continue; // trunk position (already wood)
        setIfInChunk(chunk, wx + dx, y, wz + dz, BlockType.LEAVES);
      }
    }
  }

  // 3x3 layer at topY+1
  for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
      setIfInChunk(chunk, wx + dx, topY + 1, wz + dz, BlockType.LEAVES);
    }
  }

  // 1x1 top at topY+2
  setIfInChunk(chunk, wx, topY + 2, wz, BlockType.LEAVES);
}

export function decorateChunk(chunk, getHeight) {
  const chunkWorldX = chunk.cx * CHUNK_SIZE;
  const chunkWorldZ = chunk.cz * CHUNK_SIZE;

  // Determine which tree cells could affect this chunk (including margin)
  const minWX = chunkWorldX - TREE_MARGIN;
  const maxWX = chunkWorldX + CHUNK_SIZE - 1 + TREE_MARGIN;
  const minWZ = chunkWorldZ - TREE_MARGIN;
  const maxWZ = chunkWorldZ + CHUNK_SIZE - 1 + TREE_MARGIN;

  const minCellX = Math.floor(minWX / TREE_CELL_SIZE);
  const maxCellX = Math.floor(maxWX / TREE_CELL_SIZE);
  const minCellZ = Math.floor(minWZ / TREE_CELL_SIZE);
  const maxCellZ = Math.floor(maxWZ / TREE_CELL_SIZE);

  for (let cx = minCellX; cx <= maxCellX; cx++) {
    for (let cz = minCellZ; cz <= maxCellZ; cz++) {
      const tree = getTreeForCell(cx, cz, getHeight);
      if (tree) {
        placeTree(chunk, tree.wx, tree.wz, tree.groundY, tree.trunkHeight);
      }
    }
  }
}
