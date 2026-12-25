import { ENEMY_COUNT, SPAWN_SCHEDULE } from './config'

/**
 * 开局节奏与分波入场导演。
 * 依据相对开局的 elapsedMs 决定当前应激活的敌人索引集合。
 */
export class SpawnDirector {
  readonly total: number
  readonly schedule: number[]
  elapsedMs = 0

  constructor(total = ENEMY_COUNT, schedule = SPAWN_SCHEDULE) {
    this.total = total
    this.schedule = schedule.slice(0, total)
    while (this.schedule.length < total) {
      const last = this.schedule[this.schedule.length - 1] ?? 0
      this.schedule.push(last + 8000)
    }
  }

  advance(dt: number): void {
    this.elapsedMs += dt * 1000
  }

  /** 计划在当前时刻应处于激活状态的敌人数量 */
  activeCount(): number {
    let count = 0
    for (const t of this.schedule) {
      if (this.elapsedMs >= t) count++
    }
    return count
  }

  isActive(index: number): boolean {
    const t = this.schedule[index]
    return t !== undefined && this.elapsedMs >= t
  }

  /** 该敌人激活后经过的毫秒数（未激活返回 -1） */
  msSinceActive(index: number): number {
    const t = this.schedule[index]
    if (t === undefined || this.elapsedMs < t) return -1
    return this.elapsedMs - t
  }

  reset(): void {
    this.elapsedMs = 0
  }
}
