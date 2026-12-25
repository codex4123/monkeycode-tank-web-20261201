import { Tank } from './Tank'
import { DIR_VECTORS } from '../game/types'
import { BULLET_SIZE, PLAYER_FIRE_COOLDOWN, PLAYER_MAX_LIFE, PLAYER_SPEED, TANK_SIZE } from '../game/config'
import { Bullet } from './Bullet'

export class PlayerTank extends Tank {
  constructor(x: number, y: number) {
    super({
      x,
      y,
      size: TANK_SIZE,
      speed: PLAYER_SPEED,
      direction: 'up',
      faction: 'player',
      maxLife: PLAYER_MAX_LIFE
    })
  }

  fire(): Bullet | null {
    if (!this.canFire() || !this.alive) return null
    this.triggerCooldown(PLAYER_FIRE_COOLDOWN)
    const v = DIR_VECTORS[this.direction]
    const bx = this.centerX + v.x * (this.w / 2) - BULLET_SIZE / 2
    const by = this.centerY + v.y * (this.h / 2) - BULLET_SIZE / 2
    return new Bullet(bx, by, this.direction, 'player')
  }
}
