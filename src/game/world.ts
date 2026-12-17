import {
  BULLET_SIZE,
  BULLET_SPEED,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  ENEMY_FIRE_INTERVAL,
  ENEMY_SIZE,
  ENEMY_SPAWN_INTERVAL,
  ENEMY_SPEED,
  HIT_SCORE,
  INITIAL_ENEMY_COUNT,
  INITIAL_LIVES,
  MAX_ENEMIES,
  PLAYER_SIZE,
  PLAYER_SPEED,
  SHOOT_COOLDOWN,
} from './constants';
import type { Direction, Enemy, GameStateSnapshot, InputState, Vec2, World } from './types';

const ENEMY_SPAWN_SLOTS: Vec2[] = [
  { x: 80, y: 80 },
  { x: 240, y: 80 },
  { x: 400, y: 80 },
  { x: 560, y: 80 },
  { x: 160, y: 160 },
  { x: 480, y: 160 },
];

const DIRECTION_DELTA: Record<Direction, Vec2> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function createEnemy(id: number, pos: Vec2, dir: Direction): Enemy {
  return {
    id,
    pos: { x: pos.x, y: pos.y },
    dir,
    speed: ENEMY_SPEED,
    size: ENEMY_SIZE,
    alive: true,
    fireTimer: ENEMY_FIRE_INTERVAL,
  };
}

export function createInitialWorld(status: World['status'] = 'playing'): World {
  const enemies: Enemy[] = [];
  for (let index = 0; index < INITIAL_ENEMY_COUNT; index += 1) {
    const slot = ENEMY_SPAWN_SLOTS[index];
    enemies.push(createEnemy(index + 1, slot, index % 2 === 0 ? 'down' : 'right'));
  }

  return {
    status,
    player: {
      pos: { x: CANVAS_WIDTH / 2 - PLAYER_SIZE / 2, y: CANVAS_HEIGHT - PLAYER_SIZE - 40 },
      dir: 'up',
      speed: PLAYER_SPEED,
      size: PLAYER_SIZE,
    },
    enemies,
    bullets: [],
    score: 0,
    lives: INITIAL_LIVES,
    cooldown: 0,
    nextEnemyId: enemies.length + 1,
    nextBulletId: 1,
    clock: 0,
    enemySpawnTimer: ENEMY_SPAWN_INTERVAL,
  };
}

export function createIdleWorld(): World {
  return createInitialWorld('idle');
}

export function handleInput(world: World, input: InputState, dt: number): void {
  if (world.status !== 'playing') {
    return;
  }

  const { player } = world;
  let dx = 0;
  let dy = 0;
  let dir: Direction = player.dir;

  if (input.up) {
    dy -= 1;
    dir = 'up';
  } else if (input.down) {
    dy += 1;
    dir = 'down';
  } else if (input.left) {
    dx -= 1;
    dir = 'left';
  } else if (input.right) {
    dx += 1;
    dir = 'right';
  }

  player.dir = dir;
  if (dx !== 0 || dy !== 0) {
    player.pos.x = clamp(player.pos.x + dx * player.speed * dt, 0, CANVAS_WIDTH - player.size);
    player.pos.y = clamp(player.pos.y + dy * player.speed * dt, 0, CANVAS_HEIGHT - player.size);
  }

  if (input.fire && world.cooldown <= 0) {
    shootPlayer(world);
    world.cooldown = SHOOT_COOLDOWN;
  }
}

function shootPlayer(world: World): void {
  const { player } = world;
  const delta = DIRECTION_DELTA[player.dir];
  world.bullets.push({
    id: world.nextBulletId,
    pos: {
      x: player.pos.x + player.size / 2 - BULLET_SIZE / 2 + delta.x * (player.size / 2),
      y: player.pos.y + player.size / 2 - BULLET_SIZE / 2 + delta.y * (player.size / 2),
    },
    dir: player.dir,
    speed: BULLET_SPEED,
    owner: 'player',
    size: BULLET_SIZE,
  });
  world.nextBulletId += 1;
}

function updateBullets(world: World, dt: number): void {
  for (const bullet of world.bullets) {
    const delta = DIRECTION_DELTA[bullet.dir];
    bullet.pos.x += delta.x * bullet.speed * dt;
    bullet.pos.y += delta.y * bullet.speed * dt;
  }

  world.bullets = world.bullets.filter(
    (bullet) =>
      bullet.pos.x >= -bullet.size &&
      bullet.pos.x <= CANVAS_WIDTH + bullet.size &&
      bullet.pos.y >= -bullet.size &&
      bullet.pos.y <= CANVAS_HEIGHT + bullet.size,
  );
}

function overlaps(
  a: { pos: Vec2; size: number },
  b: { pos: Vec2; size: number },
): boolean {
  return (
    a.pos.x < b.pos.x + b.size &&
    a.pos.x + a.size > b.pos.x &&
    a.pos.y < b.pos.y + b.size &&
    a.pos.y + a.size > b.pos.y
  );
}

function updateEnemies(world: World, dt: number): void {
  for (const enemy of world.enemies) {
    if (!enemy.alive) {
      continue;
    }
    const delta = DIRECTION_DELTA[enemy.dir];
    const nextX = enemy.pos.x + delta.x * enemy.speed * dt;
    const nextY = enemy.pos.y + delta.y * enemy.speed * dt;

    if (nextX < 0 || nextX > CANVAS_WIDTH - enemy.size) {
      enemy.dir = enemy.dir === 'left' ? 'right' : 'left';
    } else {
      enemy.pos.x = nextX;
    }

    if (nextY < 0 || nextY > CANVAS_HEIGHT - enemy.size) {
      enemy.dir = enemy.dir === 'up' ? 'down' : 'up';
    } else {
      enemy.pos.y = nextY;
    }

    enemy.fireTimer -= dt;
    if (enemy.fireTimer <= 0) {
      enemy.fireTimer = ENEMY_FIRE_INTERVAL;
      if (world.bullets.length < 30) {
        const bulletDir: Direction = 'down';
        world.bullets.push({
          id: world.nextBulletId,
          pos: {
            x: enemy.pos.x + enemy.size / 2 - BULLET_SIZE / 2,
            y: enemy.pos.y + enemy.size,
          },
          dir: bulletDir,
          speed: BULLET_SPEED * 0.7,
          owner: 'enemy',
          size: BULLET_SIZE,
        });
        world.nextBulletId += 1;
      }
    }
  }

  world.enemySpawnTimer -= dt;
  if (world.enemySpawnTimer <= 0 && world.enemies.length < MAX_ENEMIES) {
    world.enemySpawnTimer = ENEMY_SPAWN_INTERVAL;
    const slot = ENEMY_SPAWN_SLOTS[world.nextEnemyId % ENEMY_SPAWN_SLOTS.length];
    world.enemies.push(createEnemy(world.nextEnemyId, slot, 'down'));
    world.nextEnemyId += 1;
  }
}

function resolveCollisions(world: World): void {
  const survivingBullets = [];

  for (const bullet of world.bullets) {
    let consumed = false;

    if (bullet.owner === 'player') {
      for (const enemy of world.enemies) {
        if (enemy.alive && overlaps(bullet, enemy)) {
          enemy.alive = false;
          world.score += HIT_SCORE;
          consumed = true;
          break;
        }
      }
    } else if (overlaps(bullet, world.player)) {
      world.lives = Math.max(0, world.lives - 1);
      consumed = true;
    }

    if (!consumed) {
      survivingBullets.push(bullet);
    }
  }

  world.bullets = survivingBullets;
  world.enemies = world.enemies.filter((enemy) => enemy.alive);

  for (const enemy of world.enemies) {
    if (overlaps(enemy, world.player)) {
      world.lives = Math.max(0, world.lives - 1);
      enemy.alive = false;
    }
  }
  world.enemies = world.enemies.filter((enemy) => enemy.alive);

  if (world.lives <= 0) {
    world.lives = 0;
    world.status = 'gameover';
  }
}

export function update(world: World, input: InputState, dt: number): void {
  if (world.status !== 'playing') {
    return;
  }

  const safeDt = Math.min(Math.max(dt, 0), 0.1);
  world.clock += safeDt;
  world.cooldown = Math.max(0, world.cooldown - safeDt);

  handleInput(world, input, safeDt);
  updateBullets(world, safeDt);
  updateEnemies(world, safeDt);
  resolveCollisions(world);
}

export function getSnapshot(world: World): GameStateSnapshot {
  return {
    status: world.status,
    player: { x: world.player.pos.x, y: world.player.pos.y },
    playerDir: world.player.dir,
    enemies: world.enemies.map((enemy) => ({ x: enemy.pos.x, y: enemy.pos.y })),
    bullets: world.bullets.map((bullet) => ({
      x: bullet.pos.x,
      y: bullet.pos.y,
      owner: bullet.owner,
    })),
    score: world.score,
    lives: world.lives,
  };
}
