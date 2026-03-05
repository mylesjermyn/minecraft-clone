export const CHUNK_SIZE = 16;
export const WORLD_HEIGHT = 64;
export const RENDER_DISTANCE = 4;

export const WALK_SPEED = 4.3;
export const SPRINT_SPEED = 5.6;
export const JUMP_VELOCITY = 8.0;
export const GRAVITY = 24.0;

export const PLAYER_WIDTH = 0.6;
export const PLAYER_HEIGHT = 1.8;
export const PLAYER_EYE_HEIGHT = 1.62;

export const CROUCH_SPEED = 1.3;
export const CROUCH_EYE_HEIGHT = 1.27;

export const RAYCAST_RANGE = 5;

export const BASE_HEIGHT = 24;
export const TERRAIN_AMPLITUDE = 16;
export const TERRAIN_OCTAVES = 4;
export const TERRAIN_LACUNARITY = 2.0;
export const TERRAIN_PERSISTENCE = 0.5;

export const SKY_COLOR = 0x87ceeb;
export const FOG_NEAR = (RENDER_DISTANCE - 1) * CHUNK_SIZE;
export const FOG_FAR = RENDER_DISTANCE * CHUNK_SIZE;
