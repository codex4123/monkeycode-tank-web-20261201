import type { Rect } from '../game/types'
import { BASE_SIZE, BASE_MAX_LIFE } from '../game/config'

export class GameBase {
  x: number
  y: number
  readonly w = BASE_SIZE
  readonly h = BASE_SIZE
  readonly maxLife: number
  hp: number
  alive = true
  repairCooldownMs = 0

  constructor(x: number, y: number, maxLife = BASE_MAX_LIFE) {
    this.x = x
    this.y = y
    this.maxLife = maxLife
    this.hp = maxLife
  }

  get rect(): Rect {
    return { x: this.x, y: this.y, w: this.w, h: this.h }
  }

  /** 基地当前是否可被命中（掉点冷却期间不可命中） */
  get vulnerable(): boolean {
    return this.alive && this.repairCooldownMs <= 0
  }

  tickCooldown(dt: number): void {
    if (this.repairCooldownMs > 0) this.repairCooldownMs -= dt * 1000
  }

  /**
   * 命中一次，扣 1 点结构值并进入免命中冷却。
   * 结构值归零时整体被摧毁。返回是否因此被摧毁。
   */
  hit(cooldownMs: number): boolean {
    if (!this.vulnerable) return false
    this.hp -= 1
    if (this.hp <= 0) {
      this.hp = 0
      this.alive = false
      return true
    }
    this.repairCooldownMs = cooldownMs
    return false
  }

  destroy(): void {
    this.hp = 0
    this.alive = false
  }

  resetLife(): void {
    this.hp = this.maxLife
    this.alive = true
    this.repairCooldownMs = 0
  }
}
