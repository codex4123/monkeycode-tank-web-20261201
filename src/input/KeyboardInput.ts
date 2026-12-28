import type { InputState } from '../core/types';

export class KeyboardInput {
  private state: InputState = { up: false, down: false, left: false, right: false, fire: false };
  private fireQueued = false;
  private restartQueued = false;

  constructor() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    switch (e.code) {
      case 'ArrowUp':
      case 'KeyW':
        this.state.up = true;
        e.preventDefault();
        break;
      case 'ArrowDown':
      case 'KeyS':
        this.state.down = true;
        e.preventDefault();
        break;
      case 'ArrowLeft':
      case 'KeyA':
        this.state.left = true;
        e.preventDefault();
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.state.right = true;
        e.preventDefault();
        break;
      case 'Space':
        if (!this.state.fire) this.fireQueued = true;
        this.state.fire = true;
        e.preventDefault();
        break;
      case 'KeyR':
        this.restartQueued = true;
        break;
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    switch (e.code) {
      case 'ArrowUp':
      case 'KeyW':
        this.state.up = false;
        break;
      case 'ArrowDown':
      case 'KeyS':
        this.state.down = false;
        break;
      case 'ArrowLeft':
      case 'KeyA':
        this.state.left = false;
        break;
      case 'ArrowRight':
      case 'KeyD':
        this.state.right = false;
        break;
      case 'Space':
        this.state.fire = false;
        break;
    }
  };

  getState(): InputState {
    return { ...this.state };
  }

  consumeFire(): boolean {
    const fired = this.fireQueued;
    this.fireQueued = false;
    return fired;
  }

  consumeRestart(): boolean {
    const r = this.restartQueued;
    this.restartQueued = false;
    return r;
  }

  queueRestart(): void {
    this.restartQueued = true;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
  }
}
