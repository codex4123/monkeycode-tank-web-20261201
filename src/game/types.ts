export type Direction = 'up' | 'down' | 'left' | 'right'

export type GameStateValue = 'Ready' | 'Playing' | 'Paused' | 'LevelClear' | 'Win' | 'Lose'

export interface Vec2 {
  x: number
  y: number
}

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export type Faction = 'player' | 'enemy'

export const DIR_VECTORS: Record<Direction, Vec2> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 }
}
