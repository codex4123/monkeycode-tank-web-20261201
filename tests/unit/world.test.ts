import { describe, expect, it } from 'vitest';
import { CANVAS_WIDTH, HIT_SCORE, INITIAL_LIVES, PLAYER_SIZE } from '../../src/game/constants';
import { createInitialWorld, getSnapshot, handleInput, update } from '../../src/game/world';
import type { InputState } from '../../src/game/types';

const noInput: InputState = { up: false, down: false, left: false, right: false, fire: false };

describe('createInitialWorld', () => {
  it('从确定的初始状态开始对局', () => {
    const world = createInitialWorld('playing');
    expect(world.status).toBe('playing');
    expect(world.score).toBe(0);
    expect(world.lives).toBe(INITIAL_LIVES);
    expect(world.enemies.length).toBe(4);
    expect(world.bullets).toEqual([]);
    expect(world.player.dir).toBe('up');
  });

  it('每次重开结果一致', () => {
    const a = createInitialWorld('playing');
    const b = createInitialWorld('playing');
    expect(getSnapshot(a)).toEqual(getSnapshot(b));
  });
});

describe('handleInput / 移动', () => {
  it('按方向键后玩家坦克坐标发生变化', () => {
    const world = createInitialWorld('playing');
    const before = { ...world.player.pos };
    handleInput(world, { ...noInput, left: true }, 0.1);
    expect(world.player.pos.x).toBeLessThan(before.x);
    expect(world.player.pos.y).toBe(before.y);
    expect(world.player.dir).toBe('left');
  });

  it('玩家坦克不会移出画布边界', () => {
    const world = createInitialWorld('playing');
    handleInput(world, { ...noInput, right: true }, 100);
    expect(world.player.pos.x).toBe(CANVAS_WIDTH - PLAYER_SIZE);
  });

  it('空闲状态不响应输入', () => {
    const world = createInitialWorld('idle');
    const before = { ...world.player.pos };
    handleInput(world, { ...noInput, up: true }, 0.1);
    expect(world.player.pos).toEqual(before);
  });
});

describe('射击与子弹', () => {
  it('按空格产生子弹', () => {
    const world = createInitialWorld('playing');
    handleInput(world, { ...noInput, fire: true }, 0.01);
    expect(world.bullets.length).toBe(1);
    expect(world.bullets[0].owner).toBe('player');
  });

  it('冷却期间不重复发射', () => {
    const world = createInitialWorld('playing');
    handleInput(world, { ...noInput, fire: true }, 0.01);
    handleInput(world, { ...noInput, fire: true }, 0.01);
    expect(world.bullets.length).toBe(1);
  });

  it('子弹位置随时间变化', () => {
    const world = createInitialWorld('playing');
    handleInput(world, { ...noInput, fire: true }, 0.01);
    const firstY = world.bullets[0].pos.y;
    update(world, noInput, 0.05);
    expect(world.bullets[0].pos.y).toBeLessThan(firstY);
  });
});

describe('碰撞与得分', () => {
  it('子弹命中敌人后加分并移除敌人', () => {
    const world = createInitialWorld('playing');
    const target = world.enemies[0];
    world.player.pos.x = target.pos.x;
    world.player.pos.y = target.pos.y + 40;
    world.player.dir = 'up';
    world.player.speed = 0;

    world.bullets.push({
      id: 99,
      pos: { x: target.pos.x + 10, y: target.pos.y + 10 },
      dir: 'up',
      speed: 0,
      owner: 'player',
      size: 6,
    });
    world.nextBulletId = 100;

    const initialEnemies = world.enemies.length;
    update(world, noInput, 0.01);

    expect(world.score).toBe(HIT_SCORE);
    expect(world.enemies.length).toBe(initialEnemies - 1);
  });

  it('玩家被敌方子弹命中后减少生命', () => {
    const world = createInitialWorld('playing');
    const livesBefore = world.lives;
    world.bullets.push({
      id: 77,
      pos: { x: world.player.pos.x + 10, y: world.player.pos.y + 10 },
      dir: 'down',
      speed: 0,
      owner: 'enemy',
      size: 6,
    });

    update(world, noInput, 0.01);
    expect(world.lives).toBe(livesBefore - 1);
  });

  it('生命归零进入 gameover 状态', () => {
    const world = createInitialWorld('playing');
    world.lives = 1;
    world.bullets.push({
      id: 88,
      pos: { x: world.player.pos.x + 10, y: world.player.pos.y + 10 },
      dir: 'down',
      speed: 0,
      owner: 'enemy',
      size: 6,
    });

    update(world, noInput, 0.01);
    expect(world.lives).toBe(0);
    expect(world.status).toBe('gameover');
  });
});
