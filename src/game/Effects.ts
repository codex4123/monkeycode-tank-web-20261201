import type { GameEvent } from './EventBus'

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  maxLife: number
  size: number
  color: string
}

export type EffectKind = 'spark' | 'debris' | 'flash' | 'explosion'

export interface ActiveEffect {
  kind: EffectKind
  x: number
  y: number
  ttl: number
  maxTtl: number
  /** 首帧渲染时间戳（用于命中即时性断言） */
  startedAt: number
}

const MAX_PARTICLES = 300

/**
 * 特效系统：订阅事件产生粒子和动画，纯表现层，对象池上限约 300 防止 GC 抖动。
 * 低性能设备可 reduce=true 降级（减少粒子数与屏幕震动）。
 */
export class Effects {
  particles: Particle[] = []
  effects: ActiveEffect[] = []
  /** 屏幕震动强度与剩余时间 */
  private shakeMag = 0
  private shakeTtl = 0
  reduce = false
  /** 最近一次事件到首帧渲染的延迟采样（ms） */
  lastHitLatency = 0

  private now(): number {
    return typeof performance !== 'undefined' ? performance.now() : Date.now()
  }

  handle(e: GameEvent): void {
    switch (e.type) {
      case 'fire':
        this.spawnFlash(e.x ?? 0, e.y ?? 0)
        break
      case 'hit':
        this.spawnSparks(e.x ?? 0, e.y ?? 0, e.wallDestructible ? '#b06a3a' : '#ffe066')
        this.addEffect('spark', e.x ?? 0, e.y ?? 0, 180)
        this.startShake(2, 120)
        break
      case 'explode':
        this.spawnExplosion(e.x ?? 0, e.y ?? 0)
        this.addEffect('explosion', e.x ?? 0, e.y ?? 0, 420)
        this.startShake(5, 220)
        break
      case 'baseHit':
        this.spawnSparks(e.x ?? 0, e.y ?? 0, '#ff8a3a')
        this.startShake(8, 320)
        break
      case 'playerHit':
        this.spawnSparks(e.x ?? 0, e.y ?? 0, '#ff6a6a')
        this.startShake(5, 200)
        break
      default:
        break
    }
  }

  private addEffect(kind: EffectKind, x: number, y: number, ttl: number): ActiveEffect {
    const eff: ActiveEffect = { kind, x, y, ttl, maxTtl: ttl, startedAt: this.now() }
    this.effects.push(eff)
    return eff
  }

  private spawnFlash(x: number, y: number): void {
    const n = this.reduce ? 2 : 4
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const sp = 40 + Math.random() * 60
      this.pushParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, 160, 3, '#ffdc66')
    }
  }

  private spawnSparks(x: number, y: number, color: string): void {
    const n = this.reduce ? 4 : 8
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const sp = 60 + Math.random() * 120
      this.pushParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, 260, 2 + Math.random() * 2, color)
    }
  }

  private spawnExplosion(x: number, y: number): void {
    const n = this.reduce ? 6 : 14
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2
      const sp = 80 + Math.random() * 180
      const color = i % 3 === 0 ? '#ffd24a' : i % 3 === 1 ? '#ff8a3a' : '#e85c5c'
      this.pushParticle(x, y, Math.cos(a) * sp, Math.sin(a) * sp, 420, 2 + Math.random() * 3, color)
    }
  }

  private pushParticle(x: number, y: number, vx: number, vy: number, life: number, size: number, color: string): void {
    if (this.particles.length >= MAX_PARTICLES) return
    this.particles.push({ x, y, vx, vy, life, maxLife: life, size, color })
  }

  private startShake(mag: number, ttl: number): void {
    if (this.reduce) return
    if (mag >= this.shakeMag) {
      this.shakeMag = mag
      this.shakeTtl = ttl
    }
  }

  update(dt: number): void {
    const ms = dt * 1000
    for (const p of this.particles) {
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vx *= 0.94
      p.vy *= 0.94
      p.life -= ms
    }
    this.particles = this.particles.filter((p) => p.life > 0)

    for (const e of this.effects) e.ttl -= ms
    this.effects = this.effects.filter((e) => e.ttl > 0)

    if (this.shakeTtl > 0) {
      this.shakeTtl -= ms
      if (this.shakeTtl <= 0) this.shakeMag = 0
    }
  }

  /** 当前屏幕震动偏移 */
  get shakeOffset(): { x: number; y: number } {
    if (this.shakeMag <= 0) return { x: 0, y: 0 }
    const k = this.shakeTtl > 0 ? this.shakeMag : 0
    return { x: (Math.random() - 0.5) * 2 * k, y: (Math.random() - 0.5) * 2 * k }
  }

  reset(): void {
    this.particles = []
    this.effects = []
    this.shakeMag = 0
    this.shakeTtl = 0
  }
}
