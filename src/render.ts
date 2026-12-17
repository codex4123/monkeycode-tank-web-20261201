import { CANVAS_HEIGHT, CANVAS_WIDTH, HUD_HEIGHT } from './game/constants';
import type { World } from './game/types';

function drawTank(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  dir: string,
  bodyColor: string,
  turretColor: string,
): void {
  ctx.save();
  ctx.fillStyle = bodyColor;
  ctx.fillRect(x, y, size, size);

  ctx.fillStyle = turretColor;
  const turretSize = size / 2;
  ctx.fillRect(x + (size - turretSize) / 2, y + (size - turretSize) / 2, turretSize, turretSize);

  const barrelLength = size / 2;
  const barrelWidth = size / 6;
  ctx.fillStyle = bodyColor;
  switch (dir) {
    case 'up':
      ctx.fillRect(x + size / 2 - barrelWidth / 2, y - barrelLength / 2, barrelWidth, barrelLength);
      break;
    case 'down':
      ctx.fillRect(
        x + size / 2 - barrelWidth / 2,
        y + size - barrelLength / 2,
        barrelWidth,
        barrelLength,
      );
      break;
    case 'left':
      ctx.fillRect(x - barrelLength / 2, y + size / 2 - barrelWidth / 2, barrelLength, barrelWidth);
      break;
    case 'right':
      ctx.fillRect(
        x + size - barrelLength / 2,
        y + size / 2 - barrelWidth / 2,
        barrelLength,
        barrelWidth,
      );
      break;
  }
  ctx.restore();
}

function drawHud(ctx: CanvasRenderingContext2D, world: World): void {
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, CANVAS_WIDTH, HUD_HEIGHT);

  ctx.fillStyle = '#f9fafb';
  ctx.font = 'bold 20px monospace';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(`SCORE: ${world.score}`, 16, HUD_HEIGHT / 2);
  ctx.textAlign = 'right';
  ctx.fillText(`LIVES: ${world.lives}`, CANVAS_WIDTH - 16, HUD_HEIGHT / 2);
  ctx.textAlign = 'left';
}

function drawCenterMessage(ctx: CanvasRenderingContext2D, text: string): void {
  ctx.save();
  ctx.fillStyle = 'rgba(17, 24, 39, 0.65)';
  ctx.fillRect(0, CANVAS_HEIGHT / 2 - 50, CANVAS_WIDTH, 100);
  ctx.fillStyle = '#f9fafb';
  ctx.font = 'bold 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
  ctx.restore();
}

export function render(
  ctx: CanvasRenderingContext2D,
  world: World,
  errorMessage: string | null = null,
): void {
  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1;
  for (let x = 0; x <= CANVAS_WIDTH; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, CANVAS_HEIGHT);
    ctx.stroke();
  }
  for (let y = 0; y <= CANVAS_HEIGHT; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_WIDTH, y);
    ctx.stroke();
  }

  for (const enemy of world.enemies) {
    drawTank(ctx, enemy.pos.x, enemy.pos.y, enemy.size, enemy.dir, '#ef4444', '#fca5a5');
  }

  const { player } = world;
  drawTank(ctx, player.pos.x, player.pos.y, player.size, player.dir, '#22c55e', '#86efac');

  for (const bullet of world.bullets) {
    ctx.fillStyle = bullet.owner === 'player' ? '#fde047' : '#f97316';
    ctx.fillRect(bullet.pos.x, bullet.pos.y, bullet.size, bullet.size);
  }

  drawHud(ctx, world);

  if (world.status === 'idle') {
    drawCenterMessage(ctx, '点击「开始游戏」进入对局');
  } else if (world.status === 'gameover') {
    drawCenterMessage(ctx, '游戏结束 · 点击「开始游戏」重新开始');
  }

  if (errorMessage) {
    drawCenterMessage(ctx, errorMessage);
  }
}
