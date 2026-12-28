export const CONFIG = {
  width: 1280,
  height: 720,

  stepMs: 16,

  player: {
    size: 40,
    speed: 180,
    hp: 3,
    fireCooldownMs: 220,
  },
  enemy: {
    size: 40,
    speed: 90,
    hp: 2,
    fireCooldownMs: 900,
    count: 4,
  },

  bullet: {
    speed: 420,
    radius: 5,
  },

  playerDamage: 1,
  killScore: 100,

  effect: {
    hitMs: 120,
    explosionMs: 320,
  },

  colors: {
    player: '#38bdf8',
    enemy: '#f87171',
    bulletPlayer: '#e0f2fe',
    bulletEnemy: '#fde68a',
    wall: '#475569',
    hit: '#fbbf24',
    explosion: '#fb7185',
    background: '#0f172a',
    grid: '#1e293b',
  },
} as const;

export const PLAYER_START = { x: 120, y: 360 };
export const ENEMY_STARTS: { x: number; y: number }[] = [
  { x: 1100, y: 120 },
  { x: 1140, y: 280 },
  { x: 1100, y: 520 },
  { x: 960, y: 360 },
];
