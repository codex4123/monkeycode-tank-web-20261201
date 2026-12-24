import type { Rect } from '../game/types'
import { BASE_SIZE } from '../game/config'

export class GameBase {
  x: number
  y: number
  readonly w = BASE_SIZE
  readonly h = BASE_SIZE
  alive = true

  constructor(x: number, y: number) {
    this.x = x
    this.y = y
  }

  get rect(): Rect {
    return { x: this.x, y: this.y, w: this.w, h: this.h }
  }

  destroy(): void {
    this.alive = false
  }

  reset(): void {
    this.alive = true
  }
}
