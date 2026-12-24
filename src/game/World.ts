import { PlayerTank } from '../entities/PlayerTank'
import { EnemyTank } from '../entities/EnemyTank'
import { GameBase } from '../entities/Base'
import type { Bullet } from '../entities/Bullet'
import type { Tank } from '../entities/Tank'
import type { Direction, Rect } from './types'
import { GameState } from './GameState'
import { rectsIntersect, clampToBounds } from './Collision'
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  ENEMY_COUNT,
  ENEMY_SCORE,
  ENEMY_SPAWNS,
  BASE_POSITION,
  PLAYER_SPAWN,
  PLAYER_MAX_LIFE,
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

  get remainingEnemies(): number {
    return this.enemies.filter((e) => e.alive).length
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
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue
      enemy.updateCooldown(dt)
      enemy.think(dt, { x: this.base.rect.x + this.base.w / 2, y: this.base.rect.y + this.base.h / 2 })
      const before = { ...enemy.rect }
      enemy.move(dt)
      this.constrainTank(enemy, before)

      if (enemy.canFire() && Math.random() < 0.6) {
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
        if (this.player.alive && rectsIntersect(bullet.rect, this.player.rect)) {
          bullet.alive = false
          this.player.takeDamage()
          this.addExplosion(this.player.centerX, this.player.centerY)
        } else if (this.base.alive && rectsIntersect(bullet.rect, this.base.rect)) {
          bullet.alive = false
          this.base.destroy()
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
    if (this.enemies.every((e) => !e.alive)) {
      this.state.win()
    }
  }

  get playerMaxLife(): number {
    return PLAYER_MAX_LIFE
  }
}
