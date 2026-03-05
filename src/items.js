import { BLOCK_NAMES, BLOCK_REGISTRY } from './blocks.js';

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

// Unified item registry — single source of truth for non-block items
export const ITEM_REGISTRY = {
  [ItemType.STICK]:          { name: 'Stick',          color: '#c8a84e', icon: 'I', maxStack: 64 },
  [ItemType.WOODEN_PICKAXE]: { name: 'Wooden Pickaxe', color: '#b89455', icon: 'P', toolCategory: 'pickaxe', toolSpeed: 2, maxStack: 1 },
  [ItemType.WOODEN_AXE]:     { name: 'Wooden Axe',     color: '#b89455', icon: 'A', toolCategory: 'axe',     toolSpeed: 2, maxStack: 1 },
  [ItemType.WOODEN_SWORD]:   { name: 'Wooden Sword',   color: '#b89455', icon: 'S', toolCategory: 'sword',   toolSpeed: 1, maxStack: 1 },
  [ItemType.STONE_PICKAXE]:  { name: 'Stone Pickaxe',  color: '#777777', icon: 'P', toolCategory: 'pickaxe', toolSpeed: 4, maxStack: 1 },
  [ItemType.STONE_AXE]:      { name: 'Stone Axe',      color: '#777777', icon: 'A', toolCategory: 'axe',     toolSpeed: 4, maxStack: 1 },
  [ItemType.STONE_SWORD]:    { name: 'Stone Sword',    color: '#777777', icon: 'S', toolCategory: 'sword',   toolSpeed: 1, maxStack: 1 },
};

// Backward-compatible derived exports
export const ITEM_NAMES = {
  ...BLOCK_NAMES,
  ...Object.fromEntries(Object.entries(ITEM_REGISTRY).map(([id, r]) => [id, r.name])),
};

export const ITEM_COLORS = {
  ...Object.fromEntries(Object.entries(BLOCK_REGISTRY).map(([id, b]) => [id, b.color])),
  ...Object.fromEntries(Object.entries(ITEM_REGISTRY).map(([id, r]) => [id, r.color])),
};

export const ITEM_ICONS = Object.fromEntries(
  Object.entries(ITEM_REGISTRY).filter(([, r]) => r.icon).map(([id, r]) => [id, r.icon])
);

export const TOOL_CATEGORY = Object.fromEntries(
  Object.entries(ITEM_REGISTRY).filter(([, r]) => r.toolCategory).map(([id, r]) => [id, r.toolCategory])
);

export const TOOL_SPEED_MULTIPLIER = Object.fromEntries(
  Object.entries(ITEM_REGISTRY).filter(([, r]) => r.toolSpeed).map(([id, r]) => [id, r.toolSpeed])
);

export function getMaxStack(type) {
  return ITEM_REGISTRY[type]?.maxStack ?? 64;
}

export function isBlock(type) {
  return type >= 0 && type < 100;
}
