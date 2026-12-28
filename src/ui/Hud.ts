import type { Game } from '../game/Game';

export class Hud {
  private lifeEl: HTMLElement;
  private scoreEl: HTMLElement;
  private enemyEl: HTMLElement;

  constructor(root: Document) {
    this.lifeEl = root.getElementById('hud-life') as HTMLElement;
    this.scoreEl = root.getElementById('hud-score') as HTMLElement;
    this.enemyEl = root.getElementById('hud-enemy') as HTMLElement;
  }

  update(game: Game): void {
    const { player, score } = game.state;
    this.lifeEl.textContent = String(Math.max(0, player.hp));
    this.scoreEl.textContent = String(score);
    this.enemyEl.textContent = String(game.aliveEnemyCount());
  }
}
