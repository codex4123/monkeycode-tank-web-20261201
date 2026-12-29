/**
 * @vitest-environment jsdom
 */
import { describe, it, expect, vi } from 'vitest'
import { Tank } from '../src/entities/Tank'
import { drawTank } from '../src/render/tank'
import { drawScene } from '../src/render/scene'
import { LEVEL_1 } from '../src/game/level'
import * as roundRectModule from '../src/render/roundRect'

let roundRectCalls = 0
vi.spyOn(roundRectModule, 'roundRect').mockImplementation(() => {
  roundRectCalls++
})

function trackingCtx() {
  const counts = { linearGradient: 0, radialGradient: 0, roundRect: 0, fillRect: 0, arc: 0, shadowBlur: 0 }
  const gradient = { addColorStop: () => {} }
  const ctx = {
    canvas: { width: 960, height: 640 },
    save: () => {},
    restore: () => {},
    translate: () => {},
    rotate: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arcTo: () => {},
    arc: () => {
      counts.arc++
    },
    ellipse: () => {},
    fill: () => {},
    stroke: () => {},
    fillRect: () => {
      counts.fillRect++
    },
    strokeRect: () => {},
    clearRect: () => {},
    createLinearGradient: () => {
      counts.linearGradient++
      return gradient
    },
    createRadialGradient: () => {
      counts.radialGradient++
      return gradient
    },
    set fillStyle(_v: string) {},
    set strokeStyle(_v: string) {},
    set lineWidth(_v: number) {},
    set shadowColor(_v: string) {},
    set shadowBlur(_v: number) {
      counts.shadowBlur++
    },
    set shadowOffsetY(_v: number) {},
    set globalAlpha(_v: number) {},
  }
  return { ctx: ctx as unknown as CanvasRenderingContext2D, counts: new Proxy(counts, { get(t, p) { if (p === 'roundRect') return roundRectCalls; return (t as any)[p] } }) }
}

describe('渲染质感核验（AC1/AC2/AC3）', () => {
  it('坦克绘制使用渐变、阴影与圆角等质感调用', () => {
    const { ctx, counts } = trackingCtx()
    const tank = new Tank(100, 100, 'player', 'right')
    drawTank(ctx, tank, { now: 0 })
    const visualCalls =
      counts.linearGradient + counts.radialGradient + counts.roundRect + counts.shadowBlur
    expect(counts.linearGradient).toBeGreaterThan(0)
    expect(counts.radialGradient).toBeGreaterThan(0)
    expect(counts.roundRect).toBeGreaterThan(0)
    expect(visualCalls).toBeGreaterThanOrEqual(5)
  })

  it('炮塔朝向随方向变化', () => {
    const tank = new Tank(0, 0, 'enemy', 'up')
    const up = tank.turretAngle
    tank.setDirection('right')
    expect(tank.turretAngle).not.toBe(up)
  })

  it('场景绘制包含网格、墙体与渐变，质感调用远超纯色方块基准', () => {
    const { ctx, counts } = trackingCtx()
    drawScene(ctx, LEVEL_1, 0)
    const visualCalls =
      counts.linearGradient + counts.radialGradient + counts.roundRect + counts.shadowBlur
    expect(counts.linearGradient).toBeGreaterThanOrEqual(LEVEL_1.walls.length)
    expect(counts.roundRect).toBeGreaterThanOrEqual(LEVEL_1.walls.length)
    expect(visualCalls).toBeGreaterThan(5 * LEVEL_1.walls.length)
    expect(counts.fillRect).toBeGreaterThan(0)
  })
})
