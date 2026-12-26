import type { Direction, Faction, Rect } from '../game/types'
import { DIR_VECTORS } from '../game/types'

export interface TankOptions {
  x: number
  y: number
  size: number
  speed: number
  direction: Direction
  faction: Faction
  maxLife: number
}

export class Tank {
  x: number
  y: number
  readonly w: number
  readonly h: number
  speed: number
  direction: Direction
  readonly faction: Faction
  life: number
  maxLife: number
  alive = true
  fireCooldown = 0

  constructor(opts: TankOptions) {
    this.x = opts.x
    this.y = opts.y
    this.w = opts.size
    this.h = opts.size
    this.speed = opts.speed
    this.direction = opts.direction
    this.faction = opts.faction
    this.maxLife = opts.maxLife
    this.life = opts.maxLife
  }

  get rect(): Rect {
    return { x: this.x, y: this.y, w: this.w, h: this.h }
  }

  get centerX(): number {
    return this.x + this.w / 2
  }

  get centerY(): number {
    return this.y + this.h / 2
  }

  setDirection(dir: Direction): void {
    this.direction = dir
  }

  move(dt: number): void {
    const v = DIR_VECTORS[this.direction]
    this.x += v.x * this.speed * dt
    this.y += v.y * this.speed * dt
  }

  updateCooldown(dt: number): void {
    if (this.fireCooldown > 0) this.fireCooldown -= dt * 1000
  }

  canFire(): boolean {
    return this.fireCooldown <= 0
  }

  triggerCooldown(ms: number): void {
    this.fireCooldown = ms
  }

  takeDamage(amount = 1): void {
    this.life -= amount
    if (this.life <= 0) {
      this.life = 0
      this.alive = false
    }
  }
}
