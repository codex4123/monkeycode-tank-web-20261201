import { describe, it, expect, beforeEach } from 'vitest'
import { Settings } from '../src/game/Settings'
import { EventBus } from '../src/game/EventBus'

class MemStorage implements Storage {
  private map = new Map<string, string>()
  get length(): number {
    return this.map.size
  }
  clear(): void {
    this.map.clear()
  }
  getItem(k: string): string | null {
    return this.map.has(k) ? this.map.get(k)! : null
  }
  key(i: number): string | null {
    return Array.from(this.map.keys())[i] ?? null
  }
  removeItem(k: string): void {
    this.map.delete(k)
  }
  setItem(k: string, v: string): void {
    this.map.set(k, v)
  }
}

describe('Settings', () => {
  let storage: MemStorage
  beforeEach(() => {
    storage = new MemStorage()
  })

  it('uses defaults when empty', () => {
    const s = new Settings(storage)
    expect(s.musicOn).toBe(false)
    expect(s.sfxOn).toBe(true)
  })

  it('persists toggles', () => {
    const s = new Settings(storage)
    s.toggleMusic()
    s.toggleSfx()
    expect(s.musicOn).toBe(true)
    expect(s.sfxOn).toBe(false)
    // 新实例读取同一 storage 保持
    const s2 = new Settings(storage)
    expect(s2.musicOn).toBe(true)
    expect(s2.sfxOn).toBe(false)
  })

  it('falls back to defaults on corrupted JSON', () => {
    storage.setItem('tank.settings', '{not valid')
    const s = new Settings(storage)
    expect(s.musicOn).toBe(false)
    expect(s.sfxOn).toBe(true)
  })
})

describe('EventBus', () => {
  it('delivers typed events to subscribers', () => {
    const bus = new EventBus()
    let got = ''
    bus.on('fire', () => {
      got = 'fire'
    })
    bus.emit('fire', { x: 1, y: 2 })
    expect(got).toBe('fire')
  })

  it('onAny receives all events and isolates handler errors', () => {
    const bus = new EventBus()
    const seen: string[] = []
    bus.onAny(() => {
      throw new Error('boom')
    })
    bus.onAny((e) => seen.push(e.type))
    bus.emit('hit')
    bus.emit('explode')
    expect(seen).toEqual(['hit', 'explode'])
  })

  it('unsubscribe works', () => {
    const bus = new EventBus()
    let count = 0
    const off = bus.on('hit', () => count++)
    bus.emit('hit')
    off()
    bus.emit('hit')
    expect(count).toBe(1)
  })
})
