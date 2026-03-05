import { PLAYER_WIDTH, PLAYER_HEIGHT, PLAYER_EYE_HEIGHT, WALK_SPEED, SPRINT_SPEED, CROUCH_SPEED, CROUCH_EYE_HEIGHT, JUMP_VELOCITY, GRAVITY } from './constants.js';
import { isSolid } from './blocks.js';

export class Player {
  constructor(camera, world) {
    this.camera = camera;
    this.world = world;

    this.position = { x: 0, y: 0, z: 0 }; // feet position
    this.velocity = { x: 0, y: 0, z: 0 };
    this.onGround = false;

    this.halfWidth = PLAYER_WIDTH / 2;
    this.crouching = false;

    // Fall tracking
    this.peakY = 0;
    this.onFall = null; // callback(distance)
  }

  spawn(wx, wz) {
    const height = this.world.getTerrainHeight(wx, wz);
    this.position.x = wx + 0.5;
    this.position.y = height + 2;
    this.position.z = wz + 0.5;
    this.velocity.x = 0;
    this.velocity.y = 0;
    this.velocity.z = 0;
    this.onGround = false;
    this.peakY = this.position.y;
  }

  update(dt, keys, cameraDirection) {
    // Crouching state — only active when on ground
    this.crouching = keys.crouch && this.onGround;

    // Movement input — cannot sprint while crouching
    let speed;
    if (this.crouching) {
      speed = CROUCH_SPEED;
    } else if (keys.sprint && !keys.crouch) {
      speed = SPRINT_SPEED;
    } else {
      speed = WALK_SPEED;
    }

    // Forward/right vectors projected onto XZ plane
    const forward = { x: -Math.sin(cameraDirection), z: -Math.cos(cameraDirection) };
    const right = { x: Math.cos(cameraDirection), z: -Math.sin(cameraDirection) };

    let moveX = 0, moveZ = 0;
    if (keys.forward) { moveX += forward.x; moveZ += forward.z; }
    if (keys.backward) { moveX -= forward.x; moveZ -= forward.z; }
    if (keys.left) { moveX -= right.x; moveZ -= right.z; }
    if (keys.right) { moveX += right.x; moveZ += right.z; }

    // Normalize
    const len = Math.sqrt(moveX * moveX + moveZ * moveZ);
    if (len > 0) {
      moveX = (moveX / len) * speed;
      moveZ = (moveZ / len) * speed;
    }

    this.velocity.x = moveX;
    this.velocity.z = moveZ;

    // Jump
    if (keys.jump && this.onGround) {
      this.velocity.y = JUMP_VELOCITY;
      this.onGround = false;
    }

    // Gravity
    this.velocity.y -= GRAVITY * dt;

    const wasOnGround = this.onGround;

    // Move and collide per axis: Y first, then X, then Z
    this._moveAxis('y', this.velocity.y * dt);
    this._moveAxis('x', this.velocity.x * dt);
    this._moveAxis('z', this.velocity.z * dt);

    // Fall tracking: track peak Y while airborne, fire once on landing
    if (!this.onGround) {
      this.peakY = Math.max(this.peakY, this.position.y);
    }
    if (!wasOnGround && this.onGround) {
      const fallDistance = this.peakY - this.position.y;
      if (fallDistance > 0 && this.onFall) {
        this.onFall(fallDistance);
      }
      this.peakY = this.position.y;
    }
    if (wasOnGround && !this.onGround) {
      this.peakY = this.position.y;
    }

    // Update camera — lower eye height when crouching
    const eyeH = this.crouching ? CROUCH_EYE_HEIGHT : PLAYER_EYE_HEIGHT;
    this.camera.position.set(this.position.x, this.position.y + eyeH, this.position.z);
  }

  _moveAxis(axis, delta) {
    this.position[axis] += delta;

    if (this._collides()) {
      this.position[axis] -= delta;
      if (axis === 'y') {
        if (delta < 0) this.onGround = true;
        this.velocity.y = 0;
      }
    } else if (axis === 'y') {
      this.onGround = false;
    } else if (this.crouching && this.onGround && this._isOverEdge()) {
      // Edge prevention: revert horizontal movement if it would walk off a ledge
      this.position[axis] -= delta;
    }
  }

  _collides() {
    const px = this.position.x;
    const py = this.position.y;
    const pz = this.position.z;
    const hw = this.halfWidth;

    const minX = Math.floor(px - hw);
    const maxX = Math.floor(px + hw);
    const minY = Math.floor(py);
    const maxY = Math.floor(py + PLAYER_HEIGHT);
    const minZ = Math.floor(pz - hw);
    const maxZ = Math.floor(pz + hw);

    for (let bx = minX; bx <= maxX; bx++) {
      for (let by = minY; by <= maxY; by++) {
        for (let bz = minZ; bz <= maxZ; bz++) {
          if (isSolid(this.world.getBlock(bx, by, bz))) {
            // AABB overlap check
            if (px + hw > bx && px - hw < bx + 1 &&
                py + PLAYER_HEIGHT > by && py < by + 1 &&
                pz + hw > bz && pz - hw < bz + 1) {
              return true;
            }
          }
        }
      }
    }
    return false;
  }

  _isOverEdge() {
    const px = this.position.x;
    const py = this.position.y;
    const pz = this.position.z;
    const hw = this.halfWidth;

    // Check the block just below each foot corner
    const checkY = Math.floor(py - 0.01);

    const corners = [
      [px - hw, pz - hw],
      [px - hw, pz + hw],
      [px + hw, pz - hw],
      [px + hw, pz + hw],
    ];

    for (const [cx, cz] of corners) {
      if (!isSolid(this.world.getBlock(Math.floor(cx), checkY, Math.floor(cz)))) {
        return true;
      }
    }
    return false;
  }
}
