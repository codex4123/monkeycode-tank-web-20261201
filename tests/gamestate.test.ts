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

  it('reset returns to Ready and level 1', () => {
    const gs = new GameState(3)
    gs.start()
    gs.levelCleared()
    gs.reset()
    expect(gs.value).toBe('Ready')
    expect(gs.currentLevel).toBe(1)
  })

  it('pause/resume preserves state', () => {
    const gs = new GameState()
    gs.start()
    expect(gs.pause()).toBe(true)
    expect(gs.isPaused()).toBe(true)
    expect(gs.pause()).toBe(false)
    expect(gs.resume()).toBe(true)
    expect(gs.isPlaying()).toBe(true)
  })

  it('levelCleared on non-last level goes to LevelClear, last level wins', () => {
    const gs = new GameState(3)
    gs.start()
    gs.levelCleared()
    expect(gs.value).toBe('LevelClear')
    expect(gs.advanceLevel()).toBe(true)
    expect(gs.currentLevel).toBe(2)
    expect(gs.value).toBe('Playing')
    gs.levelCleared()
    gs.advanceLevel()
    expect(gs.currentLevel).toBe(3)
    gs.levelCleared()
    expect(gs.value).toBe('Win')
  })

  it('advanceLevel only works from LevelClear', () => {
    const gs = new GameState(3)
    gs.start()
    expect(gs.advanceLevel()).toBe(false)
  })
})
