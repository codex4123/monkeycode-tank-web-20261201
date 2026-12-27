import { World } from '../game/World'
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../game/config'
import type { Direction } from '../game/types'

export class Renderer {
  private ctx: CanvasRenderingContext2D
  private world: World

  constructor(canvas: HTMLCanvasElement, world: World) {
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('canvas 2d context unavailable')
    this.ctx = ctx
    this.world = world
  }

  render(): void {
    const ctx = this.ctx
    const world = this.world
    ctx.fillStyle = '#0b0f14'
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    ctx.strokeStyle = '#1f2937'
    ctx.lineWidth = 1
    for (let x = 0; x <= CANVAS_WIDTH; x += 40) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, CANVAS_HEIGHT)
      ctx.stroke()
    }
    for (let y = 0; y <= CANVAS_HEIGHT; y += 40) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(CANVAS_WIDTH, y)
      ctx.stroke()
    }

    for (const wall of world.walls) {
      ctx.fillStyle = wall.destructible ? '#6b4f2a' : '#3b4252'
      ctx.fillRect(wall.x, wall.y, wall.w, wall.h)
    }

    const base = world.base
    ctx.fillStyle = base.alive ? '#c9a227' : '#5a4a1f'
    ctx.fillRect(base.x, base.y, base.w, base.h)
    ctx.fillStyle = '#0b0f14'
    ctx.fillRect(base.x + base.w / 2 - 6, base.y + base.h / 2 - 6, 12, 12)

    const player = world.player
    if (player.alive) {
      ctx.fillStyle = player.life > 0 && world.playerShieldMs > 0 ? '#7ee787' : '#3fb950'
      ctx.fillRect(player.x, player.y, player.w, player.h)
      this.drawBarrel(player.x, player.y, player.w, player.h, player.dir, '#2ea043')
    }

    for (const enemy of world.enemies) {
      if (!enemy.alive) continue
      ctx.fillStyle = enemy.role === 'chaser' ? '#f85149' : '#db6d28'
      ctx.fillRect(enemy.x, enemy.y, enemy.w, enemy.h)
      this.drawBarrel(enemy.x, enemy.y, enemy.w, enemy.h, enemy.dir, '#ff7b72')
    }

    for (const bullet of world.bullets) {
      ctx.fillStyle = bullet.faction === 'player' ? '#d2ff72' : '#ffd166'
      ctx.fillRect(bullet.x, bullet.y, bullet.w, bullet.h)
    }
  }

  private drawBarrel(x: number, y: number, w: number, h: number, dir: Direction, color: string): void {
    const ctx = this.ctx
    const cx = x + w / 2
    const cy = y + h / 2
    ctx.fillStyle = color
    const len = w / 2 + 6
    const thickness = 6
    if (dir === 'up') ctx.fillRect(cx - thickness / 2, cy - len, thickness, len)
    else if (dir === 'down') ctx.fillRect(cx - thickness / 2, cy, thickness, len)
    else if (dir === 'left') ctx.fillRect(cx - len, cy - thickness / 2, len, thickness)
    else ctx.fillRect(cx, cy - thickness / 2, len, thickness)
  }
}
