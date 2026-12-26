import { CANVAS_WIDTH, CANVAS_HEIGHT, TILE, ENEMY_AIM_TOLERANCE } from './config'
import type { LevelWall } from './config'
import type { Direction, Vec2 } from './types'
import type { EnemyBehavior } from './levels'

export interface GridPoint {
  col: number
  row: number
}

/**
 * 可通行网格：障碍格不可通行。墙被摧毁后需重建（由 World 在墙变化时刷新）。
 */
export class WalkGrid {
  readonly cols: number
  readonly rows: number
  private blocked: boolean[]

  constructor(walls: LevelWall[], cols = Math.floor(CANVAS_WIDTH / TILE), rows = Math.floor(CANVAS_HEIGHT / TILE)) {
    this.cols = cols
    this.rows = rows
    this.blocked = new Array(cols * rows).fill(false)
    this.rebuild(walls)
  }

  rebuild(walls: LevelWall[]): void {
    this.blocked.fill(false)
    for (const w of walls) {
      if (w.w <= 0 || w.h <= 0) continue
      const c0 = Math.floor(w.x / TILE)
      const r0 = Math.floor(w.y / TILE)
      const c1 = Math.floor((w.x + w.w - 1) / TILE)
      const r1 = Math.floor((w.y + w.h - 1) / TILE)
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          if (c >= 0 && c < this.cols && r >= 0 && r < this.rows) {
            this.blocked[r * this.cols + c] = true
          }
        }
      }
    }
  }

  isBlocked(col: number, row: number): boolean {
    if (col < 0 || row < 0 || col >= this.cols || row >= this.rows) return true
    return this.blocked[row * this.cols + col]
  }

  /** 世界坐标 → 格子（越界夹取） */
  toCell(x: number, y: number): GridPoint {
    const col = Math.min(this.cols - 1, Math.max(0, Math.floor(x / TILE)))
    const row = Math.min(this.rows - 1, Math.max(0, Math.floor(y / TILE)))
    return { col, row }
  }

  cellCenter(col: number, row: number): Vec2 {
    return { x: col * TILE + TILE / 2, y: row * TILE + TILE / 2 }
  }

  /**
   * A* 寻路，返回从起点（不含）到目标（含）的格子路径；不可达返回空数组。
   * 启发函数用曼哈顿距离，四方向邻接。
   */
  findPath(from: GridPoint, to: GridPoint): GridPoint[] {
    const start = this.nearestOpen(from)
    const goal = this.nearestOpen(to)
    if (!start || !goal) return []
    if (start.col === goal.col && start.row === goal.row) return [goal]

    const key = (p: GridPoint) => p.row * this.cols + p.col
    const open: GridPoint[] = [start]
    const gScore = new Map<number, number>()
    const fScore = new Map<number, number>()
    const cameFrom = new Map<number, number>()
    gScore.set(key(start), 0)
    fScore.set(key(start), this.heuristic(start, goal))
    const closed = new Set<number>()

    const neighbors = (p: GridPoint): GridPoint[] => [
      { col: p.col + 1, row: p.row },
      { col: p.col - 1, row: p.row },
      { col: p.col, row: p.row + 1 },
      { col: p.col, row: p.row - 1 }
    ]

    let guard = 0
    while (open.length > 0 && guard++ < 4000) {
      // 取 f 最小节点
      let bestIdx = 0
      for (let i = 1; i < open.length; i++) {
        if ((fScore.get(key(open[i])) ?? Infinity) < (fScore.get(key(open[bestIdx])) ?? Infinity)) {
          bestIdx = i
        }
      }
      const current = open.splice(bestIdx, 1)[0]
      if (current.col === goal.col && current.row === goal.row) {
        return this.reconstruct(current, cameFrom, key)
      }
      closed.add(key(current))
      for (const nb of neighbors(current)) {
        if (this.isBlocked(nb.col, nb.row)) continue
        const nk = key(nb)
        if (closed.has(nk)) continue
        const tentative = (gScore.get(key(current)) ?? Infinity) + 1
        if (tentative < (gScore.get(nk) ?? Infinity)) {
          cameFrom.set(nk, key(current))
          gScore.set(nk, tentative)
          fScore.set(nk, tentative + this.heuristic(nb, goal))
          if (!open.some((p) => p.col === nb.col && p.row === nb.row)) open.push(nb)
        }
      }
    }
    return []
  }

  private reconstruct(end: GridPoint, cameFrom: Map<number, number>, key: (p: GridPoint) => number): GridPoint[] {
    const path: GridPoint[] = [end]
    let cur = key(end)
    while (cameFrom.has(cur)) {
      cur = cameFrom.get(cur)!
      path.push({ col: cur % this.cols, row: Math.floor(cur / this.cols) })
    }
    path.reverse()
    return path.slice(1) // 去掉起点
  }

  /** 若格子被占，螺旋找最近的可通行格 */
  private nearestOpen(p: GridPoint): GridPoint | null {
    if (!this.isBlocked(p.col, p.row)) return p
    for (let radius = 1; radius <= 4; radius++) {
      for (let dc = -radius; dc <= radius; dc++) {
        for (let dr = -radius; dr <= radius; dr++) {
          const c = p.col + dc
          const r = p.row + dr
          if (!this.isBlocked(c, r)) return { col: c, row: r }
        }
      }
    }
    return null
  }

  private heuristic(a: GridPoint, b: GridPoint): number {
    return Math.abs(a.col - b.col) + Math.abs(a.row - b.row)
  }
}

export function directionBetween(from: Vec2, to: Vec2): Direction {
  const dx = to.x - from.x
  const dy = to.y - from.y
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left'
  return dy > 0 ? 'down' : 'up'
}

export function isAlignedAxis(direction: Direction, from: Vec2, target: Vec2, tolerance = ENEMY_AIM_TOLERANCE): boolean {
  if (direction === 'left' || direction === 'right') {
    return Math.abs(target.y - from.y) <= tolerance
  }
  return Math.abs(target.x - from.x) <= tolerance
}

export { type EnemyBehavior }
