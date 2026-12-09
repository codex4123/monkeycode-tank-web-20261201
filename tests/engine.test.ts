import { describe, it, expect } from 'vitest';
import {
  createInitialState,
  start,
  reset,
  movePlayer,
  shoot,
  tick,
  evaluateOutcome,
  SCORE_PER_KILL,
  TARGET_SCORE,
  FIELD_WIDTH,
  FIELD_HEIGHT,
  TANK_SIZE,
  type GameState,
} from '../src/engine/game';

function playing(): GameState {
  const s = createInitialState();
  start(s);
  return s;
}

describe('对局引擎', () => {
  it('初始状态为 ready，分数 0，生命 3，5 辆敌方坦克', () => {
    const s = createInitialState();
    expect(s.phase).toBe('ready');
    expect(s.score).toBe(0);
    expect(s.player.hp).toBe(3);
    expect(s.enemies.length).toBe(5);
  });

  it('start 后进入 playing，且仅从 ready 迁移', () => {
    const s = createInitialState();
    start(s);
    expect(s.phase).toBe('playing');
    s.phase = 'win';
    start(s);
    expect(s.phase).toBe('win');
  });

  it('坦克移动到上边界被截断，不越界', () => {
    const s = playing();
    for (let i = 0; i < 1000; i++) movePlayer(s, 'up');
    expect(s.player.pos.y).toBeGreaterThanOrEqual(0);
    expect(s.player.pos.y).toBeLessThanOrEqual(FIELD_HEIGHT - TANK_SIZE);
  });

  it('坦克移动到左侧边界被截断', () => {
    const s = playing();
    for (let i = 0; i < 1000; i++) movePlayer(s, 'left');
    expect(s.player.pos.x).toBe(0);
  });

  it('ready 状态下移动不生效', () => {
    const s = createInitialState();
    const before = { ...s.player.pos };
    movePlayer(s, 'up');
    expect(s.player.pos).toEqual(before);
  });

  it('射击产生一发玩家炮弹', () => {
    const s = playing();
    shoot(s);
    expect(s.bullets.length).toBe(1);
    expect(s.bullets[0].owner).toBe('player');
  });

  it('炮弹飞出边界后消失，分数不变', () => {
    const s = playing();
    s.player.pos = { x: 300, y: 300 };
    s.player.dir = 'up';
    shoot(s);
    for (let i = 0; i < 200; i++) tick(s);
    expect(s.bullets.length).toBe(0);
    expect(s.score).toBe(0);
  });

  it('命中敌方坦克一次加 100 分并移除该坦克', () => {
    const s = playing();
    const target = s.enemies[0];
    s.player.pos = { x: target.pos.x, y: target.pos.y + 100 };
    s.player.dir = 'up';
    const before = s.enemies.length;
    shoot(s);
    for (let i = 0; i < 60; i++) tick(s);
    expect(s.score).toBe(SCORE_PER_KILL);
    expect(s.enemies.length).toBe(before - 1);
  });

  it('同一敌方坦克不会被重复计分', () => {
    const s = playing();
    const target = s.enemies[0];
    s.player.pos = { x: target.pos.x, y: target.pos.y + 100 };
    s.player.dir = 'up';
    shoot(s);
    for (let i = 0; i < 60; i++) tick(s);
    expect(s.score).toBe(SCORE_PER_KILL);
    shoot(s);
    for (let i = 0; i < 60; i++) tick(s);
    expect(s.score).toBe(SCORE_PER_KILL);
  });

  it('达到目标分判定胜利', () => {
    const s = playing();
    s.score = TARGET_SCORE - SCORE_PER_KILL;
    const target = s.enemies[0];
    s.player.pos = { x: target.pos.x, y: target.pos.y + 100 };
    s.player.dir = 'up';
    shoot(s);
    for (let i = 0; i < 60; i++) tick(s);
    expect(s.score).toBeGreaterThanOrEqual(TARGET_SCORE);
    expect(s.phase).toBe('win');
  });

  it('生命归零判定失败', () => {
    const s = playing();
    s.player.hp = 1;
    s.bullets.push({ id: 'x', pos: { x: s.player.pos.x + 10, y: s.player.pos.y + 10 }, dir: 'up', owner: 'enemy' });
    tick(s);
    expect(s.player.hp).toBeLessThanOrEqual(0);
    expect(s.phase).toBe('lose');
  });

  it('分数达标与生命归零同时发生时输出唯一结果（胜利优先）', () => {
    const s = playing();
    s.score = TARGET_SCORE;
    s.player.hp = 0;
    evaluateOutcome(s);
    expect(s.phase).toBe('win');
  });

  it('结果状态下 tick 不改变结果', () => {
    const s = playing();
    s.phase = 'win';
    const sc = s.score;
    tick(s);
    expect(s.phase).toBe('win');
    expect(s.score).toBe(sc);
  });

  it('结果状态下射击不生效', () => {
    const s = playing();
    s.phase = 'lose';
    shoot(s);
    expect(s.bullets.length).toBe(0);
  });

  it('reset 后分数归零、生命复位、布局复位并进入 playing', () => {
    const s = playing();
    s.score = 400;
    s.player.hp = 1;
    s.enemies = [];
    reset(s);
    expect(s.score).toBe(0);
    expect(s.player.hp).toBe(3);
    expect(s.enemies.length).toBe(5);
    expect(s.phase).toBe('playing');
  });

  it('玩家坐标始终在战场范围内', () => {
    const s = playing();
    movePlayer(s, 'right');
    movePlayer(s, 'down');
    expect(s.player.pos.x).toBeGreaterThanOrEqual(0);
    expect(s.player.pos.x).toBeLessThanOrEqual(FIELD_WIDTH - TANK_SIZE);
    expect(s.player.pos.y).toBeGreaterThanOrEqual(0);
    expect(s.player.pos.y).toBeLessThanOrEqual(FIELD_HEIGHT - TANK_SIZE);
  });
});
