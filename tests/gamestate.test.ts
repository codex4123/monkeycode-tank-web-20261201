import { describe, it, expect } from 'vitest'
import { GameState } from '../src/game/GameState'

describe('GameState', () => {
  it('starts in Ready', () => {
    const gs = new GameState()
    expect(gs.value).toBe('Ready')
  })

  it('transitions Ready -> Playing', () => {
    const gs = new GameState()
    expect(gs.start()).toBe(true)
    expect(gs.value).toBe('Playing')
  })

  it('ignores start when not Ready', () => {
    const gs = new GameState()
    gs.start()
    expect(gs.start()).toBe(false)
  })

  it('can win while playing', () => {
    const gs = new GameState()
    gs.start()
    gs.win()
    expect(gs.value).toBe('Win')
    expect(gs.isOver()).toBe(true)
  })

  it('can lose while playing', () => {
    const gs = new GameState()
    gs.start()
    gs.lose()
    expect(gs.value).toBe('Lose')
  })

  it('cannot win from Ready', () => {
    const gs = new GameState()
    gs.win()
    expect(gs.value).toBe('Ready')
  })

  it('reset returns to Ready', () => {
    const gs = new GameState()
    gs.start()
    gs.win()
    gs.reset()
    expect(gs.value).toBe('Ready')
  })
})
