import type { Tank } from '../entities/Tank'
import { roundRect } from './roundRect'

const PALETTE = {
  player: {
    bodyLight: '#8ef0b8',
    bodyMid: '#3fd68b',
    bodyDark: '#1f8f56',
    track: '#173d2b',
    trackLight: '#2c6b4b',
    turret: '#a9f7cd',
    barrel: '#e8fff4',
    outline: '#0d3322',
  },
  enemy: {
    bodyLight: '#f0a08e',
    bodyMid: '#d85c48',
    bodyDark: '#8f3325',
    track: '#3d1f17',
    trackLight: '#6b332a',
    turret: '#ffb9a6',
    barrel: '#ffe0d6',
    outline: '#331410',
  },
}

export interface TankDrawOptions {
  now: number
  invincible?: boolean
}

export function drawTank(ctx: CanvasRenderingContext2D, tank: Tank, opts: TankDrawOptions): void {
  const { x, y, size, faction } = tank
  const palette = PALETTE[faction]
  const cx = x + size / 2
  const cy = y + size / 2

  ctx.save()
  ctx.translate(cx, cy)

  const blink =
    opts.invincible && Math.floor(opts.now / 120) % 2 === 0
  if (blink) ctx.globalAlpha = 0.55

  drawShadow(ctx, size)
  drawTracks(ctx, size, tank.trackPhase, palette)
  drawBody(ctx, size, palette)
  drawTurret(ctx, size, tank.turretAngle, palette)
  drawBarrel(ctx, size, tank.turretAngle, palette)

  ctx.restore()
}

function drawShadow(ctx: CanvasRenderingContext2D, size: number): void {
  const r = size * 0.46
  const grad = ctx.createRadialGradient(3, 5, r * 0.2, 3, 5, r)
  grad.addColorStop(0, 'rgba(0,0,0,0.5)')
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.ellipse(3, 6, r, r * 0.78, 0, 0, Math.PI * 2)
  ctx.fill()
}

function drawTracks(
  ctx: CanvasRenderingContext2D,
  size: number,
  phase: number,
  palette: (typeof PALETTE)['player'],
): void {
  const trackW = size * 0.2
  const trackH = size * 0.94
  const topY = -trackH / 2
  const offsetX = size * 0.32
  for (const side of [-1, 1]) {
    const tx = side * offsetX - trackW / 2
    const grad = ctx.createLinearGradient(tx, 0, tx + trackW, 0)
    grad.addColorStop(0, palette.track)
    grad.addColorStop(0.5, palette.trackLight)
    grad.addColorStop(1, palette.track)
    ctx.fillStyle = grad
    roundRect(ctx, tx, topY, trackW, trackH, 4)
    ctx.fill()

    ctx.fillStyle = 'rgba(0,0,0,0.4)'
    const step = trackH / 6
    const shift = (phase % step) - step
    for (let ly = topY + shift; ly < topY + trackH; ly += step) {
      const clamped = Math.max(topY + 1, Math.min(topY + trackH - 3, ly))
      ctx.fillRect(tx + 1.5, clamped, trackW - 3, 2)
    }
  }
}

function drawBody(
  ctx: CanvasRenderingContext2D,
  size: number,
  palette: (typeof PALETTE)['player'],
): void {
  const bw = size * 0.58
  const bh = size * 0.72
  const grad = ctx.createLinearGradient(-bw / 2, -bh / 2, bw / 2, bh / 2)
  grad.addColorStop(0, palette.bodyLight)
  grad.addColorStop(0.5, palette.bodyMid)
  grad.addColorStop(1, palette.bodyDark)
  ctx.fillStyle = grad
  ctx.strokeStyle = palette.outline
  ctx.lineWidth = 1.5
  roundRect(ctx, -bw / 2, -bh / 2, bw, bh, 6)
  ctx.fill()
  ctx.stroke()

  const plateGrad = ctx.createLinearGradient(0, -bh / 2, 0, bh / 2)
  plateGrad.addColorStop(0, 'rgba(255,255,255,0.28)')
  plateGrad.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = plateGrad
  roundRect(ctx, -bw / 2 + 3, -bh / 2 + 3, bw - 6, bh * 0.42, 4)
  ctx.fill()

  ctx.strokeStyle = 'rgba(0,0,0,0.25)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(-bw / 2 + 3, bh * 0.12)
  ctx.lineTo(bw / 2 - 3, bh * 0.12)
  ctx.stroke()
}

function drawTurret(
  ctx: CanvasRenderingContext2D,
  size: number,
  _angle: number,
  palette: (typeof PALETTE)['player'],
): void {
  const r = size * 0.26
  const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.2, 0, 0, r)
  grad.addColorStop(0, palette.turret)
  grad.addColorStop(1, palette.bodyDark)
  ctx.fillStyle = grad
  ctx.strokeStyle = palette.outline
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = 'rgba(255,255,255,0.35)'
  ctx.beginPath()
  ctx.arc(-r * 0.3, -r * 0.3, r * 0.28, 0, Math.PI * 2)
  ctx.fill()
}

function drawBarrel(
  ctx: CanvasRenderingContext2D,
  size: number,
  angle: number,
  palette: (typeof PALETTE)['player'],
): void {
  ctx.save()
  ctx.rotate(angle)
  const barrelLen = size * 0.62
  const barrelW = size * 0.14
  const grad = ctx.createLinearGradient(0, -barrelW / 2, 0, barrelW / 2)
  grad.addColorStop(0, palette.barrel)
  grad.addColorStop(0.5, palette.bodyMid)
  grad.addColorStop(1, palette.bodyDark)
  ctx.fillStyle = grad
  ctx.strokeStyle = palette.outline
  ctx.lineWidth = 1
  const start = size * 0.14
  roundRect(ctx, start, -barrelW / 2, barrelLen, barrelW, 3)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = palette.outline
  ctx.fillRect(start + barrelLen - 4, -barrelW / 2 - 1, 4, barrelW + 2)
  ctx.restore()
}

