import { GameEngine } from './core/GameEngine';
import { GAME_CONFIG } from './core/config';
import { CanvasRenderer } from './render/CanvasRenderer';
import { HudRenderer } from './render/HudRenderer';
import { KeyboardInput } from './input/KeyboardInput';

const canvas = document.getElementById('game') as HTMLCanvasElement;
canvas.width = GAME_CONFIG.worldWidth;
canvas.height = GAME_CONFIG.worldHeight;
const ctx = canvas.getContext('2d');
if (!ctx) throw new Error('无法获取 Canvas 上下文');

const renderer = new CanvasRenderer(ctx);
const input = new KeyboardInput();
const engine = new GameEngine();

const hud = new HudRenderer({
  score: document.getElementById('hud-score')!,
  lives: document.getElementById('hud-lives')!,
  enemies: document.getElementById('hud-enemies')!,
  state: document.getElementById('hud-state')!,
  overlay: document.getElementById('overlay')!,
  overlayText: document.getElementById('overlay-text')!,
});

const restartBtn = document.getElementById('restart-btn')!;
restartBtn.addEventListener('click', () => input.queueRestart());

let last = performance.now();

function tick(frameTime: number): void {
  const rawDt = frameTime - last;
  last = frameTime;
  const dt = Math.min(rawDt, 50);

  if (input.consumeRestart()) {
    engine.restart();
  }

  const inputState = input.getState();
  engine.update(dt, inputState);
  if (input.consumeFire()) {
    engine.playerFire();
  }

  const snap = engine.snapshot();
  renderer.draw(snap);
  hud.update(snap);

  requestAnimationFrame(tick);
}

requestAnimationFrame(tick);
