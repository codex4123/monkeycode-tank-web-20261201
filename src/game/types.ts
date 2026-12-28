export type Vec2 = { x: number; y: number };

export type Direction = 'up' | 'down' | 'left' | 'right';

export type Faction = 'player' | 'enemy';

export type Outcome = 'running' | 'victory' | 'defeat';

export interface Tank {
  id: string;
  faction: Faction;
  pos: Vec2;
  size: number;
  dir: Direction;
  hp: number;
  maxHp: number;
  speed: number;
  fireCooldownMs: number;
  alive: boolean;
  controllable: boolean;
}

export interface Bullet {
  id: string;
  owner: Faction;
  pos: Vec2;
  dir: Direction;
  speed: number;
  radius: number;
  alive: boolean;
}

export interface Wall {
  id: string;
  pos: Vec2;
  w: number;
  h: number;
}

export type EffectKind = 'hit' | 'explosion';

export interface Effect {
  id: string;
  kind: EffectKind;
  pos: Vec2;
  ageMs: number;
  durationMs: number;
}

export interface GameState {
  outcome: Outcome;
  player: Tank;
  enemies: Tank[];
  bullets: Bullet[];
  walls: Wall[];
  effects: Effect[];
  score: number;
}

export interface InputIntent {
  dirs: Set<Direction>;
  firing: boolean;
}
