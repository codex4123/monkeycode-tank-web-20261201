import type { GameStateValue } from '../game/types'

export class Overlay {
  private root: HTMLElement
  private title: HTMLElement
  private message: HTMLElement
  private button: HTMLButtonElement
  onButton: (() => void) | null = null

  constructor() {
    this.root = document.getElementById('overlay') as HTMLElement
    this.title = document.getElementById('overlay-title') as HTMLElement
    this.message = document.getElementById('overlay-message') as HTMLElement
    this.button = document.getElementById('overlay-button') as HTMLButtonElement
    this.button.addEventListener('click', () => {
      if (this.onButton) this.onButton()
    })
  }

  show(state: GameStateValue, score: number): void {
    this.root.classList.remove('hidden')
    if (state === 'Ready') {
      this.title.textContent = '坦克大战'
      this.message.textContent = '方向键移动 · 空格/J 发射 · Enter 开始'
      this.button.textContent = '开始游戏'
    } else if (state === 'Win') {
      this.title.textContent = '胜利！'
      this.message.textContent = `你击毁了全部敌方坦克，得分 ${score}`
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
  private enemies: HTMLElement
  private score: HTMLElement
  private life: HTMLElement

  constructor() {
    this.enemies = document.getElementById('hud-enemies') as HTMLElement
    this.score = document.getElementById('hud-score') as HTMLElement
    this.life = document.getElementById('hud-life') as HTMLElement
  }

  update(remaining: number, score: number, life: number): void {
    this.enemies.textContent = `敌方剩余: ${remaining}`
    this.score.textContent = `得分: ${score}`
    this.life.textContent = `生命: ${Math.max(0, life)}`
  }
}
