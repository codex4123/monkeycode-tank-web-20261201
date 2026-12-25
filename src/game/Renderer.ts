import type { World } from './World'
import type { Direction } from './types'
import { CANVAS_WIDTH, CANVAS_HEIGHT } from './config'

const COLORS = {
  bg: '#0c0c16',
  floor: '#141424',
  player: '#4adc6a',
  playerDark: '#2a8a3a',
  enemy: '#e85c5c',
  enemyDark: '#9a3030',
  bullet: '#ffe066',
  base: '#ffd24a',
  baseHurt: '#ff8a3a',
  baseDead: '#5a5a5a',
  wall: '#6a6a8a',
  brick: '#b06a3a',
  explosion: '#ff8a3a'
}

export class Renderer {
  private ctx: CanvasRenderingContext2D

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context unavailable')
    this.ctx = ctx
  }

  render(world: World): void {
    const ctx = this.ctx
    ctx.fillStyle = COLORS.bg
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    ctx.fillStyle = COLORS.floor
    ctx.fillRect(8, 8, CANVAS_WIDTH - 16, CANVAS_HEIGHT - 16)

    for (const wall of world.walls) {
      if (wall.w <= 0 || wall.h <= 0) continue
      ctx.fillStyle = wall.destructible ? COLORS.brick : COLORS.wall
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h)
    }

    this.drawBase(world)

    for (const enemy of world.enemies) {
      if (!enemy.alive) continue
      this.drawTank(enemy.x, enemy.y, enemy.w, enemy.h, enemy.direction, COLORS.enemy, COLORS.enemyDark)
    }

    if (world.player.alive) {
      this.drawTank(
        world.player.x,
        world.player.y,
        world.player.w,
        world.player.h,
        world.player.direction,
        COLORS.player,
        COLORS.playerDark
      )
    }

    ctx.fillStyle = COLORS.bullet
    for (const bullet of world.bullets) {
      ctx.fillRect(bullet.x, bullet.y, bullet.w, bullet.h)
    }

    for (const exp of world.explosions) {
      const r = 10 + (300 - exp.ttl) / 12
      ctx.fillStyle = COLORS.explosion
      ctx.globalAlpha = Math.max(0, exp.ttl / 300)
      ctx.beginPath()
      ctx.arc(exp.x, exp.y, Math.max(4, r), 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    }
  }

  private drawBase(world: World): void {
    const b = world.base
    this.ctx.fillStyle = b.alive ? COLORS.base : COLORS.baseDead
    this.ctx.fillRect(b.x, b.y, b.w, b.h)
    if (b.alive) {
      this.ctx.fillStyle = '#101018'
      this.ctx.fillRect(b.x + 6, b.y + 6, b.w - 12, b.h - 12)
      // 掉点后可见破损反馈：结构值越低内核越小且偏红
      const ratio = Math.max(0, b.hp) / b.maxLife
      const inset = 12 + Math.round((1 - ratio) * 8)
      this.ctx.fillStyle = ratio <= 0.5 ? COLORS.baseHurt : COLORS.base
      this.ctx.fillRect(b.x + inset, b.y + inset, b.w - inset * 2, b.h - inset * 2)
    }
  }

  private drawTank(
    x: number,
    y: number,
    w: number,
    h: number,
    dir: Direction,
    body: string,
    dark: string
  ): void {
    const ctx = this.ctx
    ctx.fillStyle = dark
    ctx.fillRect(x, y, w, h)
    ctx.fillStyle = body
    ctx.fillRect(x + 3, y + 3, w - 6, h - 6)

    ctx.fillStyle = dark
    const barrelW = 6
    const barrelLen = 12
    const cx = x + w / 2
    const cy = y + h / 2
    if (dir === 'up') ctx.fillRect(cx - barrelW / 2, y - barrelLen + 3, barrelW, barrelLen)
    else if (dir === 'down') ctx.fillRect(cx - barrelW / 2, y + h - 3, barrelW, barrelLen)
    else if (dir === 'left') ctx.fillRect(x - barrelLen + 3, cy - barrelW / 2, barrelLen, barrelW)
    else ctx.fillRect(x + w - 3, cy - barrelW / 2, barrelLen, barrelW)
  }
}
