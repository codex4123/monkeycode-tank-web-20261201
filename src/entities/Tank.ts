import { TANK, WORLD } from '../game/config'
import { aabb } from '../game/geometry'
import type { Rect } from '../game/level'

export type Direction = 'up' | 'down' | 'left' | 'right'

export const DIR_VECTORS: Record<Direction, { x: number; y: number; angle: number }> = {
  up: { x: 0, y: -1, angle: -Math.PI / 2 },
  down: { x: 0, y: 1, angle: Math.PI / 2 },
  left: { x: -1, y: 0, angle: Math.PI },
  right: { x: 1, y: 0, angle: 0 },
}

export type Faction = 'player' | 'enemy'

export class Tank {
  x: number
  y: number
  size = TANK.size
  dir: Direction
  faction: Faction
  hp: number
  alive = true
  cooldownUntil = 0
  invincibleUntil = 0
  turretAngle: number
  trackPhase = 0

  constructor(x: number, y: number, faction: Faction, dir: Direction = 'up') {
    this.x = x
    this.y = y
    this.faction = faction
    this.dir = dir
    this.hp = faction === 'player' ? 1 : 1
    this.turretAngle = DIR_VECTORS[dir].angle
  }

  get rect(): Rect {
    return { x: this.x, y: this.y, w: this.size, h: this.size }
  }

  get centerX(): number {
    return this.x + this.size / 2
  }

  get centerY(): number {
    return this.y + this.size / 2
  }

  setDirection(dir: Direction): void {
    this.dir = dir
    this.turretAngle = DIR_VECTORS[dir].angle
  }

  move(dx: number, dy: number, dt: number, walls: Rect[], tanks: Tank[]): void {
    if (dx === 0 && dy === 0) return
    let vx = 0
    let vy = 0
    if (dx !== 0) {
      this.setDirection(dx < 0 ? 'left' : 'right')
      vx = Math.sign(dx)
    } else if (dy !== 0) {
      this.setDirection(dy < 0 ? 'up' : 'down')
      vy = Math.sign(dy)
    }
    const step = TANK.speed * (dt / 1000)
    const next: Rect = {
      x: this.x + vx * step,
      y: this.y + vy * step,
      w: this.size,
      h: this.size,
    }
    const blocked =
      next.x < 0 ||
      next.y < 0 ||
      next.x + next.w > WORLD.width ||
      next.y + next.h > WORLD.height ||
      walls.some((w) => aabb(next, w)) ||
      tanks.some((t) => t !== this && t.alive && aabb(next, t.rect))
    if (!blocked) {
      this.x = next.x
      this.y = next.y
      this.trackPhase += step
    }
  }

  canFire(now: number): boolean {
    return now >= this.cooldownUntil
  }

  fire(now: number, faction: Faction): Bullet {
    const cd = faction === 'player' ? TANK.playerFireCooldownMs : TANK.enemyFireCooldownMs
    this.cooldownUntil = now + cd
    const v = DIR_VECTORS[this.dir]
    const muzzle = this.size / 2 + 6
    return new Bullet(
      this.centerX + v.x * muzzle,
      this.centerY + v.y * muzzle,
      this.dir,
      faction,
    )
  }
}

export class Bullet {
  x: number
  y: number
  dir: Direction
  faction: Faction
  alive = true
  radius = TANK.bulletRadius

  constructor(x: number, y: number, dir: Direction, faction: Faction) {
    this.x = x
    this.y = y
    this.dir = dir
    this.faction = faction
  }

  update(dt: number): void {
    const v = DIR_VECTORS[this.dir]
    this.x += v.x * TANK.bulletSpeed * (dt / 1000)
    this.y += v.y * TANK.bulletSpeed * (dt / 1000)
  }
}
