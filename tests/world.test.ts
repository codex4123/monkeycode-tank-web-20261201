import { describe, it, expect } from 'vitest'
import { World } from '../src/game/World'
import { ENEMY_COUNT } from '../src/game/config'

const idle = { direction: null, firing: false }

describe('World', () => {
  it('initializes in Ready state with enemies', () => {
    const w = new World()
    expect(w.state.value).toBe('Ready')
    expect(w.remainingEnemies).toBe(ENEMY_COUNT)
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

  it('wins when all enemies destroyed', () => {
    const w = new World()
    w.start()
    for (const e of w.enemies) e.alive = false
    w.update(1 / 60, idle)
    expect(w.state.value).toBe('Win')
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
    expect(w.remainingEnemies).toBe(ENEMY_COUNT)
  })
})
