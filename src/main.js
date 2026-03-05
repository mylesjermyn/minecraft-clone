import * as THREE from 'three';
import { SKY_COLOR, FOG_NEAR, FOG_FAR, CHUNK_SIZE } from './constants.js';
import { BlockType } from './blocks.js';
import { createTextureAtlas, createItemSprites, createBreakTextures } from './textures.js';
import { World } from './world.js';
import { Player } from './player.js';
import { Controls } from './controls.js';
import { BlockInteraction } from './block-interaction.js';
import { UI } from './ui.js';
import { Inventory } from './inventory.js';
import { InventoryScreen } from './crafting.js';
import { isBlock } from './items.js';
import { Survival } from './survival.js';
import { HandRenderer } from './hand.js';

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setClearColor(SKY_COLOR);
document.body.appendChild(renderer.domElement);

// Scene
const scene = new THREE.Scene();
scene.background = new THREE.Color(SKY_COLOR);
scene.fog = new THREE.Fog(SKY_COLOR, FOG_NEAR, FOG_FAR);

// Camera
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
scene.add(camera); // needed so camera children (hand block mesh) render

// Lighting
const ambient = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambient);
const sun = new THREE.DirectionalLight(0xffffff, 0.8);
sun.position.set(100, 200, 100);
scene.add(sun);

// Texture atlas & material
const { texture, canvas: atlasCanvas } = createTextureAtlas();
const material = new THREE.MeshLambertMaterial({ map: texture });
const itemSprites = createItemSprites(atlasCanvas);
const breakTextures = createBreakTextures();

// World
const world = new World(scene, material);

// Inventory with starting items
const inventory = new Inventory();
inventory.addItem(BlockType.WOOD, 10);
inventory.addItem(BlockType.DIRT, 10);
inventory.addItem(BlockType.COBBLESTONE, 10);

// Player
const player = new Player(camera, world);

// Controls
const controls = new Controls(camera, renderer.domElement);

// Block interaction
const interaction = new BlockInteraction(camera, world, scene, breakTextures);

// UI
const ui = new UI(inventory, itemSprites);

// Inventory Screen (crafting)
const crafting = new InventoryScreen(inventory, itemSprites);

// Hand renderer (item in hand view model)
const hand = new HandRenderer(camera, material);

// Survival
const survival = new Survival();

// Crafting toggle
let craftingOpen = false;

controls.onCraftToggle = () => {
  if (survival.isDead) return;
  craftingOpen = crafting.toggle();
  if (craftingOpen) {
    controls.unlock();
  } else {
    controls.lock();
  }
};

// Pointer lock flow
const overlay = document.getElementById('overlay');
overlay.addEventListener('click', () => {
  if (!craftingOpen && !survival.isDead) {
    controls.lock();
  }
});

controls.pointerLock.addEventListener('lock', () => {
  ui.hideOverlay();
});

controls.pointerLock.addEventListener('unlock', () => {
  if (!craftingOpen && !survival.isDead) {
    ui.showOverlay();
  }
});

// Hold-to-break callbacks
controls.onBreakStart = () => {
  if (survival.isDead) return;
  const slot = inventory.getSlot(controls.selectedSlot);
  interaction.breakStart(slot ? slot.type : null);
};

controls.onBreakEnd = () => {
  interaction.breakEnd();
};

// Place callback — consume from inventory
controls.onPlace = () => {
  if (survival.isDead) return;
  const blockType = ui.getSelectedBlockType();
  if (blockType === null) return;
  if (!isBlock(blockType)) return; // Tools/items cannot be placed
  const placed = interaction.placeBlock(blockType, player.position);
  if (placed) {
    inventory.removeFromSlot(controls.selectedSlot);
  }
};

// Fall damage
player.onFall = (distance) => {
  survival.applyFallDamage(distance);
};

// Death / Respawn
const respawnBtn = document.getElementById('respawn-btn');
respawnBtn.addEventListener('click', () => {
  survival.respawn();
  ui.hideDeathScreen();
  player.spawn(spawnX, spawnZ);
  controls.lock();
});

// Suppress right-click context menu
document.addEventListener('contextmenu', (e) => e.preventDefault());

// Resize
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Spawn player
const spawnX = 0;
const spawnZ = 0;
// Force initial chunks to load so terrain height is available
world.update(spawnX, spawnZ);
// Rebuild all dirty chunks immediately for spawn
for (let i = 0; i < 100; i++) {
  world.update(spawnX, spawnZ);
}
player.spawn(spawnX, spawnZ);

// Game loop
let lastTime = performance.now();

function gameLoop(time) {
  requestAnimationFrame(gameLoop);

  let dt = (time - lastTime) / 1000;
  lastTime = time;

  // Cap delta time
  if (dt > 0.1) dt = 0.1;

  if (controls.isLocked && !craftingOpen) {
    // Camera yaw for movement direction
    const euler = new THREE.Euler(0, 0, 0, 'YXZ');
    euler.setFromQuaternion(camera.quaternion);
    const yaw = euler.y;

    if (!survival.isDead) {
      controls._updateSprint();
      player.update(dt, controls.keys, yaw);
      survival.update(dt);

      // Update break progress
      const broken = interaction.updateBreaking(dt);
      if (broken !== null) {
        inventory.addItem(broken);
      }
    }

    world.update(player.position.x, player.position.z);
    interaction.update();
    ui.update(controls.selectedSlot);
    ui.updateSurvival(survival.health, survival.hunger);

    // Update hand item
    const heldSlot = inventory.getSlot(controls.selectedSlot);
    hand.update(heldSlot ? heldSlot.type : null);

    // Check death
    if (survival.isDead) {
      interaction.breakEnd();
      controls.unlock();
      ui.showDeathScreen();
    }
  } else {
    // Hide hand when inventory open or controls unlocked
    hand.update(null);
  }

  renderer.render(scene, camera);
}

requestAnimationFrame(gameLoop);
