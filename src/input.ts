import type { Direction } from './entities/Tank'

export const KEY_MAP: Record<string, Direction> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  w: 'up',
  s: 'down',
  a: 'left',
  d: 'right',
  W: 'up',
  S: 'down',
  A: 'left',
  D: 'right',
}

export const FIRE_KEYS = new Set([' ', 'Space', 'j', 'J'])

export interface InputHandlers {
  onDirection: (dir: Direction) => void
  onFire: () => void
  onRestart: () => void
}

export function bindInput(target: Window, handlers: InputHandlers): () => void {
  const down = (e: KeyboardEvent) => {
    if (e.key in KEY_MAP) {
      e.preventDefault()
      handlers.onDirection(KEY_MAP[e.key])
      return
    }
    if (FIRE_KEYS.has(e.key)) {
      e.preventDefault()
      handlers.onFire()
      return
    }
    if (e.key === 'r' || e.key === 'R') {
      e.preventDefault()
      handlers.onRestart()
    }
  }
  target.addEventListener('keydown', down)
  return () => target.removeEventListener('keydown', down)
}
