import * as THREE from 'three';
import { RAYCAST_RANGE, PLAYER_WIDTH, PLAYER_HEIGHT } from './constants.js';
import { BlockType, isSolid } from './blocks.js';
import { TOOL_CATEGORY, TOOL_SPEED_MULTIPLIER } from './items.js';

// Which block types each tool category is effective on
const TOOL_EFFECTIVE_BLOCKS = {
  pickaxe: new Set([BlockType.STONE, BlockType.COBBLESTONE, BlockType.SANDSTONE, BlockType.STONE_BRICKS]),
  axe: new Set([BlockType.WOOD, BlockType.PLANKS]),
};

// Break times per block type (seconds)
const BREAK_TIMES = {
  [BlockType.DIRT]: 0.5,
  [BlockType.GRASS]: 0.5,
  [BlockType.SAND]: 0.5,
  [BlockType.LEAVES]: 0.5,
  [BlockType.WOOD]: 1.0,
  [BlockType.PLANKS]: 1.0,
  [BlockType.STONE]: 1.5,
  [BlockType.COBBLESTONE]: 1.5,
  [BlockType.SANDSTONE]: 1.0,
  [BlockType.STONE_BRICKS]: 1.5,
};

const DEFAULT_BREAK_TIME = 1.0;

// Some blocks drop a different item than themselves
const BLOCK_DROPS = {
  [BlockType.STONE]: BlockType.COBBLESTONE,
};

export class BlockInteraction {
  constructor(camera, world, scene, breakTextures) {
    this.camera = camera;
    this.world = world;
    this.scene = scene;

    // Wireframe highlight
    const geo = new THREE.BoxGeometry(1.005, 1.005, 1.005);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      wireframe: true,
      transparent: true,
      opacity: 0.4,
    });
    this.highlight = new THREE.Mesh(geo, mat);
    this.highlight.visible = false;
    scene.add(this.highlight);

    // Break animation overlay
    this.breakTextures = breakTextures || [];
    this.breakOverlay = null;
    this.breakStage = -1;
    if (this.breakTextures.length > 0) {
      const overlayGeo = new THREE.BoxGeometry(1.01, 1.01, 1.01);
      const overlayMat = new THREE.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
        map: this.breakTextures[0],
        opacity: 1.0,
      });
      this.breakOverlay = new THREE.Mesh(overlayGeo, overlayMat);
      this.breakOverlay.visible = false;
      scene.add(this.breakOverlay);
    }

    this.targetBlock = null; // { x, y, z }
    this.targetNormal = null; // { x, y, z }

    // Hold-to-break state
    this.breaking = null; // { x, y, z, progress, duration }
    this.isBreaking = false;
    this.heldItemType = null;
  }

  _hideBreakOverlay() {
    if (this.breakOverlay) {
      this.breakOverlay.visible = false;
      this.breakStage = -1;
    }
  }

  update() {
    const result = this._raycast();
    if (result) {
      this.targetBlock = result.block;
      this.targetNormal = result.normal;
      this.highlight.position.set(result.block.x + 0.5, result.block.y + 0.5, result.block.z + 0.5);
      this.highlight.visible = true;
    } else {
      this.targetBlock = null;
      this.targetNormal = null;
      this.highlight.visible = false;
    }

    // Cancel breaking if target changed
    if (this.breaking && this.targetBlock) {
      if (this.breaking.x !== this.targetBlock.x ||
          this.breaking.y !== this.targetBlock.y ||
          this.breaking.z !== this.targetBlock.z) {
        this.breaking = null;
        this.highlight.material.opacity = 0.4;
        this._hideBreakOverlay();
      }
    }
    if (this.breaking && !this.targetBlock) {
      this.breaking = null;
      this.highlight.material.opacity = 0.4;
      this._hideBreakOverlay();
    }
  }

  breakStart(heldItemType) {
    this.isBreaking = true;
    this.heldItemType = heldItemType;
    if (!this.targetBlock) return;
    const { x, y, z } = this.targetBlock;
    const blockType = this.world.getBlock(x, y, z);
    if (blockType === BlockType.BEDROCK) return;

    let duration = BREAK_TIMES[blockType] || DEFAULT_BREAK_TIME;

    // Check if this block needs a tool
    const needsPickaxe = TOOL_EFFECTIVE_BLOCKS.pickaxe.has(blockType);
    const needsAxe = TOOL_EFFECTIVE_BLOCKS.axe.has(blockType);
    let hasRightTool = false;

    if (heldItemType != null) {
      const category = TOOL_CATEGORY[heldItemType];
      const effective = category && TOOL_EFFECTIVE_BLOCKS[category];
      if (effective && effective.has(blockType)) {
        duration /= TOOL_SPEED_MULTIPLIER[heldItemType] || 1;
        hasRightTool = true;
      }
    }

    // Without the right tool, hard blocks take much longer
    if (!hasRightTool && (needsPickaxe || needsAxe)) {
      duration *= 4;
    }

    this.breaking = { x, y, z, progress: 0, duration };
  }

  breakEnd() {
    this.isBreaking = false;
    this.breaking = null;
    this.heldItemType = null;
    this.highlight.material.opacity = 0.4;
    this._hideBreakOverlay();
  }

  updateBreaking(dt) {
    if (!this.isBreaking || !this.breaking) return null;

    this.breaking.progress += dt;

    // Ramp highlight opacity from 0.1 to 0.8
    const t = Math.min(this.breaking.progress / this.breaking.duration, 1);
    this.highlight.material.opacity = 0.1 + t * 0.7;

    // Update break overlay stage (0-9)
    if (this.breakOverlay && this.breakTextures.length > 0) {
      const stage = Math.min(Math.floor(t * 10), 9);
      if (stage !== this.breakStage) {
        this.breakStage = stage;
        this.breakOverlay.material.map = this.breakTextures[stage];
        this.breakOverlay.material.needsUpdate = true;
      }
      this.breakOverlay.position.set(
        this.breaking.x + 0.5,
        this.breaking.y + 0.5,
        this.breaking.z + 0.5
      );
      this.breakOverlay.visible = true;
    }

    if (this.breaking.progress >= this.breaking.duration) {
      return this.finishBreak();
    }
    return null;
  }

  finishBreak() {
    if (!this.breaking) return null;
    const { x, y, z } = this.breaking;
    const block = this.world.getBlock(x, y, z);
    if (block === BlockType.BEDROCK) {
      this.breaking = null;
      return null;
    }
    this.world.setBlock(x, y, z, BlockType.AIR);
    this.breaking = null;
    this.highlight.material.opacity = 0.4;
    this._hideBreakOverlay();

    // Restart breaking if still holding — re-raycast first so targetBlock
    // points to the next block (the one we just broke is now AIR)
    if (this.isBreaking) {
      this.update();
      this.breakStart(this.heldItemType);
    }

    // Map to actual drop item (e.g., stone -> cobblestone)
    const drop = BLOCK_DROPS[block] !== undefined ? BLOCK_DROPS[block] : block;
    return drop;
  }

  placeBlock(blockType, playerPos) {
    if (!this.targetBlock || !this.targetNormal) return false;
    if (blockType === null || blockType === undefined) return false;
    const px = this.targetBlock.x + this.targetNormal.x;
    const py = this.targetBlock.y + this.targetNormal.y;
    const pz = this.targetBlock.z + this.targetNormal.z;

    // Don't place if it would overlap the player
    const hw = PLAYER_WIDTH / 2;
    if (playerPos.x + hw > px && playerPos.x - hw < px + 1 &&
        playerPos.y + PLAYER_HEIGHT > py && playerPos.y < py + 1 &&
        playerPos.z + hw > pz && playerPos.z - hw < pz + 1) {
      return false;
    }

    this.world.setBlock(px, py, pz, blockType);
    return true;
  }

  // DDA voxel raycast (Amanatides & Woo)
  _raycast() {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);

    const origin = this.camera.position.clone();

    let x = Math.floor(origin.x);
    let y = Math.floor(origin.y);
    let z = Math.floor(origin.z);

    const stepX = dir.x >= 0 ? 1 : -1;
    const stepY = dir.y >= 0 ? 1 : -1;
    const stepZ = dir.z >= 0 ? 1 : -1;

    const tDeltaX = dir.x !== 0 ? Math.abs(1 / dir.x) : Infinity;
    const tDeltaY = dir.y !== 0 ? Math.abs(1 / dir.y) : Infinity;
    const tDeltaZ = dir.z !== 0 ? Math.abs(1 / dir.z) : Infinity;

    let tMaxX = dir.x !== 0 ? ((stepX > 0 ? x + 1 : x) - origin.x) / dir.x : Infinity;
    let tMaxY = dir.y !== 0 ? ((stepY > 0 ? y + 1 : y) - origin.y) / dir.y : Infinity;
    let tMaxZ = dir.z !== 0 ? ((stepZ > 0 ? z + 1 : z) - origin.z) / dir.z : Infinity;

    let nx = 0, ny = 0, nz = 0;

    for (let i = 0; i < RAYCAST_RANGE / Math.min(tDeltaX, tDeltaY, tDeltaZ) + 1; i++) {
      if (isSolid(this.world.getBlock(x, y, z))) {
        return {
          block: { x, y, z },
          normal: { x: nx, y: ny, z: nz },
        };
      }

      if (tMaxX < tMaxY) {
        if (tMaxX < tMaxZ) {
          if (tMaxX > RAYCAST_RANGE) break;
          x += stepX;
          tMaxX += tDeltaX;
          nx = -stepX; ny = 0; nz = 0;
        } else {
          if (tMaxZ > RAYCAST_RANGE) break;
          z += stepZ;
          tMaxZ += tDeltaZ;
          nx = 0; ny = 0; nz = -stepZ;
        }
      } else {
        if (tMaxY < tMaxZ) {
          if (tMaxY > RAYCAST_RANGE) break;
          y += stepY;
          tMaxY += tDeltaY;
          nx = 0; ny = -stepY; nz = 0;
        } else {
          if (tMaxZ > RAYCAST_RANGE) break;
          z += stepZ;
          tMaxZ += tDeltaZ;
          nx = 0; ny = 0; nz = -stepZ;
        }
      }
    }

    return null;
  }
}
