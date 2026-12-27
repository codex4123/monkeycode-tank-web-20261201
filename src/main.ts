import { FIXED_DT } from './game/config'
import { World } from './game/World'
import { Renderer } from './ui/Renderer'
import { Hud } from './ui/Hud'
import { Overlay } from './ui/Overlay'
import type { Direction } from './game/types'

declare global {
  interface Window {
    __TANK_READY__?: boolean
    __TANK_GAME__?: {
      world: World
      snapshot: () => ReturnType<World['debugSnapshot']>
    }
  }
}

const world = new World(20261227)
const canvas = document.getElementById('game') as HTMLCanvasElement
const renderer = new Renderer(canvas, world)
const hud = new Hud(world)

function handleAction(): void {
  const state = world.state.state
  if (state === 'Ready') world.start()
  else if (state === 'Paused') world.togglePause()
  else if (state === 'LevelClear') world.state.set('Playing')
  else if (state === 'Win' || state === 'Lose') world.restart()
}

const overlay = new Overlay(world, handleAction)

const pressed = new Set<string>()
window.addEventListener('keydown', (e) => {
  const key = e.key.toLowerCase()
  pressed.add(key)
  if (key === ' ' || key === 'spacebar') {
    e.preventDefault()
    return
  }
  if (key === 'p') world.togglePause()
  if (key === 'enter') handleAction()
})
window.addEventListener('keyup', (e) => {
  pressed.delete(e.key.toLowerCase())
})

function readInput(): { moveDir: Direction | null; fire: boolean } {
  let moveDir: Direction | null = null
  if (pressed.has('arrowup') || pressed.has('w')) moveDir = 'up'
  else if (pressed.has('arrowdown') || pressed.has('s')) moveDir = 'down'
  else if (pressed.has('arrowleft') || pressed.has('a')) moveDir = 'left'
  else if (pressed.has('arrowright') || pressed.has('d')) moveDir = 'right'
  const fire = pressed.has(' ') || pressed.has('spacebar')
  return { moveDir, fire }
}

let accumulator = 0
let last = performance.now()
let hudDirty = true
void hudDirty

world.bus.on('scoreChange', () => (hudDirty = true))
world.bus.on('explode', () => (hudDirty = true))
world.bus.on('playerHit', () => (hudDirty = true))
world.bus.on('baseHit', () => (hudDirty = true))
world.bus.on('levelClear', () => (hudDirty = true))
world.bus.on('win', () => (hudDirty = true))
world.bus.on('lose', () => (hudDirty = true))

function frame(now: number): void {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  accumulator += dt
  while (accumulator >= FIXED_DT) {
    world.update(FIXED_DT, readInput())
    accumulator -= FIXED_DT
  }
  renderer.render()
  hud.refresh()
  overlay.sync()
  requestAnimationFrame(frame)
}


window.__TANK_GAME__ = { world, snapshot: () => world.debugSnapshot() }
window.__TANK_READY__ = true
requestAnimationFrame(frame)
