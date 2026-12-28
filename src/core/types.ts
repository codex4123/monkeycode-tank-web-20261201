export type Faction = 'player' | 'enemy';
export type GameState = 'playing' | 'victory' | 'defeat';
export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Obstacle {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Tank {
  id: string;
  faction: Faction;
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  direction: Direction;
  invincibleUntil: number;
  lastHitAt: number | null;
  alive: boolean;
}

export interface Bullet {
  id: string;
  faction: Faction;
  ownerId: string;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  alive: boolean;
}

export interface Effect {
  id: string;
  kind: 'hitFlash' | 'explosion';
  x: number;
  y: number;
  startedAt: number;
  durationMs: number;
}

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  fire: boolean;
}

export interface GameSnapshot {
  state: GameState;
  score: number;
  player: Tank;
  enemies: Tank[];
  bullets: Bullet[];
  obstacles: Obstacle[];
  effects: Effect[];
  now: number;
  firstFireAt: number;
  elapsedMs: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
