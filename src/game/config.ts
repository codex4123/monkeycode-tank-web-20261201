export const CANVAS_WIDTH = 640
export const CANVAS_HEIGHT = 480

export const TILE = 32
export const HUD_HEIGHT = 0

export const TANK_SIZE = 28
export const BULLET_SIZE = 6

export const PLAYER_SPEED = 130
export const ENEMY_SPEED = 70
export const BULLET_SPEED = 320

export const PLAYER_MAX_LIFE = 3
export const PLAYER_FIRE_COOLDOWN = 280
export const ENEMY_FIRE_COOLDOWN = 1400

export const ENEMY_COUNT = 4
export const ENEMY_SCORE = 100

export const LOGIC_FPS = 60
export const FIXED_DT = 1 / LOGIC_FPS

export interface LevelWall {
  x: number
  y: number
  w: number
  h: number
  destructible: boolean
}

export const WALLS: LevelWall[] = [
  { x: 96, y: 96, w: 64, h: 32, destructible: false },
  { x: 480, y: 96, w: 64, h: 32, destructible: false },
  { x: 96, y: 352, w: 64, h: 32, destructible: false },
  { x: 480, y: 352, w: 64, h: 32, destructible: false },
  { x: 288, y: 160, w: 64, h: 32, destructible: true },
  { x: 288, y: 288, w: 64, h: 32, destructible: true },
  { x: 160, y: 224, w: 32, h: 64, destructible: true },
  { x: 448, y: 224, w: 32, h: 64, destructible: true }
]

export const PLAYER_SPAWN = { x: 48, y: 400 }
export const BASE_POSITION = { x: CANVAS_WIDTH / 2 - 20, y: CANVAS_HEIGHT - 48 }
export const BASE_SIZE = 40

export const ENEMY_SPAWNS = [
  { x: 48, y: 16 },
  { x: 592, y: 16 },
  { x: 320, y: 16 },
  { x: 592, y: 160 }
]
