import type { Direction } from './types'
import { Input } from './Input'
import { TouchControls } from '../ui/TouchControls'

/**
 * 统一输入抽象：聚合键盘 Input 与 TouchControls，对外暴露 direction / firing / 一次性动作。
 * World 只消费 InputHub 快照，不关心来源。
 */
export class InputHub {
  private keyboard: Input
  private touch: TouchControls | null = null
  private _pausePressed = false

  constructor(target: Window = window) {
    this.keyboard = new Input(target)
    // 键盘暂停键 P/Esc
    target.addEventListener('keydown', (e) => {
      if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') this._pausePressed = true
    })
  }

  mountTouch(container: HTMLElement): void {
    this.touch = new TouchControls(container)
  }

  get direction(): Direction | null {
    return this.keyboard.direction ?? this.touch?.direction ?? null
  }

  get firing(): boolean {
    return this.keyboard.firing || (this.touch?.firing ?? false)
  }

  consumeStart(): boolean {
    const k = this.keyboard.consumeStart()
    const t = this.touch?.consumeStart() ?? false
    return k || t
  }

  consumeRestart(): boolean {
    const k = this.keyboard.consumeRestart()
    const t = this.touch?.consumeRestart() ?? false
    return k || t
  }

  consumePause(): boolean {
    const k = this._pausePressed
    const t = this.touch?.consumePause() ?? false
    this._pausePressed = false
    return k || t
  }

  /** 首次交互标记（用于音频解锁） */
  consumeFirstInteraction(): boolean {
    return this.keyboard.consumeFirstInteraction() || (this.touch?.consumeFirstInteraction() ?? false)
  }

  reset(): void {
    this.keyboard.reset()
    this._pausePressed = false
  }
}
