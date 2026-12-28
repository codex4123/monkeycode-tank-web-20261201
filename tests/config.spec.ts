import { describe, it, expect } from 'vitest';
import { GAME_CONFIG } from '../src/core/config';

describe('配置中心阈值断言', () => {
  it('玩家初始生命为 5', () => {
    expect(GAME_CONFIG.playerLives).toBe(5);
    expect(GAME_CONFIG.playerMaxHp).toBe(5);
  });

  it('同时在场敌方坦克上限为 3', () => {
    expect(GAME_CONFIG.maxEnemyTanks).toBe(3);
  });

  it('敌方首次开火延迟至少 2000ms', () => {
    expect(GAME_CONFIG.enemyFirstFireDelayMs).toBeGreaterThanOrEqual(2000);
  });

  it('玩家受击后无敌保护至少 1200ms', () => {
    expect(GAME_CONFIG.playerInvincibleMs).toBeGreaterThanOrEqual(1200);
  });

  it('每次击毁得分为 100', () => {
    expect(GAME_CONFIG.scorePerKill).toBe(100);
  });

  it('受击闪烁至少 100ms', () => {
    expect(GAME_CONFIG.hitFlashMs).toBeGreaterThanOrEqual(100);
  });

  it('爆炸动画至少 300ms', () => {
    expect(GAME_CONFIG.explosionMs).toBeGreaterThanOrEqual(300);
  });
});
