import './style.css';
import { Game } from './game/Game';
import { CONFIG } from './game/config';
import { InputSystem } from './systems/InputSystem';
import { Renderer } from './render/Renderer';
import { Hud } from './ui/Hud';
import { Overlay } from './ui/Overlay';

const STEP = CONFIG.stepMs;

const canvas = document.getElementById('game') as HTMLCanvasElement;
const game = new Game();
const input = new InputSystem();
const renderer = new Renderer(canvas);
const hud = new Hud(document);
const overlay = new Overlay(document, () => {
  game.reset();
  input.clear();
  accumulator = 0;
  last = performance.now();
  hud.update(game);
  overlay.update(game);
});

input.attach(window);

let last = performance.now();
let accumulator = 0;

function frame(now: number): void {
  let dt = now - last;
  last = now;
  if (dt > 100) dt = 100;
  accumulator += dt;
  while (accumulator >= STEP) {
    game.update(STEP, input.getIntent());
    accumulator -= STEP;
  }
  renderer.render(game.state);
  hud.update(game);
  overlay.update(game);
  requestAnimationFrame(frame);
}

renderer.render(game.state);
hud.update(game);
overlay.update(game);
requestAnimationFrame(frame);

declare global {
  interface Window {
    __game: Game;
    __marker: string;
    __step: number;
  }
}

window.__game = game;
window.__marker = __WORKFLOW_MARKER__;
window.__step = STEP;
