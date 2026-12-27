import { BULLET_SIZE, DIR_VECTORS } from '../game/config'
import type { Direction, Faction, Rect } from '../game/types'

export class Bullet {
  x: number
  y: number
  prevX: number
  prevY: number
  dir: Direction
  faction: Faction
  alive = true
  w = BULLET_SIZE
  h = BULLET_SIZE

  constructor(x: number, y: number, dir: Direction, faction: Faction) {
    this.x = x
    this.y = y
    this.prevX = x
    this.prevY = y
    this.dir = dir
    this.faction = faction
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

  get prevCenterX(): number {
    return this.prevX + this.w / 2
  }

  get prevCenterY(): number {
    return this.prevY + this.h / 2
  }

  step(dt: number, speed: number): void {
    this.prevX = this.x
    this.prevY = this.y
    const v = DIR_VECTORS[this.dir]
    this.x += v.x * speed * dt
    this.y += v.y * speed * dt
  }
}
