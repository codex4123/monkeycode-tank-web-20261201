import type { World } from '../game/World'

export class Overlay {
  private root: HTMLElement
  private titleEl: HTMLElement
  private textEl: HTMLElement
  private btnEl: HTMLButtonElement
  private world: World
  private onAction: () => void

  constructor(world: World, onAction: () => void) {
    this.world = world
    this.onAction = onAction
    this.root = document.getElementById('overlay')!
    this.titleEl = document.getElementById('overlay-title')!
    this.textEl = document.getElementById('overlay-text')!
    this.btnEl = document.getElementById('overlay-btn') as HTMLButtonElement
    this.btnEl.addEventListener('click', () => {
      this.onAction()
      this.sync()
    })
  }

  sync(): void {
    const state = this.world.state.state
    if (state === 'Playing') {
      this.root.classList.add('hidden')
      return
    }
    this.root.classList.remove('hidden')
    if (state === 'Ready') {
      this.titleEl.textContent = '坦克大战'
      this.textEl.textContent = '方向键/WASD 移动，空格开火\nWASD 或方向键四向移动'
      this.btnEl.textContent = '开始游戏'
    } else if (state === 'Paused') {
      this.titleEl.textContent = '已暂停'
      this.textEl.textContent = '按 P 或点击继续'
      this.btnEl.textContent = '继续'
    } else if (state === 'LevelClear') {
      this.titleEl.textContent = '关卡通过'
      this.textEl.textContent = `得分 ${this.world.score}，即将进入下一关`
      this.btnEl.textContent = '继续'
    } else if (state === 'Win') {
      this.titleEl.textContent = '胜利！'
      this.textEl.textContent = `全部敌人已击毁，最终得分 ${this.world.score}`
      this.btnEl.textContent = '再玩一次'
    } else if (state === 'Lose') {
      this.titleEl.textContent = '失败'
      this.textEl.textContent = `基地或生命失守，得分 ${this.world.score}`
      this.btnEl.textContent = '重新开始'
    }
  }
}
