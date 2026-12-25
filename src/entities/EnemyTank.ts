import { Tank } from './Tank'
import { DIR_VECTORS } from '../game/types'
import {
  BULLET_SIZE,
  ENEMY_AIM_TOLERANCE,
  ENEMY_FIRE_COOLDOWN,
  ENEMY_FIRE_JITTER,
  ENEMY_SPEED,
  TANK_SIZE
} from '../game/config'
import { Bullet } from './Bullet'

/** 最小随机源接口，便于测试注入确定性序列 */
export interface Rng {
  next(): number
}

export class MathRng implements Rng {
  next(): number {
    return Math.random()
  }
}

/**
 * 敌人 AI：本轮回调为「推进 / 侧移」两种意图 + 节制开火。
 * - 意图由决策计时器周期性切换，目标点朝基地但带偏移与随机分量，避免全体一字直冲。
 * - 仅当与目标的轴向偏差落在容差内才开火，降低弹幕密度。
 * - aimAt 记录当前瞄准的目标点，供开火对准判定使用。
 */
export class EnemyTank extends Tank {
  private decideTimer = 0
  private flankDir = 1
  intent: 'advance' | 'flank' = 'advance'
  aimAt: { x: number; y: number } | null = null
  /** 朝目标直线射击（true）还是朝玩家最小轴射击（false），由随机决定增加变化 */
  targeted = false
  private rng: Rng

  constructor(x: number, y: number, rng: Rng = new MathRng()) {
    super({
      x,
      y,
      size: TANK_SIZE,
      speed: ENEMY_SPEED,
      direction: 'down',
      faction: 'enemy',
      maxLife: 1
    })
    this.rng = rng
    this.flankDir = rng.next() < 0.5 ? -1 : 1
  }

  fire(): Bullet | null {
    if (!this.canFire() || !this.alive) return null
    this.triggerCooldown(ENEMY_FIRE_COOLDOWN + this.rng.next() * ENEMY_FIRE_JITTER)
    const v = DIR_VECTORS[this.direction]
    const bx = this.centerX + v.x * (this.w / 2) - BULLET_SIZE / 2
    const by = this.centerY + v.y * (this.h / 2) - BULLET_SIZE / 2
    return new Bullet(bx, by, this.direction, 'enemy')
  }

  /** 决策：在 advance / flank 之间切换并设定朝向，目标带偏移避免一字直冲 */
  think(dt: number, target: { x: number; y: number }): void {
    this.decideTimer -= dt * 1000
    if (this.decideTimer > 0) return

    this.decideTimer = 900 + this.rng.next() * 700

    const offsetX = (this.rng.next() - 0.5) * 120
    const offsetY = (this.rng.next() - 0.5) * 120
    this.aimAt = {
      x: target.x + offsetX + (this.intent === 'flank' ? this.flankDir * 96 : 0),
      y: target.y + offsetY
    }

    const dx = this.aimAt.x - this.centerX
    const dy = this.aimAt.y - this.centerY
    if (Math.abs(dx) > Math.abs(dy)) {
      this.direction = dx > 0 ? 'right' : 'left'
    } else {
      this.direction = dy > 0 ? 'down' : 'up'
    }

    const roll = this.rng.next()
    this.intent = roll < 0.65 ? 'advance' : 'flank'
    this.targeted = roll >= 0.7
    if (this.intent === 'flank') this.flankDir = -this.flankDir
  }

  /** 是否已对准当前目标，可开火 */
  isAligned(): boolean {
    const target = this.aimAt
    if (!target) return false
    if (this.direction === 'left' || this.direction === 'right') {
      return Math.abs(target.y - this.centerY) <= ENEMY_AIM_TOLERANCE
    }
    return Math.abs(target.x - this.centerX) <= ENEMY_AIM_TOLERANCE
  }
}
