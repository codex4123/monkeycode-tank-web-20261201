export interface KeyState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  fire: boolean;
}

const KEY_MAP: Record<string, keyof KeyState> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Space: 'fire',
};

export interface InputBinding {
  getState(): KeyState;
  dispose(): void;
}

export function createInput(target: Window = window): InputBinding {
  const state: KeyState = { up: false, down: false, left: false, right: false, fire: false };
  // 短按脉冲缓冲：keydown 与 keyup 落入同一帧时，确保射击动作仍能被下一帧消费一次
  let firePulse = false;

  const onKey = (pressed: boolean) => (event: KeyboardEvent) => {
    const action = KEY_MAP[event.code === '' ? event.key : event.code];
    if (!action) {
      return;
    }
    if (action === 'fire' && pressed) {
      firePulse = true;
    }
    state[action] = pressed;
    event.preventDefault();
  };

  const onKeyDown = onKey(true);
  const onKeyUp = onKey(false);

  target.addEventListener('keydown', onKeyDown);
  target.addEventListener('keyup', onKeyUp);

  return {
    getState: () => {
      const snapshot = { ...state };
      if (firePulse) {
        snapshot.fire = true;
        firePulse = false;
      }
      return snapshot;
    },
    dispose() {
      target.removeEventListener('keydown', onKeyDown);
      target.removeEventListener('keyup', onKeyUp);
    },
  };
}
