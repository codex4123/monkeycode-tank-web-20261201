import type { Faction, Direction } from './types'

export type GameEventType =
  | 'fire'
  | 'hit'
  | 'explode'
  | 'baseHit'
  | 'playerHit'
  | 'win'
  | 'lose'
  | 'levelClear'
  | 'move'

export interface GameEvent {
  type: GameEventType
  x?: number
  y?: number
  faction?: Faction
  direction?: Direction
  wallDestructible?: boolean
  /** 事件产生的 performance.now() 时间戳（用于命中即时性断言） */
  ts: number
}

type Handler = (e: GameEvent) => void

/** 单向事件总线：逻辑层发布，表现层（特效/音频/UI）订阅，互不阻塞 */
export class EventBus {
  private handlers = new Map<GameEventType, Set<Handler>>()
  private allHandlers = new Set<Handler>()

  on(type: GameEventType, handler: Handler): () => void {
    let set = this.handlers.get(type)
    if (!set) {
      set = new Set()
      this.handlers.set(type, set)
    }
    set.add(handler)
    return () => set!.delete(handler)
  }

  /** 订阅所有事件 */
  onAny(handler: Handler): () => void {
    this.allHandlers.add(handler)
    return () => this.allHandlers.delete(handler)
  }

  emit(type: GameEventType, payload: Partial<Omit<GameEvent, 'type' | 'ts'>> = {}): void {
    const e: GameEvent = { type, ts: now(), ...payload }
    const set = this.handlers.get(type)
    if (set) {
      for (const h of set) safeCall(h, e)
    }
    for (const h of this.allHandlers) safeCall(h, e)
  }

  clear(): void {
    this.handlers.clear()
    this.allHandlers.clear()
  }
}

function safeCall(h: Handler, e: GameEvent): void {
  try {
    h(e)
  } catch {
    // 表现层异常不得阻断逻辑层
  }
}

function now(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now()
}
