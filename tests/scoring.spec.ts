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

function killEnemyAtIndex(engine: GameEngine, id: string): void {
  const shots = Math.ceil(GAME_CONFIG.enemyMaxHp / GAME_CONFIG.bulletDamage);
  for (let i = 0; i < shots; i += 1) {
    const idx = engine.enemies.findIndex((e) => e.id === id);
    if (idx < 0) break;
    playerBulletAt(engine, idx);
    engine.update(GAME_CONFIG.tickMs, idleInput);
  }
}

describe('击毁计分与胜负结算', () => {
  let engine: GameEngine;
  beforeEach(() => {
    engine = new GameEngine();
  });

  it('一次击毁：得分 +100，剩余敌方 -1，下一帧快照即时更新', () => {
    const before = engine.snapshot();
    expect(before.score).toBe(0);
    expect(before.enemies.length).toBe(GAME_CONFIG.maxEnemyTanks);

    killEnemyAtIndex(engine, engine.enemies[0].id);

    const after = engine.snapshot();
    expect(after.score).toBe(GAME_CONFIG.scorePerKill);
    expect(after.enemies.length).toBe(GAME_CONFIG.maxEnemyTanks - 1);
    expect(engine.getRemainingEnemies()).toBe(GAME_CONFIG.maxEnemyTanks - 1);
  });

  it('最终击毁：得分累加，剩余敌方归零，触发胜利结算并暂停', () => {
    const ids = engine.enemies.map((e) => e.id);
    for (const id of ids) {
      killEnemyAtIndex(engine, id);
    }
    const snap = engine.snapshot();
    expect(snap.enemies.length).toBe(0);
    expect(snap.score).toBe(GAME_CONFIG.scorePerKill * GAME_CONFIG.maxEnemyTanks);
    expect(snap.state).toBe('victory');

    const scoreAfterWin = engine.score;
    engine.update(GAME_CONFIG.tickMs, idleInput);
    expect(engine.score).toBe(scoreAfterWin);
  });

  it('玩家阵亡：生命归零，触发失败结算并暂停', () => {
    const lives = GAME_CONFIG.playerLives;
    for (let i = 0; i < lives; i += 1) {
      enemyBulletAtPlayer(engine);
      engine.update(GAME_CONFIG.tickMs, idleInput);
      const steps = Math.ceil(GAME_CONFIG.playerInvincibleMs / GAME_CONFIG.tickMs) + 2;
      for (let s = 0; s < steps; s += 1) {
        engine.update(GAME_CONFIG.tickMs, idleInput);
      }
    }
    const snap = engine.snapshot();
    expect(snap.player.hp).toBe(0);
    expect(snap.state).toBe('defeat');
  });
});
