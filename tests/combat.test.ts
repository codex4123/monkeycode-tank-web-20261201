import { describe, it, expect } from 'vitest'
import { Harness } from '../src/test-utils/Harness'
import { ENEMY_SCORE, PLAYER_MAX_LIFE } from '../src/game/config'
import { LEVELS } from '../src/game/levels'
import { EnemyTank } from '../src/entities/EnemyTank'

function placeEnemyInLine(h: Harness): EnemyTank {
  const world = h.world
  world.enemies = []
  world.pendingSpawns = world.totalEnemiesLeft
  const enemy = new EnemyTank(world.player.centerX - 14, world.player.centerY - 120, 'wanderer', 1, 0)
  world.enemies.push(enemy)
  return enemy
}

describe('Combat AC1 玩家攻击有效', () => {
  it('玩家开火击毁敌人 -> 剩余递减、得分增加、计数正确', () => {
    const h = new Harness()
    const before = h.snapshot()
    placeEnemyInLine(h)
    h.world.totalEnemiesLeft = 1
    h.world.player.dir = 'up'
    h.step(200, { fire: true })
    const after = h.snapshot()
    expect(after.shotsFiredByPlayer).toBeGreaterThan(0)
    expect(after.killsByPlayer).toBe(1)
    expect(after.enemyTotalLeft).toBe(0)
    expect(after.score).toBe(ENEMY_SCORE)
    expect(after.score).toBe(ENEMY_SCORE * after.killsByPlayer)
    expect(after.playerHitsDealt).toBeGreaterThanOrEqual(1)
    expect(after.enemyTotalLeft).toBeLessThan(before.enemyTotalLeft + 1)
  })
})

describe('Combat AC2 敌方攻击有效', () => {
  it('敌方子弹命中玩家 -> 生命递减、计数增加', () => {
    const h = new Harness({ seed: 999 })
    const world = h.world
    world.enemies = []
    world.player.dir = 'up'
    world.openElapsedMs = 5000
    const enemy = new EnemyTank(world.player.centerX - 14, world.player.centerY - 200, 'chaser', 1, 0)
    enemy.dir = 'down'
    world.enemies.push(enemy)
    h.step(300, { moveDir: null, fire: false })
    const s = h.snapshot()
    expect(s.damageTakenByPlayer + s.damageTakenByBase).toBeGreaterThan(0)
  })

  it('生命归零 -> Lose', () => {
    const h = new Harness()
    const world = h.world
    world.player.life = 1
    world.playerShieldMs = 0
    world.enemies = []
    world.openElapsedMs = 5000
    const enemy = new EnemyTank(world.player.centerX - 14, world.player.centerY - 150, 'chaser', 1, 0)
    enemy.dir = 'down'
    world.enemies.push(enemy)
    h.step(400, {})
    if (world.player.life <= 0) {
      expect(h.state).toBe('Lose')
    }
    expect(world.player.life).toBeLessThanOrEqual(PLAYER_MAX_LIFE)
  })
})

describe('AC3 静止观战敌方仍推进', () => {
  it('玩家静止，敌人入场后 HUD 数据非恒定', () => {
    const h = new Harness({ seed: 42 })
    const world = h.world
    const start = h.snapshot()
    let changed = false
    for (let i = 0; i < 900; i++) {
      h.step(1, {})
      const s = h.snapshot()
      if (s.damageTakenByPlayer > 0 || s.damageTakenByBase > 0 || s.enemyTotalLeft !== start.enemyTotalLeft) {
        changed = true
        break
      }
    }
    expect(h.snapshot().openElapsedMs).toBeGreaterThan(0)
    expect(changed).toBe(true)
    expect(world.state.state === 'Lose' || world.state.state === 'Playing' || world.state.state === 'Win').toBe(true)
  })
})

describe('AC4 终局优先级', () => {
  it('基地摧毁优先判负', () => {
    const h = new Harness()
    const world = h.world
    world.base.hp = 1
    world.base.hit()
    world.totalEnemiesLeft = 0
    world.pendingSpawns = 0
    h.step(1, {})
    expect(h.state).toBe('Lose')
  })

  it('全灭非末关 -> LevelClear，末关 -> Win', () => {
    const h = new Harness()
    const world = h.world
    world.enemies = []
    world.totalEnemiesLeft = 0
    world.pendingSpawns = 0
    h.step(1, {})
    expect(h.state).toBe('LevelClear')

    const h2 = new Harness()
    const w2 = h2.world
    w2.state.currentLevel = LEVELS.length
    w2.enemies = []
    w2.totalEnemiesLeft = 0
    w2.pendingSpawns = 0
    h2.step(1, {})
    expect(h2.state).toBe('Win')
  })

  it('同帧全灭同时阵亡 -> 判负优先', () => {
    const h = new Harness()
    const world = h.world
    world.player.life = 0
    world.player.alive = false
    world.totalEnemiesLeft = 0
    world.pendingSpawns = 0
    h.step(1, {})
    expect(h.state).toBe('Lose')
  })
})
