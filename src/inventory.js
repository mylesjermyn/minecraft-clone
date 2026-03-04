import { getMaxStack } from './items.js';

export const NUM_SLOTS = 36;
export const HOTBAR_SIZE = 9;

export class Inventory {
  constructor() {
    this.slots = new Array(NUM_SLOTS).fill(null);
    this.cursor = null; // { type, count } — item held on mouse
  }

  getSlot(index) {
    return this.slots[index];
  }

  setSlot(index, item) {
    this.slots[index] = item;
  }

  addItem(type, count = 1) {
    let remaining = count;
    const maxStack = getMaxStack(type);

    // First fill existing stacks of same type
    for (let i = 0; i < NUM_SLOTS && remaining > 0; i++) {
      const slot = this.slots[i];
      if (slot && slot.type === type && slot.count < maxStack) {
        const space = maxStack - slot.count;
        const add = Math.min(space, remaining);
        slot.count += add;
        remaining -= add;
      }
    }

    // Then fill empty slots
    for (let i = 0; i < NUM_SLOTS && remaining > 0; i++) {
      if (!this.slots[i]) {
        const add = Math.min(maxStack, remaining);
        this.slots[i] = { type, count: add };
        remaining -= add;
      }
    }

    return count - remaining;
  }

  removeFromSlot(index, count = 1) {
    const slot = this.slots[index];
    if (!slot) return null;

    const type = slot.type;
    slot.count -= count;
    if (slot.count <= 0) {
      this.slots[index] = null;
    }
    return type;
  }

  hasItem(type, count = 1) {
    let total = 0;
    for (const slot of this.slots) {
      if (slot && slot.type === type) total += slot.count;
    }
    return total >= count;
  }

  consumeItem(type, count = 1) {
    if (!this.hasItem(type, count)) return false;

    let remaining = count;
    for (let i = 0; i < NUM_SLOTS && remaining > 0; i++) {
      const slot = this.slots[i];
      if (slot && slot.type === type) {
        const take = Math.min(slot.count, remaining);
        slot.count -= take;
        remaining -= take;
        if (slot.count <= 0) this.slots[i] = null;
      }
    }
    return true;
  }

  // Left-click: pick up / put down / merge / swap
  pickUp(index) {
    const slot = this.slots[index];
    if (!this.cursor) {
      // Pick up from slot
      if (slot) {
        this.cursor = { ...slot };
        this.slots[index] = null;
      }
    } else {
      if (!slot) {
        // Put cursor down
        this.slots[index] = { ...this.cursor };
        this.cursor = null;
      } else if (slot.type === this.cursor.type) {
        // Merge same type
        const maxStack = getMaxStack(slot.type);
        const space = maxStack - slot.count;
        if (space >= this.cursor.count) {
          slot.count += this.cursor.count;
          this.cursor = null;
        } else {
          slot.count = maxStack;
          this.cursor.count -= space;
        }
      } else {
        // Swap different types
        const temp = { ...slot };
        this.slots[index] = { ...this.cursor };
        this.cursor = temp;
      }
    }
  }

  // Right-click: place 1 item from cursor into slot
  placeOne(index) {
    if (!this.cursor) return;
    const slot = this.slots[index];

    if (!slot) {
      this.slots[index] = { type: this.cursor.type, count: 1 };
      this.cursor.count--;
      if (this.cursor.count <= 0) this.cursor = null;
    } else if (slot.type === this.cursor.type) {
      const maxStack = getMaxStack(slot.type);
      if (slot.count < maxStack) {
        slot.count++;
        this.cursor.count--;
        if (this.cursor.count <= 0) this.cursor = null;
      }
    }
  }

  // Return cursor item to inventory on screen close
  dropCursor() {
    if (!this.cursor) return;
    this.addItem(this.cursor.type, this.cursor.count);
    this.cursor = null;
  }
}
