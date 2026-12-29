import type { Game } from '../game/Game'
import type { BattleState } from '../game/state'
import { drawScene, drawBullet } from './scene'
import { drawTank } from './tank'

export interface HudElements {
  score: HTMLElement
  lives: HTMLElement
  enemies: HTMLElement
  overlay: HTMLElement
  overlayTitle: HTMLElement
  overlaySub: HTMLElement
}

export class Renderer {
  private ctx: CanvasRenderingContext2D
  private hud: HudElements

  constructor(private canvas: HTMLCanvasElement, hud: HudElements) {
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context unavailable')
    this.ctx = ctx
    this.hud = hud
  }

  draw(game: Game, now: number): void {
    const ctx = this.ctx
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)

    drawScene(ctx, game.level, now)

    for (const e of game.enemies) {
      if (e.alive) drawTank(ctx, e, { now })
    }
    const invincible = now < game.player.invincibleUntil
    if (game.player.alive) {
      drawTank(ctx, game.player, { now, invincible })
    }
    for (const b of game.bullets) drawBullet(ctx, b)
  }

  syncHud(state: BattleState): void {
    this.hud.score.textContent = String(state.score)
    this.hud.lives.textContent = String(state.lives)
    this.hud.enemies.textContent = String(state.enemiesRemaining)

    if (state.phase === 'playing') {
      this.hud.overlay.hidden = true
    } else {
      this.hud.overlay.hidden = false
      if (state.phase === 'victory') {
        this.hud.overlayTitle.textContent = '胜利'
        this.hud.overlayTitle.classList.add('victory')
        this.hud.overlaySub.textContent = '全部敌方坦克已被击毁'
      } else {
        this.hud.overlayTitle.textContent = '失败'
        this.hud.overlayTitle.classList.remove('victory')
        this.hud.overlaySub.textContent = '所有生命已耗尽'
      }
    }
  }
}
