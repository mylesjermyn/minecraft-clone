import { BlockType } from './blocks.js';
import { ItemType, ITEM_NAMES, ITEM_COLORS, ITEM_ICONS, getMaxStack } from './items.js';
import { HOTBAR_SIZE } from './inventory.js';

// --- Recipe Definitions ---

const SHAPELESS_RECIPES = [
  { inputs: { [BlockType.WOOD]: 1 }, output: { type: BlockType.PLANKS, count: 4 } },
  { inputs: { [BlockType.SAND]: 4 }, output: { type: BlockType.SANDSTONE, count: 1 } },
  { inputs: { [BlockType.COBBLESTONE]: 4 }, output: { type: BlockType.STONE_BRICKS, count: 1 } },
];

// Shaped recipes: pattern rows (null = empty), P=Planks, C=Cobblestone, S=Stick
const P = BlockType.PLANKS;
const C = BlockType.COBBLESTONE;
const S = ItemType.STICK;
const _ = null;

const SHAPED_RECIPES = [
  { pattern: [[P], [P]], output: { type: ItemType.STICK, count: 4 } },
  { pattern: [[P, P, P], [_, S, _], [_, S, _]], output: { type: ItemType.WOODEN_PICKAXE, count: 1 } },
  { pattern: [[P, P], [P, S], [_, S]], output: { type: ItemType.WOODEN_AXE, count: 1 } },
  { pattern: [[P], [P], [S]], output: { type: ItemType.WOODEN_SWORD, count: 1 } },
  { pattern: [[C, C, C], [_, S, _], [_, S, _]], output: { type: ItemType.STONE_PICKAXE, count: 1 } },
  { pattern: [[C, C], [C, S], [_, S]], output: { type: ItemType.STONE_AXE, count: 1 } },
  { pattern: [[C], [C], [S]], output: { type: ItemType.STONE_SWORD, count: 1 } },
];

// --- Recipe Matching ---

function matchShapeless(grid) {
  // Sum item counts by type across all 9 grid slots
  const counts = {};
  for (const cell of grid) {
    if (cell) {
      counts[cell.type] = (counts[cell.type] || 0) + cell.count;
    }
  }

  const countKeys = Object.keys(counts);
  for (const recipe of SHAPELESS_RECIPES) {
    const keys = Object.keys(recipe.inputs);
    if (keys.length !== countKeys.length) continue;

    // Check that only the right item types are present
    let match = true;
    for (const k of keys) {
      if (!counts[k] || counts[k] % recipe.inputs[k] !== 0) { match = false; break; }
    }
    if (!match) continue;

    // Scale output by how many batches of inputs are present
    const batches = counts[keys[0]] / recipe.inputs[keys[0]];
    return { type: recipe.output.type, count: recipe.output.count * batches };
  }
  return null;
}

function trimPattern(grid3x3) {
  // Convert 9-slot grid to 3x3 array of type IDs (null for empty)
  const rows = [];
  for (let r = 0; r < 3; r++) {
    const row = [];
    for (let c = 0; c < 3; c++) {
      const cell = grid3x3[r * 3 + c];
      row.push(cell ? cell.type : null);
    }
    rows.push(row);
  }

  // Find bounding box of non-null cells
  let minR = 3, maxR = -1, minC = 3, maxC = -1;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (rows[r][c] !== null) {
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
    }
  }

  if (maxR === -1) return null; // empty grid

  // Extract trimmed pattern
  const trimmed = [];
  for (let r = minR; r <= maxR; r++) {
    const row = [];
    for (let c = minC; c <= maxC; c++) {
      row.push(rows[r][c]);
    }
    trimmed.push(row);
  }
  return trimmed;
}

function matchShaped(grid) {
  // Check that each non-empty slot has exactly count=1
  for (const cell of grid) {
    if (cell && cell.count !== 1) return null;
  }

  const trimmed = trimPattern(grid);
  if (!trimmed) return null;

  for (const recipe of SHAPED_RECIPES) {
    const pat = recipe.pattern;
    if (pat.length !== trimmed.length) continue;
    if (pat[0].length !== trimmed[0].length) continue;
    let match = true;
    for (let r = 0; r < pat.length && match; r++) {
      for (let c = 0; c < pat[0].length && match; c++) {
        if (pat[r][c] !== trimmed[r][c]) match = false;
      }
    }
    if (match) return recipe.output;
  }
  return null;
}

export function matchRecipe(grid) {
  return matchShaped(grid) || matchShapeless(grid);
}

// --- Inventory Screen UI ---

const SLOT_SIZE = 48;
const SLOT_GAP = 4;
const GRID_COLS = 9;

export class InventoryScreen {
  constructor(inventory, itemSprites) {
    this.inventory = inventory;
    this.itemSprites = itemSprites || new Map();
    this.isOpen = false;
    this.craftGrid = new Array(9).fill(null); // 3x3 crafting grid
    this.craftOutput = null;
    this.el = null;
    this.cursorEl = null;
    this._mouseX = 0;
    this._mouseY = 0;
    this._onMouseMove = this._onMouseMove.bind(this);
    this.invTooltip = document.getElementById('inv-tooltip');
    this._create();
  }

  _create() {
    // Main overlay
    this.el = document.createElement('div');
    this.el.id = 'inventory-screen';
    this.el.style.cssText = `
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0,0,0,0.7); z-index: 200; display: none;
      font-family: sans-serif; color: #fff;
    `;
    this.el.addEventListener('contextmenu', e => e.preventDefault());

    // Center container
    const container = document.createElement('div');
    container.style.cssText = `
      position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
      background: #8b8b8b; border: 4px solid #555; padding: 12px;
      display: flex; flex-direction: column; gap: 8px;
    `;
    this.el.appendChild(container);

    // --- Crafting Section ---
    const craftLabel = document.createElement('div');
    craftLabel.textContent = 'Crafting';
    craftLabel.style.cssText = 'text-align: center; font-size: 16px; margin-bottom: 4px;';
    container.appendChild(craftLabel);

    const craftRow = document.createElement('div');
    craftRow.style.cssText = 'display: flex; align-items: center; justify-content: center; gap: 16px; margin-bottom: 8px;';
    container.appendChild(craftRow);

    // 3x3 grid
    const gridWrap = document.createElement('div');
    gridWrap.style.cssText = `
      display: grid; grid-template-columns: repeat(3, ${SLOT_SIZE}px);
      gap: ${SLOT_GAP}px;
    `;
    craftRow.appendChild(gridWrap);

    this.craftSlotEls = [];
    for (let i = 0; i < 9; i++) {
      const slot = this._createSlotEl();
      slot.addEventListener('mousedown', e => { e.preventDefault(); this._onCraftClick(i, e.button); });
      gridWrap.appendChild(slot);
      this.craftSlotEls.push(slot);
    }

    // Arrow
    const arrow = document.createElement('div');
    arrow.textContent = '=>';
    arrow.style.cssText = 'font-size: 24px; font-weight: bold; color: #fff;';
    craftRow.appendChild(arrow);

    // Output slot
    this.outputEl = this._createSlotEl();
    this.outputEl.style.border = '2px solid #ff0';
    this.outputEl.addEventListener('mousedown', e => { e.preventDefault(); this._onOutputClick(e.button); });
    craftRow.appendChild(this.outputEl);

    // --- Separator ---
    const sep = document.createElement('div');
    sep.style.cssText = 'height: 2px; background: #555; margin: 4px 0;';
    container.appendChild(sep);

    // --- Inventory Label ---
    const invLabel = document.createElement('div');
    invLabel.textContent = 'Inventory';
    invLabel.style.cssText = 'text-align: center; font-size: 16px; margin-bottom: 4px;';
    container.appendChild(invLabel);

    // --- Main Inventory (slots 9-35) ---
    this.invSlotEls = [];
    const mainGrid = document.createElement('div');
    mainGrid.style.cssText = `
      display: grid; grid-template-columns: repeat(${GRID_COLS}, ${SLOT_SIZE}px);
      gap: ${SLOT_GAP}px; margin-bottom: 8px;
    `;
    container.appendChild(mainGrid);

    for (let i = HOTBAR_SIZE; i < 36; i++) {
      const slot = this._createSlotEl();
      slot.addEventListener('mousedown', e => { e.preventDefault(); this._onInvClick(i, e.button); });
      mainGrid.appendChild(slot);
      this.invSlotEls.push({ el: slot, index: i });
    }

    // --- Separator before hotbar ---
    const sep2 = document.createElement('div');
    sep2.style.cssText = 'height: 2px; background: #555; margin: 4px 0;';
    container.appendChild(sep2);

    // --- Hotbar (slots 0-8) ---
    const hotbarGrid = document.createElement('div');
    hotbarGrid.style.cssText = `
      display: grid; grid-template-columns: repeat(${GRID_COLS}, ${SLOT_SIZE}px);
      gap: ${SLOT_GAP}px;
    `;
    container.appendChild(hotbarGrid);

    this.hotbarSlotEls = [];
    for (let i = 0; i < HOTBAR_SIZE; i++) {
      const slot = this._createSlotEl();
      slot.addEventListener('mousedown', e => { e.preventDefault(); this._onInvClick(i, e.button); });
      hotbarGrid.appendChild(slot);
      this.hotbarSlotEls.push({ el: slot, index: i });
    }

    // --- Cursor element (follows mouse) ---
    this.cursorEl = document.createElement('div');
    this.cursorEl.style.cssText = `
      position: fixed; pointer-events: none; z-index: 300;
      width: ${SLOT_SIZE}px; height: ${SLOT_SIZE}px;
      display: none;
    `;
    const cursorIcon = document.createElement('div');
    cursorIcon.style.cssText = `
      width: 100%; height: 100%; position: relative;
      display: flex; align-items: center; justify-content: center;
      font-size: 18px; font-weight: bold; color: #fff;
      text-shadow: 1px 1px 0 #000;
    `;
    this.cursorEl.appendChild(cursorIcon);

    const cursorBadge = document.createElement('span');
    cursorBadge.style.cssText = `
      position: absolute; bottom: 1px; right: 3px;
      color: #fff; font-size: 11px; font-family: sans-serif;
      text-shadow: 1px 1px 0 #000; pointer-events: none;
    `;
    cursorIcon.appendChild(cursorBadge);
    this.cursorIcon = cursorIcon;
    this.cursorBadge = cursorBadge;

    document.body.appendChild(this.el);
    document.body.appendChild(this.cursorEl);
  }

  _createSlotEl() {
    const slot = document.createElement('div');
    slot.style.cssText = `
      width: ${SLOT_SIZE}px; height: ${SLOT_SIZE}px;
      background: #555; border: 2px solid #333;
      position: relative; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
    `;

    const icon = document.createElement('div');
    icon.style.cssText = `
      width: ${SLOT_SIZE - 8}px; height: ${SLOT_SIZE - 8}px;
      display: flex; align-items: center; justify-content: center;
      font-size: 18px; font-weight: bold; color: #fff;
      text-shadow: 1px 1px 0 #000;
    `;
    slot.appendChild(icon);

    const badge = document.createElement('span');
    badge.style.cssText = `
      position: absolute; bottom: 2px; right: 4px;
      color: #fff; font-size: 11px; font-family: sans-serif;
      text-shadow: 1px 1px 0 #000; pointer-events: none;
    `;
    slot.appendChild(badge);

    // Store references
    slot._icon = icon;
    slot._badge = badge;

    // Hover tooltip
    slot.addEventListener('mouseenter', (e) => {
      const name = slot.title;
      if (name && this.invTooltip) {
        this.invTooltip.textContent = name;
        this.invTooltip.style.display = 'block';
        this.invTooltip.style.left = (e.clientX + 12) + 'px';
        this.invTooltip.style.top = (e.clientY + 12) + 'px';
      }
    });
    slot.addEventListener('mousemove', (e) => {
      if (this.invTooltip && this.invTooltip.style.display === 'block') {
        this.invTooltip.style.left = (e.clientX + 12) + 'px';
        this.invTooltip.style.top = (e.clientY + 12) + 'px';
      }
    });
    slot.addEventListener('mouseleave', () => {
      if (this.invTooltip) this.invTooltip.style.display = 'none';
    });

    return slot;
  }

  _renderSlotEl(slotEl, item) {
    const icon = slotEl._icon;
    const badge = slotEl._badge;
    if (item) {
      const spriteUrl = this.itemSprites.get(item.type);
      if (spriteUrl) {
        icon.style.backgroundImage = `url(${spriteUrl})`;
        icon.style.backgroundSize = 'cover';
        icon.style.backgroundColor = 'transparent';
        icon.textContent = '';
      } else {
        icon.style.backgroundImage = '';
        icon.style.backgroundColor = ITEM_COLORS[item.type] || '#555';
        icon.textContent = ITEM_ICONS[item.type] || '';
      }
      slotEl.title = ITEM_NAMES[item.type] || '';
      badge.textContent = item.count > 1 ? item.count : '';
    } else {
      icon.style.backgroundImage = '';
      icon.style.backgroundColor = 'transparent';
      icon.textContent = '';
      slotEl.title = '';
      badge.textContent = '';
    }
  }

  _onInvClick(index, button) {
    if (button === 0) {
      this.inventory.pickUp(index);
    } else if (button === 2) {
      this.inventory.placeOne(index);
    }
    this.refresh();
  }

  _onCraftClick(index, button) {
    if (button === 0) {
      // Pick up / put down in craft grid using cursor
      const cell = this.craftGrid[index];
      const cursor = this.inventory.cursor;

      if (!cursor) {
        if (cell) {
          this.inventory.cursor = { ...cell };
          this.craftGrid[index] = null;
        }
      } else {
        if (!cell) {
          this.craftGrid[index] = { ...cursor };
          this.inventory.cursor = null;
        } else if (cell.type === cursor.type) {
          const maxStack = getMaxStack(cell.type);
          const space = maxStack - cell.count;
          if (space >= cursor.count) {
            cell.count += cursor.count;
            this.inventory.cursor = null;
          } else {
            cell.count = maxStack;
            cursor.count -= space;
          }
        } else {
          const temp = { ...cell };
          this.craftGrid[index] = { ...cursor };
          this.inventory.cursor = temp;
        }
      }
    } else if (button === 2) {
      // Place 1 from cursor
      const cursor = this.inventory.cursor;
      if (!cursor) return;
      const cell = this.craftGrid[index];
      if (!cell) {
        this.craftGrid[index] = { type: cursor.type, count: 1 };
        cursor.count--;
        if (cursor.count <= 0) this.inventory.cursor = null;
      } else if (cell.type === cursor.type) {
        const maxStack = getMaxStack(cell.type);
        if (cell.count < maxStack) {
          cell.count++;
          cursor.count--;
          if (cursor.count <= 0) this.inventory.cursor = null;
        }
      }
    }
    this.refresh();
  }

  _onOutputClick(button) {
    if (button !== 0) return;
    if (!this.craftOutput) return;

    const cursor = this.inventory.cursor;
    // Can only pick up output if cursor is empty or same type with space
    if (cursor) {
      if (cursor.type !== this.craftOutput.type) return;
      const maxStack = getMaxStack(cursor.type);
      if (cursor.count + this.craftOutput.count > maxStack) return;
      cursor.count += this.craftOutput.count;
    } else {
      this.inventory.cursor = { type: this.craftOutput.type, count: this.craftOutput.count };
    }

    // Consume items from crafting grid
    // For shaped recipes: consume 1 per slot
    // For shapeless recipes: consume everything (output already scaled)
    const isShaped = matchShaped(this.craftGrid) !== null;
    for (let i = 0; i < 9; i++) {
      if (this.craftGrid[i]) {
        if (isShaped) {
          this.craftGrid[i].count--;
        } else {
          this.craftGrid[i].count = 0;
        }
        if (this.craftGrid[i].count <= 0) this.craftGrid[i] = null;
      }
    }

    this.refresh();
  }

  _onMouseMove(e) {
    this._mouseX = e.clientX;
    this._mouseY = e.clientY;
    if (this.inventory.cursor) {
      this.cursorEl.style.left = (e.clientX - SLOT_SIZE / 2) + 'px';
      this.cursorEl.style.top = (e.clientY - SLOT_SIZE / 2) + 'px';
    }
  }

  _updateCursor() {
    const cursor = this.inventory.cursor;
    if (cursor) {
      this.cursorEl.style.display = 'block';
      const spriteUrl = this.itemSprites.get(cursor.type);
      if (spriteUrl) {
        this.cursorIcon.style.backgroundImage = `url(${spriteUrl})`;
        this.cursorIcon.style.backgroundSize = 'cover';
        this.cursorIcon.style.backgroundColor = 'transparent';
        this.cursorIcon.textContent = '';
      } else {
        this.cursorIcon.style.backgroundImage = '';
        this.cursorIcon.style.backgroundColor = ITEM_COLORS[cursor.type] || '#555';
        this.cursorIcon.textContent = ITEM_ICONS[cursor.type] || '';
      }
      this.cursorBadge.textContent = cursor.count > 1 ? cursor.count : '';
      this.cursorIcon.appendChild(this.cursorBadge);
      this.cursorEl.style.left = (this._mouseX - SLOT_SIZE / 2) + 'px';
      this.cursorEl.style.top = (this._mouseY - SLOT_SIZE / 2) + 'px';
    } else {
      this.cursorEl.style.display = 'none';
    }
  }

  refresh() {
    // Crafting grid
    for (let i = 0; i < 9; i++) {
      this._renderSlotEl(this.craftSlotEls[i], this.craftGrid[i]);
    }

    // Check recipe
    this.craftOutput = matchRecipe(this.craftGrid);
    this._renderSlotEl(this.outputEl, this.craftOutput);

    // Main inventory (slots 9-35)
    for (const { el, index } of this.invSlotEls) {
      this._renderSlotEl(el, this.inventory.getSlot(index));
    }

    // Hotbar (slots 0-8)
    for (const { el, index } of this.hotbarSlotEls) {
      this._renderSlotEl(el, this.inventory.getSlot(index));
    }

    // Cursor
    this._updateCursor();
  }

  toggle() {
    this.isOpen = !this.isOpen;
    if (this.isOpen) {
      this.el.style.display = 'block';
      document.addEventListener('mousemove', this._onMouseMove);
      this.refresh();
    } else {
      this._close();
    }
    return this.isOpen;
  }

  close() {
    if (this.isOpen) {
      this.isOpen = false;
      this._close();
    }
  }

  _close() {
    this.el.style.display = 'none';
    document.removeEventListener('mousemove', this._onMouseMove);
    // Return crafting grid items to inventory
    for (let i = 0; i < 9; i++) {
      if (this.craftGrid[i]) {
        this.inventory.addItem(this.craftGrid[i].type, this.craftGrid[i].count);
        this.craftGrid[i] = null;
      }
    }
    // Return cursor to inventory
    this.inventory.dropCursor();
  }
}
