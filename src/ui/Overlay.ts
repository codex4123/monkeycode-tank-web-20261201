import type { GameStateValue } from '../game/types'

export class Overlay {
  private root: HTMLElement
  private title: HTMLElement
  private message: HTMLElement
  private button: HTMLButtonElement
  private secondary: HTMLButtonElement
  onButton: (() => void) | null = null
  onSecondary: (() => void) | null = null

  constructor() {
    this.root = document.getElementById('overlay') as HTMLElement
    this.title = document.getElementById('overlay-title') as HTMLElement
    this.message = document.getElementById('overlay-message') as HTMLElement
    this.button = document.getElementById('overlay-button') as HTMLButtonElement
    this.secondary = document.getElementById('overlay-secondary') as HTMLButtonElement
    this.button.addEventListener('click', () => {
      if (this.onButton) this.onButton()
    })
    this.secondary.addEventListener('click', () => {
      if (this.onSecondary) this.onSecondary()
    })
  }

  show(state: GameStateValue, score: number, level = 1, totalLevels = 1): void {
    this.root.classList.remove('hidden')
    this.secondary.classList.add('hidden')
    if (state === 'Ready') {
      this.title.textContent = '坦克大战'
      this.message.textContent = '方向键/WASD 移动 · 空格/J 发射 · Enter 开始 · P 暂停'
      this.button.textContent = '开始游戏'
    } else if (state === 'Paused') {
      this.title.textContent = '已暂停'
      this.message.textContent = `第 ${level} / ${totalLevels} 关 · 得分 ${score}`
      this.button.textContent = '继续'
      this.secondary.textContent = '重新开始'
      this.secondary.classList.remove('hidden')
    } else if (state === 'LevelClear') {
      this.title.textContent = `第 ${level} 关通过！`
      this.message.textContent = '即将进入下一关…'
      this.button.textContent = '立即进入'
    } else if (state === 'Win') {
      this.title.textContent = '胜利！'
      this.message.textContent = `你通关全部 ${totalLevels} 关，得分 ${score}`
      this.button.textContent = '再来一局'
    } else {
      this.title.textContent = '失败'
      this.message.textContent = `基地或生命被摧毁，得分 ${score}`
      this.button.textContent = '重新开始'
    }
  }

  hide(): void {
    this.root.classList.add('hidden')
  }
}

export class Hud {
  private level: HTMLElement
  private enemies: HTMLElement
  private score: HTMLElement
  private life: HTMLElement

  constructor() {
    this.level = document.getElementById('hud-level') as HTMLElement
    this.enemies = document.getElementById('hud-enemies') as HTMLElement
    this.score = document.getElementById('hud-score') as HTMLElement
    this.life = document.getElementById('hud-life') as HTMLElement
  }

  update(level: number, totalLevels: number, remaining: number, score: number, life: number): void {
    this.level.textContent = `关卡: ${level}/${totalLevels}`
    this.enemies.textContent = `敌方剩余: ${remaining}`
    this.score.textContent = `得分: ${score}`
    this.life.textContent = `生命: ${Math.max(0, life)}`
  }
}
