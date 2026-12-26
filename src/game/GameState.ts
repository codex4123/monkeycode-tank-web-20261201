import type { GameStateValue } from './types'

export class GameState {
  private _value: GameStateValue = 'Ready'
  private _currentLevel = 1
  private _totalLevels = 1

  constructor(totalLevels = 1) {
    this._totalLevels = Math.max(1, totalLevels)
  }

  get value(): GameStateValue {
    return this._value
  }

  get currentLevel(): number {
    return this._currentLevel
  }

  get totalLevels(): number {
    return this._totalLevels
  }

  setTotalLevels(n: number): void {
    this._totalLevels = Math.max(1, n)
  }

  isPlaying(): boolean {
    return this._value === 'Playing'
  }

  isPaused(): boolean {
    return this._value === 'Paused'
  }

  isLevelClear(): boolean {
    return this._value === 'LevelClear'
  }

  isOver(): boolean {
    return this._value === 'Win' || this._value === 'Lose'
  }

  /** 逻辑是否应推进（仅 Playing） */
  isActive(): boolean {
    return this._value === 'Playing'
  }

  start(): boolean {
    if (this._value !== 'Ready') return false
    this._value = 'Playing'
    return true
  }

  pause(): boolean {
    if (this._value !== 'Playing') return false
    this._value = 'Paused'
    return true
  }

  resume(): boolean {
    if (this._value !== 'Paused') return false
    this._value = 'Playing'
    return true
  }

  /** 当前关全部敌人清空后调用：非末关进入 LevelClear，末关 Win */
  levelCleared(): void {
    if (this._value !== 'Playing') return
    if (this._currentLevel >= this._totalLevels) {
      this._value = 'Win'
    } else {
      this._value = 'LevelClear'
    }
  }

  /** 从 LevelClear 推进到下一关，返回新的关卡号；非 LevelClear 状态返回 false */
  advanceLevel(): boolean {
    if (this._value !== 'LevelClear') return false
    this._currentLevel += 1
    this._value = 'Playing'
    return true
  }

  win(): void {
    if (this._value === 'Playing' || this._value === 'LevelClear') this._value = 'Win'
  }

  lose(): void {
    if (this._value === 'Playing' || this._value === 'Paused' || this._value === 'LevelClear') {
      this._value = 'Lose'
    }
  }

  reset(): void {
    this._value = 'Ready'
    this._currentLevel = 1
  }
}
