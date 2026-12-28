import { describe, it, expect } from 'vitest';
import { Game } from '../src/game/Game';
import { CONFIG } from '../src/game/config';
import type { InputIntent, Tank } from '../src/game/types';

const noInput: InputIntent = { dirs: new Set(), firing: false };

function run(game: Game, ms: number, intent: InputIntent = noInput): void {
  const steps = Math.round(ms / CONFIG.stepMs);
  for (let i = 0; i < steps; i++) game.update(CONFIG.stepMs, intent);
}

function fragileEnemy(game: Game): Tank {
  const enemy = game.makeEnemyFragile(0);
  if (!enemy) throw new Error('无可用敌人');
  return enemy;
}

// 把敌方坦克移动到玩家正左方以便一发命中，便于确定性测试
function lineUpEnemy(game: Game, enemy: Tank): void {
  game.state.enemies.forEach((e) => {
    if (e.id !== enemy.id) {
      e.alive = false;
    }
  });
  // 仅保留 1 个敌人，避免全灭判定干扰；将其放在玩家正右侧同一行
  enemy.pos = { x: game.state.player.pos.x + 80, y: game.state.player.pos.y };
}

describe('Game 基础', () => {
  it('初始化状态正确', () => {
    const game = new Game();
    expect(game.state.outcome).toBe('running');
    expect(game.state.score).toBe(0);
    expect(game.state.player.hp).toBe(CONFIG.player.hp);
    expect(game.aliveEnemyCount()).toBe(CONFIG.enemy.count);
  });

  it('100ms 内响应移动并在松键后停止', () => {
    const game = new Game();
    const startX = game.state.player.pos.x;
    run(game, 96, { dirs: new Set(['right']), firing: false });
    expect(game.state.player.pos.x).toBeGreaterThan(startX);

    const stoppedX = game.state.player.pos.x;
    run(game, 96, noInput);
    expect(game.state.player.pos.x).toBe(stoppedX);
  });

  it('开火与移动可并行', () => {
    const game = new Game();
    const startX = game.state.player.pos.x;
    run(game, 32, { dirs: new Set(['right']), firing: true });
    expect(game.state.bullets.length).toBeGreaterThan(0);
    expect(game.state.player.pos.x).toBeGreaterThan(startX);
  });
});

describe('伤害与击毁战果', () => {
  it('命中未击毁：仅减血并出现 hit 特效', () => {
    const game = new Game();
    const enemy = fragileEnemy(game);
    enemy.hp = 2;
    lineUpEnemy(game, enemy);

    run(game, 200);
    const player = game.state.player;
    player.pos = { x: enemy.pos.x - 80, y: enemy.pos.y };
    const bullet = {
      id: 'test-bullet',
      owner: 'player' as const,
      pos: { x: enemy.pos.x - 40, y: enemy.pos.y },
      dir: 'right' as const,
      speed: CONFIG.bullet.speed,
      radius: CONFIG.bullet.radius,
      alive: true,
    };
    game.state.bullets.push(bullet);
    run(game, CONFIG.stepMs * 6);

    expect(enemy.alive).toBe(true);
    expect(enemy.hp).toBe(1);
    const hit = game.state.effects.find((e) => e.kind === 'hit');
    expect(hit).toBeDefined();
  });

  it('击毁敌方：移除、存活-1、得分增加、explosion 特效更持久', () => {
    const game = new Game();
    const enemy = fragileEnemy(game);
    lineUpEnemy(game, enemy);
    const before = game.aliveEnemyCount();
    const scoreBefore = game.state.score;

    const player = game.state.player;
    player.pos = { x: enemy.pos.x - 120, y: enemy.pos.y };
    player.dir = 'right';
    game.state.bullets.push({
      id: 'kill-bullet',
      owner: 'player',
      pos: { x: enemy.pos.x - 40, y: enemy.pos.y },
      dir: 'right',
      speed: CONFIG.bullet.speed,
      radius: CONFIG.bullet.radius,
      alive: true,
    });
    run(game, CONFIG.stepMs * 10);

    expect(enemy.alive).toBe(false);
    expect(game.aliveEnemyCount()).toBe(before - 1);
    expect(game.state.score).toBe(scoreBefore + CONFIG.killScore);

    const explosion = game.state.effects.find((e) => e.kind === 'explosion');
    expect(explosion).toBeDefined();
    expect(explosion!.durationMs).toBeGreaterThan(200);
    expect(explosion!.durationMs).toBeGreaterThan(CONFIG.effect.hitMs);
    expect(explosion!.pos).toEqual({ x: enemy.pos.x, y: enemy.pos.y });
  });

  it('敌方命中玩家：生命减少，归零则失败且不可控', () => {
    const game = new Game();
    const player = game.state.player;
    game.state.enemies.forEach((e, i) => {
      if (i > 0) e.alive = false;
    });
    const enemy = game.state.enemies[0];
    enemy.pos = { x: player.pos.x + 100, y: player.pos.y };

    const hpStart = player.hp;
    const bullet = {
      id: 'enemy-bullet',
      owner: 'enemy' as const,
      pos: { x: player.pos.x + 20, y: player.pos.y },
      dir: 'left' as const,
      speed: CONFIG.bullet.speed,
      radius: CONFIG.bullet.radius,
      alive: true,
    };
    game.state.bullets.push(bullet);
    run(game, CONFIG.stepMs * 6);
    expect(player.hp).toBe(hpStart - 1);

    player.hp = 1;
    game.state.bullets.push({ ...bullet, id: 'enemy-bullet-2' });
    run(game, CONFIG.stepMs * 6);
    expect(player.hp).toBe(0);
    expect(game.state.outcome).toBe('defeat');
    expect(player.controllable).toBe(false);
  });

  it('全灭敌方进入胜利', () => {
    const game = new Game();
    game.state.enemies.forEach((e) => {
      e.alive = false;
    });
    run(game, CONFIG.stepMs);
    expect(game.state.outcome).toBe('victory');
  });
});

describe('重开无残留', () => {
  it('reset 复位全部状态并清空炮弹与特效', () => {
    const game = new Game();
    game.state.score = 500;
    game.state.bullets.push({
      id: 'b',
      owner: 'player',
      pos: { x: 0, y: 0 },
      dir: 'right',
      speed: 1,
      radius: 1,
      alive: true,
    });
    game.state.effects.push({ id: 'e', kind: 'explosion', pos: { x: 0, y: 0 }, ageMs: 0, durationMs: 100 });
    game.state.player.hp = 0;
    game.state.outcome = 'defeat';

    game.reset();

    expect(game.state.outcome).toBe('running');
    expect(game.state.score).toBe(0);
    expect(game.state.player.hp).toBe(CONFIG.player.hp);
    expect(game.state.player.controllable).toBe(true);
    expect(game.aliveEnemyCount()).toBe(CONFIG.enemy.count);
    expect(game.state.bullets).toHaveLength(0);
    expect(game.state.effects).toHaveLength(0);
  });
});
