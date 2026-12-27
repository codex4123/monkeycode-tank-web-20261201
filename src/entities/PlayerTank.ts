import { Tank } from './Tank'
import { PLAYER_MAX_LIFE } from '../game/config'

export class PlayerTank extends Tank {
  life = PLAYER_MAX_LIFE
  maxLife = PLAYER_MAX_LIFE

  hit(): boolean {
    this.life -= 1
    if (this.life <= 0) {
      this.life = 0
      this.alive = false
      return true
    }
    return false
  }
}
