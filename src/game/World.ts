import {
  BASE_MAX_HP,
  BASE_REPAIR_COOLDOWN_MS,
  BULLET_SIZE,
  BULLET_SPEED,
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  ENEMY_SCORE,
  LEVEL_CLEAR_MS,
  PLAYER_HIT_SHIELD_MS,
  PLAYER_MAX_LIFE,
  TANK_SIZE
} from './config'
import { segmentIntersectsRect, rectsIntersect } from './Collision'
import { EventBus } from './EventBus'
import { GameState } from './GameState'
import { EnemyAI } from './EnemyAI'
import { LEVELS } from './levels'
import { Rng } from './Rng'
import { PlayerTank } from '../entities/PlayerTank'
import { EnemyTank } from '../entities/EnemyTank'
import { Bullet } from '../entities/Bullet'
import { Base } from '../entities/Base'
import type { WallBlock } from './levels'
import type { DebugSnapshot, Direction, GameStateValue } from './types'

export interface WorldInput {
  moveDir: Direction | null
  fire: boolean
}

const EMPTY_INPUT: WorldInput = { moveDir: null, fire: false }

const SPAWN_POINTS = [
  { x: 40, y: 40 },
  { x: CANVAS_WIDTH / 2 - TANK_SIZE / 2, y: 40 },
  { x: CANVAS_WIDTH - 40 - TANK_SIZE, y: 40 },
  { x: 40, y: CANVAS_HEIGHT / 2 - TANK_SIZE / 2 },
  { x: CANVAS_WIDTH - 40 - TANK_SIZE, y: CANVAS_HEIGHT / 2 - TANK_SIZE / 2 },
  { x: 40, y: CANVAS_HEIGHT - 90 },
  { x: CANVAS_WIDTH - 40 - TANK_SIZE, y: CANVAS_HEIGHT - 90 }
]

export class World {
  readonly bus = new EventBus()
  readonly state = new GameState()
  private rng: Rng

  player = new PlayerTank(CANVAS_WIDTH / 2 - TANK_SIZE / 2, CANVAS_HEIGHT - 64)
  base = new Base(CANVAS_WIDTH / 2 - 20, CANVAS_HEIGHT - 46)
  enemies: EnemyTank[] = []
  bullets: Bullet[] = []
  walls: WallBlock[] = []

  score = 0
  openElapsedMs = 0
  playerShieldMs = 0
  levelClearElapsedMs = 0
  baseRepairCooldownMs = 0
  particles = 0

  totalEnemiesLeft = 0
  enemyActiveCount = 0
  pendingSpawns = 0
  spawnTimerMs = 0
  private enemyFireCooldownMs = 1600

  shotsFiredByPlayer = 0
  playerHitsDealt = 0
  killsByPlayer = 0
  damageTakenByPlayer = 0
  damageTakenByBase = 0

  private playerFireCooldownMs = 0

  constructor(seed = 20261227) {
    this.rng = new Rng(seed)
    this.loadLevel(1)
  }

  get totalLevels(): number {
    return LEVELS.length
  }

  loadLevel(levelIndex: number): void {
    const cfg = LEVELS[levelIndex - 1]
    this.state.currentLevel = levelIndex
    this.walls = cfg.walls.map((w) => ({ ...w }))
    this.enemies = []
    this.bullets = []
    this.pendingSpawns = cfg.enemyCount
    this.enemyActiveCount = 0
    this.totalEnemiesLeft = cfg.enemyCount
    this.spawnTimerMs = 0
    this.openElapsedMs = 0
    this.playerShieldMs = 0
    this.levelClearElapsedMs = 0
    this.baseRepairCooldownMs = 0
    this.enemyFireCooldownMs = 1600
    this.playerFireCooldownMs = 0

    this.player = new PlayerTank(CANVAS_WIDTH / 2 - TANK_SIZE / 2, CANVAS_HEIGHT - 64)
    this.player.life = PLAYER_MAX_LIFE
    this.player.maxLife = PLAYER_MAX_LIFE
    this.base = new Base(CANVAS_WIDTH / 2 - 20, CANVAS_HEIGHT - 46)
    this.base.hp = BASE_MAX_HP
    this.particles = 0
  }

  start(): void {
    if (this.state.state === 'Ready') {
      this.state.start()
    }
  }

  togglePause(): void {
    if (this.state.state === 'Playing') this.state.set('Paused')
    else if (this.state.state === 'Paused') this.state.set('Playing')
  }

  restart(): void {
    this.score = 0
    this.shotsFiredByPlayer = 0
    this.playerHitsDealt = 0
    this.killsByPlayer = 0
    this.damageTakenByPlayer = 0
    this.damageTakenByBase = 0
    this.state.reset()
    this.loadLevel(1)
    this.state.start()
  }

  private config() {
    return LEVELS[this.state.currentLevel - 1]
  }

  private spawnEnemy(): boolean {
    if (this.pendingSpawns <= 0) return false
    const cfg = this.config()
    const isChaser = this.rng.next() < cfg.chaserRatio
    const point = SPAWN_POINTS[Math.floor(this.rng.next() * SPAWN_POINTS.length) % SPAWN_POINTS.length]
    const enemy = new EnemyTank(
      point.x,
      point.y,
      isChaser ? 'chaser' : 'wanderer',
      1,
      this.openElapsedMs
    )
    this.enemies.push(enemy)
    this.pendingSpawns -= 1
    this.enemyActiveCount += 1
    this.bus.emit('fire')
    return true
  }

  private bulletsWithWalls(): boolean {
    let changed = false
    for (const bullet of this.bullets) {
      if (!bullet.alive) continue
      for (const wall of this.walls) {
        if (!wall.destructible) continue
        if (rectsIntersect(bullet.rect, wall)) {
          wall.destructible = false
          wall.w = 0
          wall.h = 0
          bullet.alive = false
          changed = true
          break
        }
      }
    }
    if (changed) {
      this.walls = this.walls.filter((w) => w.w > 0 && w.h > 0)
    }
    return changed
  }

  private firePlayer(): void {
    if (this.playerFireCooldownMs > 0 || !this.player.alive) return
    const cx = this.player.centerX - BULLET_SIZE / 2
    const cy = this.player.centerY - BULLET_SIZE / 2
    this.bullets.push(new Bullet(cx, cy, this.player.dir, 'player'))
    this.shotsFiredByPlayer += 1
    this.playerFireCooldownMs = 320
    this.bus.emit('fire')
  }

  private fireEnemy(enemy: EnemyTank, target: { centerX: number; centerY: number }): void {
    const should = EnemyAI.shouldFire(enemy, target, {
      nowMs: this.openElapsedMs,
      protectionWindowMs: this.config().protectionWindowMs,
      openElapsedMs: this.openElapsedMs,
      fireCooldownMs: this.enemyFireCooldownMs,
      aimCooldownMs: 900
    })
    if (!should) return
    const cx = enemy.centerX - BULLET_SIZE / 2
    const cy = enemy.centerY - BULLET_SIZE / 2
    this.bullets.push(new Bullet(cx, cy, enemy.dir, 'enemy'))
    enemy.cooldownMs = this.enemyFireCooldownMs
    this.bus.emit('fire')
  }

  private resolveBulletHits(): void {
    this.bulletsWithWalls()

    for (const bullet of this.bullets) {
      if (!bullet.alive) continue

      if (bullet.faction === 'player') {
        for (const enemy of this.enemies) {
          if (!enemy.alive) continue
          if (
            segmentIntersectsRect(
              bullet.prevCenterX,
              bullet.prevCenterY,
              bullet.centerX,
              bullet.centerY,
              enemy.rect
            )
          ) {
            bullet.alive = false
            this.playerHitsDealt += 1
            const killed = enemy.takeDamage()
            this.bus.emit('hit')
            if (killed) {
              this.killsByPlayer += 1
              this.totalEnemiesLeft -= 1
              this.enemyActiveCount -= 1
              this.score += ENEMY_SCORE
              this.bus.emit('explode')
              this.bus.emit('scoreChange', { score: this.score })
            }
            break
          }
        }
        continue
      }

      if (
        this.player.alive &&
        this.playerShieldMs <= 0 &&
        segmentIntersectsRect(
          bullet.prevCenterX,
          bullet.prevCenterY,
          bullet.centerX,
          bullet.centerY,
          this.player.rect
        )
      ) {
        bullet.alive = false
        this.damageTakenByPlayer += 1
        this.player.hit()
        this.playerShieldMs = PLAYER_HIT_SHIELD_MS
        this.bus.emit('playerHit')
        continue
      }

      if (
        this.base.vulnerable &&
        segmentIntersectsRect(
          bullet.prevCenterX,
          bullet.prevCenterY,
          bullet.centerX,
          bullet.centerY,
          this.base.rect
        )
      ) {
        bullet.alive = false
        this.damageTakenByBase += 1
        this.base.hit()
        this.baseRepairCooldownMs = BASE_REPAIR_COOLDOWN_MS
        this.bus.emit('baseHit')
      }
    }

    this.bullets = this.bullets.filter((b) => b.alive)
    this.enemies = this.enemies.filter((e) => e.alive)
  }

  private checkGameEnd(): void {
    if (this.state.state !== 'Playing') return

    if (!this.base.alive) {
      this.state.set('Lose')
      this.bus.emit('lose')
      return
    }
    if (this.player.life <= 0) {
      this.state.set('Lose')
      this.bus.emit('lose')
      return
    }
    if (this.totalEnemiesLeft <= 0 && this.pendingSpawns <= 0) {
      if (this.state.currentLevel >= this.totalLevels) {
        this.state.set('Win')
        this.bus.emit('win')
      } else {
        this.state.set('LevelClear')
        this.levelClearElapsedMs = 0
        this.bus.emit('levelClear')
      }
    }
  }

  private updateEntities(dt: number, input: WorldInput): void {
    if (this.playerFireCooldownMs > 0) this.playerFireCooldownMs -= dt * 1000
    if (this.enemyFireCooldownMs > 0.2) this.enemyFireCooldownMs = 1600
    if (this.playerShieldMs > 0) this.playerShieldMs -= dt * 1000
    if (this.baseRepairCooldownMs > 0) this.baseRepairCooldownMs -= dt * 1000

    if (input.moveDir && this.player.alive) {
      const nx = this.player.x
      const ny = this.player.y
      this.player.move(input.moveDir, dt, CANVAS_WIDTH, CANVAS_HEIGHT)
      for (const wall of this.walls) {
        if (rectsIntersect(this.player.rect, wall)) {
          this.player.x = nx
          this.player.y = ny
          break
        }
      }
    }
    if (input.fire) this.firePlayer()

    this.spawnTimerMs -= dt * 1000
    if (this.pendingSpawns > 0 && this.spawnTimerMs <= 0) {
      this.spawnEnemy()
      this.spawnTimerMs = 1200
    }

    const target = this.player.alive
      ? { centerX: this.player.centerX, centerY: this.player.centerY }
      : { centerX: this.base.x + this.base.w / 2, centerY: this.base.y + this.base.h / 2 }

    for (const enemy of this.enemies) {
      if (enemy.cooldownMs > 0) enemy.cooldownMs -= dt * 1000
      const dir = EnemyAI.chooseDirection(enemy, target)
      enemy.dir = dir
      const nx = enemy.x
      const ny = enemy.y
      enemy.move(dir, dt * 0.75, CANVAS_WIDTH, CANVAS_HEIGHT)
      for (const wall of this.walls) {
        if (rectsIntersect(enemy.rect, wall)) {
          enemy.x = nx
          enemy.y = ny
          break
        }
      }
      this.fireEnemy(enemy, target)
    }

    for (const bullet of this.bullets) {
      bullet.step(dt, BULLET_SPEED)
      if (
        bullet.x < -BULLET_SIZE ||
        bullet.y < -BULLET_SIZE ||
        bullet.x > CANVAS_WIDTH + BULLET_SIZE ||
        bullet.y > CANVAS_HEIGHT + BULLET_SIZE
      ) {
        bullet.alive = false
      }
    }
    this.bullets = this.bullets.filter((b) => b.alive)
  }

  update(dt: number, input: WorldInput = EMPTY_INPUT): void {
    if (this.state.state === 'Paused') return
    if (this.state.state === 'Ready') return
    if (this.state.state === 'Win' || this.state.state === 'Lose') {
      this.particles = Math.max(0, this.particles - dt * 10)
      return
    }
    if (this.state.state === 'LevelClear') {
      this.levelClearElapsedMs += dt * 1000
      if (this.levelClearElapsedMs >= LEVEL_CLEAR_MS) {
        this.loadLevel(this.state.currentLevel + 1)
        this.state.start()
      }
      return
    }

    this.openElapsedMs += dt * 1000
    this.updateEntities(dt, input)
    this.resolveBulletHits()
    this.checkGameEnd()
    this.particles = Math.max(0, this.particles - dt * 20)
  }

  debugSnapshot(): DebugSnapshot {
    return {
      state: this.state.state as GameStateValue,
      level: this.state.currentLevel,
      totalLevels: this.totalLevels,
      enemyTotalLeft: this.totalEnemiesLeft,
      enemyActiveCount: this.enemyActiveCount,
      score: this.score,
      playerLife: this.player.life,
      baseHp: this.base.hp,
      shotsFiredByPlayer: this.shotsFiredByPlayer,
      playerHitsDealt: this.playerHitsDealt,
      killsByPlayer: this.killsByPlayer,
      damageTakenByPlayer: this.damageTakenByPlayer,
      damageTakenByBase: this.damageTakenByBase,
      openElapsedMs: this.openElapsedMs,
      particles: Math.round(this.particles)
    }
  }
}
