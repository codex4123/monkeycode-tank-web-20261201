import { EnemyTank } from '../entities/EnemyTank'
import { DIR_VECTORS, ENEMY_AIM_TOLERANCE, ENEMY_AIM_TOLERANCE_FIRE } from './config'
import type { Direction } from './types'

interface Target {
  centerX: number
  centerY: number
}

export interface EnemyAIContext {
  nowMs: number
  protectionWindowMs: number
  openElapsedMs: number
  fireCooldownMs: number
  aimCooldownMs: number
}

export class EnemyAI {
  static isAlignedAxis(a: Target, b: Target, axis: 'x' | 'y', tolerance = ENEMY_AIM_TOLERANCE): boolean {
    if (axis === 'x') {
      return Math.abs(a.centerX - b.centerX) <= tolerance
    }
    return Math.abs(a.centerY - b.centerY) <= tolerance
  }

  private static inFrontArc(ax: number, ay: number, dx: number, dy: number, dir: Direction, tol: number): boolean {
    const v = DIR_VECTORS[dir]
    const relX = dx - ax
    const relY = dy - ay
    const ahead = relX * v.x + relY * v.y
    const lateral = Math.abs(relX * -v.y + relY * v.x)
    return ahead > 0 && lateral <= tol
  }

  static chooseDirection(enemy: EnemyTank, target: Target): Direction {
    const dx = target.centerX - enemy.centerX
    const dy = target.centerY - enemy.centerY
    if (enemy.role === 'chaser') {
      if (Math.abs(dx) > 8) {
        return dx > 0 ? 'right' : 'left'
      }
      if (Math.abs(dy) > 8) {
        return dy > 0 ? 'down' : 'up'
      }
      return enemy.dir
    }
    if (enemy.role === 'wanderer') {
      if (Math.abs(dy) > 8) {
        return dy > 0 ? 'down' : 'up'
      }
      if (Math.abs(dx) > 8) {
        return dx > 0 ? 'right' : 'left'
      }
    }
    return enemy.dir
  }

  static shouldFire(enemy: EnemyTank, target: Target, ctx: EnemyAIContext): boolean {
    if (enemy.cooldownMs > 0) return false
    if (ctx.nowMs - enemy.spawnedAtMs < 300) return false
    if (EnemyAI.inFrontArc(enemy.centerX, enemy.centerY, target.centerX, target.centerY, enemy.dir, ENEMY_AIM_TOLERANCE_FIRE)) {
      return true
    }
    const alignedX = Math.abs(enemy.centerX - target.centerX) <= ENEMY_AIM_TOLERANCE
    const alignedY = Math.abs(enemy.centerY - target.centerY) <= ENEMY_AIM_TOLERANCE
    if (alignedX || alignedY) return true
    const inProtection = ctx.openElapsedMs < ctx.protectionWindowMs
    if (inProtection) return false
    const dx = target.centerX - enemy.centerX
    const dy = target.centerY - enemy.centerY
    if (enemy.role === 'chaser' && Math.hypot(dx, dy) < 210) {
      return true
    }
    return false
  }
}
