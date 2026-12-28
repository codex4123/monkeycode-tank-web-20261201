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

describe('双向对抗命中', () => {
  let engine: GameEngine;
  beforeEach(() => {
    engine = new GameEngine();
  });

  it('玩家子弹命中敌方，敌方生命扣减', () => {
    const enemy = engine.enemies[0];
    const before = enemy.hp;
    playerBulletAt(engine, 0);
    engine.update(GAME_CONFIG.tickMs, idleInput);
    const after = engine.enemies.find((e) => e.id === enemy.id)!.hp;
    expect(after).toBe(before - GAME_CONFIG.bulletDamage);
  });

  it('连续有效命中可击毁敌方并从战场移除', () => {
    const enemy = engine.enemies[0];
    const id = enemy.id;
    const shots = Math.ceil(GAME_CONFIG.enemyMaxHp / GAME_CONFIG.bulletDamage);
    for (let i = 0; i < shots; i += 1) {
      const idx = engine.enemies.findIndex((e) => e.id === id);
      if (idx < 0) break;
      playerBulletAt(engine, idx);
      engine.update(GAME_CONFIG.tickMs, idleInput);
    }
    expect(engine.enemies.find((e) => e.id === id)).toBeUndefined();
  });

  it('敌方子弹命中玩家，玩家生命扣减', () => {
    const before = engine.player.hp;
    enemyBulletAtPlayer(engine);
    engine.update(GAME_CONFIG.tickMs, idleInput);
    expect(engine.player.hp).toBe(before - GAME_CONFIG.bulletDamage);
  });
});
