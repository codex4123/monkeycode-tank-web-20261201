import type { GameStateValue } from './types'

export class GameState {
  private _value: GameStateValue = 'Ready'

  get value(): GameStateValue {
    return this._value
  }

  isPlaying(): boolean {
    return this._value === 'Playing'
  }

  isOver(): boolean {
    return this._value === 'Win' || this._value === 'Lose'
  }

  start(): boolean {
    if (this._value !== 'Ready') return false
    this._value = 'Playing'
    return true
  }

  win(): void {
    if (this._value === 'Playing') this._value = 'Win'
  }

  lose(): void {
    if (this._value === 'Playing') this._value = 'Lose'
  }

  reset(): void {
    this._value = 'Ready'
  }
}
