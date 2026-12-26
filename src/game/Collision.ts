import type { Rect } from './types'

export function rectsIntersect(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
}

export function pointInRect(px: number, py: number, r: Rect): boolean {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h
}

export function clampToBounds(r: Rect, width: number, height: number): Rect {
  let { x, y } = r
  if (x < 0) x = 0
  if (y < 0) y = 0
  if (x + r.w > width) x = width - r.w
  if (y + r.h > height) y = height - r.h
  return { ...r, x, y }
}
