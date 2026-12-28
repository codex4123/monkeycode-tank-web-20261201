import { GAME_CONFIG } from './config';
import type {
  Bullet,
  Direction,
  Effect,
  GameSnapshot,
  GameState,
  InputState,
  Obstacle,
  Tank,
} from './types';
import { clamp, rectsOverlap } from './rules';
import { createEnemy, createPlayer, createBullet } from './Tank';
import { createExplosion, createHitFlash, pruneEffects } from './effects';

const ENEMY_SPAWNS: Array<{ x: number; y: number }> = [
  { x: 120, y: 60 },
  { x: 380, y: 60 },
  { x: 640, y: 60 },
];

const OBSTACLE_LAYOUT: Array<{ x: number; y: number; w: number; h: number }> = [
  { x: 200, y: 260, w: 80, h: 30 },
  { x: 520, y: 260, w: 80, h: 30 },
  { x: 360, y: 380, w: 80, h: 30 },
];

export class GameEngine {
  state: GameState = 'playing';
  score = 0;
  now = 0;
  startTime = 0;
  firstFireAt = 0;
  player: Tank;
  enemies: Tank[] = [];
  bullets: Bullet[] = [];
  obstacles: Obstacle[] = [];
  effects: Effect[] = [];
  private enemyFireTimers = new Map<string, number>();

  constructor() {
    this.player = createPlayer(GAME_CONFIG.worldWidth / 2 - GAME_CONFIG.tankSize / 2, GAME_CONFIG.worldHeight - 80);
    this.setupMatch();
  }

  private setupMatch(): void {
    this.state = 'playing';
    this.score = 0;
    this.now = 0;
    this.startTime = 0;
    this.firstFireAt = this.startTime + GAME_CONFIG.enemyFirstFireDelayMs;
    this.player = createPlayer(GAME_CONFIG.worldWidth / 2 - GAME_CONFIG.tankSize / 2, GAME_CONFIG.worldHeight - 80);
    this.player.hp = GAME_CONFIG.playerLives;
    this.player.invincibleUntil = 0;
    this.player.lastHitAt = null;
    this.player.alive = true;
    this.enemies = [];
    for (let i = 0; i < GAME_CONFIG.maxEnemyTanks; i += 1) {
      const spawn = ENEMY_SPAWNS[i % ENEMY_SPAWNS.length];
      this.enemies.push(createEnemy(spawn.x, spawn.y));
    }
    this.bullets = [];
    this.effects = [];
    this.obstacles = OBSTACLE_LAYOUT.map((o, idx) => ({ id: `obstacle-${idx}`, ...o }));
    this.enemyFireTimers.clear();
    for (const enemy of this.enemies) {
      this.enemyFireTimers.set(enemy.id, GAME_CONFIG.enemyFireIntervalMs);
    }
  }

  restart(): void {
    this.setupMatch();
  }

  private canMoveTo(tank: Tank, nx: number, ny: number): boolean {
    if (nx < 0 || ny < 0) return false;
    if (nx + tank.w > GAME_CONFIG.worldWidth || ny + tank.h > GAME_CONFIG.worldHeight) return false;
    const rect = { x: nx, y: ny, w: tank.w, h: tank.h };
    for (const o of this.obstacles) {
      if (rectsOverlap(rect, o)) return false;
    }
    return true;
  }

  private updatePlayer(input: InputState): void {
    if (!this.player.alive) return;
    let dir: Direction | null = null;
    if (input.up) dir = 'up';
    else if (input.down) dir = 'down';
    else if (input.left) dir = 'left';
    else if (input.right) dir = 'right';

    if (dir) {
      this.player.direction = dir;
      const step = GAME_CONFIG.playerSpeed;
      let nx = this.player.x;
      let ny = this.player.y;
      if (dir === 'up') ny -= step;
      else if (dir === 'down') ny += step;
      else if (dir === 'left') nx -= step;
      else if (dir === 'right') nx += step;
      if (this.canMoveTo(this.player, nx, ny)) {
        this.player.x = clamp(nx, 0, GAME_CONFIG.worldWidth - this.player.w);
        this.player.y = clamp(ny, 0, GAME_CONFIG.worldHeight - this.player.h);
      }
    }
  }

  playerFire(): void {
    if (this.state !== 'playing' || !this.player.alive) return;
    this.bullets.push(createBullet(this.player, this.now));
  }

  private updateEnemies(dt: number): void {
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      const dx = this.player.x - enemy.x;
      const dy = this.player.y - enemy.y;
      if (Math.abs(dx) > Math.abs(dy)) {
        enemy.direction = dx > 0 ? 'right' : 'left';
      } else {
        enemy.direction = dy > 0 ? 'down' : 'up';
      }

      if (this.now >= this.firstFireAt) {
        const timer = (this.enemyFireTimers.get(enemy.id) ?? 0) - dt;
        if (timer <= 0) {
          this.bullets.push(createBullet(enemy, this.now));
          this.enemyFireTimers.set(enemy.id, GAME_CONFIG.enemyFireIntervalMs);
        } else {
          this.enemyFireTimers.set(enemy.id, timer);
        }
      }
    }
  }

  private updateBullets(): void {
    for (const bullet of this.bullets) {
      if (!bullet.alive) continue;
      bullet.x += bullet.vx;
      bullet.y += bullet.vy;
      if (
        bullet.x < 0 ||
        bullet.y < 0 ||
        bullet.x + bullet.w > GAME_CONFIG.worldWidth ||
        bullet.y + bullet.h > GAME_CONFIG.worldHeight
      ) {
        bullet.alive = false;
        continue;
      }
      for (const o of this.obstacles) {
        if (rectsOverlap(bullet, o)) {
          bullet.alive = false;
          break;
        }
      }
    }
  }

  private resolveHits(): void {
    for (const bullet of this.bullets) {
      if (!bullet.alive) continue;
      if (bullet.faction === 'player') {
        for (const enemy of this.enemies) {
          if (!enemy.alive) continue;
          if (rectsOverlap(bullet, enemy)) {
            this.damageEnemy(enemy);
            bullet.alive = false;
            break;
          }
        }
      } else {
        if (this.player.alive && rectsOverlap(bullet, this.player)) {
          this.damagePlayer();
          bullet.alive = false;
        }
      }
    }
    this.bullets = this.bullets.filter((b) => b.alive);
    this.enemies = this.enemies.filter((e) => e.alive);
  }

  private damageEnemy(enemy: Tank): void {
    enemy.hp -= GAME_CONFIG.bulletDamage;
    const cx = enemy.x + enemy.w / 2;
    const cy = enemy.y + enemy.h / 2;
    enemy.lastHitAt = this.now;
    if (enemy.hp > 0) {
      this.effects.push(createHitFlash(cx, cy, this.now));
      return;
    }
    enemy.alive = false;
    this.score += GAME_CONFIG.scorePerKill;
    this.effects.push(createExplosion(cx, cy, this.now));
    if (this.enemies.filter((e) => e.alive).length === 0) {
      this.state = 'victory';
    }
  }

  private damagePlayer(): void {
    if (!this.player.alive) return;
    if (this.now < this.player.invincibleUntil) return;
    this.player.hp = Math.max(0, this.player.hp - GAME_CONFIG.bulletDamage);
    this.player.lastHitAt = this.now;
    this.player.invincibleUntil = this.now + GAME_CONFIG.playerInvincibleMs;
    const cx = this.player.x + this.player.w / 2;
    const cy = this.player.y + this.player.h / 2;
    this.effects.push(createHitFlash(cx, cy, this.now));
    if (this.player.hp <= 0) {
      this.player.alive = false;
      this.effects.push(createExplosion(cx, cy, this.now));
      this.state = 'defeat';
    }
  }

  update(dt: number, input: InputState): void {
    if (this.state !== 'playing') {
      return;
    }
    this.now += dt;
    this.updatePlayer(input);
    this.updateEnemies(dt);
    this.updateBullets();
    this.resolveHits();
    this.effects = pruneEffects(this.effects, this.now);
  }

  getRemainingEnemies(): number {
    return this.enemies.filter((e) => e.alive).length;
  }

  snapshot(): GameSnapshot {
    return {
      state: this.state,
      score: this.score,
      player: { ...this.player },
      enemies: this.enemies.map((e) => ({ ...e })),
      bullets: this.bullets.map((b) => ({ ...b })),
      obstacles: this.obstacles.map((o) => ({ ...o })),
      effects: this.effects.map((e) => ({ ...e })),
      now: this.now,
      firstFireAt: this.firstFireAt,
      elapsedMs: this.now - this.startTime,
    };
  }
}
