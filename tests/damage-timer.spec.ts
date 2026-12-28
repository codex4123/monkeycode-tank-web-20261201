import { describe, it, expect, beforeEach } from 'vitest';
import { GameEngine } from '../src/core/GameEngine';
import { GAME_CONFIG } from '../src/core/config';
import { createBullet } from '../src/core/Tank';
import type { InputState } from '../src/core/types';

const idleInput: InputState = { up: false, down: false, left: false, right: false, fire: false };

function enemyBulletAtPlayer(engine: GameEngine) {
  const p = engine.player;
  const bullet = createBullet(p, engine.now);
  bullet.faction = 'enemy';
  bullet.ownerId = 'enemy-test';
  bullet.x = p.x + p.w / 2 - bullet.w / 2;
  bullet.y = p.y + p.h / 2 - bullet.h / 2;
  bullet.vx = 0;
  bullet.vy = 0;
  engine.bullets.push(bullet);
}

describe('受击无敌计时', () => {
  let engine: GameEngine;
  beforeEach(() => {
    engine = new GameEngine();
  });

  it('保护期内的多次命中最多扣 1 点生命', () => {
    const startHp = engine.player.hp;
    enemyBulletAtPlayer(engine);
    engine.update(GAME_CONFIG.tickMs, idleInput);
    expect(engine.player.hp).toBe(startHp - 1);

    for (let i = 0; i < 5; i += 1) {
      enemyBulletAtPlayer(engine);
      engine.update(GAME_CONFIG.tickMs, idleInput);
    }
    expect(engine.player.hp).toBe(startHp - 1);
  });

  it('无敌到期后可再次受击', () => {
    enemyBulletAtPlayer(engine);
    engine.update(GAME_CONFIG.tickMs, idleInput);
    const hpAfterFirst = engine.player.hp;

    const steps = Math.ceil(GAME_CONFIG.playerInvincibleMs / GAME_CONFIG.tickMs) + 2;
    for (let i = 0; i < steps; i += 1) {
      engine.update(GAME_CONFIG.tickMs, idleInput);
    }

    enemyBulletAtPlayer(engine);
    engine.update(GAME_CONFIG.tickMs, idleInput);
    expect(engine.player.hp).toBe(hpAfterFirst - 1);
  });

  it('受击后设置无敌截止时间为当前时间+1200ms', () => {
    enemyBulletAtPlayer(engine);
    engine.update(GAME_CONFIG.tickMs, idleInput);
    expect(engine.player.invincibleUntil).toBeCloseTo(engine.now + GAME_CONFIG.playerInvincibleMs, 3);
  });
});
