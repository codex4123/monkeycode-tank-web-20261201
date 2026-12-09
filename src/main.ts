import {
  createInitialState,
  start,
  reset,
  movePlayer,
  shoot,
  tick,
  type GameState,
  type Dir,
  FIELD_WIDTH,
  FIELD_HEIGHT,
  TANK_SIZE,
} from './engine/game';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const scoreEl = document.getElementById('score')!;
const hpEl = document.getElementById('hp')!;
const overlay = document.getElementById('overlay')!;
const overlayText = document.getElementById('overlay-text')!;
const restartBtn = document.getElementById('restart') as HTMLButtonElement;

canvas.width = FIELD_WIDTH;
canvas.height = FIELD_HEIGHT;

let state: GameState = createInitialState();

function drawTank(x: number, y: number, color: string, dir: Dir): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, TANK_SIZE, TANK_SIZE);
  ctx.fillStyle = '#000';
  const cx = x + TANK_SIZE / 2;
  const cy = y + TANK_SIZE / 2;
  const len = TANK_SIZE / 2;
  ctx.beginPath();
  if (dir === 'up') ctx.rect(cx - 2, y - len + 4, 4, len);
  else if (dir === 'down') ctx.rect(cx - 2, cy, 4, len);
  else if (dir === 'left') ctx.rect(x - len + 4, cy - 2, len, 4);
  else ctx.rect(cx, cy - 2, len, 4);
  ctx.fill();
}

function render(): void {
  ctx.fillStyle = '#101418';
  ctx.fillRect(0, 0, FIELD_WIDTH, FIELD_HEIGHT);

  ctx.fillStyle = '#3a3f45';
  for (const o of state.obstacles) {
    ctx.fillRect(o.pos.x, o.pos.y, o.w, o.h);
  }

  for (const e of state.enemies) {
    drawTank(e.pos.x, e.pos.y, '#c0392b', e.dir);
  }
  if (state.player.alive) {
    drawTank(state.player.pos.x, state.player.pos.y, '#27ae60', state.player.dir);
  }
  ctx.fillStyle = '#f1c40f';
  for (const b of state.bullets) {
    ctx.fillRect(b.pos.x - 2, b.pos.y - 2, 4, 4);
  }

  scoreEl.textContent = String(state.score);
  hpEl.textContent = String(state.player.hp);

  if (state.phase === 'ready') {
    overlay.classList.remove('hidden');
    overlayText.textContent = '按「开始游戏」或空格键开始';
  } else if (state.phase === 'win') {
    overlay.classList.remove('hidden');
    overlayText.textContent = '胜利！敌军已全灭';
  } else if (state.phase === 'lose') {
    overlay.classList.remove('hidden');
    overlayText.textContent = '失败！生命归零';
  } else {
    overlay.classList.add('hidden');
  }
}

state = createInitialState();

const KEY_DIR: Record<string, Dir> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

window.addEventListener('keydown', (e) => {
  if (e.key === ' ') {
    e.preventDefault();
    if (state.phase === 'ready') start(state);
    else if (state.phase === 'playing') shoot(state);
    else reset(state);
    return;
  }
  if (state.phase !== 'playing') {
    if ((state.phase === 'win' || state.phase === 'lose') && e.key === 'Enter') reset(state);
    return;
  }
  const dir = KEY_DIR[e.key];
  if (dir) {
    e.preventDefault();
    movePlayer(state, dir);
  }
});

restartBtn.addEventListener('click', () => {
  if (state.phase === 'ready') start(state);
  else reset(state);
});

let last = performance.now();
let acc = 0;
const STEP = 1000 / 60;

function frame(now: number): void {
  const delta = now - last;
  last = now;
  acc += delta;
  if (acc > 200) acc = 200;
  while (acc >= STEP) {
    tick(state);
    acc -= STEP;
  }
  render();
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    last = performance.now();
    acc = 0;
  }
});

requestAnimationFrame(frame);
