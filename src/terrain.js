import { createNoise2D } from 'simplex-noise';
import { CHUNK_SIZE, WORLD_HEIGHT, BASE_HEIGHT, TERRAIN_AMPLITUDE, TERRAIN_OCTAVES, TERRAIN_LACUNARITY, TERRAIN_PERSISTENCE } from './constants.js';
import { BlockType } from './blocks.js';

export function createTerrainGenerator(seed = 42) {
  // Simple seeded PRNG for simplex-noise
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  const rng = mulberry32(seed);
  const noise2D = createNoise2D(rng);

  function fbm(x, z) {
    let value = 0;
    let amplitude = 1;
    let frequency = 0.01;
    let maxAmp = 0;

    for (let i = 0; i < TERRAIN_OCTAVES; i++) {
      value += noise2D(x * frequency, z * frequency) * amplitude;
      maxAmp += amplitude;
      amplitude *= TERRAIN_PERSISTENCE;
      frequency *= TERRAIN_LACUNARITY;
    }

    return value / maxAmp; // Normalize to [-1, 1]
  }

  function getHeight(wx, wz) {
    const n = fbm(wx, wz);
    return Math.floor(BASE_HEIGHT + n * TERRAIN_AMPLITUDE);
  }

  function fillChunk(chunk) {
    const worldX = chunk.cx * CHUNK_SIZE;
    const worldZ = chunk.cz * CHUNK_SIZE;

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        const wx = worldX + lx;
        const wz = worldZ + lz;
        const height = getHeight(wx, wz);
        const clampedHeight = Math.min(height, WORLD_HEIGHT - 1);

        for (let ly = 0; ly <= clampedHeight; ly++) {
          let blockType;

          if (ly === 0) {
            blockType = BlockType.BEDROCK;
          } else if (ly === clampedHeight) {
            // Top block
            if (height <= BASE_HEIGHT - 4) {
              blockType = BlockType.SAND;
            } else {
              blockType = BlockType.GRASS;
            }
          } else if (ly >= clampedHeight - 3) {
            // 3 blocks below surface
            if (height <= BASE_HEIGHT - 4) {
              blockType = BlockType.SAND;
            } else {
              blockType = BlockType.DIRT;
            }
          } else {
            blockType = BlockType.STONE;
          }

          chunk.setBlock(lx, ly, lz, blockType);
        }
      }
    }
  }

  return { fillChunk, getHeight };
}
