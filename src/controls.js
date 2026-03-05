import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';

export class Controls {
  constructor(camera, domElement) {
    this.keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      jump: false,
      sprint: false,
      crouch: false,
    };

    this.selectedSlot = 0;
    this.onBreakStart = null;
    this.onBreakEnd = null;
    this.onPlace = null;
    this.onCraftToggle = null;

    // Double-tap W sprint (like Minecraft)
    this._lastWPressTime = 0;
    this._sprintActive = false;

    this.pointerLock = new PointerLockControls(camera, domElement);

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onMouseDown = this._onMouseDown.bind(this);
    this._onMouseUp = this._onMouseUp.bind(this);
    this._onWheel = this._onWheel.bind(this);

    document.addEventListener('keydown', this._onKeyDown);
    document.addEventListener('keyup', this._onKeyUp);
    document.addEventListener('mousedown', this._onMouseDown);
    document.addEventListener('mouseup', this._onMouseUp);
    document.addEventListener('wheel', this._onWheel);
  }

  get isLocked() {
    return this.pointerLock.isLocked;
  }

  lock() {
    this.pointerLock.lock();
  }

  unlock() {
    this.pointerLock.unlock();
  }

  _onKeyDown(e) {
    switch (e.code) {
      case 'KeyW': {
        if (!this.keys.forward) {
          const now = performance.now();
          if (now - this._lastWPressTime < 300) {
            this._sprintActive = true;
          }
          this._lastWPressTime = now;
        }
        this.keys.forward = true;
        break;
      }
      case 'KeyS': this.keys.backward = true; break;
      case 'KeyA': this.keys.left = true; break;
      case 'KeyD': this.keys.right = true; break;
      case 'Space': this.keys.jump = true; break;
      case 'ShiftLeft': case 'ShiftRight': this.keys.crouch = true; break;
      case 'Digit1': this.selectedSlot = 0; break;
      case 'Digit2': this.selectedSlot = 1; break;
      case 'Digit3': this.selectedSlot = 2; break;
      case 'Digit4': this.selectedSlot = 3; break;
      case 'Digit5': this.selectedSlot = 4; break;
      case 'Digit6': this.selectedSlot = 5; break;
      case 'Digit7': this.selectedSlot = 6; break;
      case 'Digit8': this.selectedSlot = 7; break;
      case 'Digit9': this.selectedSlot = 8; break;
      case 'KeyE':
        if (this.onCraftToggle) this.onCraftToggle();
        break;
    }
  }

  _onKeyUp(e) {
    switch (e.code) {
      case 'KeyW':
        this.keys.forward = false;
        this._sprintActive = false;
        this.keys.sprint = false;
        break;
      case 'KeyS': this.keys.backward = false; break;
      case 'KeyA': this.keys.left = false; break;
      case 'KeyD': this.keys.right = false; break;
      case 'Space': this.keys.jump = false; break;
      case 'ShiftLeft': case 'ShiftRight': this.keys.crouch = false; break;
    }
  }

  _updateSprint() {
    this.keys.sprint = this._sprintActive && this.keys.forward && !this.keys.crouch;
  }

  _onMouseDown(e) {
    if (!this.isLocked) return;
    if (e.button === 0 && this.onBreakStart) this.onBreakStart();
    if (e.button === 2 && this.onPlace) this.onPlace();
  }

  _onMouseUp(e) {
    if (e.button === 0 && this.onBreakEnd) this.onBreakEnd();
  }

  _onWheel(e) {
    if (!this.isLocked) return;
    if (e.deltaY > 0) {
      this.selectedSlot = (this.selectedSlot + 1) % 9;
    } else {
      this.selectedSlot = (this.selectedSlot + 8) % 9;
    }
  }
}
