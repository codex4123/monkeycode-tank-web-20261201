import type { World } from './World'
import type { Direction } from './types'
import { CANVAS_WIDTH, CANVAS_HEIGHT, TILE } from './config'

export const COLORS = {
  bg: '#0c0c16',
  floor: '#141424',
  gridLine: '#1a1a2c',
  player: '#4adc6a',
  playerDark: '#2a8a3a',
  enemy: '#e85c5c',
  enemyDark: '#9a3030',
  enemyMark: '#ff3a3a',
  bullet: '#ffe066',
  base: '#ffd24a',
  baseHurt: '#ff8a3a',
  baseDead: '#5a5a5a',
  wall: '#6a6a8a',
  wallHi: '#9a9aba',
  brick: '#b06a3a',
  brickHi: '#d08a5a',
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
    const shake = world.effects.shakeOffset
    ctx.save()
    ctx.translate(shake.x, shake.y)

    ctx.fillStyle = COLORS.bg
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    ctx.fillStyle = COLORS.floor
    ctx.fillRect(8, 8, CANVAS_WIDTH - 16, CANVAS_HEIGHT - 16)

    // 地面网格
    ctx.strokeStyle = COLORS.gridLine
    ctx.lineWidth = 1
    for (let x = 0; x <= CANVAS_WIDTH; x += TILE) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, CANVAS_HEIGHT)
      ctx.stroke()
    }
    for (let y = 0; y <= CANVAS_HEIGHT; y += TILE) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(CANVAS_WIDTH, y)
      ctx.stroke()
    }

    // 不可破坏墙 → 可破坏墙
    for (const wall of world.walls) {
      if (wall.w <= 0 || wall.h <= 0) continue
      if (wall.destructible) this.drawBrick(wall.x, wall.y, wall.w, wall.h)
    }
    for (const wall of world.walls) {
      if (wall.w <= 0 || wall.h <= 0) continue
      if (!wall.destructible) this.drawSteel(wall.x, wall.y, wall.w, wall.h)
    }

    this.drawBase(world)

    for (const enemy of world.enemies) {
      if (!enemy.alive) continue
      this.drawEnemy(enemy.x, enemy.y, enemy.w, enemy.h, enemy.direction)
    }

    if (world.player.alive) {
      this.drawPlayer(world.player.x, world.player.y, world.player.w, world.player.h, world.player.direction, world.playerShieldMs > 0)
    }

    // 炮弹 + 拖尾
    for (const bullet of world.bullets) {
      ctx.fillStyle = COLORS.bullet
      ctx.beginPath()
      ctx.arc(bullet.x + bullet.w / 2, bullet.y + bullet.h / 2, bullet.w / 2, 0, Math.PI * 2)
      ctx.fill()
      const tail = 8
      ctx.globalAlpha = 0.5
      if (bullet.direction === 'up') ctx.fillRect(bullet.x + bullet.w / 2 - 1, bullet.y, 2, tail)
      else if (bullet.direction === 'down') ctx.fillRect(bullet.x + bullet.w / 2 - 1, bullet.y, 2, tail)
      else if (bullet.direction === 'left') ctx.fillRect(bullet.x, bullet.y + bullet.h / 2 - 1, tail, 2)
      else ctx.fillRect(bullet.x, bullet.y + bullet.h / 2 - 1, tail, 2)
      ctx.globalAlpha = 1
    }

    // 爆炸环
    for (const exp of world.explosions) {
      const r = 10 + (300 - exp.ttl) / 12
      ctx.fillStyle = COLORS.explosion
      ctx.globalAlpha = Math.max(0, exp.ttl / 300)
      ctx.beginPath()
      ctx.arc(exp.x, exp.y, Math.max(4, r), 0, Math.PI * 2)
      ctx.fill()
      ctx.globalAlpha = 1
    }

    // 粒子层
    for (const p of world.effects.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife)
      ctx.fillStyle = p.color
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size)
    }
    ctx.globalAlpha = 1

    // 炮口闪光等瞬时特效
    for (const eff of world.effects.effects) {
      const t = 1 - eff.ttl / eff.maxTtl
      if (eff.kind === 'flash') {
        ctx.globalAlpha = Math.max(0, 1 - t) * 0.8
        ctx.fillStyle = '#fff3b0'
        ctx.beginPath()
        ctx.arc(eff.x, eff.y, 6 + t * 8, 0, Math.PI * 2)
        ctx.fill()
      } else if (eff.kind === 'explosion') {
        ctx.globalAlpha = Math.max(0, 1 - t)
        ctx.fillStyle = '#ffd24a'
        ctx.beginPath()
        ctx.arc(eff.x, eff.y, 8 + t * 22, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    ctx.globalAlpha = 1

    ctx.restore()
  }

  /** 玩家坦克：方形车体 + 炮塔圆 + 炮管 + 履带条纹，青绿 */
  private drawPlayer(x: number, y: number, w: number, h: number, dir: Direction, shielded: boolean): void {
    const ctx = this.ctx
    ctx.fillStyle = COLORS.playerDark
    ctx.fillRect(x, y, w, h)
    ctx.fillStyle = COLORS.player
    ctx.fillRect(x + 3, y + 3, w - 6, h - 6)
    // 履带条纹
    ctx.fillStyle = COLORS.playerDark
    ctx.fillRect(x + 3, y + 2, w - 6, 2)
    ctx.fillRect(x + 3, y + h - 4, w - 6, 2)
    // 炮塔圆
    ctx.beginPath()
    ctx.fillStyle = COLORS.playerDark
    ctx.arc(x + w / 2, y + h / 2, w / 4, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.fillStyle = '#a8ffc0'
    ctx.arc(x + w / 2 - 2, y + h / 2 - 2, 2, 0, Math.PI * 2)
    ctx.fill()
    this.drawBarrel(x, y, w, h, dir, COLORS.playerDark)

    if (shielded) {
      ctx.strokeStyle = 'rgba(120, 220, 255, 0.8)'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(x + w / 2, y + h / 2, w / 2 + 4, 0, Math.PI * 2)
      ctx.stroke()
    }
  }

  /** 敌人坦克：棱角车体 + 炮管 + 头顶红色三角敌我标记，深红 */
  private drawEnemy(x: number, y: number, w: number, h: number, dir: Direction): void {
    const ctx = this.ctx
    ctx.fillStyle = COLORS.enemyDark
    ctx.fillRect(x, y, w, h)
    ctx.fillStyle = COLORS.enemy
    // 棱角车体：四角斜切感（内缩不同）
    ctx.beginPath()
    ctx.moveTo(x + 4, y + 2)
    ctx.lineTo(x + w - 4, y + 2)
    ctx.lineTo(x + w - 2, y + 4)
    ctx.lineTo(x + w - 2, y + h - 4)
    ctx.lineTo(x + w - 4, y + h - 2)
    ctx.lineTo(x + 4, y + h - 2)
    ctx.lineTo(x + 2, y + h - 4)
    ctx.lineTo(x + 2, y + 4)
    ctx.closePath()
    ctx.fill()
    this.drawBarrel(x, y, w, h, dir, COLORS.enemyDark)
    // 敌我标记：头顶红色三角
    ctx.fillStyle = COLORS.enemyMark
    ctx.beginPath()
    ctx.moveTo(x + w / 2, y - 1)
    ctx.lineTo(x + w / 2 - 4, y + 5)
    ctx.lineTo(x + w / 2 + 4, y + 5)
    ctx.closePath()
    ctx.fill()
  }

  private drawBarrel(x: number, y: number, w: number, h: number, dir: Direction, color: string): void {
    const ctx = this.ctx
    ctx.fillStyle = color
    const bw = 6
    const bl = 12
    const cx = x + w / 2
    const cy = y + h / 2
    if (dir === 'up') ctx.fillRect(cx - bw / 2, y - bl + 3, bw, bl)
    else if (dir === 'down') ctx.fillRect(cx - bw / 2, y + h - 3, bw, bl)
    else if (dir === 'left') ctx.fillRect(x - bl + 3, cy - bw / 2, bl, bw)
    else ctx.fillRect(x + w - 3, cy - bw / 2, bl, bw)
  }

  /** 可破坏障碍：交错砖缝纹理，砖橙 */
  private drawBrick(x: number, y: number, w: number, h: number): void {
    const ctx = this.ctx
    ctx.fillStyle = COLORS.brick
    ctx.fillRect(x, y, w, h)
    ctx.strokeStyle = COLORS.brickHi
    ctx.lineWidth = 1
    const bh = 8
    for (let row = 0; row * bh < h; row++) {
      const yy = y + row * bh
      ctx.beginPath()
      ctx.moveTo(x, yy)
      ctx.lineTo(x + w, yy)
      ctx.stroke()
      const offset = row % 2 === 0 ? 0 : 8
      for (let bx = offset; bx < w; bx += 16) {
        ctx.beginPath()
        ctx.moveTo(x + bx, yy)
        ctx.lineTo(x + bx, yy + bh)
        ctx.stroke()
      }
    }
  }

  /** 不可破坏障碍：金属块 + 对角高光线，冷灰蓝 */
  private drawSteel(x: number, y: number, w: number, h: number): void {
    const ctx = this.ctx
    ctx.fillStyle = COLORS.wall
    ctx.fillRect(x, y, w, h)
    ctx.strokeStyle = COLORS.wallHi
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(x + 2, y + 2)
    ctx.lineTo(x + w - 2, y + h - 2)
    ctx.moveTo(x + w - 2, y + 2)
    ctx.lineTo(x + 2, y + h - 2)
    ctx.stroke()
  }

  /** 基地：星形盾牌图样 + 生命条，受损裂缝随 hp 降低加深 */
  private drawBase(world: World): void {
    const b = world.base
    const ctx = this.ctx
    ctx.fillStyle = b.alive ? COLORS.base : COLORS.baseDead
    ctx.fillRect(b.x, b.y, b.w, b.h)
    if (b.alive) {
      ctx.fillStyle = '#101018'
      ctx.fillRect(b.x + 5, b.y + 5, b.w - 10, b.h - 10)
      const ratio = Math.max(0, b.hp) / b.maxLife
      const inset = 9 + Math.round((1 - ratio) * 6)
      ctx.fillStyle = ratio <= 0.5 ? COLORS.baseHurt : COLORS.base
      // 星形图样
      this.drawStar(b.x + b.w / 2, b.y + b.h / 2, (b.w - inset * 2) / 2, ratio <= 0.5)
      // 受损裂缝
      if (ratio < 1) {
        ctx.strokeStyle = '#3a2000'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(b.x + 8, b.y + 10)
        ctx.lineTo(b.x + b.w - 8, b.y + b.h - 10)
        ctx.stroke()
      }
      // 生命条
      ctx.fillStyle = '#00000055'
      ctx.fillRect(b.x, b.y - 6, b.w, 3)
      ctx.fillStyle = ratio <= 0.5 ? COLORS.baseHurt : '#4adc6a'
      ctx.fillRect(b.x, b.y - 6, b.w * ratio, 3)
    }
  }

  private drawStar(cx: number, cy: number, radius: number, hurt: boolean): void {
    const ctx = this.ctx
    ctx.fillStyle = hurt ? COLORS.baseHurt : '#8a6a10'
    ctx.beginPath()
    const spikes = 5
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? radius : radius / 2
      const a = (Math.PI / spikes) * i - Math.PI / 2
      const px = cx + Math.cos(a) * r
      const py = cy + Math.sin(a) * r
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fill()
  }
}
