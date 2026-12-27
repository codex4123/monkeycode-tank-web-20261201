import { Tank } from './Tank'

export type EnemyRole = 'chaser' | 'wanderer'

export class EnemyTank extends Tank {
  role: EnemyRole
  spawnedAtMs: number
  hp: number

  constructor(x: number, y: number, role: EnemyRole, hp: number, spawnedAtMs: number) {
    super(x, y)
    this.role = role
    this.hp = hp
    this.spawnedAtMs = spawnedAtMs
  }

  takeDamage(): boolean {
    this.hp -= 1
    if (this.hp <= 0) {
      this.hp = 0
      this.alive = false
      return true
    }
    return false
  }
}
