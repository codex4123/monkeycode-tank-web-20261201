import assert from "node:assert/strict";
import test from "node:test";
import { gameOutcome, intersects, nextLives, nextScore } from "../src/rules.js";

test("敌军被击毁后增加 100 分", () => assert.equal(nextScore(400), 500));
test("生命值最低保持为零", () => assert.equal(nextLives(0), 0));
test("达到 500 分进入胜利状态", () => assert.equal(gameOutcome(500, 1), "won"));
test("生命归零进入失败状态", () => assert.equal(gameOutcome(200, 0), "lost"));
test("矩形碰撞能够区分命中与未命中", () => {
  assert.equal(intersects({ x: 0, y: 0, width: 10, height: 10 }, { x: 5, y: 5, width: 10, height: 10 }), true);
  assert.equal(intersects({ x: 0, y: 0, width: 10, height: 10 }, { x: 20, y: 20, width: 10, height: 10 }), false);
});
