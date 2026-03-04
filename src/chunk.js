import * as THREE from 'three';
import { CHUNK_SIZE, WORLD_HEIGHT } from './constants.js';
import { BlockType, blockFaces, isSolid } from './blocks.js';
import { getTileUV } from './textures.js';

export class Chunk {
  constructor(cx, cz) {
    this.cx = cx;
    this.cz = cz;
    this.blocks = new Uint8Array(CHUNK_SIZE * WORLD_HEIGHT * CHUNK_SIZE);
    this.mesh = null;
    this.dirty = true;
  }

  _index(lx, ly, lz) {
    return ly * CHUNK_SIZE * CHUNK_SIZE + lz * CHUNK_SIZE + lx;
  }

  getBlock(lx, ly, lz) {
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || ly < 0 || ly >= WORLD_HEIGHT) {
      return -1; // out of bounds sentinel
    }
    return this.blocks[this._index(lx, ly, lz)];
  }

  setBlock(lx, ly, lz, type) {
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE || ly < 0 || ly >= WORLD_HEIGHT) return;
    this.blocks[this._index(lx, ly, lz)] = type;
    this.dirty = true;
  }

  buildMesh(material, getWorldBlock) {
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    let vertCount = 0;

    const worldX = this.cx * CHUNK_SIZE;
    const worldZ = this.cz * CHUNK_SIZE;

    // Face definitions: direction, normal, vertices (4 corners)
    // Each face: [dx, dy, dz, normal, 4 vertex offsets]
    const faces = [
      // +Y (top)  face index 0
      { dir: [0, 1, 0], corners: [[0,1,1],[1,1,1],[1,1,0],[0,1,0]] },
      // -Y (bottom) face index 1
      { dir: [0, -1, 0], corners: [[0,0,0],[1,0,0],[1,0,1],[0,0,1]] },
      // +Z (front) face index 2
      { dir: [0, 0, 1], corners: [[0,0,1],[1,0,1],[1,1,1],[0,1,1]] },
      // -Z (back) face index 3
      { dir: [0, 0, -1], corners: [[1,0,0],[0,0,0],[0,1,0],[1,1,0]] },
      // -X (left) face index 4
      { dir: [-1, 0, 0], corners: [[0,0,0],[0,0,1],[0,1,1],[0,1,0]] },
      // +X (right) face index 5
      { dir: [1, 0, 0], corners: [[1,0,1],[1,0,0],[1,1,0],[1,1,1]] },
    ];

    for (let ly = 0; ly < WORLD_HEIGHT; ly++) {
      for (let lz = 0; lz < CHUNK_SIZE; lz++) {
        for (let lx = 0; lx < CHUNK_SIZE; lx++) {
          const blockType = this.getBlock(lx, ly, lz);
          if (blockType === BlockType.AIR) continue;

          const wx = worldX + lx;
          const wz = worldZ + lz;

          for (let f = 0; f < 6; f++) {
            const face = faces[f];
            const nx = lx + face.dir[0];
            const ny = ly + face.dir[1];
            const nz = lz + face.dir[2];

            // Check neighbor - use local if in bounds, otherwise world lookup
            let neighbor;
            if (nx >= 0 && nx < CHUNK_SIZE && nz >= 0 && nz < CHUNK_SIZE && ny >= 0 && ny < WORLD_HEIGHT) {
              neighbor = this.getBlock(nx, ny, nz);
            } else if (ny < 0 || ny >= WORLD_HEIGHT) {
              neighbor = BlockType.AIR;
            } else {
              neighbor = getWorldBlock(wx + face.dir[0], ny, wz + face.dir[2]);
            }

            if (isSolid(neighbor)) continue;

            // Emit face
            const faceUVData = blockFaces[blockType];
            if (!faceUVData) continue;
            const [tileCol, tileRow] = faceUVData[f];
            const [u0, v0, u1, v1] = getTileUV(tileCol, tileRow);

            for (const corner of face.corners) {
              positions.push(lx + corner[0], ly + corner[1], lz + corner[2]);
              normals.push(face.dir[0], face.dir[1], face.dir[2]);
            }

            uvs.push(u0, v0, u1, v0, u1, v1, u0, v1);

            indices.push(vertCount, vertCount + 1, vertCount + 2);
            indices.push(vertCount, vertCount + 2, vertCount + 3);
            vertCount += 4;
          }
        }
      }
    }

    if (this.mesh) {
      this.mesh.geometry.dispose();
    }

    if (vertCount === 0) {
      if (this.mesh) {
        this.mesh.parent?.remove(this.mesh);
        this.mesh = null;
      }
      this.dirty = false;
      return null;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);

    if (!this.mesh) {
      this.mesh = new THREE.Mesh(geometry, material);
      this.mesh.position.set(this.cx * CHUNK_SIZE, 0, this.cz * CHUNK_SIZE);
    } else {
      this.mesh.geometry = geometry;
    }

    this.dirty = false;
    return this.mesh;
  }

  dispose() {
    if (this.mesh) {
      this.mesh.geometry.dispose();
      this.mesh.parent?.remove(this.mesh);
      this.mesh = null;
    }
  }
}
