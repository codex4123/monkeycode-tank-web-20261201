import { PlayerTank } from '../entities/PlayerTank'
import { EnemyTank, type Rng, MathRng } from '../entities/EnemyTank'
import { GameBase } from '../entities/Base'
import type { Bullet } from '../entities/Bullet'
import type { Tank } from '../entities/Tank'
import type { Direction, Rect } from './types'
import { GameState } from './GameState'
import { SpawnDirector } from './SpawnDirector'
import { rectsIntersect, clampToBounds } from './Collision'
import { EventBus } from './EventBus'
import { Effects } from './Effects'
import { WalkGrid } from './EnemyAI'
import { LEVELS, getLevel, type LevelConfig } from './levels'
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  ENEMY_SCORE,
  PLAYER_MAX_LIFE,
  PLAYER_HIT_SHIELD_MS,
  PROTECTION_FIRE_EXTRA_MS,
  SPAWN_GRACE_MS,
  type LevelWall
} from './config'

export interface InputSnapshot {
  direction: Direction | null
  firing: boolean
}

export interface Explosion {
  x: number
  y: number
  ttl: number
}

export class World {
  state: GameState
  bus = new EventBus()
  effects = new Effects()
  player: PlayerTank
  enemies: EnemyTank[] = []
  bullets: Bullet[] = []
  base: GameBase
  walls: LevelWall[]
  score = 0
  explosions: Explosion[] = []
  spawnDirector: SpawnDirector
  grid: WalkGrid
  level: LevelConfig
  openElapsedMs = 0
  playerShieldMs = 0
  private baseX: number
  private baseY: number
  private rng: Rng
  /** LevelClear 过渡计时（ms），到时自动推进 */
  levelClearElapsedMs = 0
  readonly levelClearDurationMs = 1500

  constructor(rng: Rng = new MathRng()) {
    this.rng = rng
    this.state = new GameState(LEVELS.length)
    this.level = getLevel(1)
    this.baseX = this.level.basePosition.x
    this.baseY = this.level.basePosition.y
    this.walls = this.level.walls.map((w) => ({ ...w }))
    this.grid = new WalkGrid(this.walls)
    this.player = new PlayerTank(this.level.playerSpawn.x, this.level.playerSpawn.y)
    this.base = new GameBase(this.baseX, this.baseY, this.level.baseMaxLife)
    this.spawnDirector = new SpawnDirector(this.level.enemySpawns.length, this.level.spawnSchedule)
    this.spawnEnemies()
  }

  get remainingEnemies(): number {
    return this.enemies.filter((e, i) => e.alive && this.spawnDirector.isActive(i)).length
  }

  /** 本关敌人总数（HUD 剩余敌人显示口径：总剩余含未入场） */
  get totalEnemiesLeft(): number {
    return this.enemies.filter((e) => e.alive).length
  }

  get allEnemiesDown(): boolean {
    return this.enemies.every((e) => !e.alive)
  }

  get playerLife(): number {
    return this.player.life
  }

  get currentLevel(): number {
    return this.state.currentLevel
  }

  get totalLevels(): number {
    return LEVELS.length
  }

  private spawnEnemies(): void {
    this.enemies = []
    const spawns = this.level.enemySpawns
    for (let i = 0; i < spawns.length; i++) {
      const spawn = spawns[i]
      const profile = this.level.enemyProfiles[i] ?? this.level.enemyProfiles[0]
      this.enemies.push(new EnemyTank(spawn.x, spawn.y, profile, this.rng))
    }
  }

  /** 构建指定关卡战场（不改状态机值） */
  private loadLevel(index: number): void {
    this.level = getLevel(index)
    this.baseX = this.level.basePosition.x
    this.baseY = this.level.basePosition.y
    this.walls = this.level.walls.map((w) => ({ ...w }))
    this.grid = new WalkGrid(this.walls)
    this.player = new PlayerTank(this.level.playerSpawn.x, this.level.playerSpawn.y)
    this.base = new GameBase(this.baseX, this.baseY, this.level.baseMaxLife)
    this.spawnDirector = new SpawnDirector(this.level.enemySpawns.length, this.level.spawnSchedule)
    this.bullets = []
    this.explosions = []
    this.openElapsedMs = 0
    this.playerShieldMs = 0
    this.levelClearElapsedMs = 0
    this.effects.reset()
    this.spawnEnemies()
  }

  reset(): void {
    this.state.reset()
    this.score = 0
    this.loadLevel(1)
  }

  start(): void {
    this.state.start()
  }

  pause(): boolean {
    return this.state.pause()
  }

  resume(): boolean {
    return this.state.resume()
  }

  /** 从 LevelClear 推进到下一关 */
  advanceLevel(): boolean {
    if (!this.state.isLevelClear()) return false
    const next = this.state.currentLevel + 1
    this.loadLevel(next)
    return this.state.advanceLevel()
  }

  update(dt: number, input: InputSnapshot): void {
    // 特效即使冻结也允许推进 ttl 以完成动画收尾（Paused 时冻结）
    if (!this.state.isPaused()) this.effects.update(dt)

    if (this.state.isLevelClear()) {
      this.levelClearElapsedMs += dt * 1000
      if (this.levelClearElapsedMs >= this.levelClearDurationMs) {
        this.advanceLevel()
      }
      return
    }

    if (!this.state.isPlaying()) {
      return
    }

    this.openElapsedMs += dt * 1000
    this.spawnDirector.advance(dt)
    this.base.tickCooldown(dt)
    if (this.playerShieldMs > 0) this.playerShieldMs -= dt * 1000

    this.updatePlayer(dt, input)
    this.updateEnemies(dt)
    this.updateBullets(dt)
    this.resolveBulletHits()
    this.checkGameEnd()
  }

  private updatePlayer(dt: number, input: InputSnapshot): void {
    const p = this.player
    p.updateCooldown(dt)
    if (!p.alive) return

    if (input.direction) {
      p.setDirection(input.direction)
      const before = { ...p.rect }
      p.move(dt)
      this.constrainTank(p, before)
    }

    if (input.firing) {
      const bullet = p.fire()
      if (bullet) {
        this.bullets.push(bullet)
        this.bus.emit('fire', { x: bullet.x, y: bullet.y, faction: 'player', direction: bullet.direction })
      }
    }
  }

  private updateEnemies(dt: number): void {
    const view = {
      grid: this.grid,
      playerCenter: { x: this.player.centerX, y: this.player.centerY },
      baseCenter: { x: this.base.rect.x + this.base.w / 2, y: this.base.rect.y + this.base.h / 2 },
      campPoints: this.level.campPoints ?? [],
      rng: this.rng
    }

    for (let i = 0; i < this.enemies.length; i++) {
      const enemy = this.enemies[i]
      if (!enemy.alive) continue
      if (!this.spawnDirector.isActive(i)) continue

      enemy.updateCooldown(dt)
      if (this.spawnDirector.msSinceActive(i) < SPAWN_GRACE_MS) continue

      if (this.openElapsedMs < this.level.protectionWindowMs && enemy.fireCooldown < PROTECTION_FIRE_EXTRA_MS) {
        enemy.fireCooldown = PROTECTION_FIRE_EXTRA_MS
      }

      enemy.think(dt, view)
      const before = { ...enemy.rect }
      enemy.move(dt)
      this.constrainTank(enemy, before)

      if (enemy.canFire() && enemy.isAligned()) {
        const bullet = enemy.fire()
        if (bullet) {
          this.bullets.push(bullet)
          this.bus.emit('fire', { x: bullet.x, y: bullet.y, faction: 'enemy', direction: bullet.direction })
        }
      }
    }
  }

  private constrainTank(tank: Tank, before: Rect): void {
    let clamped = clampToBounds(tank.rect, CANVAS_WIDTH, CANVAS_HEIGHT)
    for (const wall of this.walls) {
      if (wall.w <= 0 || wall.h <= 0) continue
      if (rectsIntersect(clamped, wall)) {
        clamped = { ...clamped, x: before.x, y: before.y }
        break
      }
    }
    tank.x = clamped.x
    tank.y = clamped.y
  }

  private updateBullets(dt: number): void {
    for (const bullet of this.bullets) {
      if (!bullet.alive) continue
      bullet.move(dt)
      if (
        bullet.x < 0 ||
        bullet.y < 0 ||
        bullet.x + bullet.w > CANVAS_WIDTH ||
        bullet.y + bullet.h > CANVAS_HEIGHT
      ) {
        bullet.alive = false
      }
    }
  }

  private resolveBulletHits(): void {
    let wallChanged = false
    for (const bullet of this.bullets) {
      if (!bullet.alive) continue

      for (const wall of this.walls) {
        if (wall.w <= 0 || wall.h <= 0) continue
        if (!rectsIntersect(bullet.rect, wall)) continue
        bullet.alive = false
        this.addExplosion(bullet.x, bullet.y)
        this.bus.emit('hit', {
          x: bullet.x,
          y: bullet.y,
          faction: bullet.faction,
          wallDestructible: wall.destructible
        })
        if (wall.destructible) {
          wall.w = 0
          wall.h = 0
          wallChanged = true
        }
        break
      }
      if (!bullet.alive) continue

      if (bullet.faction === 'player') {
        for (const enemy of this.enemies) {
          if (!enemy.alive) continue
          if (rectsIntersect(bullet.rect, enemy.rect)) {
            bullet.alive = false
            enemy.takeDamage()
            this.bus.emit('hit', { x: enemy.centerX, y: enemy.centerY, faction: 'player' })
            if (!enemy.alive) {
              this.score += ENEMY_SCORE
              this.addExplosion(enemy.centerX, enemy.centerY)
              this.bus.emit('explode', { x: enemy.centerX, y: enemy.centerY, faction: 'enemy' })
            }
            break
          }
        }
      } else {
        if (this.player.alive && this.playerShieldMs <= 0 && rectsIntersect(bullet.rect, this.player.rect)) {
          bullet.alive = false
          this.player.takeDamage()
          this.addExplosion(this.player.centerX, this.player.centerY)
          this.bus.emit('playerHit', { x: this.player.centerX, y: this.player.centerY })
          if (this.player.alive) this.playerShieldMs = PLAYER_HIT_SHIELD_MS
        } else if (this.base.vulnerable && rectsIntersect(bullet.rect, this.base.rect)) {
          bullet.alive = false
          this.base.hit(this.level.baseRepairCooldownMs)
          this.addExplosion(this.base.rect.x + this.base.w / 2, this.base.rect.y + this.base.h / 2)
          this.bus.emit('baseHit', { x: this.base.rect.x + this.base.w / 2, y: this.base.rect.y + this.base.h / 2 })
        }
      }
    }

    this.bullets = this.bullets.filter((b) => b.alive)
    if (wallChanged) this.grid.rebuild(this.walls)
  }

  private addExplosion(x: number, y: number): void {
    this.explosions.push({ x, y, ttl: 300 })
  }

  private checkGameEnd(): void {
    if (this.base.alive === false) {
      this.state.lose()
      this.bus.emit('lose')
      return
    }
    if (this.player.life <= 0) {
      this.state.lose()
      this.bus.emit('lose')
      return
    }
    if (this.allEnemiesDown) {
      this.state.levelCleared()
      if (this.state.isOver()) {
        this.bus.emit('win')
      } else {
        this.levelClearElapsedMs = 0
        this.bus.emit('levelClear')
      }
    }
  }

  get playerMaxLife(): number {
    return PLAYER_MAX_LIFE
  }

  /** 手动触发一次震动（供调试） */
  requestShake(mag: number, ttl: number): void {
    ;(this.effects as unknown as { startShake: (m: number, t: number) => void }).startShake?.(mag, ttl)
  }

  /** 只读观测探针，供 e2e 断言使用 */
  debugSnapshot(): {
    openElapsedMs: number
    baseHp: number
    playerLife: number
    enemyActiveCount: number
    enemyTotalLeft: number
    state: string
    level: number
    totalLevels: number
    score: number
    particles: number
  } {
    return {
      openElapsedMs: Math.round(this.openElapsedMs),
      baseHp: this.base.hp,
      playerLife: this.player.life,
      enemyActiveCount: this.spawnDirector.activeCount(),
      enemyTotalLeft: this.totalEnemiesLeft,
      state: this.state.value,
      level: this.state.currentLevel,
      totalLevels: LEVELS.length,
      score: this.score,
      particles: this.effects.particles.length
    }
  }
}
