import { describe, it, expect } from 'vitest'
import { EnemyAI } from '../src/game/EnemyAI'
import { EnemyTank } from '../src/entities/EnemyTank'
import { ENEMY_AIM_TOLERANCE, ENEMY_AIM_TOLERANCE_FIRE } from '../src/game/config'

describe('EnemyAI', () => {
  it('isAlignedAxis 轴线容差判定', () => {
    const a = { centerX: 100, centerY: 100 }
    const b = { centerX: 110, centerY: 200 }
    expect(EnemyAI.isAlignedAxis(a, b, 'x', ENEMY_AIM_TOLERANCE)).toBe(true)
    expect(EnemyAI.isAlignedAxis(a, { centerX: 140, centerY: 200 }, 'x', ENEMY_AIM_TOLERANCE)).toBe(false)
  })

  it('chaser 朝目标推进方向选择', () => {
    const enemy = new EnemyTank(100, 100, 'chaser', 1, 0)
    const target = { centerX: 300, centerY: 120 }
    expect(EnemyAI.chooseDirection(enemy, target)).toBe('right')
  })

  it('前方扇形容差内可开火，超出不可', () => {
    const enemy = new EnemyTank(100, 100, 'wanderer', 1, 0)
    enemy.dir = 'right'
    const target = { centerX: 300, centerY: 100 + ENEMY_AIM_TOLERANCE_FIRE - 2 }
    const ctx = { nowMs: 5000, protectionWindowMs: 1000, openElapsedMs: 5000, fireCooldownMs: 900, aimCooldownMs: 900 }
    expect(EnemyAI.shouldFire(enemy, target, ctx)).toBe(true)
    const far = { centerX: 300, centerY: 100 + ENEMY_AIM_TOLERANCE_FIRE + 20 }
    expect(EnemyAI.shouldFire(enemy, far, ctx)).toBe(false)
  })

  it('冷却期内不开火', () => {
    const enemy = new EnemyTank(100, 100, 'wanderer', 1, 0)
    enemy.dir = 'right'
    enemy.cooldownMs = 500
    const ctx = { nowMs: 5000, protectionWindowMs: 1000, openElapsedMs: 5000, fireCooldownMs: 900, aimCooldownMs: 900 }
    expect(EnemyAI.shouldFire(enemy, { centerX: 300, centerY: 100 }, ctx)).toBe(false)
  })
})
