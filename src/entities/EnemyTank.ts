import { Tank } from './Tank'
import { DIR_VECTORS } from '../game/types'
import type { Direction, Vec2 } from '../game/types'
import {
  BULLET_SIZE,
  ENEMY_FIRE_JITTER,
  ENEMY_AIM_TOLERANCE,
  TANK_SIZE
} from '../game/config'
import { Bullet } from './Bullet'
import type { EnemyProfile } from '../game/levels'
import { WalkGrid, directionBetween, isAlignedAxis } from '../game/EnemyAI'

/** 最小随机源接口，便于测试注入确定性序列 */
export interface Rng {
  next(): number
}

export class MathRng implements Rng {
  next(): number {
    return Math.random()
  }
}

export interface AIWorldView {
  grid: WalkGrid
  playerCenter: Vec2
  baseCenter: Vec2
  campPoints: Vec2[]
  rng: Rng
}

/**
 * 敌人坦克：行为档案 + A* 寻路意图。
 * - chaser：以基地为追击目标
 * - hunter：以玩家为追击目标
 * - camper：前往最近卡点驻守，对准通道开火
 * - 路径周期性重算（500–800ms），沿路径决定下一格方向，避开不可通行区域。
 */
export class EnemyTank extends Tank {
  readonly behavior: EnemyProfile['behavior']
  readonly fireCooldownMs: number
  private path: Vec2[] = []
  private repathTimer = 0
  aimAt: Vec2 | null = null
  private rng: Rng
  private goal: Vec2 | null = null

  constructor(x: number, y: number, profile: EnemyProfile, rng: Rng = new MathRng()) {
    super({
      x,
      y,
      size: TANK_SIZE,
      speed: profile.speed,
      direction: 'down',
      faction: 'enemy',
      maxLife: profile.maxLife
    })
    this.behavior = profile.behavior
    this.fireCooldownMs = profile.fireCooldownMs
    this.rng = rng
  }

  fire(): Bullet | null {
    if (!this.canFire() || !this.alive) return null
    this.triggerCooldown(this.fireCooldownMs + this.rng.next() * ENEMY_FIRE_JITTER)
    const v = DIR_VECTORS[this.direction]
    const bx = this.centerX + v.x * (this.w / 2) - BULLET_SIZE / 2
    const by = this.centerY + v.y * (this.h / 2) - BULLET_SIZE / 2
    return new Bullet(bx, by, this.direction, 'enemy')
  }

  /** 由 World 每帧调用：更新寻路与朝向 */
  think(dt: number, view: AIWorldView): void {
    this.repathTimer -= dt * 1000

    if (this.repathTimer <= 0 || this.path.length === 0 || !this.goal) {
      this.repathTimer = 500 + view.rng.next() * 300
      this.goal = this.resolveGoal(view)
      const from = view.grid.toCell(this.centerX, this.centerY)
      const to = view.grid.toCell(this.goal.x, this.goal.y)
      const cells = view.grid.findPath(from, to)
      this.path = cells.map((c) => view.grid.cellCenter(c.col, c.row))
    }

    const goal = this.goal!
    // 沿路径取下一个路点
    let next = this.path[0]
    // 到达当前路点（足够近）则前进
    if (next && dist2(this.centerX, this.centerY, next.x, next.y) < 12 * 12) {
      this.path.shift()
      next = this.path[0]
    }

    if (this.behavior === 'camper' && this.atCamp(goal)) {
      // 驻守：对准玩家轴向开火
      this.aimAt = view.playerCenter
      this.direction = directionBetween({ x: this.centerX, y: this.centerY }, view.playerCenter)
      return
    }

    if (next) {
      this.direction = directionBetween({ x: this.centerX, y: this.centerY }, next)
      this.aimAt = this.pickAim(view, goal)
    } else {
      // 无路径：朝目标直冲
      this.direction = directionBetween({ x: this.centerX, y: this.centerY }, goal)
      this.aimAt = this.pickAim(view, goal)
    }
  }

  private resolveGoal(view: AIWorldView): Vec2 {
    if (this.behavior === 'camper' && view.campPoints.length > 0) {
      return view.campPoints[0]
    }
    if (this.behavior === 'hunter') {
      // 追击玩家，带轻微随机偏移避免机械直线
      const jx = (this.rng.next() - 0.5) * 60
      const jy = (this.rng.next() - 0.5) * 60
      return { x: view.playerCenter.x + jx, y: view.playerCenter.y + jy }
    }
    // chaser：趋向基地，但带随机偏移分散集火，避免全员叠在同一条线
    const jx = (this.rng.next() - 0.5) * 140
    const jy = (this.rng.next() - 0.5) * 100
    return { x: view.baseCenter.x + jx, y: view.baseCenter.y + jy }
  }

  private atCamp(goal: Vec2): boolean {
    return dist2(this.centerX, this.centerY, goal.x, goal.y) < 40 * 40
  }

  /** 开火瞄准：chaser 瞄准基地轴线，hunter 瞄准玩家，camper 对准玩家 */
  private pickAim(view: AIWorldView, goal: Vec2): Vec2 {
    if (this.behavior === 'hunter' || this.behavior === 'camper') return view.playerCenter
    return goal
  }

  /** 是否已对准当前目标，可开火 */
  isAligned(): boolean {
    const target = this.aimAt
    if (!target) return false
    return isAlignedAxis(this.direction, { x: this.centerX, y: this.centerY }, target, ENEMY_AIM_TOLERANCE)
  }

  /** 调试用：当前路径长度 */
  get pathLength(): number {
    return this.path.length
  }
}

function dist2(ax: number, ay: number, bx: number, by: number): number {
  const dx = ax - bx
  const dy = ay - by
  return dx * dx + dy * dy
}

export type { Direction }
