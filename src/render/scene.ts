import { WORLD } from '../game/config'
import { roundRect } from './roundRect'
import type { LevelData, Rect } from '../game/level'
import type { Bullet } from '../entities/Tank'

export function drawScene(ctx: CanvasRenderingContext2D, level: LevelData, now: number): void {
  drawGround(ctx, now)
  drawBorder(ctx)
  for (const wall of level.walls) drawWall(ctx, wall)
}

function drawGround(ctx: CanvasRenderingContext2D, _now: number): void {
  const base = ctx.createLinearGradient(0, 0, WORLD.width, WORLD.height)
  base.addColorStop(0, '#1a2530')
  base.addColorStop(0.5, '#141d26')
  base.addColorStop(1, '#0f161d')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, WORLD.width, WORLD.height)

  ctx.save()
  ctx.strokeStyle = 'rgba(90, 130, 160, 0.10)'
  ctx.lineWidth = 1
  const tile = WORLD.tile
  for (let x = 0; x <= WORLD.width; x += tile) {
    ctx.beginPath()
    ctx.moveTo(x + 0.5, 0)
    ctx.lineTo(x + 0.5, WORLD.height)
    ctx.stroke()
  }
  for (let y = 0; y <= WORLD.height; y += tile) {
    ctx.beginPath()
    ctx.moveTo(0, y + 0.5)
    ctx.lineTo(WORLD.width, y + 0.5)
    ctx.stroke()
  }

  ctx.fillStyle = 'rgba(80, 120, 150, 0.06)'
  for (let x = 0; x < WORLD.width; x += tile * 2) {
    for (let y = 0; y < WORLD.height; y += tile * 2) {
      if (((x / tile) + (y / tile)) % 2 === 0) {
        ctx.fillRect(x, y, tile, tile)
      }
    }
  }
  ctx.restore()

  const vignette = ctx.createRadialGradient(
    WORLD.width / 2,
    WORLD.height / 2,
    WORLD.height * 0.3,
    WORLD.width / 2,
    WORLD.height / 2,
    WORLD.width * 0.75,
  )
  vignette.addColorStop(0, 'rgba(0,0,0,0)')
  vignette.addColorStop(1, 'rgba(0,0,0,0.45)')
  ctx.fillStyle = vignette
  ctx.fillRect(0, 0, WORLD.width, WORLD.height)
}

function drawBorder(ctx: CanvasRenderingContext2D): void {
  ctx.save()
  ctx.strokeStyle = 'rgba(120, 170, 200, 0.35)'
  ctx.lineWidth = 4
  ctx.strokeRect(2, 2, WORLD.width - 4, WORLD.height - 4)
  ctx.strokeStyle = 'rgba(60, 100, 130, 0.5)'
  ctx.lineWidth = 1
  ctx.strokeRect(8, 8, WORLD.width - 16, WORLD.height - 16)
  ctx.restore()
}

function drawWall(ctx: CanvasRenderingContext2D, wall: Rect): void {
  ctx.save()
  ctx.shadowColor = 'rgba(0,0,0,0.55)'
  ctx.shadowBlur = 12
  ctx.shadowOffsetY = 4
  const grad = ctx.createLinearGradient(wall.x, wall.y, wall.x, wall.y + wall.h)
  grad.addColorStop(0, '#7a8a96')
  grad.addColorStop(0.45, '#5c6b77')
  grad.addColorStop(1, '#3c4852')
  ctx.fillStyle = grad
  roundRect(ctx, wall.x, wall.y, wall.w, wall.h, 6)
  ctx.fill()
  ctx.restore()

  ctx.save()
  ctx.strokeStyle = '#2a333b'
  ctx.lineWidth = 2
  roundRect(ctx, wall.x, wall.y, wall.w, wall.h, 6)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(255,255,255,0.12)'
  ctx.lineWidth = 1
  const brick = 20
  ctx.beginPath()
  for (let bx = wall.x + brick; bx < wall.x + wall.w; bx += brick) {
    ctx.moveTo(bx, wall.y + 2)
    ctx.lineTo(bx, wall.y + wall.h - 2)
  }
  for (let by = wall.y + brick; by < wall.y + wall.h; by += brick) {
    ctx.moveTo(wall.x + 2, by)
    ctx.lineTo(wall.x + wall.w - 2, by)
  }
  ctx.stroke()

  const shine = ctx.createLinearGradient(wall.x, wall.y, wall.x, wall.y + wall.h * 0.4)
  shine.addColorStop(0, 'rgba(255,255,255,0.22)')
  shine.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = shine
  roundRect(ctx, wall.x + 2, wall.y + 2, wall.w - 4, wall.h * 0.4, 5)
  ctx.fill()
  ctx.restore()
}

export function drawBullet(ctx: CanvasRenderingContext2D, bullet: Bullet): void {
  ctx.save()
  const color = bullet.faction === 'player' ? '#bffbe0' : '#ffcaa0'
  const glow = bullet.faction === 'player' ? 'rgba(63,214,139,0.8)' : 'rgba(216,92,72,0.8)'
  ctx.shadowColor = glow
  ctx.shadowBlur = 12
  const grad = ctx.createRadialGradient(bullet.x, bullet.y, 0, bullet.x, bullet.y, bullet.radius * 2)
  grad.addColorStop(0, '#ffffff')
  grad.addColorStop(0.5, color)
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(bullet.x, bullet.y, bullet.radius * 2, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
}

