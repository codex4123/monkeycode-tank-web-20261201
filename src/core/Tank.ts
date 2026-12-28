import { GAME_CONFIG } from './config';
import type { Bullet, Direction, Faction, Tank } from './types';
import { nextId } from './rules';

export function createPlayer(x: number, y: number): Tank {
  return {
    id: 'player',
    faction: 'player',
    x,
    y,
    w: GAME_CONFIG.tankSize,
    h: GAME_CONFIG.tankSize,
    hp: GAME_CONFIG.playerLives,
    direction: 'up',
    invincibleUntil: 0,
    lastHitAt: null,
    alive: true,
  };
}

export function createEnemy(x: number, y: number): Tank {
  return {
    id: nextId('enemy'),
    faction: 'enemy',
    x,
    y,
    w: GAME_CONFIG.tankSize,
    h: GAME_CONFIG.tankSize,
    hp: GAME_CONFIG.enemyMaxHp,
    direction: 'down',
    invincibleUntil: 0,
    lastHitAt: null,
    alive: true,
  };
}

export function createBullet(tank: Tank, now: number): Bullet {
  const size = GAME_CONFIG.bulletSize;
  const speed = tank.faction === 'player' ? GAME_CONFIG.bulletSpeed : GAME_CONFIG.enemyBulletSpeed;
  const centerX = tank.x + tank.w / 2 - size / 2;
  const centerY = tank.y + tank.h / 2 - size / 2;
  let vx = 0;
  let vy = 0;
  let x = centerX;
  let y = centerY;
  switch (tank.direction) {
    case 'up':
      vy = -speed;
      y = tank.y - size;
      break;
    case 'down':
      vy = speed;
      y = tank.y + tank.h;
      break;
    case 'left':
      vx = -speed;
      x = tank.x - size;
      break;
    case 'right':
      vx = speed;
      x = tank.x + tank.w;
      break;
  }
  void now;
  return {
    id: nextId('bullet'),
    faction: tank.faction,
    ownerId: tank.id,
    x,
    y,
    w: size,
    h: size,
    vx,
    vy,
    alive: true,
  };
}

export function directionVector(dir: Direction): { vx: number; vy: number } {
  switch (dir) {
    case 'up':
      return { vx: 0, vy: -1 };
    case 'down':
      return { vx: 0, vy: 1 };
    case 'left':
      return { vx: -1, vy: 0 };
    case 'right':
      return { vx: 1, vy: 0 };
  }
}

export function factionOf(tank: Tank): Faction {
  return tank.faction;
}
