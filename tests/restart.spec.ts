import { describe, it, expect, beforeEach } from 'vitest';
import { GameEngine } from '../src/core/GameEngine';
import { GAME_CONFIG } from '../src/core/config';
import { createBullet } from '../src/core/Tank';
import type { InputState } from '../src/core/types';

const idleInput: InputState = { up: false, down: false, left: false, right: false, fire: false };

function playerBulletAt(engine: GameEngine, enemyIdx: number) {
  const enemy = engine.enemies[enemyIdx];
  const bullet = createBullet(engine.player, engine.now);
  bullet.faction = 'player';
  bullet.ownerId = engine.player.id;
  bullet.x = enemy.x + enemy.w / 2 - bullet.w / 2;
  bullet.y = enemy.y + enemy.h / 2 - bullet.h / 2;
  bullet.vx = 0;
  bullet.vy = 0;
  engine.bullets.push(bullet);
}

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

function forceVictory(engine: GameEngine): void {
  const shots = Math.ceil(GAME_CONFIG.enemyMaxHp / GAME_CONFIG.bulletDamage);
  while (engine.enemies.length > 0) {
    const id = engine.enemies[0].id;
    for (let i = 0; i < shots; i += 1) {
      const idx = engine.enemies.findIndex((e) => e.id === id);
      if (idx < 0) break;
      playerBulletAt(engine, idx);
      engine.update(GAME_CONFIG.tickMs, idleInput);
    }
  }
}

function forceDefeat(engine: GameEngine): void {
  for (let i = 0; i < GAME_CONFIG.playerLives; i += 1) {
    enemyBulletAtPlayer(engine);
    engine.update(GAME_CONFIG.tickMs, idleInput);
    const steps = Math.ceil(GAME_CONFIG.playerInvincibleMs / GAME_CONFIG.tickMs) + 2;
    for (let s = 0; s < steps; s += 1) {
      engine.update(GAME_CONFIG.tickMs, idleInput);
    }
  }
}

function expectFreshMatch(engine: GameEngine): void {
  const snap = engine.snapshot();
  expect(snap.state).toBe('playing');
  expect(snap.score).toBe(0);
  expect(snap.player.hp).toBe(5);
  expect(snap.enemies.length).toBe(3);
  expect(snap.firstFireAt).toBe(GAME_CONFIG.enemyFirstFireDelayMs);
}

describe('重新开始完整复位', () => {
  let engine: GameEngine;
  beforeEach(() => {
    engine = new GameEngine();
  });

  it('从胜利结算重新开始后完整复位', () => {
    forceVictory(engine);
    expect(engine.snapshot().state).toBe('victory');
    engine.restart();
    expectFreshMatch(engine);
    expect(engine.getRemainingEnemies()).toBe(3);
  });

  it('从失败结算重新开始后完整复位', () => {
    forceDefeat(engine);
    expect(engine.snapshot().state).toBe('defeat');
    engine.restart();
    expectFreshMatch(engine);
  });

  it('重开后战斗恢复运行（逻辑时钟与更新可推进）', () => {
    forceVictory(engine);
    engine.restart();
    const before = engine.now;
    const moving: InputState = { up: true, down: false, left: false, right: false, fire: false };
    engine.update(GAME_CONFIG.tickMs, moving);
    expect(engine.now).toBeGreaterThan(before);
    expect(engine.state).toBe('playing');
  });
});
