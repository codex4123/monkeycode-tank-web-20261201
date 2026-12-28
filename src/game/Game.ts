import { CONFIG, PLAYER_START, ENEMY_STARTS } from './config';
import { nextId, resetIdCounter, vecDirDelta } from './state';
import type {
  Bullet,
  Direction,
  Effect,
  EffectKind,
  GameState,
  InputIntent,
  Tank,
  Vec2,
  Wall,
} from './types';

function createPlayer(): Tank {
  return {
    id: nextId('player'),
    faction: 'player',
    pos: { ...PLAYER_START },
    size: CONFIG.player.size,
    dir: 'right',
    hp: CONFIG.player.hp,
    maxHp: CONFIG.player.hp,
    speed: CONFIG.player.speed,
    fireCooldownMs: 0,
    alive: true,
    controllable: true,
  };
}

function createEnemies(): Tank[] {
  return ENEMY_STARTS.slice(0, CONFIG.enemy.count).map((start, i) => ({
    id: nextId(`enemy${i}`),
    faction: 'enemy',
    pos: { ...start },
    size: CONFIG.enemy.size,
    dir: 'left',
    hp: CONFIG.enemy.hp,
    maxHp: CONFIG.enemy.hp,
    speed: CONFIG.enemy.speed,
    fireCooldownMs: 0,
    alive: true,
    controllable: false,
  }));
}

function createWalls(): Wall[] {
  return [
    { id: nextId('wall'), pos: { x: 400, y: 120 }, w: 60, h: 60 },
    { id: nextId('wall'), pos: { x: 400, y: 300 }, w: 60, h: 120 },
    { id: nextId('wall'), pos: { x: 400, y: 540 }, w: 60, h: 60 },
    { id: nextId('wall'), pos: { x: 640, y: 60 }, w: 120, h: 60 },
    { id: nextId('wall'), pos: { x: 640, y: 600 }, w: 120, h: 60 },
    { id: nextId('wall'), pos: { x: 820, y: 240 }, w: 60, h: 60 },
    { id: nextId('wall'), pos: { x: 820, y: 420 }, w: 60, h: 60 },
  ];
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function tankRect(tank: Tank): Rect {
  const half = tank.size / 2;
  return { x: tank.pos.x - half, y: tank.pos.y - half, w: tank.size, h: tank.size };
}

function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function pointInWall(p: Vec2, wall: Wall): boolean {
  return p.x >= wall.pos.x && p.x <= wall.pos.x + wall.w && p.y >= wall.pos.y && p.y <= wall.pos.y + wall.h;
}

export class Game {
  state: GameState;

  constructor() {
    resetIdCounter();
    this.state = {
      outcome: 'running',
      player: createPlayer(),
      enemies: createEnemies(),
      bullets: [],
      walls: createWalls(),
      effects: [],
      score: 0,
    };
  }

  aliveEnemyCount(): number {
    return this.state.enemies.filter((e) => e.alive).length;
  }

  reset(): void {
    resetIdCounter();
    this.state = {
      outcome: 'running',
      player: createPlayer(),
      enemies: createEnemies(),
      bullets: [],
      walls: createWalls(),
      effects: [],
      score: 0,
    };
  }

  update(dtMs: number, intent: InputIntent): void {
    if (this.state.outcome !== 'running') {
      this.tickEffects(dtMs);
      return;
    }

    this.updatePlayer(dtMs, intent);
    this.updateEnemies(dtMs);
    this.updateBullets(dtMs);
    this.collideBullets();
    this.tickEffects(dtMs);
    this.checkOutcome();
  }

  private updatePlayer(dtMs: number, intent: InputIntent): void {
    const p = this.state.player;
    p.fireCooldownMs = Math.max(0, p.fireCooldownMs - dtMs);
    if (!p.controllable || !p.alive) return;

    const dt = dtMs / 1000;
    let moved = false;
    let moveDir: Direction | null = null;
    for (const dir of ['up', 'down', 'left', 'right'] as Direction[]) {
      if (!intent.dirs.has(dir)) continue;
      moveDir = dir;
      const delta = vecDirDelta(dir);
      const nx = p.pos.x + delta.x * p.speed * dt;
      const ny = p.pos.y + delta.y * p.speed * dt;
      p.dir = dir;
      const candidate = { x: nx, y: ny };
      if (this.canTankMoveTo(p, candidate)) {
        p.pos = candidate;
        moved = true;
      }
      break;
    }
    if (!moved && moveDir) {
      // 被阻挡时仍更新朝向但不位移
    }

    if (intent.firing && p.fireCooldownMs <= 0) {
      this.fire(p);
    }
  }

  private canTankMoveTo(tank: Tank, candidate: Vec2): boolean {
    const half = tank.size / 2;
    if (
      candidate.x - half < 0 ||
      candidate.x + half > CONFIG.width ||
      candidate.y - half < 0 ||
      candidate.y + half > CONFIG.height
    ) {
      return false;
    }
    const candidateRect = { x: candidate.x - half, y: candidate.y - half, w: tank.size, h: tank.size };
    for (const wall of this.state.walls) {
      const wallRect = { x: wall.pos.x, y: wall.pos.y, w: wall.w, h: wall.h };
      if (rectsOverlap(candidateRect, wallRect)) return false;
    }
    const others = [this.state.player, ...this.state.enemies].filter(
      (t) => t.alive && t.id !== tank.id,
    );
    for (const other of others) {
      if (rectsOverlap(candidateRect, tankRect(other))) return false;
    }
    return true;
  }

  private fire(tank: Tank): void {
    const delta = vecDirDelta(tank.dir);
    const offset = tank.size / 2 + CONFIG.bullet.radius + 2;
    this.state.bullets.push({
      id: nextId('bullet'),
      owner: tank.faction,
      pos: { x: tank.pos.x + delta.x * offset, y: tank.pos.y + delta.y * offset },
      dir: tank.dir,
      speed: CONFIG.bullet.speed,
      radius: CONFIG.bullet.radius,
      alive: true,
    });
    tank.fireCooldownMs =
      tank.faction === 'player' ? CONFIG.player.fireCooldownMs : CONFIG.enemy.fireCooldownMs;
  }

  private updateEnemies(dtMs: number): void {
    const dt = dtMs / 1000;
    const player = this.state.player;
    for (const enemy of this.state.enemies) {
      if (!enemy.alive) continue;
      enemy.fireCooldownMs = Math.max(0, enemy.fireCooldownMs - dtMs);

      const dx = player.pos.x - enemy.pos.x;
      const dy = player.pos.y - enemy.pos.y;

      let targetDir: Direction;
      if (Math.abs(dx) > Math.abs(dy)) {
        targetDir = dx > 0 ? 'right' : 'left';
        enemy.dir = targetDir;
        if (Math.abs(dy) > enemy.size * 0.5) {
          targetDir = dy > 0 ? 'down' : 'up';
        }
      } else {
        targetDir = dy > 0 ? 'down' : 'up';
        enemy.dir = targetDir;
      }

      const delta = vecDirDelta(enemy.dir);
      const candidate = {
        x: enemy.pos.x + delta.x * enemy.speed * dt,
        y: enemy.pos.y + delta.y * enemy.speed * dt,
      };
      if (this.canTankMoveTo(enemy, candidate)) {
        enemy.pos = candidate;
      }

      if (enemy.fireCooldownMs <= 0 && player.alive) {
        const alignedX = Math.abs(dx) < enemy.size;
        const alignedY = Math.abs(dy) < enemy.size;
        if (alignedX || alignedY) {
          const toward: Direction = alignedX ? (dy > 0 ? 'down' : 'up') : dx > 0 ? 'right' : 'left';
          enemy.dir = toward;
          this.fire(enemy);
        }
      }
    }
  }

  private updateBullets(dtMs: number): void {
    const dt = dtMs / 1000;
    for (const bullet of this.state.bullets) {
      if (!bullet.alive) continue;
      const delta = vecDirDelta(bullet.dir);
      bullet.pos.x += delta.x * bullet.speed * dt;
      bullet.pos.y += delta.y * bullet.speed * dt;

      if (
        bullet.pos.x < -20 ||
        bullet.pos.x > CONFIG.width + 20 ||
        bullet.pos.y < -20 ||
        bullet.pos.y > CONFIG.height + 20
      ) {
        bullet.alive = false;
        continue;
      }
      for (const wall of this.state.walls) {
        if (pointInWall(bullet.pos, wall)) {
          bullet.alive = false;
          break;
        }
      }
    }
  }

  private collideBullets(): void {
    const targets: Tank[] = [this.state.player, ...this.state.enemies];
    for (const bullet of this.state.bullets) {
      if (!bullet.alive) continue;
      for (const tank of targets) {
        if (!tank.alive) continue;
        if (tank.faction === bullet.owner) continue;
        if (this.bulletHitsTank(bullet, tank)) {
          this.onBulletHitTank(bullet, tank);
          break;
        }
      }
    }
    this.state.bullets = this.state.bullets.filter((b) => b.alive);
  }

  private bulletHitsTank(bullet: Bullet, tank: Tank): boolean {
    const half = tank.size / 2;
    const r = tankRect(tank);
    const closestX = Math.max(r.x, Math.min(bullet.pos.x, r.x + half * 2));
    const closestY = Math.max(r.y, Math.min(bullet.pos.y, r.y + half * 2));
    const dx = bullet.pos.x - closestX;
    const dy = bullet.pos.y - closestY;
    return dx * dx + dy * dy <= bullet.radius * bullet.radius;
  }

  private onBulletHitTank(bullet: Bullet, tank: Tank): void {
    bullet.alive = false;
    const center: Vec2 = { x: tank.pos.x, y: tank.pos.y };

    if (tank.faction === 'enemy') {
      if (tank.hp <= 1) {
        tank.hp = 0;
        tank.alive = false;
        this.state.score += CONFIG.killScore;
        this.spawnEffect('explosion', center, CONFIG.effect.explosionMs);
      } else {
        tank.hp -= 1;
        this.spawnEffect('hit', center, CONFIG.effect.hitMs);
      }
    } else {
      tank.hp -= CONFIG.playerDamage;
      this.spawnEffect('hit', center, CONFIG.effect.hitMs);
      if (tank.hp <= 0) {
        tank.hp = 0;
        tank.controllable = false;
        this.state.outcome = 'defeat';
      }
    }
  }

  private spawnEffect(kind: EffectKind, pos: Vec2, durationMs: number): void {
    const effect: Effect = {
      id: nextId(`effect-${kind}`),
      kind,
      pos: { x: pos.x, y: pos.y },
      ageMs: 0,
      durationMs,
    };
    this.state.effects.push(effect);
  }

  private tickEffects(dtMs: number): void {
    for (const effect of this.state.effects) {
      effect.ageMs += dtMs;
    }
    this.state.effects = this.state.effects.filter((e) => e.ageMs < e.durationMs);
  }

  private checkOutcome(): void {
    if (this.state.outcome !== 'running') return;
    if (this.aliveEnemyCount() === 0) {
      this.state.outcome = 'victory';
      this.state.player.controllable = false;
    }
  }

  // 测试/调试辅助：将某敌方坦克置为可被一发击毁
  makeEnemyFragile(index = 0): Tank | null {
    const enemy = this.state.enemies.filter((e) => e.alive)[index];
    if (!enemy) return null;
    enemy.hp = 1;
    return enemy;
  }
}
