import type { Game } from '../game/Game';

export class Overlay {
  private root: HTMLElement;
  private title: HTMLElement;

  constructor(doc: Document, onRestart: () => void) {
    this.root = doc.getElementById('overlay') as HTMLElement;
    this.title = doc.getElementById('overlay-title') as HTMLElement;
    const restartBtn = doc.getElementById('restart-btn') as HTMLButtonElement;
    restartBtn.addEventListener('click', onRestart);
  }

  update(game: Game): void {
    const outcome = game.state.outcome;
    if (outcome === 'running') {
      this.root.classList.add('hidden');
      return;
    }
    this.root.classList.remove('hidden');
    this.title.textContent = outcome === 'victory' ? '胜利！全部敌方已击毁' : '失败：坦克被摧毁';
  }
}
