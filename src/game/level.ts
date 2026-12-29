export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface Point {
  x: number
  y: number
}

export interface LevelData {
  name: string
  walls: Rect[]
  playerSpawn: Point
  enemySpawns: Point[]
}

export const LEVEL_1: LevelData = {
  name: '钢铁要塞',
  walls: [
    { x: 200, y: 120, w: 80, h: 80 },
    { x: 480, y: 80, w: 120, h: 60 },
    { x: 680, y: 160, w: 80, h: 160 },
    { x: 120, y: 300, w: 200, h: 60 },
    { x: 440, y: 280, w: 80, h: 80 },
    { x: 600, y: 400, w: 160, h: 60 },
    { x: 280, y: 460, w: 80, h: 120 },
    { x: 760, y: 480, w: 100, h: 80 },
  ],
  playerSpawn: { x: 460, y: 560 },
  enemySpawns: [
    { x: 200, y: 40 },
    { x: 640, y: 40 },
    { x: 840, y: 60 },
  ],
}

export const LEVELS: LevelData[] = [LEVEL_1]

export function getLevel(index = 0): LevelData {
  return LEVELS[index % LEVELS.length]
}
