import type { Direction, InputIntent } from '../game/types';

const KEY_MAP: Record<string, Direction> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};

const FIRE_KEYS = new Set(['Space', 'KeyJ']);

export class InputSystem {
  private pressed = new Set<string>();
  private firing = false;

  attach(target: Window): void {
    target.addEventListener('keydown', this.onKeyDown);
    target.addEventListener('keyup', this.onKeyUp);
    target.addEventListener('blur', this.onBlur);
  }

  clear(): void {
    this.pressed.clear();
    this.firing = false;
  }

  getIntent(): InputIntent {
    const dirs = new Set<Direction>();
    for (const code of this.pressed) {
      const dir = KEY_MAP[code];
      if (dir) dirs.add(dir);
    }
    return { dirs, firing: this.firing };
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (KEY_MAP[e.code] || FIRE_KEYS.has(e.code)) {
      e.preventDefault();
    }
    this.pressed.add(e.code);
    if (FIRE_KEYS.has(e.code)) this.firing = true;
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.pressed.delete(e.code);
    if (FIRE_KEYS.has(e.code)) this.firing = false;
  };

  private onBlur = (): void => {
    this.clear();
  };
}
