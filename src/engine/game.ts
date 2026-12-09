export type Phase = 'ready' | 'playing' | 'win' | 'lose';
export type Dir = 'up' | 'down' | 'left' | 'right';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Tank {
  id: string;
  pos: Vec2;
  dir: Dir;
  hp: number;
  alive: boolean;
}

export interface Bullet {
  id: string;
  pos: Vec2;
  dir: Dir;
  owner: 'player' | 'enemy';
}

export interface Obstacle {
  pos: Vec2;
  w: number;
  h: number;
}

export interface GameState {
  phase: Phase;
  score: number;
  targetScore: number;
  player: Tank;
  enemies: Tank[];
  bullets: Bullet[];
  obstacles: Obstacle[];
}

export const SCORE_PER_KILL = 100;
export const TARGET_SCORE = 500;
export const PLAYER_INITIAL_HP = 3;

export const FIELD_WIDTH = 640;
export const FIELD_HEIGHT = 480;
export const TANK_SIZE = 28;
export const BULLET_SPEED = 6;
export const TANK_SPEED = 3;

export function createInitialState(): GameState {
  return {
    phase: 'ready',
    score: 0,
    targetScore: TARGET_SCORE,
    player: {
      id: 'player',
      pos: { x: FIELD_WIDTH / 2 - TANK_SIZE / 2, y: FIELD_HEIGHT - TANK_SIZE - 8 },
      dir: 'up',
      hp: PLAYER_INITIAL_HP,
      alive: true,
    },
    enemies: [
      { id: 'e1', pos: { x: 60, y: 60 }, dir: 'down', hp: 1, alive: true },
      { id: 'e2', pos: { x: 280, y: 40 }, dir: 'down', hp: 1, alive: true },
      { id: 'e3', pos: { x: 500, y: 60 }, dir: 'down', hp: 1, alive: true },
      { id: 'e4', pos: { x: 160, y: 180 }, dir: 'down', hp: 1, alive: true },
      { id: 'e5', pos: { x: 420, y: 180 }, dir: 'down', hp: 1, alive: true },
    ],
    bullets: [],
    obstacles: [
      { pos: { x: 200, y: 130 }, w: 60, h: 20 },
      { pos: { x: 380, y: 130 }, w: 60, h: 20 },
      { pos: { x: 300, y: 300 }, w: 40, h: 80 },
    ],
  };
}

export function start(state: GameState): GameState {
  if (state.phase === 'ready') {
    state.phase = 'playing';
  }
  return state;
}

export function reset(state: GameState): GameState {
  const fresh = createInitialState();
  Object.assign(state, fresh);
  state.phase = 'playing';
  return state;
}

const DIR_VEC: Record<Dir, Vec2> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function aabbOverlap(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number,
): boolean {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

function hitsAnyObstacle(x: number, y: number, obstacles: Obstacle[]): boolean {
  return obstacles.some((o) =>
    aabbOverlap(x, y, TANK_SIZE, TANK_SIZE, o.pos.x, o.pos.y, o.w, o.h),
  );
}

export function movePlayer(state: GameState, dir: Dir): void {
  if (state.phase !== 'playing') return;
  const p = state.player;
  p.dir = dir;
  const d = DIR_VEC[dir];
  const nx = clamp(p.pos.x + d.x * TANK_SPEED, 0, FIELD_WIDTH - TANK_SIZE);
  const ny = clamp(p.pos.y + d.y * TANK_SPEED, 0, FIELD_HEIGHT - TANK_SIZE);
  if (!hitsAnyObstacle(nx, ny, state.obstacles)) {
    p.pos.x = nx;
    p.pos.y = ny;
  }
}

let bulletSeq = 0;

export function shoot(state: GameState): void {
  if (state.phase !== 'playing') return;
  const p = state.player;
  const d = DIR_VEC[p.dir];
  bulletSeq += 1;
  state.bullets.push({
    id: `b${bulletSeq}`,
    pos: { x: p.pos.x + TANK_SIZE / 2, y: p.pos.y + TANK_SIZE / 2 },
    dir: p.dir,
    owner: 'player',
  });
  void d;
}

export function tick(state: GameState): void {
  if (state.phase === 'win' || state.phase === 'lose') return;
  if (state.phase !== 'playing') return;

  for (const b of state.bullets) {
    const d = DIR_VEC[b.dir];
    b.pos.x += d.x * BULLET_SPEED;
    b.pos.y += d.y * BULLET_SPEED;
  }

  const remaining: Bullet[] = [];
  for (const b of state.bullets) {
    const outOfField =
      b.pos.x < 0 || b.pos.x > FIELD_WIDTH || b.pos.y < 0 || b.pos.y > FIELD_HEIGHT;
    if (outOfField) continue;

    if (hitsAnyObstacle(b.pos.x - 2, b.pos.y - 2, state.obstacles)) continue;

    let consumed = false;
    if (b.owner === 'player') {
      for (const e of state.enemies) {
        if (!e.alive) continue;
        if (aabbOverlap(b.pos.x - 2, b.pos.y - 2, 4, 4, e.pos.x, e.pos.y, TANK_SIZE, TANK_SIZE)) {
          e.alive = false;
          state.score += SCORE_PER_KILL;
          consumed = true;
          break;
        }
      }
    } else {
      const p = state.player;
      if (aabbOverlap(b.pos.x - 2, b.pos.y - 2, 4, 4, p.pos.x, p.pos.y, TANK_SIZE, TANK_SIZE)) {
        p.hp -= 1;
        if (p.hp <= 0) p.alive = false;
        consumed = true;
      }
    }
    if (!consumed) remaining.push(b);
  }
  state.bullets = remaining;
  state.enemies = state.enemies.filter((e) => e.alive);

  evaluateOutcome(state);
}

export function evaluateOutcome(state: GameState): void {
  if (state.phase !== 'playing') return;
  if (state.score >= state.targetScore) {
    state.phase = 'win';
    return;
  }
  if (state.player.hp <= 0) {
    state.phase = 'lose';
  }
}
