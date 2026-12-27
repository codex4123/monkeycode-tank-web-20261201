import { describe, it, expect } from 'vitest'
import { Harness } from '../src/test-utils/Harness'

describe('Balance 平衡标定', () => {
  it('静止 20s 内至少造成一次有效伤害（敌方推进）', () => {
    const h = new Harness({ seed: 7 })
    let damaged = false
    for (let i = 0; i < 1200; i++) {
      h.step(1, {})
      const s = h.snapshot()
      if (s.damageTakenByPlayer > 0 || s.damageTakenByBase > 0) {
        damaged = true
        break
      }
    }
    expect(damaged).toBe(true)
  })

  it('多个种子下静止均能产生一次伤害', () => {
    const seeds = [1, 2, 3, 11, 99]
    for (const seed of seeds) {
      const h = new Harness({ seed })
      let damaged = false
      for (let i = 0; i < 1500; i++) {
        h.step(1, {})
        const s = h.snapshot()
        if (s.damageTakenByPlayer > 0 || s.damageTakenByBase > 0) {
          damaged = true
          break
        }
      }
      expect(damaged, `seed ${seed}`).toBe(true)
    }
  })
})
