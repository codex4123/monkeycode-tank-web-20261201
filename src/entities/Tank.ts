import type { Direction, Rect } from '../game/types'
import { DIR_VECTORS, TANK_SIZE } from '../game/config'

export class Tank {
  x: number
  y: number
  w = TANK_SIZE
  h = TANK_SIZE
  dir: Direction = 'up'
  alive = true
  speed = 140
  cooldownMs = 0

  constructor(x: number, y: number) {
    this.x = x
    this.y = y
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

  move(dir: Direction, dt: number, clampW: number, clampH: number): void {
    this.dir = dir
    const v = DIR_VECTORS[dir]
    this.x += v.x * this.speed * dt
    this.y += v.y * this.speed * dt
    if (this.x < 0) this.x = 0
    if (this.y < 0) this.y = 0
    if (this.x + this.w > clampW) this.x = clampW - this.w
    if (this.y + this.h > clampH) this.y = clampH - this.h
  }
}
