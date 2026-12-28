import type { GameSnapshot } from '../core/types';

export interface HudElements {
  score: HTMLElement;
  lives: HTMLElement;
  enemies: HTMLElement;
  state: HTMLElement;
  overlay: HTMLElement;
  overlayText: HTMLElement;
}

export class HudRenderer {
  constructor(private els: HudElements) {}

  update(snapshot: GameSnapshot): void {
    this.els.score.textContent = String(snapshot.score);
    this.els.lives.textContent = String(Math.max(0, snapshot.player.hp));
    this.els.enemies.textContent = String(snapshot.enemies.filter((e) => e.alive).length);
    this.els.state.textContent = stateLabel(snapshot.state);

    if (snapshot.state === 'victory') {
      this.els.overlay.style.display = 'flex';
      this.els.overlayText.textContent = '胜利！敌方坦克已全部击毁';
    } else if (snapshot.state === 'defeat') {
      this.els.overlay.style.display = 'flex';
      this.els.overlayText.textContent = '失败！玩家生命已耗尽';
    } else {
      this.els.overlay.style.display = 'none';
    }
  }
}

function stateLabel(state: GameSnapshot['state']): string {
  if (state === 'playing') return '战斗中';
  if (state === 'victory') return '胜利';
  return '失败';
}
