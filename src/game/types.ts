export type Direction = 'up' | 'down' | 'left' | 'right';

export type GameStatus = 'idle' | 'playing' | 'gameover';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Player {
  pos: Vec2;
  dir: Direction;
  speed: number;
  size: number;
}

export interface Enemy {
  id: number;
  pos: Vec2;
  dir: Direction;
  speed: number;
  size: number;
  alive: boolean;
  fireTimer: number;
}

export interface Bullet {
  id: number;
  pos: Vec2;
  dir: Direction;
  speed: number;
  owner: 'player' | 'enemy';
  size: number;
}

export interface World {
  status: GameStatus;
  player: Player;
  enemies: Enemy[];
  bullets: Bullet[];
  score: number;
  lives: number;
  cooldown: number;
  nextEnemyId: number;
  nextBulletId: number;
  clock: number;
  enemySpawnTimer: number;
}

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  fire: boolean;
}

export interface GameStateSnapshot {
  status: GameStatus;
  player: Vec2;
  playerDir: Direction;
  enemies: Vec2[];
  bullets: Array<Vec2 & { owner: 'player' | 'enemy' }>;
  score: number;
  lives: number;
}
