import type { GameSnapshot, Tank, Bullet, Effect } from '../core/types';
import { isEffectActive } from '../core/effects';

const COLORS = {
  bg: '#0b0f14',
  grid: '#141b24',
  player: '#3ea6ff',
  playerOutline: '#d6ecff',
  enemy: '#ff5f5f',
  enemyOutline: '#ffd0d0',
  playerBullet: '#ffe066',
  enemyBullet: '#ff9f43',
  obstacle: '#6b7a8f',
  obstacleOutline: '#a7b6c9',
  hitFlash: '#ffffff',
  explosionInner: '#fff1a8',
  explosionOuter: '#ff6b35',
};

export class CanvasRenderer {
  constructor(private ctx: CanvasRenderingContext2D) {}

  draw(snapshot: GameSnapshot): void {
    const { ctx } = this;
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    this.drawGrid();

    for (const o of snapshot.obstacles) {
      ctx.fillStyle = COLORS.obstacle;
      ctx.strokeStyle = COLORS.obstacleOutline;
      ctx.lineWidth = 2;
      ctx.fillRect(o.x, o.y, o.w, o.h);
      ctx.strokeRect(o.x, o.y, o.w, o.h);
    }

    for (const enemy of snapshot.enemies) this.drawTank(enemy, snapshot.now);
    this.drawTank(snapshot.player, snapshot.now);
    for (const bullet of snapshot.bullets) this.drawBullet(bullet);
    for (const effect of snapshot.effects) this.drawEffect(effect, snapshot.now);
  }

  private drawGrid(): void {
    const { ctx } = this;
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    for (let x = 0; x <= ctx.canvas.width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, ctx.canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= ctx.canvas.height; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(ctx.canvas.width, y);
      ctx.stroke();
    }
  }

  private drawTank(tank: Tank, now: number): void {
    if (!tank.alive) return;
    const { ctx } = this;
    const isPlayer = tank.faction === 'player';
    const flashing = tank.lastHitAt !== null && now - tank.lastHitAt < 100;
    ctx.fillStyle = flashing ? COLORS.hitFlash : isPlayer ? COLORS.player : COLORS.enemy;
    ctx.strokeStyle = isPlayer ? COLORS.playerOutline : COLORS.enemyOutline;
    ctx.lineWidth = 3;
    ctx.fillRect(tank.x, tank.y, tank.w, tank.h);
    ctx.strokeRect(tank.x, tank.y, tank.w, tank.h);

    const cx = tank.x + tank.w / 2;
    const cy = tank.y + tank.h / 2;
    ctx.strokeStyle = isPlayer ? COLORS.playerOutline : COLORS.enemyOutline;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    const barrel = tank.w / 2;
    switch (tank.direction) {
      case 'up':
        ctx.lineTo(cx, cy - barrel);
        break;
      case 'down':
        ctx.lineTo(cx, cy + barrel);
        break;
      case 'left':
        ctx.lineTo(cx - barrel, cy);
        break;
      case 'right':
        ctx.lineTo(cx + barrel, cy);
        break;
    }
    ctx.stroke();

    if (isPlayer && now < tank.invincibleUntil) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, tank.w * 0.75, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private drawBullet(bullet: Bullet): void {
    const { ctx } = this;
    ctx.fillStyle = bullet.faction === 'player' ? COLORS.playerBullet : COLORS.enemyBullet;
    ctx.beginPath();
    ctx.arc(bullet.x + bullet.w / 2, bullet.y + bullet.h / 2, bullet.w * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawEffect(effect: Effect, now: number): void {
    if (!isEffectActive(effect, now)) return;
    const { ctx } = this;
    const progress = (now - effect.startedAt) / effect.durationMs;
    if (effect.kind === 'hitFlash') {
      ctx.fillStyle = `rgba(255,255,255,${1 - progress})`;
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, 18 + progress * 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const outer = 40 * (0.4 + progress);
      ctx.fillStyle = COLORS.explosionOuter;
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, outer, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,241,168,${1 - progress})`;
      ctx.beginPath();
      ctx.arc(effect.x, effect.y, outer * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
