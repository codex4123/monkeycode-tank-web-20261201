export type Phase = 'playing' | 'victory' | 'gameover'

export interface BattleState {
  score: number
  lives: number
  enemiesRemaining: number
  phase: Phase
}

const INITIAL: BattleState = {
  score: 0,
  lives: 5,
  enemiesRemaining: 3,
  phase: 'playing',
}

export class Store {
  private state: BattleState = { ...INITIAL }
  private listeners = new Set<(s: BattleState) => void>()

  get(): BattleState {
    return { ...this.state }
  }

  subscribe(fn: (s: BattleState) => void): () => void {
    this.listeners.add(fn)
    fn(this.get())
    return () => this.listeners.delete(fn)
  }

  addScore(points: number): void {
    this.state = { ...this.state, score: this.state.score + points }
    this.emit()
  }

  setLives(lives: number): void {
    this.state = { ...this.state, lives }
    this.emit()
  }

  setEnemiesRemaining(count: number): void {
    this.state = { ...this.state, enemiesRemaining: count }
    this.emit()
  }

  setPhase(phase: Phase): void {
    this.state = { ...this.state, phase }
    this.emit()
  }

  reset(): void {
    this.state = { ...INITIAL }
    this.emit()
  }

  private emit(): void {
    const snapshot = this.get()
    for (const fn of this.listeners) fn(snapshot)
  }
}
