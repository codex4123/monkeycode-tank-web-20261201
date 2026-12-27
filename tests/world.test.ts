import { describe, it, expect } from 'vitest'
import { Harness } from '../src/test-utils/Harness'
import { PLAYER_MAX_LIFE } from '../src/game/config'

describe('World 与 restart 复位 (D7)', () => {
  it('初始快照字段正确', () => {
    const h = new Harness()
    const s = h.snapshot()
    expect(s.level).toBe(1)
    expect(s.totalLevels).toBe(3)
    expect(s.playerLife).toBe(PLAYER_MAX_LIFE)
    expect(s.score).toBe(0)
    expect(s.enemyTotalLeft).toBe(4)
    h.world.start()
    expect(h.snapshot().state).toBe('Playing')
  })

  it('restart 全量复位并启动第 1 关', () => {
    const h = new Harness()
    const world = h.world
    world.score = 500
    world.totalEnemiesLeft = 1
    world.bullets.push(...[])
    world.player.life = 1
    world.restart()
    const s = h.snapshot()
    expect(s.score).toBe(0)
    expect(s.level).toBe(1)
    expect(s.playerLife).toBe(PLAYER_MAX_LIFE)
    expect(s.enemyTotalLeft).toBe(4)
    expect(world.bullets.length).toBe(0)
    expect(s.damageTakenByPlayer).toBe(0)
    expect(s.state).toBe('Playing')
  })

  it('LevelClear 过渡后自动进入下一关', () => {
    const h = new Harness()
    const world = h.world
    world.enemies = []
    world.totalEnemiesLeft = 0
    world.pendingSpawns = 0
    h.step(1, {})
    expect(h.state).toBe('LevelClear')
    h.step(120, {})
    expect(h.snapshot().level).toBe(2)
    expect(h.state).toBe('Playing')
  })
})
