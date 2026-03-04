import { BlockType, BLOCK_NAMES } from './blocks.js';

// Non-block item IDs (start at 100 to avoid collision with BlockType 0-11)
export const ItemType = {
  STICK: 100,
  WOODEN_PICKAXE: 101,
  WOODEN_AXE: 102,
  WOODEN_SWORD: 103,
  STONE_PICKAXE: 104,
  STONE_AXE: 105,
  STONE_SWORD: 106,
};

// Display names for all item types (blocks + items)
export const ITEM_NAMES = {
  ...BLOCK_NAMES,
  [ItemType.STICK]: 'Stick',
  [ItemType.WOODEN_PICKAXE]: 'Wooden Pickaxe',
  [ItemType.WOODEN_AXE]: 'Wooden Axe',
  [ItemType.WOODEN_SWORD]: 'Wooden Sword',
  [ItemType.STONE_PICKAXE]: 'Stone Pickaxe',
  [ItemType.STONE_AXE]: 'Stone Axe',
  [ItemType.STONE_SWORD]: 'Stone Sword',
};

// Display colors for all item types
export const ITEM_COLORS = {
  [BlockType.GRASS]: '#5a8c28',
  [BlockType.DIRT]: '#8b6914',
  [BlockType.STONE]: '#888888',
  [BlockType.WOOD]: '#6b4c2a',
  [BlockType.SAND]: '#e0c880',
  [BlockType.COBBLESTONE]: '#777777',
  [BlockType.LEAVES]: '#2d6b1e',
  [BlockType.PLANKS]: '#b89455',
  [BlockType.SANDSTONE]: '#d4b86a',
  [BlockType.STONE_BRICKS]: '#888888',
  [ItemType.STICK]: '#c8a84e',
  [ItemType.WOODEN_PICKAXE]: '#b89455',
  [ItemType.WOODEN_AXE]: '#b89455',
  [ItemType.WOODEN_SWORD]: '#b89455',
  [ItemType.STONE_PICKAXE]: '#777777',
  [ItemType.STONE_AXE]: '#777777',
  [ItemType.STONE_SWORD]: '#777777',
};

// 1-letter icons for tools (blocks and sticks have no icon letter)
export const ITEM_ICONS = {
  [ItemType.STICK]: 'I',
  [ItemType.WOODEN_PICKAXE]: 'P',
  [ItemType.WOODEN_AXE]: 'A',
  [ItemType.WOODEN_SWORD]: 'S',
  [ItemType.STONE_PICKAXE]: 'P',
  [ItemType.STONE_AXE]: 'A',
  [ItemType.STONE_SWORD]: 'S',
};

// Tool categories
export const TOOL_CATEGORY = {
  [ItemType.WOODEN_PICKAXE]: 'pickaxe',
  [ItemType.WOODEN_AXE]: 'axe',
  [ItemType.WOODEN_SWORD]: 'sword',
  [ItemType.STONE_PICKAXE]: 'pickaxe',
  [ItemType.STONE_AXE]: 'axe',
  [ItemType.STONE_SWORD]: 'sword',
};

// Speed multipliers for tools
export const TOOL_SPEED_MULTIPLIER = {
  [ItemType.WOODEN_PICKAXE]: 2,
  [ItemType.WOODEN_AXE]: 2,
  [ItemType.WOODEN_SWORD]: 1,
  [ItemType.STONE_PICKAXE]: 4,
  [ItemType.STONE_AXE]: 4,
  [ItemType.STONE_SWORD]: 1,
};

// Tools that stack to 1
const TOOLS = new Set([
  ItemType.WOODEN_PICKAXE, ItemType.WOODEN_AXE, ItemType.WOODEN_SWORD,
  ItemType.STONE_PICKAXE, ItemType.STONE_AXE, ItemType.STONE_SWORD,
]);

export function getMaxStack(type) {
  return TOOLS.has(type) ? 1 : 64;
}

export function isBlock(type) {
  return type >= 0 && type < 100;
}
