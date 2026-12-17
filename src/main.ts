import { CANVAS_HEIGHT, CANVAS_WIDTH } from './game/constants';
import type { GameStateSnapshot, World } from './game/types';
import { createIdleWorld, createInitialWorld, getSnapshot, update } from './game/world';
import { createInput } from './input';
import { render } from './render';

declare global {
  interface Window {
    __gameState: GameStateSnapshot;
  }
}

function showFatalError(message: string): void {
  const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#111827';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.fillStyle = '#f9fafb';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(message, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
    }
  }
}

function bootstrap(): void {
  const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
  const startButton = document.querySelector<HTMLButtonElement>('#start-button');
  const ctx = canvas?.getContext('2d');

  if (!canvas || !ctx || !startButton) {
    return;
  }

  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  let world: World = createIdleWorld();
  let errorMessage: string | null = null;
  const input = createInput(window);

  const publishState = (): void => {
    window.__gameState = getSnapshot(world);
  };

  const publishOverlay = (): void => {
    const overlay = document.querySelector<HTMLElement>('#overlay');
    if (!overlay) {
      return;
    }
    overlay.textContent = `状态：${world.status} · 得分：${world.score} · 生命：${world.lives}`;
  };

  const draw = (): void => {
    render(ctx, world, errorMessage);
    publishState();
    publishOverlay();
  };

  const startGame = (): void => {
    world = createInitialWorld('playing');
    errorMessage = null;
    draw();
  };

  startButton.addEventListener('click', startGame);

  window.addEventListener('error', (event) => {
    errorMessage = `运行异常：${event.message || '未知错误'}`;
    draw();
  });

  window.addEventListener('unhandledrejection', () => {
    errorMessage = '运行异常，请刷新重试';
    draw();
  });

  const loop = (now: number): void => {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(world, input.getState(), dt);
    draw();
    requestAnimationFrame(loop);
  };

  let lastTime = performance.now();
  // 首帧立即绘制，避免白屏
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener('DOMContentLoaded', () => {
  try {
    bootstrap();
  } catch (error) {
    const message = error instanceof Error ? error.message : '未知错误';
    showFatalError(`加载失败，请刷新重试（${message}）`);
  }
});
