import { World } from '../game/World'
import { FIXED_DT } from '../game/config'
import type { DebugSnapshot, Direction, GameStateValue } from '../game/types'

const STEP_MS = FIXED_DT * 1000

export interface HarnessOptions {
  seed?: number
}

interface StepInput {
  moveDir?: Direction | null
  fire?: boolean
  steps: number
}

export class Harness {
  world: World
  nowMs = 0

  constructor(opts: HarnessOptions = {}) {
    this.world = new World(opts.seed ?? 20261227)
    this.world.start()
  }

  step(n = 1, input: { moveDir?: Direction | null; fire?: boolean } = {}): void {
    for (let i = 0; i < n; i++) {
      this.world.update(FIXED_DT, { moveDir: input.moveDir ?? null, fire: input.fire ?? false })
      this.nowMs += STEP_MS
    }
  }

  run(plan: StepInput[]): void {
    for (const p of plan) {
      this.step(p.steps, { moveDir: p.moveDir ?? null, fire: p.fire ?? false })
    }
  }

  snapshot(): DebugSnapshot {
    return this.world.debugSnapshot()
  }

  get state(): GameStateValue {
    return this.world.state.state
  }
}
