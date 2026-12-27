import type { World } from '../game/World'

export class Hud {
  private levelEl: HTMLElement
  private enemiesEl: HTMLElement
  private scoreEl: HTMLElement
  private lifeEl: HTMLElement
  private world: World

  constructor(world: World) {
    this.world = world
    this.levelEl = document.getElementById('hud-level')!
    this.enemiesEl = document.getElementById('hud-enemies')!
    this.scoreEl = document.getElementById('hud-score')!
    this.lifeEl = document.getElementById('hud-life')!
    this.refresh()
  }

  refresh(): void {
    const s = this.world.debugSnapshot()
    this.levelEl.textContent = `${s.level}/${s.totalLevels}`
    this.enemiesEl.textContent = String(s.enemyTotalLeft)
    this.scoreEl.textContent = String(s.score)
    this.lifeEl.textContent = String(s.playerLife)
  }
}
