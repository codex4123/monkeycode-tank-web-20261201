import { describe, it, expect, beforeEach } from 'vitest'
import { Game } from '../src/game/Game'
import { BALANCE } from '../src/game/config'

function makeGame() {
  let t = 0
  const game = new Game({ now: () => t })
  return {
    game,
    advance(ms: number) {
      t += ms
    },
    setTime(v: number) {
      t = v
    },
  }
}

describe('战斗状态机（AC4/AC5）', () => {
  let h: ReturnType<typeof makeGame>
  beforeEach(() => {
    h = makeGame()
  })

  it('初始状态：得分 0，生命 5，敌方 3，playing', () => {
    const s = h.game.snapshot()
    expect(s.score).toBe(0)
    expect(s.lives).toBe(BALANCE.playerLives)
    expect(s.enemiesRemaining).toBe(3)
    expect(s.phase).toBe('playing')
  })

  it('我方击毁敌方：得分 +100，敌方剩余 -1', () => {
    const enemy = h.game.enemies[0]
    h.game.bullets.push({ x: enemy.centerX, y: enemy.centerY, dir: 'up', faction: 'player', alive: true, radius: 5, update() {} } as any)
    h.game.update(0)
    const s = h.game.snapshot()
    expect(s.score).toBe(100)
    expect(s.enemiesRemaining).toBe(2)
  })

  it('击毁全部敌方后进入 victory', () => {
    for (const enemy of h.game.enemies) {
      h.game.bullets.push({ x: enemy.centerX, y: enemy.centerY, dir: 'up', faction: 'player', alive: true, radius: 5, update() {} } as any)
      h.game.update(0)
    }
    const s = h.game.snapshot()
    expect(s.enemiesRemaining).toBe(0)
    expect(s.phase).toBe('victory')
  })

  it('敌方命中：生命下降', () => {
    h.setTime(BALANCE.playerInvincibleMs + 10)
    const player = h.game.player
    const enemy = h.game.enemies[0]
    enemy.x = player.x
    enemy.y = player.y + 40
    enemy.setDirection('up')
    enemy.cooldownUntil = 0
    h.game.enemyFirstFireAt = 0
    h.game.bullets.push(enemy.fire(1500, 'enemy'))
    for (let i = 0; i < 40; i++) h.game.update(16)
    expect(h.game.snapshot().lives).toBeLessThan(BALANCE.playerLives)
  })

  it('无敌期内不扣血', () => {
    h.setTime(1000)
    const player = h.game.player
    const enemy = h.game.enemies[0]
    enemy.x = player.x
    enemy.y = player.y + 40
    enemy.setDirection('up')
    h.game.bullets.push(enemy.fire(1000, 'enemy'))
    for (let i = 0; i < 40; i++) h.game.update(16)
    expect(h.game.snapshot().lives).toBe(BALANCE.playerLives)
  })

  it('生命归零后进入 gameover，并且 reset 完整复位', () => {
    let guard = 0
    while (h.game.snapshot().phase === 'playing' && guard < 20) {
      const nextInvincible = h.game.player.invincibleUntil + 1
      h.setTime(nextInvincible)
      const enemy = h.game.enemies[0]
      const player = h.game.player
      enemy.x = player.x
      enemy.y = player.y + 40
      enemy.setDirection('up')
      h.game.bullets.push(enemy.fire(nextInvincible, 'enemy'))
      for (let i = 0; i < 40; i++) h.game.update(16)
      guard++
    }
    expect(h.game.snapshot().phase).toBe('gameover')
    expect(h.game.snapshot().lives).toBe(0)

    h.game.reset()
    const s = h.game.snapshot()
    expect(s.score).toBe(0)
    expect(s.lives).toBe(BALANCE.playerLives)
    expect(s.enemiesRemaining).toBe(BALANCE.enemyCount)
    expect(s.phase).toBe('playing')
  })

  it('敌方首火延后：2 秒内无敌方炮弹', () => {
    for (let i = 0; i < 100; i++) {
      h.game.update(16)
    }
    const enemyBullets = h.game.bullets.filter((b) => b.faction === 'enemy')
    expect(enemyBullets.length).toBe(0)
  })
})
