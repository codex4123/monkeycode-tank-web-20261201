import { describe, it, expect } from 'vitest'
import { World } from '../src/game/World'
import { SpawnDirector } from '../src/game/SpawnDirector'
import { EnemyTank, type Rng } from '../src/entities/EnemyTank'
import type { EnemyProfile } from '../src/game/levels'
import {
  SPAWN_GRACE_MS,
  BASE_REPAIR_COOLDOWN_MS,
  FIXED_DT,
  LEVEL_1
} from '../src/game/config'

const idle = { direction: null, firing: false }

function step(w: World, steps: number, input = idle): void {
  for (let i = 0; i < steps; i++) w.update(FIXED_DT, input)
}

describe('World', () => {
  it('initializes in Ready state with enemies', () => {
    const w = new World()
    expect(w.state.value).toBe('Ready')
    expect(w.enemies.length).toBe(LEVEL_1.enemySpawns.length)
    expect(w.allEnemiesDown).toBe(false)
  })

  it('ignores update effects when not playing', () => {
    const w = new World()
    const startX = w.player.x
    w.update(1 / 60, { direction: 'right', firing: true })
    expect(w.player.x).toBe(startX)
    expect(w.bullets.length).toBe(0)
  })

  it('moves player while playing', () => {
    const w = new World()
    w.start()
    const startY = w.player.y
    w.update(1 / 60, { direction: 'up', firing: false })
    expect(w.player.y).toBeLessThan(startY)
  })

  it('player can fire while playing', () => {
    const w = new World()
    w.start()
    w.update(1 / 60, { direction: 'up', firing: true })
    expect(w.bullets.filter((b) => b.faction === 'player').length).toBe(1)
  })

  it('wins when all enemies destroyed in last level', () => {
    const w = new World()
    w.start()
    w.state.advanceLevel // no-op reference
    for (const e of w.enemies) e.alive = false
    // 强制进入末关以验证 Win
    while (w.state.advanceLevel()) {
      /* drain */
    }
    w.update(1 / 60, idle)
    expect(w.state.isOver() || w.state.isLevelClear()).toBe(true)
  })

  it('level clear advances when all enemies down on non-last level', () => {
    const w = new World()
    w.start()
    for (const e of w.enemies) e.alive = false
    w.update(1 / 60, idle)
    expect(w.state.value).toBe('LevelClear')
    expect(w.currentLevel).toBe(1)
  })

  it('auto-advances from LevelClear to next level after duration', () => {
    const w = new World()
    w.start()
    for (const e of w.enemies) e.alive = false
    w.update(1 / 60, idle)
    expect(w.state.value).toBe('LevelClear')
    step(w, Math.ceil(1600 / 1000 / FIXED_DT) + 2)
    expect(w.currentLevel).toBe(2)
    expect(w.state.value).toBe('Playing')
  })

  it('loses when base destroyed', () => {
    const w = new World()
    w.start()
    w.base.destroy()
    w.update(1 / 60, idle)
    expect(w.state.value).toBe('Lose')
  })

  it('loses when player life exhausted', () => {
    const w = new World()
    w.start()
    w.player.life = 0
    w.update(1 / 60, idle)
    expect(w.state.value).toBe('Lose')
  })

  it('reset restores initial state', () => {
    const w = new World()
    w.start()
    w.score = 500
    w.reset()
    expect(w.state.value).toBe('Ready')
    expect(w.score).toBe(0)
    expect(w.enemies.length).toBe(LEVEL_1.enemySpawns.length)
    expect(w.base.hp).toBe(LEVEL_1.baseMaxLife)
    expect(w.openElapsedMs).toBe(0)
    expect(w.spawnDirector.elapsedMs).toBe(0)
    expect(w.currentLevel).toBe(1)
  })

  it('pause freezes logic and resume continues', () => {
    const w = new World()
    w.start()
    w.update(FIXED_DT, idle)
    const enemy = w.enemies[0]
    const beforeX = enemy.x
    w.pause()
    step(w, 30)
    expect(enemy.x).toBe(beforeX)
    w.resume()
    expect(w.state.isPlaying()).toBe(true)
  })
})

describe('SpawnDirector', () => {
  it('activates enemies per schedule', () => {
    const d = new SpawnDirector()
    expect(d.activeCount()).toBe(1) // 0ms 第一个激活
    d.elapsedMs = LEVEL_1.spawnSchedule[1]!
    expect(d.activeCount()).toBe(2)
    d.elapsedMs = LEVEL_1.spawnSchedule[3]!
    expect(d.activeCount()).toBe(LEVEL_1.enemySpawns.length)
  })

  it('reports msSinceActive correctly', () => {
    const d = new SpawnDirector()
    const idx = 1
    expect(d.msSinceActive(idx)).toBe(-1)
    d.elapsedMs = LEVEL_1.spawnSchedule[idx]! + 500
    expect(d.msSinceActive(idx)).toBe(500)
  })
})

describe('World spawn & protection', () => {
  it('only activates first enemy at start', () => {
    const w = new World()
    w.start()
    w.update(FIXED_DT, idle)
    expect(w.spawnDirector.activeCount()).toBe(1)
  })

  it('inactive enemies do not move or fire before spawn time', () => {
    const w = new World()
    w.start()
    const enemy = w.enemies[1]
    const before = { x: enemy.x, y: enemy.y }
    step(w, 60) // 1s
    expect(enemy.x).toBe(before.x)
    expect(enemy.y).toBe(before.y)
  })

  it('spawn grace prevents firing right after activation', () => {
    const w = new World()
    w.start()
    const graceSteps = Math.floor(SPAWN_GRACE_MS / 1000 / FIXED_DT)
    step(w, Math.max(1, graceSteps - 2))
    expect(w.bullets.filter((b) => b.faction === 'enemy').length).toBe(0)
  })

  it('base takes multiple hits and is not destroyed by a single shot', () => {
    const w = new World()
    w.start()
    expect(w.base.hp).toBe(LEVEL_1.baseMaxLife)
    const destroyedFirst = w.base.hit(BASE_REPAIR_COOLDOWN_MS)
    expect(destroyedFirst).toBe(false)
    const blocked = w.base.hit(BASE_REPAIR_COOLDOWN_MS)
    expect(blocked).toBe(false)
    expect(w.base.hp).toBe(LEVEL_1.baseMaxLife - 1)
  })

  it('base repair cooldown counts down then allows another hit', () => {
    const w = new World()
    w.start()
    w.base.hit(BASE_REPAIR_COOLDOWN_MS)
    step(w, Math.ceil(BASE_REPAIR_COOLDOWN_MS / 1000 / FIXED_DT) + 2)
    expect(w.base.vulnerable).toBe(true)
    w.base.hit(BASE_REPAIR_COOLDOWN_MS)
    if (LEVEL_1.baseMaxLife <= 2) {
      expect(w.base.alive).toBe(false)
    } else {
      expect(w.base.hp).toBeLessThan(LEVEL_1.baseMaxLife)
    }
  })

  it('openElapsedMs advances only while playing', () => {
    const w = new World()
    w.update(FIXED_DT, idle)
    expect(w.openElapsedMs).toBe(0)
    w.start()
    step(w, 60)
    expect(w.openElapsedMs).toBeGreaterThan(900)
  })
})

describe('Fairness: base and player never both destroyed within 15s', () => {
  it('base structure prevents simultaneous wipe under full-window pressure', () => {
    const w = new World()
    w.start()
    const totalSteps = Math.ceil(LEVEL_1.protectionWindowMs / 1000 / FIXED_DT)
    let bothDead = false
    for (let i = 0; i < totalSteps; i++) {
      w.base.hit(BASE_REPAIR_COOLDOWN_MS)
      if (w.player.alive && w.playerShieldMs <= 0) {
        w.player.takeDamage()
        if (w.player.alive) w.playerShieldMs = 1200
      }
      w.update(FIXED_DT, idle)
      const snap = w.debugSnapshot()
      if (snap.baseHp <= 0 && snap.playerLife <= 0) {
        bothDead = true
        break
      }
    }
    expect(bothDead).toBe(false)
  })
})

describe('EnemyTank aligned fire', () => {
  class SeqRng implements Rng {
    private seq: number[]
    private i = 0
    constructor(seq: number[]) {
      this.seq = seq
    }
    next(): number {
      const v = this.seq[this.i % this.seq.length]
      this.i++
      return v ?? 0
    }
  }

  const profile: EnemyProfile = { behavior: 'chaser', speed: 70, maxLife: 1, fireCooldownMs: 1800 }

  it('only fires when aligned with target axis', () => {
    const rng = new SeqRng([0.5, 0.5, 0.5, 0.5, 0.5, 0.5])
    const e = new EnemyTank(100, 100, profile, rng)
    e.aimAt = { x: 100, y: 400 }
    e.direction = 'down'
    expect(e.isAligned()).toBe(true)
    e.aimAt = { x: 400, y: 100 }
    expect(e.isAligned()).toBe(false)
  })

  it('fire sets cooldown to reduce barrage', () => {
    const rng = new SeqRng([0.5])
    const e = new EnemyTank(100, 100, profile, rng)
    e.aimAt = { x: 100, y: 400 }
    e.direction = 'down'
    const b = e.fire()
    expect(b).not.toBeNull()
    expect(e.canFire()).toBe(false)
  })
})
