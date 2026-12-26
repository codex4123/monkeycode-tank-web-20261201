import { describe, it, expect } from 'vitest'
import { LEVELS, LEVEL_1, LEVEL_2, LEVEL_3, getLevel } from '../src/game/levels'
import { CANVAS_WIDTH, CANVAS_HEIGHT, TILE } from '../src/game/config'

describe('Levels data', () => {
  it('provides at least 3 levels', () => {
    expect(LEVELS.length).toBeGreaterThanOrEqual(3)
  })

  it('indexes are sequential from 1', () => {
    LEVELS.forEach((lv, i) => expect(lv.index).toBe(i + 1))
  })

  it('enemy count increases across levels', () => {
    expect(LEVEL_1.enemySpawns.length).toBeLessThan(LEVEL_2.enemySpawns.length)
    expect(LEVEL_2.enemySpawns.length).toBeLessThan(LEVEL_3.enemySpawns.length)
  })

  it('difficulty rises: avg speed and life non-decreasing', () => {
    const avgSpeed = (lv: typeof LEVEL_1) =>
      lv.enemyProfiles.reduce((a, p) => a + p.speed, 0) / lv.enemyProfiles.length
    const avgLife = (lv: typeof LEVEL_1) =>
      lv.enemyProfiles.reduce((a, p) => a + p.maxLife, 0) / lv.enemyProfiles.length
    expect(avgSpeed(LEVEL_2)).toBeGreaterThan(avgSpeed(LEVEL_1))
    expect(avgSpeed(LEVEL_3)).toBeGreaterThan(avgSpeed(LEVEL_2))
    expect(avgLife(LEVEL_3)).toBeGreaterThan(avgLife(LEVEL_1))
  })

  it('behavior variety increases (level3 has camper)', () => {
    const behaviors = new Set(LEVEL_3.enemyProfiles.map((p) => p.behavior))
    expect(behaviors.has('chaser')).toBe(true)
    expect(behaviors.has('hunter')).toBe(true)
    expect(behaviors.has('camper')).toBe(true)
  })

  it('profiles align with spawns', () => {
    for (const lv of LEVELS) {
      expect(lv.enemyProfiles.length).toBe(lv.enemySpawns.length)
      expect(lv.spawnSchedule.length).toBe(lv.enemySpawns.length)
    }
  })

  it('walls are within canvas bounds and have destructible flag', () => {
    for (const lv of LEVELS) {
      for (const w of lv.walls) {
        expect(w.x).toBeGreaterThanOrEqual(0)
        expect(w.y).toBeGreaterThanOrEqual(0)
        expect(w.x + w.w).toBeLessThanOrEqual(CANVAS_WIDTH)
        expect(w.y + w.h).toBeLessThanOrEqual(CANVAS_HEIGHT)
        expect(typeof w.destructible).toBe('boolean')
        expect(w.w % TILE).toBe(0)
      }
    }
  })

  it('each level has destructible and indestructible walls', () => {
    for (const lv of LEVELS) {
      expect(lv.walls.some((w) => w.destructible)).toBe(true)
      expect(lv.walls.some((w) => !w.destructible)).toBe(true)
    }
  })

  it('getLevel clamps out-of-range to first level', () => {
    expect(getLevel(1).index).toBe(1)
    expect(getLevel(99).index).toBe(1)
  })
})
