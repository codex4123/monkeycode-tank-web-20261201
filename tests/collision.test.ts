import { describe, it, expect } from 'vitest'
import { segmentIntersectsRect, rectsIntersect } from '../src/game/Collision'
import type { Rect } from '../src/game/types'

const target: Rect = { x: 100, y: 100, w: 28, h: 28 }

describe('Collision', () => {
  it('rectsIntersect 基本相交与不相交', () => {
    expect(rectsIntersect({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 })).toBe(true)
    expect(rectsIntersect({ x: 0, y: 0, w: 10, h: 10 }, { x: 20, y: 20, w: 10, h: 10 })).toBe(false)
  })

  it('segmentIntersectsRect 端点落在矩形内命中', () => {
    expect(segmentIntersectsRect(110, 110, 120, 120, target)).toBe(true)
  })

  it('segmentIntersectsRect 跨帧一帧穿过目标仍命中', () => {
    expect(segmentIntersectsRect(60, 114, 200, 114, target)).toBe(true)
  })

  it('segmentIntersectsRect 擦边（横向穿过上边）命中', () => {
    expect(segmentIntersectsRect(90, 110, 160, 110, target)).toBe(true)
  })

  it('segmentIntersectsRect 完全偏离不命中', () => {
    expect(segmentIntersectsRect(0, 0, 50, 50, target)).toBe(false)
  })

  it('segmentIntersectsRect 高速竖直穿过命中', () => {
    expect(segmentIntersectsRect(114, 40, 114, 200, target)).toBe(true)
  })
})
