export interface SettingsData {
  musicOn: boolean
  sfxOn: boolean
}

const KEY = 'tank.settings'
const DEFAULTS: SettingsData = { musicOn: false, sfxOn: true }

/** 读写 localStorage 中的两个布尔开关，损坏则回退默认值。不采集任何个人数据。 */
export class Settings {
  private data: SettingsData
  private storage: Storage | null

  constructor(storage: Storage | null = safeStorage()) {
    this.storage = storage
    this.data = this.load(storage)
  }

  private load(storage: Storage | null): SettingsData {
    if (!storage) return { ...DEFAULTS }
    try {
      const raw = storage.getItem(KEY)
      if (!raw) return { ...DEFAULTS }
      const parsed = JSON.parse(raw) as Partial<SettingsData>
      return {
        musicOn: typeof parsed.musicOn === 'boolean' ? parsed.musicOn : DEFAULTS.musicOn,
        sfxOn: typeof parsed.sfxOn === 'boolean' ? parsed.sfxOn : DEFAULTS.sfxOn
      }
    } catch {
      return { ...DEFAULTS }
    }
  }

  private save(storage: Storage | null): void {
    if (!storage) return
    try {
      storage.setItem(KEY, JSON.stringify(this.data))
    } catch {
      // 存储不可用时静默降级
    }
  }

  get musicOn(): boolean {
    return this.data.musicOn
  }

  get sfxOn(): boolean {
    return this.data.sfxOn
  }

  setMusic(on: boolean): void {
    this.data.musicOn = on
    this.save(this.storage)
  }

  setSfx(on: boolean): void {
    this.data.sfxOn = on
    this.save(this.storage)
  }

  toggleMusic(): boolean {
    this.setMusic(!this.data.musicOn)
    return this.data.musicOn
  }

  toggleSfx(): boolean {
    this.setSfx(!this.data.sfxOn)
    return this.data.sfxOn
  }

  snapshot(): SettingsData {
    return { ...this.data }
  }
}

function safeStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null
  } catch {
    return null
  }
}
