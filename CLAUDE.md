# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — Start Vite dev server
- `npm run build` — Production build to `dist/`
- No test or lint tooling is configured

## Architecture

Vite + Three.js (v0.170) ES module project. Single-page app with a `requestAnimationFrame` game loop in `src/main.js` that wires all systems together.

### Module Graph

```
main.js (entry — game loop, event wiring)
├── World system: world.js → chunk.js, terrain.js (simplex-noise FBM), tree-generator.js
├── Player system: player.js (physics/collision/crouching), controls.js (input)
├── Interaction: block-interaction.js (DDA raycast, break/place, break animation)
├── Inventory: inventory.js (36-slot storage), items.js (types/tools/registry), crafting.js (InventoryScreen + recipes)
├── Display: ui.js (hotbar/HUD/tooltips), textures.js (canvas-based atlas, item sprites, break textures), hand.js (3D hand view)
├── Game rules: survival.js (health/hunger)
└── Data: blocks.js (BlockType enum, BLOCK_REGISTRY, face UVs), constants.js (tunables)
```

### Key Design Patterns

- **Class-per-system** with callback wiring in main.js (`onBreakStart`, `onPlace`, `onFall`, etc.)
- **Dirty-flag chunk rebuilding** — only meshes with modified blocks re-generate geometry
- **Single shared material** — all chunks use one `MeshLambertMaterial` with a procedural 4x4 texture atlas
- **Per-axis AABB collision** — player moves Y→X→Z independently to prevent clipping
- **Item IDs**: blocks 0-11, non-block items 100+ (avoids ID collision). `isBlock(type)` distinguishes them.

### Registry System

- **`BLOCK_REGISTRY`** in `blocks.js` — single source of truth for block properties (name, solid, placeable, color, faces). All exports (`blockFaces`, `BLOCK_NAMES`, `PLACEABLE_BLOCKS`, `isSolid`) are derived from it.
- **`ITEM_REGISTRY`** in `items.js` — single source of truth for non-block items (name, color, icon, toolCategory, toolSpeed, maxStack). All exports (`ITEM_NAMES`, `ITEM_COLORS`, `ITEM_ICONS`, `TOOL_CATEGORY`, `TOOL_SPEED_MULTIPLIER`) are derived from it.

### Crafting System

`crafting.js` has two recipe types:
- **Shapeless**: input counts by type, scales with quantity (3 wood → 12 planks)
- **Shaped**: pattern matching on trimmed 3x3 grid (empty rows/cols auto-stripped)

The `InventoryScreen` class creates all DOM dynamically (no HTML template). Craft grid items return to inventory on close.

### Tool System

Tools (defined in `items.js`) have a category (`pickaxe`/`axe`/`sword`) and speed multiplier. `block-interaction.js` maps categories to effective block sets. Without the right tool, hard blocks take 4x longer to break.

### Block Breaking

- **Continuous breaking** — holding mouse button auto-starts breaking the next block after current one finishes. `finishBreak()` re-raycasts then calls `breakStart()` with stored `heldItemType`.
- **Break animation** — 10-stage crack overlay (`createBreakTextures()` in `textures.js`) rendered via a transparent `BoxGeometry(1.01)` with polygon offset to avoid z-fighting.
- **Block drops** — `BLOCK_DROPS` mapping in `block-interaction.js` (e.g., stone → cobblestone).

### Player Movement

- **Crouching** — Shift key. Reduces speed to `CROUCH_SPEED`, lowers camera to `CROUCH_EYE_HEIGHT`, prevents walking off edges via `_isOverEdge()` check on all 4 foot corners.
- **Sprinting** — Double-tap W (like vanilla Minecraft). Sprint deactivates on W release or crouch.
- **Fall damage** — Tracks `peakY` (highest Y while airborne), fires `onFall` once on landing. Prevents double-fire from ground flicker.

### Hand View

`hand.js` `HandRenderer` — blocks shown as 3D mesh parented to camera, tools as 2D canvas overlay. Hidden when inventory is open.

### Item Display

- **Sprites** — `createItemSprites()` in `textures.js` generates 32×32 data URL sprites (block top-face from atlas, drawn shapes for tools). Used in hotbar and inventory.
- **Tooltips** — Hotbar tooltip fades in on slot switch (auto-hides after 2s). Inventory tooltip follows cursor on hover.

### World Generation

`terrain.js` uses 4-octave FBM for heightmap. `tree-generator.js` uses deterministic cell-based hashing for tree placement, handling cross-chunk boundaries. Chunks are 16x16x64 blocks, render distance is 4 chunks.

### Controls

| Key | Action |
|-----|--------|
| W/A/S/D | Move |
| Space | Jump |
| Shift | Crouch/sneak |
| Double-tap W | Sprint |
| E | Toggle inventory/crafting |
| 1-9 / Scroll | Select hotbar slot |
| Left click (hold) | Break block |
| Right click | Place block |
