import { describe, it, expect } from 'vitest'
import { BALANCE, TANK } from '../src/game/config'
import { LEVEL_1, getLevel } from '../src/game/level'

describe('平衡参数（AC5）', () => {
  it('玩家初始 5 命', () => {
    expect(BALANCE.playerLives).toBe(5)
  })
  it('敌方 3 辆坦克', () => {
    expect(BALANCE.enemyCount).toBe(3)
  })
  it('敌方首次开火延后 2000ms', () => {
    expect(BALANCE.enemyFirstFireDelayMs).toBe(2000)
  })
  it('受击后无敌 1200ms', () => {
    expect(BALANCE.playerInvincibleMs).toBe(1200)
  })
  it('每次击毁得分 100', () => {
    expect(BALANCE.scorePerKill).toBe(100)
  })
  it('炮弹速度为正数', () => {
    expect(TANK.bulletSpeed).toBeGreaterThan(0)
  })
})

describe('关卡布局（AC2）', () => {
  it('墙体数量不少于 3 堵', () => {
    expect(LEVEL_1.walls.length).toBeGreaterThanOrEqual(3)
  })
  it('存在 3 个敌方出生点', () => {
    expect(LEVEL_1.enemySpawns.length).toBeGreaterThanOrEqual(3)
  })
  it('玩家出生点在画面内', () => {
    expect(LEVEL_1.playerSpawn.x).toBeGreaterThan(0)
    expect(LEVEL_1.playerSpawn.y).toBeGreaterThan(0)
  })
  it('getLevel 循环复用关卡', () => {
    expect(getLevel(0).name).toBe(LEVEL_1.name)
    expect(getLevel(1).name).toBe(LEVEL_1.name)
  })
})
