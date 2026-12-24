import { Tank } from './Tank'
import { DIR_VECTORS } from '../game/types'
import { BULLET_SIZE, ENEMY_FIRE_COOLDOWN, ENEMY_SPEED, TANK_SIZE } from '../game/config'
import { Bullet } from './Bullet'

export class EnemyTank extends Tank {
  private decideTimer = 0
  moveTimer = 0

  constructor(x: number, y: number) {
    super({
      x,
      y,
      size: TANK_SIZE,
      speed: ENEMY_SPEED,
      direction: 'down',
      faction: 'enemy',
      maxLife: 1
    })
  }

  fire(): Bullet | null {
    if (!this.canFire() || !this.alive) return null
    this.triggerCooldown(ENEMY_FIRE_COOLDOWN)
    const v = DIR_VECTORS[this.direction]
    const bx = this.centerX + v.x * (this.w / 2) - BULLET_SIZE / 2
    const by = this.centerY + v.y * (this.h / 2) - BULLET_SIZE / 2
    return new Bullet(bx, by, this.direction, 'enemy')
  }

  think(dt: number, target: { x: number; y: number }): void {
    this.decideTimer -= dt * 1000
    this.moveTimer += dt * 1000
    if (this.decideTimer <= 0) {
      this.decideTimer = 900 + Math.random() * 700
      const dx = target.x - this.centerX
      const dy = target.y - this.centerY
      if (Math.abs(dx) > Math.abs(dy)) {
        this.direction = dx > 0 ? 'right' : 'left'
      } else {
        this.direction = dy > 0 ? 'down' : 'up'
      }
    }
  }
}
