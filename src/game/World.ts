import { PlayerTank } from '../entities/PlayerTank'
import { EnemyTank } from '../entities/EnemyTank'
import { GameBase } from '../entities/Base'
import type { Bullet } from '../entities/Bullet'
import type { Tank } from '../entities/Tank'
import type { Direction, Rect } from './types'
import { GameState } from './GameState'
import { SpawnDirector } from './SpawnDirector'
import { rectsIntersect, clampToBounds } from './Collision'
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  ENEMY_COUNT,
  ENEMY_SCORE,
  ENEMY_SPAWNS,
  BASE_POSITION,
  BASE_REPAIR_COOLDOWN_MS,
  PLAYER_SPAWN,
  PLAYER_MAX_LIFE,
  PLAYER_HIT_SHIELD_MS,
  PROTECTION_WINDOW_MS,
  PROTECTION_FIRE_EXTRA_MS,
  SPAWN_GRACE_MS,
  WALLS,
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
  state = new GameState()
  player: PlayerTank
  enemies: EnemyTank[] = []
  bullets: Bullet[] = []
  base: GameBase
  walls: LevelWall[]
  score = 0
  explosions: Explosion[] = []
  spawnDirector = new SpawnDirector()
  /** 开局后经过的毫秒数（用于 __TANK_DEBUG__ 与公平性观测） */
  openElapsedMs = 0
  /** 玩家受击护盾剩余毫秒 */
  playerShieldMs = 0
  private baseX: number
  private baseY: number

  constructor() {
    this.baseX = BASE_POSITION.x
    this.baseY = BASE_POSITION.y
    this.walls = WALLS.map((w) => ({ ...w }))
    this.player = new PlayerTank(PLAYER_SPAWN.x, PLAYER_SPAWN.y)
    this.base = new GameBase(this.baseX, this.baseY)
    this.spawnEnemies()
  }

  /** 已入场且存活数（HUD 展示口径） */
  get remainingEnemies(): number {
    return this.enemies.filter((e, i) => e.alive && this.spawnDirector.isActive(i)).length
  }

  /** 全部敌人（含未入场）是否已被击毁 */
  get allEnemiesDown(): boolean {
    return this.enemies.every((e) => !e.alive)
  }

  get playerLife(): number {
    return this.player.life
  }

  private spawnEnemies(): void {
    this.enemies = []
    for (let i = 0; i < ENEMY_COUNT; i++) {
      const spawn = ENEMY_SPAWNS[i % ENEMY_SPAWNS.length]
      this.enemies.push(new EnemyTank(spawn.x, spawn.y))
    }
  }

  reset(): void {
    this.state.reset()
    this.score = 0
    this.bullets = []
    this.explosions = []
    this.walls = WALLS.map((w) => ({ ...w }))
    this.base = new GameBase(this.baseX, this.baseY)
    this.player = new PlayerTank(PLAYER_SPAWN.x, PLAYER_SPAWN.y)
    this.spawnDirector.reset()
    this.openElapsedMs = 0
    this.playerShieldMs = 0
    this.spawnEnemies()
  }

  start(): void {
    this.state.start()
  }

  update(dt: number, input: InputSnapshot): void {
    this.updateExplosions(dt)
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

  private updateExplosions(dt: number): void {
    for (const e of this.explosions) e.ttl -= dt * 1000
    this.explosions = this.explosions.filter((e) => e.ttl > 0)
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
      if (bullet) this.bullets.push(bullet)
    }
  }

  private updateEnemies(dt: number): void {
    for (let i = 0; i < this.enemies.length; i++) {
      const enemy = this.enemies[i]
      if (!enemy.alive) continue
      // 未到入场时刻：不参与更新
      if (!this.spawnDirector.isActive(i)) continue

      enemy.updateCooldown(dt)
      // 入场缓冲：新激活敌人在 SPAWN_GRACE_MS 内不移动、不开火
      if (this.spawnDirector.msSinceActive(i) < SPAWN_GRACE_MS) continue

      // 保护窗口内对敌人开火施加节流，进一步压缩窗口弹幕密度
      if (this.openElapsedMs < PROTECTION_WINDOW_MS && enemy.fireCooldown < PROTECTION_FIRE_EXTRA_MS) {
        enemy.fireCooldown = PROTECTION_FIRE_EXTRA_MS
      }

      const target = enemy.targeted
        ? { x: this.player.centerX, y: this.player.centerY }
        : { x: this.base.rect.x + this.base.w / 2, y: this.base.rect.y + this.base.h / 2 }
      enemy.think(dt, target)
      const before = { ...enemy.rect }
      enemy.move(dt)
      this.constrainTank(enemy, before)

      if (enemy.canFire() && enemy.isAligned()) {
        const bullet = enemy.fire()
        if (bullet) this.bullets.push(bullet)
      }
    }
  }

  private constrainTank(tank: Tank, before: Rect): void {
    let clamped = clampToBounds(tank.rect, CANVAS_WIDTH, CANVAS_HEIGHT)
    for (const wall of this.walls) {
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
    for (const bullet of this.bullets) {
      if (!bullet.alive) continue

      for (const wall of this.walls) {
        if (wall.w <= 0 || wall.h <= 0) continue
        if (!rectsIntersect(bullet.rect, wall)) continue
        bullet.alive = false
        this.addExplosion(bullet.x, bullet.y)
        if (wall.destructible) {
          wall.w = 0
          wall.h = 0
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
            this.addExplosion(enemy.centerX, enemy.centerY)
            if (!enemy.alive) this.score += ENEMY_SCORE
            break
          }
        }
      } else {
        if (this.player.alive && this.playerShieldMs <= 0 && rectsIntersect(bullet.rect, this.player.rect)) {
          bullet.alive = false
          this.player.takeDamage()
          this.addExplosion(this.player.centerX, this.player.centerY)
          if (this.player.alive) this.playerShieldMs = PLAYER_HIT_SHIELD_MS
        } else if (this.base.vulnerable && rectsIntersect(bullet.rect, this.base.rect)) {
          bullet.alive = false
          this.base.hit(BASE_REPAIR_COOLDOWN_MS)
          this.addExplosion(this.base.rect.x + this.base.w / 2, this.base.rect.y + this.base.h / 2)
        }
      }
    }

    this.bullets = this.bullets.filter((b) => b.alive)
  }

  private addExplosion(x: number, y: number): void {
    this.explosions.push({ x, y, ttl: 300 })
  }

  private checkGameEnd(): void {
    if (this.base.alive === false) {
      this.state.lose()
      return
    }
    if (this.player.life <= 0) {
      this.state.lose()
      return
    }
    if (this.allEnemiesDown) {
      this.state.win()
    }
  }

  get playerMaxLife(): number {
    return PLAYER_MAX_LIFE
  }

  /** 只读观测探针，供 e2e 公平性断言使用 */
  debugSnapshot(): {
    openElapsedMs: number
    baseHp: number
    playerLife: number
    enemyActiveCount: number
    state: string
  } {
    return {
      openElapsedMs: Math.round(this.openElapsedMs),
      baseHp: this.base.hp,
      playerLife: this.player.life,
      enemyActiveCount: this.spawnDirector.activeCount(),
      state: this.state.value
    }
  }
}
