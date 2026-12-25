import type { Direction, Faction, Rect } from '../game/types'
import { DIR_VECTORS } from '../game/types'
import { BULLET_SIZE, BULLET_SPEED } from '../game/config'

export class Bullet {
  x: number
  y: number
  readonly w = BULLET_SIZE
  readonly h = BULLET_SIZE
  readonly direction: Direction
  readonly faction: Faction
  readonly speed = BULLET_SPEED
  alive = true

  constructor(x: number, y: number, direction: Direction, faction: Faction) {
    this.x = x
    this.y = y
    this.direction = direction
    this.faction = faction
  }

  get rect(): Rect {
    return { x: this.x, y: this.y, w: this.w, h: this.h }
  }

  move(dt: number): void {
    const v = DIR_VECTORS[this.direction]
    this.x += v.x * this.speed * dt
    this.y += v.y * this.speed * dt
  }
}
