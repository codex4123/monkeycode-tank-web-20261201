import type { GameEvent } from './types'

type Handler = (payload?: unknown) => void

export class EventBus {
  private handlers = new Map<GameEvent, Set<Handler>>()

  on(event: GameEvent, handler: Handler): void {
    let set = this.handlers.get(event)
    if (!set) {
      set = new Set()
      this.handlers.set(event, set)
    }
    set.add(handler)
  }

  off(event: GameEvent, handler: Handler): void {
    this.handlers.get(event)?.delete(handler)
  }

  emit(event: GameEvent, payload?: unknown): void {
    const set = this.handlers.get(event)
    if (!set) return
    for (const handler of set) {
      handler(payload)
    }
  }

  clear(): void {
    this.handlers.clear()
  }
}
