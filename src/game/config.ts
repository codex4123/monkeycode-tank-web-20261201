// 与关卡无关的全局物理与循环常量。关卡相关内容见 levels.ts。
export const CANVAS_WIDTH = 640
export const CANVAS_HEIGHT = 480

export const TILE = 32
export const HUD_HEIGHT = 0

export const TANK_SIZE = 28
export const BULLET_SIZE = 6

export const PLAYER_SPEED = 130
export const BULLET_SPEED = 320

export const PLAYER_MAX_LIFE = 4
export const PLAYER_FIRE_COOLDOWN = 260
export const ENEMY_FIRE_JITTER = 500
export const ENEMY_AIM_TOLERANCE = 18

export const ENEMY_SCORE = 100

export const BASE_MAX_LIFE = 2
export const BASE_REPAIR_COOLDOWN_MS = 2000
export const PLAYER_HIT_SHIELD_MS = 1200
export const SPAWN_GRACE_MS = 1000
// 保护窗口内敌人开火强制冷却下限，压缩窗口内弹幕密度
export const PROTECTION_FIRE_EXTRA_MS = 2600

export const LOGIC_FPS = 60
export const FIXED_DT = 1 / LOGIC_FPS

export const BASE_SIZE = 40

// 便捷再导出（levels 依赖本文件的常量，此处再导出不会形成循环求值）
export { LEVELS, LEVEL_1, LEVEL_2, LEVEL_3, getLevel, type EnemyProfile, type LevelConfig } from './levels'

export interface LevelWall {
  x: number
  y: number
  w: number
  h: number
  destructible: boolean
}

// ---- 兼容旧导入：以下默认值对应第 1 关，使用字面量以避免与 levels.ts 循环依赖 ----
// 仅用于未显式传入关卡数据的旧模块/测试；实际运行以 levels.ts 为准。
export const ENEMY_COUNT = 4
export const ENEMY_SPEED = 70
export const ENEMY_FIRE_COOLDOWN = 1800
export const PROTECTION_WINDOW_MS = 15000
export const PLAYER_SPAWN = { x: 48, y: 400 }
export const BASE_POSITION = { x: CANVAS_WIDTH / 2 - BASE_SIZE / 2, y: CANVAS_HEIGHT - BASE_SIZE - 8 }
export const SPAWN_SCHEDULE: number[] = [0, 13000, 28000, 44000]
export const ENEMY_SPAWNS = [
  { x: 48, y: 16 },
  { x: 592, y: 16 },
  { x: 320, y: 16 },
  { x: 592, y: 160 }
]
export const WALLS: LevelWall[] = [
  { x: 128, y: 96, w: 64, h: 32, destructible: false },
  { x: 448, y: 96, w: 64, h: 32, destructible: false },
  { x: 128, y: 352, w: 64, h: 32, destructible: false },
  { x: 448, y: 352, w: 64, h: 32, destructible: false },
  { x: 288, y: 160, w: 64, h: 32, destructible: true },
  { x: 288, y: 288, w: 64, h: 32, destructible: true },
  { x: 160, y: 224, w: 32, h: 64, destructible: true },
  { x: 448, y: 224, w: 32, h: 64, destructible: true }
]
