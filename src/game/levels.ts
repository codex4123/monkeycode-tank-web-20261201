export interface WallBlock {
  x: number
  y: number
  w: number
  h: number
  destructible: boolean
}

export interface LevelConfig {
  index: number
  enemyCount: number
  chaserRatio: number
  protectionWindowMs: number
  walls: WallBlock[]
}

const TILE = 40

function wall(gridX: number, gridY: number, destructible = true): WallBlock {
  return { x: gridX * TILE, y: gridY * TILE, w: TILE, h: TILE, destructible }
}

export const LEVELS: LevelConfig[] = [
  {
    index: 1,
    enemyCount: 4,
    chaserRatio: 0.5,
    protectionWindowMs: 2000,
    walls: [wall(3, 2), wall(3, 3), wall(10, 2), wall(10, 3), wall(6, 5, false), wall(7, 5, false)]
  },
  {
    index: 2,
    enemyCount: 5,
    chaserRatio: 0.6,
    protectionWindowMs: 1800,
    walls: [wall(2, 2), wall(2, 3), wall(7, 2), wall(8, 2), wall(4, 5), wall(9, 5), wall(11, 1, false)]
  },
  {
    index: 3,
    enemyCount: 6,
    chaserRatio: 0.7,
    protectionWindowMs: 1500,
    walls: [wall(1, 4), wall(2, 4), wall(5, 2), wall(5, 5), wall(9, 2), wall(9, 3), wall(12, 4, false)]
  }
]
