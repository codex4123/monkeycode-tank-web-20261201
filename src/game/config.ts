export const BALANCE = {
  playerLives: 5,
  enemyCount: 3,
  enemyFirstFireDelayMs: 2000,
  playerInvincibleMs: 1200,
  enemyHp: 1,
  scorePerKill: 100,
} as const

export const WORLD = {
  width: 960,
  height: 640,
  tile: 40,
} as const

export const TANK = {
  size: 40,
  speed: 150,
  bulletSpeed: 420,
  bulletRadius: 5,
  playerFireCooldownMs: 320,
  enemyFireCooldownMs: 1400,
} as const

export type Balance = typeof BALANCE
