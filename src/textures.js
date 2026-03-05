import * as THREE from 'three';
import { BlockType, blockFaces } from './blocks.js';
import { ItemType } from './items.js';

const TILE_SIZE = 16;
const ATLAS_TILES = 4; // 4x4 grid
const ATLAS_SIZE = TILE_SIZE * ATLAS_TILES;

function drawTile(ctx, col, row, drawFn) {
  const x = col * TILE_SIZE;
  const y = row * TILE_SIZE;
  ctx.save();
  ctx.translate(x, y);
  drawFn(ctx);
  ctx.restore();
}

function fillRect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function noise(ctx, x, y, w, h, baseColor, variance, density = 0.3) {
  const [r, g, b] = baseColor;
  for (let px = x; px < x + w; px++) {
    for (let py = y; py < y + h; py++) {
      if (Math.random() < density) {
        const dr = Math.floor((Math.random() - 0.5) * variance);
        ctx.fillStyle = `rgb(${r + dr},${g + dr},${b + dr})`;
        ctx.fillRect(px, py, 1, 1);
      }
    }
  }
}

function drawGrassTop(ctx) {
  fillRect(ctx, 0, 0, 16, 16, '#5a8c28');
  noise(ctx, 0, 0, 16, 16, [90, 140, 40], 30, 0.4);
}

function drawGrassSide(ctx) {
  // Dirt base
  fillRect(ctx, 0, 0, 16, 16, '#8b6914');
  noise(ctx, 0, 4, 16, 12, [139, 105, 20], 20, 0.3);
  // Grass top strip
  fillRect(ctx, 0, 0, 16, 4, '#5a8c28');
  noise(ctx, 0, 0, 16, 4, [90, 140, 40], 20, 0.3);
  // Irregular grass edge
  for (let x = 0; x < 16; x++) {
    const h = Math.random() > 0.5 ? 1 : 0;
    if (h) {
      ctx.fillStyle = '#5a8c28';
      ctx.fillRect(x, 4, 1, 1);
    }
  }
}

function drawDirt(ctx) {
  fillRect(ctx, 0, 0, 16, 16, '#8b6914');
  noise(ctx, 0, 0, 16, 16, [139, 105, 20], 25, 0.35);
}

function drawStone(ctx) {
  fillRect(ctx, 0, 0, 16, 16, '#888888');
  noise(ctx, 0, 0, 16, 16, [136, 136, 136], 30, 0.4);
  // Cracks
  ctx.fillStyle = '#666';
  ctx.fillRect(3, 5, 4, 1);
  ctx.fillRect(9, 10, 5, 1);
  ctx.fillRect(2, 13, 3, 1);
}

function drawWoodTop(ctx) {
  fillRect(ctx, 0, 0, 16, 16, '#a08050');
  // Rings
  ctx.strokeStyle = '#8b6914';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(8, 8, 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(8, 8, 6, 0, Math.PI * 2);
  ctx.stroke();
}

function drawWoodSide(ctx) {
  fillRect(ctx, 0, 0, 16, 16, '#6b4c2a');
  noise(ctx, 0, 0, 16, 16, [107, 76, 42], 20, 0.2);
  // Bark lines
  ctx.fillStyle = '#5a3d1a';
  for (let y = 0; y < 16; y += 3) {
    ctx.fillRect(0, y, 16, 1);
  }
}

function drawSand(ctx) {
  fillRect(ctx, 0, 0, 16, 16, '#e0c880');
  noise(ctx, 0, 0, 16, 16, [224, 200, 128], 20, 0.4);
}

function drawCobblestone(ctx) {
  fillRect(ctx, 0, 0, 16, 16, '#777');
  // Stone pattern
  const stones = [
    [0, 0, 7, 5, '#888'], [8, 0, 8, 4, '#999'],
    [0, 6, 5, 5, '#999'], [6, 5, 6, 6, '#888'],
    [13, 5, 3, 5, '#777'], [0, 12, 8, 4, '#888'],
    [9, 11, 7, 5, '#999'],
  ];
  for (const [x, y, w, h, c] of stones) {
    fillRect(ctx, x, y, w, h, c);
    // Outline
    ctx.fillStyle = '#555';
    ctx.fillRect(x, y, w, 1);
    ctx.fillRect(x, y, 1, h);
  }
}

function drawBedrock(ctx) {
  fillRect(ctx, 0, 0, 16, 16, '#444');
  noise(ctx, 0, 0, 16, 16, [68, 68, 68], 40, 0.5);
}

function drawLeaves(ctx) {
  fillRect(ctx, 0, 0, 16, 16, '#2d6b1e');
  noise(ctx, 0, 0, 16, 16, [45, 107, 30], 25, 0.5);
  // Dark spots
  ctx.fillStyle = '#1a4a10';
  const spots = [[2,3],[7,1],[12,5],[4,9],[10,11],[1,14],[8,7],[14,13],[6,14],[11,2]];
  for (const [sx, sy] of spots) {
    ctx.fillRect(sx, sy, 2, 2);
  }
}

function drawPlanks(ctx) {
  fillRect(ctx, 0, 0, 16, 16, '#b89455');
  noise(ctx, 0, 0, 16, 16, [184, 148, 85], 15, 0.2);
  // Horizontal plank lines
  ctx.fillStyle = '#8b6914';
  ctx.fillRect(0, 3, 16, 1);
  ctx.fillRect(0, 7, 16, 1);
  ctx.fillRect(0, 11, 16, 1);
  ctx.fillRect(0, 15, 16, 1);
}

function drawSandstone(ctx) {
  fillRect(ctx, 0, 0, 16, 16, '#d4b86a');
  noise(ctx, 0, 0, 16, 16, [212, 184, 106], 15, 0.2);
  // Horizontal layer lines
  ctx.fillStyle = '#c4a855';
  ctx.fillRect(0, 4, 16, 1);
  ctx.fillRect(0, 8, 16, 1);
  ctx.fillRect(0, 12, 16, 1);
}

function drawStoneBricks(ctx) {
  fillRect(ctx, 0, 0, 16, 16, '#888');
  noise(ctx, 0, 0, 16, 16, [136, 136, 136], 15, 0.2);
  // Brick mortar pattern
  ctx.fillStyle = '#666';
  // Horizontal lines
  ctx.fillRect(0, 3, 16, 1);
  ctx.fillRect(0, 7, 16, 1);
  ctx.fillRect(0, 11, 16, 1);
  ctx.fillRect(0, 15, 16, 1);
  // Vertical joints (offset per row)
  ctx.fillRect(7, 0, 1, 3);
  ctx.fillRect(15, 0, 1, 3);
  ctx.fillRect(3, 4, 1, 3);
  ctx.fillRect(11, 4, 1, 3);
  ctx.fillRect(7, 8, 1, 3);
  ctx.fillRect(15, 8, 1, 3);
  ctx.fillRect(3, 12, 1, 3);
  ctx.fillRect(11, 12, 1, 3);
}

export function createTextureAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_SIZE;
  canvas.height = ATLAS_SIZE;
  const ctx = canvas.getContext('2d');

  // Fill with magenta for debugging unmapped tiles
  ctx.fillStyle = '#ff00ff';
  ctx.fillRect(0, 0, ATLAS_SIZE, ATLAS_SIZE);

  // Row 0
  drawTile(ctx, 0, 0, drawGrassTop);
  drawTile(ctx, 1, 0, drawGrassSide);
  drawTile(ctx, 2, 0, drawDirt);
  drawTile(ctx, 3, 0, drawStone);

  // Row 1
  drawTile(ctx, 0, 1, drawWoodTop);
  drawTile(ctx, 1, 1, drawWoodSide);
  drawTile(ctx, 2, 1, drawSand);
  drawTile(ctx, 3, 1, drawCobblestone);

  // Row 2
  drawTile(ctx, 0, 2, drawBedrock);
  drawTile(ctx, 1, 2, drawLeaves);
  drawTile(ctx, 2, 2, drawPlanks);
  drawTile(ctx, 3, 2, drawSandstone);

  // Row 3
  drawTile(ctx, 0, 3, drawStoneBricks);

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;

  return { texture, canvas };
}

export function getTileUV(col, row) {
  const u0 = col / ATLAS_TILES;
  const v0 = 1 - (row + 1) / ATLAS_TILES;
  const u1 = (col + 1) / ATLAS_TILES;
  const v1 = 1 - row / ATLAS_TILES;
  return [u0, v0, u1, v1];
}

// Generate 32x32 item sprites as data URLs
export function createItemSprites(atlasCanvas) {
  const sprites = new Map();
  const SPRITE = 32;

  // Block sprites: copy top-face tile from atlas, scale to 32x32
  for (const [idStr, faces] of Object.entries(blockFaces)) {
    const id = +idStr;
    const [col, row] = faces[0]; // top face
    const c = document.createElement('canvas');
    c.width = SPRITE;
    c.height = SPRITE;
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(atlasCanvas, col * TILE_SIZE, row * TILE_SIZE, TILE_SIZE, TILE_SIZE, 0, 0, SPRITE, SPRITE);
    sprites.set(id, c.toDataURL());
  }

  // Tool / non-block item sprites
  function makeToolSprite(drawFn) {
    const c = document.createElement('canvas');
    c.width = SPRITE;
    c.height = SPRITE;
    const ctx = c.getContext('2d');
    drawFn(ctx, SPRITE);
    return c.toDataURL();
  }

  // Stick: thin brown diagonal
  sprites.set(ItemType.STICK, makeToolSprite((ctx, s) => {
    ctx.strokeStyle = '#c8a84e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s * 0.7, s * 0.15);
    ctx.lineTo(s * 0.3, s * 0.85);
    ctx.stroke();
  }));

  // Wooden Pickaxe
  sprites.set(ItemType.WOODEN_PICKAXE, makeToolSprite((ctx, s) => {
    // Handle
    ctx.strokeStyle = '#8b6914';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.4);
    ctx.lineTo(s * 0.3, s * 0.9);
    ctx.stroke();
    // Head
    ctx.fillStyle = '#b89455';
    ctx.fillRect(s * 0.15, s * 0.08, s * 0.7, s * 0.25);
  }));

  // Stone Pickaxe
  sprites.set(ItemType.STONE_PICKAXE, makeToolSprite((ctx, s) => {
    ctx.strokeStyle = '#8b6914';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.4);
    ctx.lineTo(s * 0.3, s * 0.9);
    ctx.stroke();
    ctx.fillStyle = '#888888';
    ctx.fillRect(s * 0.15, s * 0.08, s * 0.7, s * 0.25);
  }));

  // Wooden Axe
  sprites.set(ItemType.WOODEN_AXE, makeToolSprite((ctx, s) => {
    ctx.strokeStyle = '#8b6914';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.35);
    ctx.lineTo(s * 0.35, s * 0.9);
    ctx.stroke();
    ctx.fillStyle = '#b89455';
    ctx.beginPath();
    ctx.moveTo(s * 0.2, s * 0.08);
    ctx.lineTo(s * 0.65, s * 0.08);
    ctx.lineTo(s * 0.65, s * 0.35);
    ctx.lineTo(s * 0.45, s * 0.35);
    ctx.lineTo(s * 0.2, s * 0.2);
    ctx.closePath();
    ctx.fill();
  }));

  // Stone Axe
  sprites.set(ItemType.STONE_AXE, makeToolSprite((ctx, s) => {
    ctx.strokeStyle = '#8b6914';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(s * 0.5, s * 0.35);
    ctx.lineTo(s * 0.35, s * 0.9);
    ctx.stroke();
    ctx.fillStyle = '#888888';
    ctx.beginPath();
    ctx.moveTo(s * 0.2, s * 0.08);
    ctx.lineTo(s * 0.65, s * 0.08);
    ctx.lineTo(s * 0.65, s * 0.35);
    ctx.lineTo(s * 0.45, s * 0.35);
    ctx.lineTo(s * 0.2, s * 0.2);
    ctx.closePath();
    ctx.fill();
  }));

  // Wooden Sword
  sprites.set(ItemType.WOODEN_SWORD, makeToolSprite((ctx, s) => {
    // Grip
    ctx.fillStyle = '#8b6914';
    ctx.fillRect(s * 0.44, s * 0.7, s * 0.12, s * 0.22);
    // Guard
    ctx.fillStyle = '#666';
    ctx.fillRect(s * 0.3, s * 0.65, s * 0.4, s * 0.08);
    // Blade
    ctx.fillStyle = '#b89455';
    ctx.beginPath();
    ctx.moveTo(s * 0.38, s * 0.65);
    ctx.lineTo(s * 0.5, s * 0.05);
    ctx.lineTo(s * 0.62, s * 0.65);
    ctx.closePath();
    ctx.fill();
  }));

  // Stone Sword
  sprites.set(ItemType.STONE_SWORD, makeToolSprite((ctx, s) => {
    ctx.fillStyle = '#8b6914';
    ctx.fillRect(s * 0.44, s * 0.7, s * 0.12, s * 0.22);
    ctx.fillStyle = '#666';
    ctx.fillRect(s * 0.3, s * 0.65, s * 0.4, s * 0.08);
    ctx.fillStyle = '#888888';
    ctx.beginPath();
    ctx.moveTo(s * 0.38, s * 0.65);
    ctx.lineTo(s * 0.5, s * 0.05);
    ctx.lineTo(s * 0.62, s * 0.65);
    ctx.closePath();
    ctx.fill();
  }));

  return sprites;
}

// Generate 10 break stage textures (crack overlays)
export function createBreakTextures() {
  const stages = [];
  const SIZE = 64;

  for (let stage = 0; stage < 10; stage++) {
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, SIZE, SIZE);

    // Deterministic pseudo-random
    let seed = 42;
    function nextRand() {
      seed = (seed * 1664525 + 1013904223) & 0xFFFFFFFF;
      return (seed >>> 0) / 0xFFFFFFFF;
    }

    // Draw crack lines — more lines at higher stages
    const numCracks = (stage + 1) * 2;
    ctx.strokeStyle = `rgba(0, 0, 0, ${0.3 + stage * 0.04})`;
    ctx.lineWidth = 1 + Math.floor(stage / 4);

    for (let i = 0; i < numCracks; i++) {
      const x1 = Math.floor(nextRand() * SIZE);
      const y1 = Math.floor(nextRand() * SIZE);
      const x2 = x1 + Math.floor((nextRand() - 0.5) * 28);
      const y2 = y1 + Math.floor((nextRand() - 0.5) * 28);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // At higher stages, add dark patches
    if (stage >= 5) {
      const patchCount = stage - 3;
      ctx.fillStyle = `rgba(0, 0, 0, ${0.08 + stage * 0.03})`;
      seed = 100;
      for (let p = 0; p < patchCount; p++) {
        const px = Math.floor(nextRand() * (SIZE - 12));
        const py = Math.floor(nextRand() * (SIZE - 12));
        const pw = 6 + Math.floor(nextRand() * 12);
        const ph = 6 + Math.floor(nextRand() * 12);
        ctx.fillRect(px, py, pw, ph);
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    texture.minFilter = THREE.NearestFilter;
    stages.push(texture);
  }

  return stages;
}
