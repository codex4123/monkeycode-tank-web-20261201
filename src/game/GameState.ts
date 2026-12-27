import type { GameStateValue } from './types'

export class GameState {
  private value: GameStateValue = 'Ready'
  currentLevel = 1

  get state(): GameStateValue {
    return this.value
  }

  set(next: GameStateValue): void {
    this.value = next
  }

  get isPlaying(): boolean {
    return this.value === 'Playing'
  }

  get isEnded(): boolean {
    return this.value === 'Win' || this.value === 'Lose'
  }

  start(): void {
    this.value = 'Playing'
  }

  reset(): void {
    this.value = 'Ready'
    this.currentLevel = 1
  }
}
