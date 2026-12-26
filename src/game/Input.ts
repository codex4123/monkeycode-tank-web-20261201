import type { Direction } from './types'

const KEY_DIRECTION: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right'
}

export class Input {
  private pressed = new Set<string>()
  private _startPressed = false
  private _restartPressed = false
  private _firstInteraction = false

  constructor(target: Window = window) {
    target.addEventListener('keydown', this.onKeyDown)
    target.addEventListener('keyup', this.onKeyUp)
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.key in KEY_DIRECTION || e.key === ' ' || e.key === 'j' || e.key === 'J' || e.key === 'Enter') {
      if (KEY_DIRECTION[e.key] || e.key === ' ') {
        e.preventDefault()
      }
    }
    if (e.key === 'Enter') this._startPressed = true
    if (e.key === 'r' || e.key === 'R') this._restartPressed = true
    this._firstInteraction = true
    this.pressed.add(e.key)
  }

  private onKeyUp = (e: KeyboardEvent): void => {
    this.pressed.delete(e.key)
  }

  get direction(): Direction | null {
    for (const key of this.pressed) {
      const dir = KEY_DIRECTION[key]
      if (dir) return dir
    }
    return null
  }

  get firing(): boolean {
    return this.pressed.has(' ') || this.pressed.has('j') || this.pressed.has('J')
  }

  consumeStart(): boolean {
    const v = this._startPressed
    this._startPressed = false
    return v
  }

  consumeRestart(): boolean {
    const v = this._restartPressed
    this._restartPressed = false
    return v
  }

  consumeFirstInteraction(): boolean {
    const v = this._firstInteraction
    this._firstInteraction = false
    return v
  }

  reset(): void {
    this.pressed.clear()
    this._startPressed = false
    this._restartPressed = false
  }
}
