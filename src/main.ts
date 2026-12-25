import { World } from './game/World'
import { Renderer } from './game/Renderer'
import { Input } from './game/Input'
import { Overlay, Hud } from './ui/Overlay'
import { FIXED_DT } from './game/config'

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement
const renderer = new Renderer(canvas)
const world = new World()
const input = new Input()
const overlay = new Overlay()
const hud = new Hud()

let lastTime = performance.now()
let accumulator = 0

function handleStartOrRestart(): void {
  if (world.state.isOver()) {
    world.reset()
    world.start()
    overlay.hide()
  } else if (world.state.value === 'Ready') {
    world.start()
    overlay.hide()
  }
}

overlay.onButton = handleStartOrRestart
overlay.show('Ready', 0)

function frame(now: number): void {
  const elapsed = Math.min((now - lastTime) / 1000, 0.25)
  lastTime = now
  accumulator += elapsed

  if (input.consumeStart()) {
    handleStartOrRestart()
  }
  if (input.consumeRestart()) {
    world.reset()
    overlay.show(world.state.value, world.score)
  }

  const snapshot = { direction: input.direction, firing: input.firing }

  while (accumulator >= FIXED_DT) {
    world.update(FIXED_DT, snapshot)
    accumulator -= FIXED_DT
  }

  renderer.render(world)
  hud.update(world.remainingEnemies, world.score, world.playerLife)

  if (world.state.isOver()) {
    overlay.show(world.state.value, world.score)
  } else if (world.state.value === 'Ready') {
    overlay.show('Ready', world.score)
  } else {
    overlay.hide()
  }

  requestAnimationFrame(frame)
}

requestAnimationFrame(frame)

declare global {
  interface Window {
    __TANK_READY__: boolean
    __TANK_DEBUG__: () => {
      openElapsedMs: number
      baseHp: number
      playerLife: number
      enemyActiveCount: number
      state: string
    }
  }
}
window.__TANK_READY__ = true
window.__TANK_DEBUG__ = () => world.debugSnapshot()
