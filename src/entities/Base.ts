import { BASE_MAX_HP, BASE_SIZE } from '../game/config'
import type { Rect } from '../game/types'

export class Base {
  x: number
  y: number
  w = BASE_SIZE
  h = BASE_SIZE
  hp = BASE_MAX_HP
  alive = true

  constructor(x: number, y: number) {
    this.x = x
    this.y = y
  }

  get rect(): Rect {
    return { x: this.x, y: this.y, w: this.w, h: this.h }
  }

  get vulnerable(): boolean {
    return this.alive && this.hp > 0
  }

  hit(): boolean {
    if (!this.alive) return false
    this.hp -= 1
    if (this.hp <= 0) {
      this.hp = 0
      this.alive = false
      return true
    }
    return false
  }
}
