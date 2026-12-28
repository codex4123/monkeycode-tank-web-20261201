import { CONFIG } from '../game/config';
import { vecDirDelta } from '../game/state';
import type { Bullet, Effect, GameState, Tank, Wall } from '../game/types';

export class Renderer {
  private ctx: CanvasRenderingContext2D;

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context 不可用');
    this.ctx = ctx;
    this.canvas.width = CONFIG.width;
    this.canvas.height = CONFIG.height;
  }

  render(state: GameState): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CONFIG.width, CONFIG.height);

    this.drawBackground();
    for (const wall of state.walls) this.drawWall(wall);
    for (const enemy of state.enemies) if (enemy.alive) this.drawTank(enemy);
    if (state.player.alive) this.drawTank(state.player);
    for (const bullet of state.bullets) this.drawBullet(bullet);
    for (const effect of state.effects) this.drawEffect(effect);
  }

  private drawBackground(): void {
    const ctx = this.ctx;
    ctx.fillStyle = CONFIG.colors.background;
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    ctx.strokeStyle = CONFIG.colors.grid;
    ctx.lineWidth = 1;
    const step = 40;
    ctx.beginPath();
    for (let x = 0; x <= CONFIG.width; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CONFIG.height);
    }
    for (let y = 0; y <= CONFIG.height; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(CONFIG.width, y);
    }
    ctx.stroke();
  }

  private drawWall(wall: Wall): void {
    const ctx = this.ctx;
    ctx.fillStyle = CONFIG.colors.wall;
    ctx.fillRect(wall.pos.x, wall.pos.y, wall.w, wall.h);
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 2;
    ctx.strokeRect(wall.pos.x, wall.pos.y, wall.w, wall.h);
  }

  private drawTank(tank: Tank): void {
    const ctx = this.ctx;
    const half = tank.size / 2;
    const color = tank.faction === 'player' ? CONFIG.colors.player : CONFIG.colors.enemy;

    ctx.save();
    ctx.translate(tank.pos.x, tank.pos.y);
    ctx.fillStyle = color;
    ctx.fillRect(-half, -half, tank.size, tank.size);
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.strokeRect(-half, -half, tank.size, tank.size);

    const delta = vecDirDelta(tank.dir);
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(delta.x * (half + 8), delta.y * (half + 8));
    ctx.stroke();

    ctx.fillStyle = '#0b1220';
    ctx.fillRect(-half + 6, -half + 6, 8, 8);
    ctx.fillRect(half - 14, -half + 6, 8, 8);
    ctx.fillRect(-half + 6, half - 14, 8, 8);
    ctx.fillRect(half - 14, half - 14, 8, 8);

    if (tank.faction === 'enemy' && tank.maxHp > 1) {
      ctx.fillStyle = '#fca5a5';
      for (let i = 0; i < tank.hp; i++) {
        ctx.fillRect(-half + i * 8, half + 2, 6, 4);
      }
    }
    ctx.restore();
  }

  private drawBullet(bullet: Bullet): void {
    const ctx = this.ctx;
    ctx.fillStyle = bullet.owner === 'player' ? CONFIG.colors.bulletPlayer : CONFIG.colors.bulletEnemy;
    ctx.beginPath();
    ctx.arc(bullet.pos.x, bullet.pos.y, bullet.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawEffect(effect: Effect): void {
    const ctx = this.ctx;
    const progress = effect.ageMs / effect.durationMs;
    if (effect.kind === 'hit') {
      ctx.strokeStyle = CONFIG.colors.hit;
      ctx.globalAlpha = 1 - progress;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(effect.pos.x, effect.pos.y, 10 + progress * 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = 1 - progress;
      const radius = 16 + progress * 40;
      const gradient = ctx.createRadialGradient(effect.pos.x, effect.pos.y, 4, effect.pos.x, effect.pos.y, radius);
      gradient.addColorStop(0, '#fef08a');
      gradient.addColorStop(0.5, CONFIG.colors.explosion);
      gradient.addColorStop(1, 'rgba(251,113,133,0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(effect.pos.x, effect.pos.y, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}
