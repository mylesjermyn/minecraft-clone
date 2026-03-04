import * as THREE from 'three';
import { CHUNK_SIZE, WORLD_HEIGHT, RENDER_DISTANCE } from './constants.js';
import { BlockType } from './blocks.js';
import { Chunk } from './chunk.js';
import { createTerrainGenerator } from './terrain.js';
import { decorateChunk } from './tree-generator.js';

export class World {
  constructor(scene, material, seed = 42) {
    this.scene = scene;
    this.material = material;
    this.chunks = new Map();
    this.terrain = createTerrainGenerator(seed);
  }

  _key(cx, cz) {
    return `${cx},${cz}`;
  }

  getChunk(cx, cz) {
    return this.chunks.get(this._key(cx, cz)) || null;
  }

  getBlock(wx, wy, wz) {
    if (wy < 0 || wy >= WORLD_HEIGHT) return BlockType.AIR;
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cz = Math.floor(wz / CHUNK_SIZE);
    const chunk = this.getChunk(cx, cz);
    if (!chunk) return BlockType.AIR;
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    return chunk.getBlock(lx, wy, lz);
  }

  setBlock(wx, wy, wz, type) {
    if (wy < 0 || wy >= WORLD_HEIGHT) return;
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cz = Math.floor(wz / CHUNK_SIZE);
    const chunk = this.getChunk(cx, cz);
    if (!chunk) return;
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const lz = ((wz % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    chunk.setBlock(lx, wy, lz, type);

    // Also dirty neighboring chunks if block is on a chunk border
    if (lx === 0) this._dirtyChunk(cx - 1, cz);
    if (lx === CHUNK_SIZE - 1) this._dirtyChunk(cx + 1, cz);
    if (lz === 0) this._dirtyChunk(cx, cz - 1);
    if (lz === CHUNK_SIZE - 1) this._dirtyChunk(cx, cz + 1);
  }

  _dirtyChunk(cx, cz) {
    const chunk = this.getChunk(cx, cz);
    if (chunk) chunk.dirty = true;
  }

  update(playerX, playerZ) {
    const pcx = Math.floor(playerX / CHUNK_SIZE);
    const pcz = Math.floor(playerZ / CHUNK_SIZE);

    // Load needed chunks
    const needed = new Set();
    for (let dx = -RENDER_DISTANCE; dx <= RENDER_DISTANCE; dx++) {
      for (let dz = -RENDER_DISTANCE; dz <= RENDER_DISTANCE; dz++) {
        const cx = pcx + dx;
        const cz = pcz + dz;
        const key = this._key(cx, cz);
        needed.add(key);

        if (!this.chunks.has(key)) {
          const chunk = new Chunk(cx, cz);
          this.terrain.fillChunk(chunk);
          decorateChunk(chunk, this.terrain.getHeight);
          this.chunks.set(key, chunk);
        }
      }
    }

    // Unload distant chunks
    for (const [key, chunk] of this.chunks) {
      if (!needed.has(key)) {
        chunk.dispose();
        this.chunks.delete(key);
      }
    }

    // Rebuild dirty meshes (limit per frame)
    let rebuilt = 0;
    const getWorldBlock = (wx, wy, wz) => this.getBlock(wx, wy, wz);

    for (const chunk of this.chunks.values()) {
      if (chunk.dirty && rebuilt < 4) {
        const mesh = chunk.buildMesh(this.material, getWorldBlock);
        if (mesh && !mesh.parent) {
          this.scene.add(mesh);
        }
        rebuilt++;
      }
    }
  }

  getTerrainHeight(wx, wz) {
    return this.terrain.getHeight(wx, wz);
  }
}
