import { describe, it, expect } from 'vitest'
import { World } from '../src/game/World'
import { FIXED_DT, PROTECTION_WINDOW_MS } from '../src/game/config'
import type { Direction } from '../src/game/types'

/** 可复现的伪随机（线性同余） */
function makeRng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0xffffffff
  }
}

const DIRS: Direction[] = ['up', 'down', 'left', 'right']

/**
 * 主动操作对局模拟：机器人按伪随机切换移动方向并持续开火。
 * 返回对局时长(ms)、是否在保护窗口内出现基地+玩家同时归零。
 */
function simulate(seed: number): { durationMs: number; bothDeadInWindow: boolean } {
  const rnd = makeRng(seed)
  const w = new World()
  w.start()

  let dir: Direction = DIRS[Math.floor(rnd() * DIRS.length)]!
  let dirSwitchSteps = 20
  let steps = 0
  let bothDeadInWindow = false

  while (steps < 60 * 200) {
    if (dirSwitchSteps <= 0) {
      dir = DIRS[Math.floor(rnd() * DIRS.length)]!
      dirSwitchSteps = 12 + Math.floor(rnd() * 30)
    }
    dirSwitchSteps--

    w.update(FIXED_DT, { direction: dir, firing: true })
    steps++

    if (w.openElapsedMs <= PROTECTION_WINDOW_MS) {
      const s = w.debugSnapshot()
      if (s.baseHp <= 0 && s.playerLife <= 0) bothDeadInWindow = true
    }
    if (w.state.isOver()) break
  }

  return { durationMs: steps * FIXED_DT * 1000, bothDeadInWindow }
}

describe('Balance simulation (N=200 fixed seeds)', () => {
  it('no simultaneous wipe within protection window across all seeds', () => {
    let violations = 0
    for (let seed = 1; seed <= 200; seed++) {
      const { bothDeadInWindow } = simulate(seed)
      if (bothDeadInWindow) violations++
    }
    expect(violations).toBe(0)
  })

  it('active play naturally sustains at least 30s in the large majority of rounds (>=85%)', () => {
    const durations: number[] = []
    for (let seed = 1; seed <= 200; seed++) {
      durations.push(simulate(seed).durationMs)
    }
    const sustained = durations.filter((d) => d >= 30000).length
    const ratio = sustained / durations.length
    expect(ratio).toBeGreaterThanOrEqual(0.85)
  })
})
