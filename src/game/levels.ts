import { CANVAS_WIDTH, CANVAS_HEIGHT, TILE } from './config'
import type { LevelWall } from './config'
import type { Vec2 } from './types'

export type EnemyBehavior = 'chaser' | 'hunter' | 'camper'

export interface EnemyProfile {
  behavior: EnemyBehavior
  speed: number
  maxLife: number
  fireCooldownMs: number
}

export interface LevelConfig {
  index: number
  name: string
  walls: LevelWall[]
  playerSpawn: Vec2
  basePosition: Vec2
  baseMaxLife: number
  baseRepairCooldownMs: number
  enemySpawns: Vec2[]
  enemyProfiles: EnemyProfile[]
  spawnSchedule: number[]
  protectionWindowMs: number
  /** camper 变体的驻守格中心点（世界坐标）；无 camper 时可空 */
  campPoints?: Vec2[]
}

const BASE_SIZE = 40
const baseDefault = { x: CANVAS_WIDTH / 2 - BASE_SIZE / 2, y: CANVAS_HEIGHT - BASE_SIZE - 8 }

/** 生成按格坐标（列,行）的墙块，单位 TILE */
function w(col: number, row: number, wTiles: number, hTiles: number, destructible: boolean): LevelWall {
  return { x: col * TILE, y: row * TILE, w: wTiles * TILE, h: hTiles * TILE, destructible }
}

// ---------- 第 1 关（热身）：对称开阔，砖墙为主，2 处钢墙掩体 ----------
const LEVEL_1_WALLS: LevelWall[] = [
  // 对称钢墙掩体（不可破坏）
  w(4, 3, 2, 1, false),
  w(14, 3, 2, 1, false),
  w(4, 11, 2, 1, false),
  w(14, 11, 2, 1, false),
  // 中央砖墙
  w(9, 5, 2, 1, true),
  w(9, 9, 2, 1, true),
  w(5, 7, 1, 2, true),
  w(14, 7, 1, 2, true)
]

export const LEVEL_1: LevelConfig = {
  index: 1,
  name: '热身 · 开阔对枪',
  walls: LEVEL_1_WALLS,
  playerSpawn: { x: 48, y: 400 },
  basePosition: { ...baseDefault },
  baseMaxLife: 4,
  baseRepairCooldownMs: 4200,
  enemySpawns: [
    { x: 48, y: 16 },
    { x: 592, y: 16 },
    { x: 320, y: 16 },
    { x: 592, y: 160 }
  ],
  enemyProfiles: [
    { behavior: 'chaser', speed: 62, maxLife: 1, fireCooldownMs: 2600 },
    { behavior: 'chaser', speed: 62, maxLife: 1, fireCooldownMs: 2600 },
    { behavior: 'chaser', speed: 62, maxLife: 1, fireCooldownMs: 2600 },
    { behavior: 'chaser', speed: 62, maxLife: 1, fireCooldownMs: 2600 }
  ],
  spawnSchedule: [0, 13000, 28000, 44000],
  protectionWindowMs: 15000
}

// ---------- 第 2 关（夹击）：中央十字钢墙切割四象限，chaser+hunter ----------
const LEVEL_2_WALLS: LevelWall[] = [
  // 中央十字钢墙
  w(9, 3, 2, 4, false),
  w(9, 8, 2, 4, false),
  w(4, 7, 5, 2, false),
  w(11, 7, 5, 2, false),
  // 四象限砖墙
  w(2, 2, 2, 1, true),
  w(16, 2, 2, 1, true),
  w(2, 12, 2, 1, true),
  w(16, 12, 2, 1, true),
  w(5, 4, 1, 2, true),
  w(14, 4, 1, 2, true),
  w(5, 9, 1, 2, true),
  w(14, 9, 1, 2, true)
]

export const LEVEL_2: LevelConfig = {
  index: 2,
  name: '夹击 · 四象限迂回',
  walls: LEVEL_2_WALLS,
  playerSpawn: { x: 48, y: 400 },
  basePosition: { ...baseDefault },
  baseMaxLife: 3,
  baseRepairCooldownMs: 3200,
  enemySpawns: [
    { x: 48, y: 16 },
    { x: 592, y: 16 },
    { x: 320, y: 16 },
    { x: 592, y: 160 },
    { x: 48, y: 160 }
  ],
  enemyProfiles: [
    { behavior: 'chaser', speed: 80, maxLife: 1, fireCooldownMs: 1500 },
    { behavior: 'hunter', speed: 85, maxLife: 1, fireCooldownMs: 1500 },
    { behavior: 'chaser', speed: 82, maxLife: 2, fireCooldownMs: 1500 },
    { behavior: 'hunter', speed: 90, maxLife: 1, fireCooldownMs: 1500 },
    { behavior: 'hunter', speed: 88, maxLife: 2, fireCooldownMs: 1500 }
  ],
  spawnSchedule: [0, 9000, 20000, 32000, 44000],
  protectionWindowMs: 12000
}

// ---------- 第 3 关（高压）：迷宫多通道，chaser+hunter+camper ----------
const LEVEL_3_WALLS: LevelWall[] = [
  // 迷宫式通道：多段钢墙与砖墙混合
  w(3, 3, 1, 6, false),
  w(16, 3, 1, 6, false),
  w(7, 5, 6, 1, true),
  w(7, 9, 6, 1, true),
  w(3, 11, 5, 1, true),
  w(12, 11, 5, 1, true),
  w(9, 3, 2, 1, true),
  // 基地前方双砖墙
  w(8, 12, 2, 1, true),
  w(11, 12, 2, 1, true),
  // 侧翼钢墙卡位
  w(7, 7, 1, 2, false),
  w(12, 7, 1, 2, false)
]

export const LEVEL_3: LevelConfig = {
  index: 3,
  name: '高压 · 装甲压力',
  walls: LEVEL_3_WALLS,
  playerSpawn: { x: 48, y: 400 },
  basePosition: { ...baseDefault },
  baseMaxLife: 3,
  baseRepairCooldownMs: 2800,
  enemySpawns: [
    { x: 48, y: 16 },
    { x: 592, y: 16 },
    { x: 320, y: 16 },
    { x: 592, y: 160 },
    { x: 48, y: 160 },
    { x: 320, y: 160 }
  ],
  enemyProfiles: [
    { behavior: 'chaser', speed: 95, maxLife: 2, fireCooldownMs: 1200 },
    { behavior: 'hunter', speed: 100, maxLife: 2, fireCooldownMs: 1200 },
    { behavior: 'camper', speed: 90, maxLife: 2, fireCooldownMs: 1200 },
    { behavior: 'chaser', speed: 105, maxLife: 1, fireCooldownMs: 1200 },
    { behavior: 'hunter', speed: 98, maxLife: 3, fireCooldownMs: 1200 },
    { behavior: 'camper', speed: 92, maxLife: 2, fireCooldownMs: 1200 }
  ],
  spawnSchedule: [0, 8000, 18000, 28000, 40000, 52000],
  protectionWindowMs: 10000,
  campPoints: [
    { x: 320, y: 200 },
    { x: 320, y: 320 }
  ]
}

export const LEVELS: LevelConfig[] = [LEVEL_1, LEVEL_2, LEVEL_3]

export function getLevel(index: number): LevelConfig {
  const lv = LEVELS[index - 1]
  return lv ?? LEVELS[0]
}
