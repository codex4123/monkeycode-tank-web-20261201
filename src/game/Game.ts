import { BALANCE } from './config'
import { circleRect } from './geometry'
import { getLevel, type LevelData } from './level'
import { Store } from './state'
import { Tank, type Bullet, type Direction } from '../entities/Tank'

export interface GameOptions {
  levelIndex?: number
  now?: () => number
}

export interface GameSnapshot {
  score: number
  lives: number
  enemiesRemaining: number
  phase: string
}

export class Game {
  readonly store = new Store()
  level: LevelData
  player: Tank
  enemies: Tank[] = []
  bullets: Bullet[] = []
  enemyFirstFireAt = 0
  private now: () => number
  private levelIndex: number

  constructor(options: GameOptions = {}) {
    this.levelIndex = options.levelIndex ?? 0
    this.now = options.now ?? (() => performance.now())
    this.level = getLevel(this.levelIndex)
    this.player = this.spawnPlayer()
    this.reset()
  }

  private spawnPlayer(): Tank {
    const p = this.level.playerSpawn
    return new Tank(p.x, p.y, 'player', 'up')
  }

  private spawnEnemies(): Tank[] {
    return this.level.enemySpawns.slice(0, BALANCE.enemyCount).map((s, i) => {
      const t = new Tank(s.x, s.y, 'enemy', 'down')
      t.hp = BALANCE.enemyHp
      t.cooldownUntil = this.now() + BALANCE.enemyFirstFireDelayMs + i * 200
      return t
    })
  }

  reset(): void {
    this.level = getLevel(this.levelIndex)
    this.player = this.spawnPlayer()
    this.player.invincibleUntil = this.now() + BALANCE.playerInvincibleMs
    this.enemies = this.spawnEnemies()
    this.bullets = []
    this.enemyFirstFireAt = this.now() + BALANCE.enemyFirstFireDelayMs
    this.store.reset()
    this.store.setLives(BALANCE.playerLives)
    this.store.setEnemiesRemaining(this.enemies.length)
    this.store.setPhase('playing')
  }

  snapshot(): GameSnapshot {
    const s = this.store.get()
    return {
      score: s.score,
      lives: s.lives,
      enemiesRemaining: s.enemiesRemaining,
      phase: s.phase,
    }
  }

  isPlaying(): boolean {
    return this.store.get().phase === 'playing'
  }

  movePlayer(dir: Direction, dt: number): void {
    if (!this.isPlaying()) return
    const blockers = [...this.enemies, this.player]
    const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir]
    this.player.move(v[0], v[1], dt, this.level.walls, blockers)
  }

  firePlayer(): void {
    if (!this.isPlaying()) return
    const now = this.now()
    if (!this.player.canFire(now)) return
    this.bullets.push(this.player.fire(now, 'player'))
  }

  update(dt: number): void {
    if (!this.isPlaying()) return
    const now = this.now()

    for (const b of this.bullets) {
      b.update(dt)
      if (b.x < 0 || b.y < 0 || b.x > 960 || b.y > 640) b.alive = false
      if (this.level.walls.some((w) => circleRect(b.x, b.y, b.radius, w))) b.alive = false
    }

    for (const b of this.bullets) {
      if (!b.alive) continue
      if (b.faction === 'player') {
        for (const e of this.enemies) {
          if (!e.alive) continue
          if (circleRect(b.x, b.y, b.radius, e.rect)) {
            b.alive = false
            this.damageEnemy(e)
            break
          }
        }
      } else {
        if (this.player.alive && circleRect(b.x, b.y, b.radius, this.player.rect)) {
          b.alive = false
          this.damagePlayer()
        }
      }
    }

    this.bullets = this.bullets.filter((b) => b.alive)

    this.updateEnemies(dt, now)

    if (!this.player.alive) return
    if (this.enemies.every((e) => !e.alive)) {
      this.store.setPhase('victory')
    }
  }

  private damageEnemy(enemy: Tank): void {
    enemy.hp -= 1
    if (enemy.hp <= 0) {
      enemy.alive = false
      const remaining = this.enemies.filter((e) => e.alive).length
      this.store.addScore(BALANCE.scorePerKill)
      this.store.setEnemiesRemaining(remaining)
      if (remaining === 0) this.store.setPhase('victory')
    }
  }

  private damagePlayer(): void {
    const now = this.now()
    if (now < this.player.invincibleUntil) return
    const lives = this.store.get().lives - 1
    this.player.invincibleUntil = now + BALANCE.playerInvincibleMs
    if (lives <= 0) {
      this.store.setLives(0)
      this.player.alive = false
      this.store.setPhase('gameover')
    } else {
      this.store.setLives(lives)
      this.resetPlayerPosition()
    }
  }

  private resetPlayerPosition(): void {
    const p = this.level.playerSpawn
    this.player.x = p.x
    this.player.y = p.y
    this.player.setDirection('up')
  }

  private updateEnemies(dt: number, now: number): void {
    const enemiesAlive = this.enemies.filter((e) => e.alive)
    const tanks = [...enemiesAlive, this.player]
    for (const e of enemiesAlive) {
      const dx = this.player.centerX - e.centerX
      const dy = this.player.centerY - e.centerY
      let dir: Direction
      if (Math.abs(dx) > Math.abs(dy)) dir = dx > 0 ? 'right' : 'left'
      else dir = dy > 0 ? 'down' : 'up'
      const v = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir]
      const before = { x: e.x, y: e.y }
      e.move(v[0], v[1], dt, this.level.walls, tanks)
      const moved = Math.abs(e.x - before.x) + Math.abs(e.y - before.y) > 0.01
      if (now >= this.enemyFirstFireAt && e.canFire(now)) {
        const facing = moved || Math.random() < 0.02
        if (facing) this.bullets.push(e.fire(now, 'enemy'))
      }
    }
  }
}
