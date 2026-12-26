import type { GameEvent, EventBus } from './EventBus'
import type { Settings } from './Settings'

type AudioCtor = typeof AudioContext

/**
 * Web Audio 运行时合成音频，无外部音频文件。
 * - 首次交互（resume）后解锁；自动播放被拦截时静默降级，available=false，不阻断逻辑。
 * - 订阅 EventBus：仅当对应开关开启时才发声。
 * - 关闭音效：sfxGain 平滑降至 0 并停止已调度短音；关闭音乐：停止 bgm 源。
 */
export class AudioManager {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private sfxGain: GainNode | null = null
  private musicGain: GainNode | null = null
  private bgmSource: AudioBufferSourceNode | null = null
  private settings: Settings
  available = false
  private unsub: (() => void) | null = null

  constructor(settings: Settings) {
    this.settings = settings
  }

  /** 尝试创建并解锁 AudioContext（需在用户手势中调用） */
  async unlock(): Promise<void> {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        try {
          await this.ctx.resume()
        } catch {
          this.available = false
        }
      }
      this.available = this.ctx.state === 'running'
      if (this.available) this.applyGains()
      return
    }
    const Ctor: AudioCtor | undefined =
      (window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor }).AudioContext ||
      (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext
    if (!Ctor) {
      this.available = false
      return
    }
    try {
      this.ctx = new Ctor()
      this.master = this.ctx.createGain()
      this.master.gain.value = 0.6
      this.master.connect(this.ctx.destination)
      this.sfxGain = this.ctx.createGain()
      this.sfxGain.connect(this.master)
      this.musicGain = this.ctx.createGain()
      this.musicGain.connect(this.master)
      if (this.ctx.state === 'suspended') await this.ctx.resume()
      this.available = this.ctx.state === 'running'
      this.applyGains()
    } catch {
      this.available = false
    }
  }

  attach(bus: EventBus): void {
    this.unsub = bus.onAny((e) => this.onEvent(e))
  }

  detach(): void {
    if (this.unsub) this.unsub()
    this.unsub = null
  }

  private onEvent(e: GameEvent): void {
    if (!this.available || !this.ctx || !this.sfxGain) return
    if (!this.settings.sfxOn) return
    try {
      switch (e.type) {
        case 'fire':
          this.blip(440, 0.05, 'square', 0.15)
          break
        case 'hit':
          this.noise(0.08, 0.25)
          break
        case 'explode':
          this.noise(0.22, 0.4)
          break
        case 'baseHit':
          this.blip(120, 0.15, 'sawtooth', 0.3)
          break
        case 'playerHit':
          this.blip(180, 0.12, 'sawtooth', 0.25)
          break
        case 'win':
          this.arp([523, 659, 784, 1046], 0.12, 0.2)
          break
        case 'lose':
          this.arp([392, 330, 262], 0.18, 0.22)
          break
        default:
          break
      }
    } catch {
      // 音频异常静默降级
    }
  }

  private blip(freq: number, dur: number, type: OscillatorType, vol: number): void {
    if (!this.ctx || !this.sfxGain) return
    const t = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const g = this.ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, t)
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.5), t + dur)
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    osc.connect(g)
    g.connect(this.sfxGain)
    osc.start(t)
    osc.stop(t + dur + 0.02)
  }

  private noise(dur: number, vol: number): void {
    if (!this.ctx || !this.sfxGain) return
    const t = this.ctx.currentTime
    const sampleCount = Math.floor(this.ctx.sampleRate * dur)
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount)
    }
    const src = this.ctx.createBufferSource()
    src.buffer = buffer
    const g = this.ctx.createGain()
    g.gain.setValueAtTime(vol, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + dur)
    src.connect(g)
    g.connect(this.sfxGain)
    src.start(t)
  }

  private arp(freqs: number[], step: number, vol: number): void {
    if (!this.ctx || !this.sfxGain) return
    const t0 = this.ctx.currentTime
    freqs.forEach((f, i) => {
      const t = t0 + i * step
      const osc = this.ctx!.createOscillator()
      const g = this.ctx!.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(f, t)
      g.gain.setValueAtTime(vol, t)
      g.gain.exponentialRampToValueAtTime(0.001, t + step)
      osc.connect(g)
      g.connect(this.sfxGain!)
      osc.start(t)
      osc.stop(t + step + 0.02)
    })
  }

  private applyGains(): void {
    if (!this.sfxGain || !this.musicGain || !this.ctx) return
    const t = this.ctx.currentTime
    this.sfxGain.gain.cancelScheduledValues(t)
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxOn ? 1 : 0, t, 0.01)
    this.musicGain.gain.setTargetAtTime(this.settings.musicOn ? 0.5 : 0, t, 0.01)
    if (this.settings.musicOn) this.startBgm()
    else this.stopBgm()
  }

  /** 设置变化后调用 */
  refresh(): void {
    this.applyGains()
    if (!this.settings.sfxOn && this.sfxGain && this.ctx) {
      // 立即停止已调度短音
      const t = this.ctx.currentTime
      this.sfxGain.gain.cancelScheduledValues(t)
      this.sfxGain.gain.setValueAtTime(0, t)
    }
  }

  private startBgm(): void {
    if (!this.ctx || !this.musicGain || this.bgmSource) return
    try {
      const notes = [261, 329, 392, 329, 261, 392, 523, 392]
      const dur = 0.32
      const total = notes.length * dur
      const sr = this.ctx.sampleRate
      const buffer = this.ctx.createBuffer(1, Math.floor(sr * total), sr)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) {
        const idx = Math.floor(i / (sr * dur))
        const f = notes[idx % notes.length]
        const phase = (i % (sr * dur)) / sr
        data[i] = Math.sin(2 * Math.PI * f * phase) * 0.25 * (1 - phase / dur)
      }
      const src = this.ctx.createBufferSource()
      src.buffer = buffer
      src.loop = true
      src.connect(this.musicGain)
      src.start()
      this.bgmSource = src
    } catch {
      this.bgmSource = null
    }
  }

  private stopBgm(): void {
    if (this.bgmSource) {
      try {
        this.bgmSource.stop()
      } catch {
        // ignore
      }
      this.bgmSource = null
    }
  }

  /** 重新开始/进入关卡时停掉当前音乐（不改变开关） */
  resetMusic(): void {
    this.stopBgm()
    if (this.settings.musicOn) this.startBgm()
  }

  /** 供 e2e 断言：当前 sfx 增益值 */
  get sfxGainValue(): number {
    return this.sfxGain ? this.sfxGain.gain.value : 0
  }
}
