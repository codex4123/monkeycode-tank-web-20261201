import { describe, it, expect } from 'vitest'
import { rectsIntersect, pointInRect, clampToBounds } from '../src/game/Collision'

describe('Collision', () => {
  it('detects overlapping rects', () => {
    expect(rectsIntersect({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 })).toBe(true)
  })

  it('detects non-overlapping rects', () => {
    expect(rectsIntersect({ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 20, w: 10, h: 10 })).toBe(false)
  })

  it('treats edges touching as non-overlapping', () => {
    expect(rectsIntersect({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 0, w: 10, h: 10 })).toBe(false)
  })

  it('pointInRect works', () => {
    expect(pointInRect(5, 5, { x: 0, y: 0, w: 10, h: 10 })).toBe(true)
    expect(pointInRect(15, 5, { x: 0, y: 0, w: 10, h: 10 })).toBe(false)
  })

  it('clampToBounds keeps rect inside', () => {
    const clamped = clampToBounds({ x: -5, y: 490, w: 20, h: 20 }, 640, 480)
    expect(clamped.x).toBe(0)
    expect(clamped.y).toBe(460)
  })
})
