export const CANVAS_WIDTH = 640
export const CANVAS_HEIGHT = 480

export const TANK_SIZE = 28
export const BULLET_SIZE = 6
export const BASE_SIZE = 40

export const ENEMY_SCORE = 100
export const PLAYER_MAX_LIFE = 4
export const PLAYER_HIT_SHIELD_MS = 1200

export const ENEMY_AIM_TOLERANCE = 18
export const ENEMY_AIM_TOLERANCE_FIRE = 26

export const SPAWN_GRACE_MS = 1000
export const PROTECTION_FIRE_EXTRA_MS = 2600
export const LEVEL_CLEAR_MS = 1500

export const BULLET_SPEED = 320
export const PLAYER_SPEED = 140
export const FIXED_DT = 1 / 60

export const BASE_MAX_HP = 3
export const BASE_REPAIR_COOLDOWN_MS = 1500

export const DIR_VECTORS: Record<Direction, { x: number; y: number }> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 }
}

export type Direction = 'up' | 'down' | 'left' | 'right'
