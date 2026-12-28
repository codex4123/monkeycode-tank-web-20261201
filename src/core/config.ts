export const GAME_CONFIG = {
  playerLives: 5,
  maxEnemyTanks: 3,
  enemyFirstFireDelayMs: 2000,
  playerInvincibleMs: 1200,
  scorePerKill: 100,
  hitFlashMs: 100,
  explosionMs: 300,
  enemyMaxHp: 3,
  playerMaxHp: 5,
  bulletDamage: 1,
  tickMs: 1000 / 60,
  worldWidth: 800,
  worldHeight: 600,
  tankSize: 36,
  bulletSize: 6,
  bulletSpeed: 4,
  playerSpeed: 2.4,
  enemyFireIntervalMs: 1400,
  enemyBulletSpeed: 3,
} as const;

export type GameConfig = typeof GAME_CONFIG;
