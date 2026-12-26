import type { Direction } from '../game/types'

/**
 * 触屏虚拟控件：左下十字方向键组 + 右下圆形开火键。
 * 仅在检测到触屏时创建并显示；pointerdown/up 写入内部状态，供 InputHub 读取。
 */
export class TouchControls {
  private root: HTMLElement
  private dir: Direction | null = null
  private _firing = false
  private _startPressed = false
  private _restartPressed = false
  private _pausePressed = false
  private _firstInteraction = false
  private activePointers = new Map<number, Direction | 'fire'>()

  constructor(container: HTMLElement) {
    this.root = document.createElement('div')
    this.root.className = 'touch-controls'
    this.root.setAttribute('aria-hidden', 'true')

    const dpad = document.createElement('div')
    dpad.className = 'touch-dpad'
    dpad.appendChild(this.mkBtn('up', '▲', 'up'))
    dpad.appendChild(this.mkBtn('left', '◀', 'left'))
    dpad.appendChild(this.mkBtn('right', '▶', 'right'))
    dpad.appendChild(this.mkBtn('down', '▼', 'down'))

    const fire = this.mkBtn('fire', '●', 'fire')
    fire.classList.add('touch-fire')

    this.root.appendChild(dpad)
    this.root.appendChild(fire)
    container.appendChild(this.root)
    this.bindPointer()
  }

  private mkBtn(cls: string, text: string, action: Direction | 'fire'): HTMLButtonElement {
    const b = document.createElement('button')
    b.className = `touch-btn ${cls}`
    b.textContent = text
    b.dataset.action = action
    return b
  }

  private bindPointer(): void {
    const buttons = Array.from(this.root.querySelectorAll<HTMLButtonElement>('.touch-btn'))
    for (const btn of buttons) {
      const action = (btn.dataset.action as Direction | 'fire') ?? 'fire'
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault()
        this._firstInteraction = true
        this.activePointers.set(e.pointerId, action)
        btn.setPointerCapture?.(e.pointerId)
        this.recompute()
      })
      const release = (e: PointerEvent): void => {
        this.activePointers.delete(e.pointerId)
        this.recompute()
      }
      btn.addEventListener('pointerup', release)
      btn.addEventListener('pointercancel', release)
      btn.addEventListener('pointerleave', release)
    }
  }

  private recompute(): void {
    let dir: Direction | null = null
    let firing = false
    for (const a of this.activePointers.values()) {
      if (a === 'fire') firing = true
      else if (!dir) dir = a
    }
    this.dir = dir
    this._firing = firing
  }

  get direction(): Direction | null {
    return this.dir
  }

  get firing(): boolean {
    return this._firing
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

  consumePause(): boolean {
    const v = this._pausePressed
    this._pausePressed = false
    return v
  }

  consumeFirstInteraction(): boolean {
    const v = this._firstInteraction
    this._firstInteraction = false
    return v
  }

  /** 程序化触发（供 UI 按钮或 e2e 使用） */
  triggerStart(): void {
    this._startPressed = true
  }

  triggerRestart(): void {
    this._restartPressed = true
  }

  triggerPause(): void {
    this._pausePressed = true
  }
}

/** 是否触屏设备 */
export function isTouchDevice(): boolean {
  try {
    if (typeof window === 'undefined') return false
    return 'ontouchstart' in window || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)
  } catch {
    return false
  }
}
