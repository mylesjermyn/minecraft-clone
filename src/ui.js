import { ITEM_NAMES, ITEM_COLORS, ITEM_ICONS } from './items.js';
import { HOTBAR_SIZE } from './inventory.js';

export class UI {
  constructor(inventory, itemSprites) {
    this.inventory = inventory;
    this.itemSprites = itemSprites || new Map();
    this.hotbar = document.getElementById('hotbar');
    this.overlay = document.getElementById('overlay');
    this.slots = [];
    this.selectedSlot = 0;

    this.tooltipEl = document.getElementById('hotbar-tooltip');
    this._tooltipTimer = null;

    this._createSlots();
    this._updateSelection();
  }

  _createSlots() {
    this.hotbar.innerHTML = '';
    this.slots = [];
    for (let i = 0; i < HOTBAR_SIZE; i++) {
      const slot = document.createElement('div');
      slot.className = 'hotbar-slot';

      const icon = document.createElement('div');
      icon.className = 'block-icon';
      icon.style.width = '32px';
      icon.style.height = '32px';
      icon.style.position = 'relative';
      icon.style.display = 'flex';
      icon.style.alignItems = 'center';
      icon.style.justifyContent = 'center';
      slot.appendChild(icon);

      // Item label (for tool icon letters)
      const itemLabel = document.createElement('span');
      itemLabel.className = 'item-label';
      itemLabel.style.cssText = `
        font-size: 16px; font-weight: bold; color: #fff;
        text-shadow: 1px 1px 0 #000; pointer-events: none;
      `;
      icon.appendChild(itemLabel);

      const badge = document.createElement('span');
      badge.className = 'slot-count';
      badge.style.cssText = `
        position: absolute; bottom: 1px; right: 1px;
        color: #fff; font-size: 10px; font-family: sans-serif;
        text-shadow: 1px 1px 0 #000;
        pointer-events: none;
      `;
      icon.appendChild(badge);

      this.hotbar.appendChild(slot);
      this.slots.push({ el: slot, icon, itemLabel, badge });
    }
  }

  _updateSelection() {
    for (let i = 0; i < this.slots.length; i++) {
      this.slots[i].el.classList.toggle('selected', i === this.selectedSlot);
    }
  }

  _updateSlots() {
    for (let i = 0; i < HOTBAR_SIZE; i++) {
      const item = this.inventory.getSlot(i);
      const { icon, itemLabel, badge } = this.slots[i];
      if (item) {
        const spriteUrl = this.itemSprites.get(item.type);
        if (spriteUrl) {
          icon.style.backgroundImage = `url(${spriteUrl})`;
          icon.style.backgroundSize = 'cover';
          icon.style.backgroundColor = 'transparent';
        } else {
          icon.style.backgroundImage = '';
          icon.style.backgroundColor = ITEM_COLORS[item.type] || '#555';
        }
        icon.title = ITEM_NAMES[item.type] || '';
        itemLabel.textContent = spriteUrl ? '' : (ITEM_ICONS[item.type] || '');
        badge.textContent = item.count > 1 ? item.count : '';
      } else {
        icon.style.backgroundImage = '';
        icon.style.backgroundColor = 'transparent';
        icon.title = '';
        itemLabel.textContent = '';
        badge.textContent = '';
      }
    }
  }

  update(selectedSlot) {
    if (selectedSlot !== this.selectedSlot) {
      this.selectedSlot = selectedSlot;
      this._updateSelection();
      this._showTooltip();
    }
    this._updateSlots();
  }

  _showTooltip() {
    const item = this.inventory.getSlot(this.selectedSlot);
    if (item && this.tooltipEl) {
      this.tooltipEl.textContent = ITEM_NAMES[item.type] || '';
      this.tooltipEl.classList.add('visible');
      clearTimeout(this._tooltipTimer);
      this._tooltipTimer = setTimeout(() => {
        this.tooltipEl.classList.remove('visible');
      }, 2000);
    } else if (this.tooltipEl) {
      this.tooltipEl.classList.remove('visible');
    }
  }

  getSelectedBlockType() {
    const slot = this.inventory.getSlot(this.selectedSlot);
    return slot ? slot.type : null;
  }

  showOverlay() {
    this.overlay.classList.remove('hidden');
  }

  hideOverlay() {
    this.overlay.classList.add('hidden');
  }

  // Survival HUD
  updateSurvival(health, hunger) {
    const heartsEl = document.getElementById('hearts');
    const hungerEl = document.getElementById('hunger-bar');
    if (!heartsEl || !hungerEl) return;

    // 10 hearts, each represents 2 HP
    let html = '';
    for (let i = 0; i < 10; i++) {
      const threshold = (i + 1) * 2;
      if (health >= threshold) {
        html += '<div class="heart full"></div>';
      } else if (health >= threshold - 1) {
        html += '<div class="heart half"></div>';
      } else {
        html += '<div class="heart empty"></div>';
      }
    }
    heartsEl.innerHTML = html;

    // 10 drumsticks, each represents 2 hunger
    let hHtml = '';
    for (let i = 0; i < 10; i++) {
      const threshold = (i + 1) * 2;
      if (hunger >= threshold) {
        hHtml += '<div class="drumstick full"></div>';
      } else if (hunger >= threshold - 1) {
        hHtml += '<div class="drumstick half"></div>';
      } else {
        hHtml += '<div class="drumstick empty"></div>';
      }
    }
    hungerEl.innerHTML = hHtml;
  }

  showDeathScreen() {
    document.getElementById('death-screen').style.display = 'flex';
  }

  hideDeathScreen() {
    document.getElementById('death-screen').style.display = 'none';
  }
}
