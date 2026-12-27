export type GameStateValue = 'Ready' | 'Playing' | 'Paused' | 'LevelClear' | 'Win' | 'Lose'

export type Faction = 'player' | 'enemy'

export type Direction = 'up' | 'down' | 'left' | 'right'

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface DebugSnapshot {
  state: GameStateValue
  level: number
  totalLevels: number
  enemyTotalLeft: number
  enemyActiveCount: number
  score: number
  playerLife: number
  baseHp: number
  shotsFiredByPlayer: number
  playerHitsDealt: number
  killsByPlayer: number
  damageTakenByPlayer: number
  damageTakenByBase: number
  openElapsedMs: number
  particles: number
}

export type GameEvent =
  | 'fire'
  | 'hit'
  | 'explode'
  | 'playerHit'
  | 'baseHit'
  | 'scoreChange'
  | 'levelClear'
  | 'win'
  | 'lose'
