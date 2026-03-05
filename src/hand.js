import * as THREE from 'three';
import { blockFaces } from './blocks.js';
import { isBlock, ITEM_COLORS, ITEM_ICONS } from './items.js';

const ATLAS_TILES = 4;

export class HandRenderer {
  constructor(camera, material) {
    this.camera = camera;
    this.material = material;
    this._currentType = undefined; // tracks last type to avoid redundant updates

    // --- Block mesh (parented to camera) ---
    this.blockGeo = new THREE.BoxGeometry(0.6, 0.6, 0.6);
    this.blockMesh = new THREE.Mesh(this.blockGeo, material);
    this.blockMesh.position.set(0.5, -0.4, -0.8);
    this.blockMesh.rotation.set(0.3, -0.5, 0.1);
    this.blockMesh.visible = false;
    camera.add(this.blockMesh);

    // --- Tool canvas overlay (2D) ---
    this.toolCanvas = document.createElement('canvas');
    this.toolCanvas.width = 128;
    this.toolCanvas.height = 128;
    this.toolCanvas.style.cssText = `
      position: fixed; bottom: 16px; right: 16px;
      width: 128px; height: 128px;
      z-index: 45; pointer-events: none;
      display: none; image-rendering: pixelated;
    `;
    document.body.appendChild(this.toolCanvas);
    this.toolCtx = this.toolCanvas.getContext('2d');
  }

  update(itemType) {
    if (itemType === this._currentType) return;
    this._currentType = itemType;

    if (itemType == null) {
      this.blockMesh.visible = false;
      this.toolCanvas.style.display = 'none';
      return;
    }

    if (isBlock(itemType)) {
      this._showBlock(itemType);
    } else {
      this._showTool(itemType);
    }
  }

  _showBlock(blockType) {
    this.toolCanvas.style.display = 'none';

    const faces = blockFaces[blockType];
    if (!faces) {
      this.blockMesh.visible = false;
      return;
    }

    // Update UVs on the box geometry
    // BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z
    // blockFaces order: top(+Y), bottom(-Y), front(+Z), back(-Z), left(-X), right(+X)
    // Mapping: box face index -> blockFaces index
    const faceMap = [5, 4, 0, 1, 2, 3]; // +X=right, -X=left, +Y=top, -Y=bottom, +Z=front, -Z=back

    const uvAttr = this.blockGeo.getAttribute('uv');
    for (let fi = 0; fi < 6; fi++) {
      const [col, row] = faces[faceMap[fi]];
      const u0 = col / ATLAS_TILES;
      const v0 = 1 - (row + 1) / ATLAS_TILES;
      const u1 = (col + 1) / ATLAS_TILES;
      const v1 = 1 - row / ATLAS_TILES;

      const base = fi * 4;
      // BoxGeometry UV layout per face: [u0,v1], [u1,v1], [u0,v0], [u1,v0]
      uvAttr.setXY(base + 0, u0, v1);
      uvAttr.setXY(base + 1, u1, v1);
      uvAttr.setXY(base + 2, u0, v0);
      uvAttr.setXY(base + 3, u1, v0);
    }
    uvAttr.needsUpdate = true;

    this.blockMesh.visible = true;
  }

  _showTool(itemType) {
    this.blockMesh.visible = false;

    const ctx = this.toolCtx;
    const s = 128;
    ctx.clearRect(0, 0, s, s);

    const color = ITEM_COLORS[itemType] || '#888';
    const icon = ITEM_ICONS[itemType] || '?';

    // Draw a large colored shape
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(s * 0.25, s * 0.1, s * 0.5, s * 0.7, 8);
    ctx.fill();

    // Handle
    ctx.fillStyle = '#8b6914';
    ctx.fillRect(s * 0.42, s * 0.65, s * 0.16, s * 0.3);

    // Icon letter
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 48px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 4;
    ctx.fillText(icon, s * 0.5, s * 0.4);
    ctx.shadowBlur = 0;

    this.toolCanvas.style.display = 'block';
  }
}
