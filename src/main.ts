import { Game } from './game/Game'
import { Renderer, type HudElements } from './render/hud'
import { bindInput } from './input'
import { BALANCE } from './game/config'

function mustGet(id: string): HTMLElement {
  const el = document.getElementById(id)
  if (!el) throw new Error(`缺少元素 #${id}`)
  return el
}

const canvas = mustGet('game') as HTMLCanvasElement
const hud: HudElements = {
  score: mustGet('hud-score'),
  lives: mustGet('hud-lives'),
  enemies: mustGet('hud-enemies'),
  overlay: mustGet('overlay'),
  overlayTitle: mustGet('overlay-title'),
  overlaySub: mustGet('overlay-sub'),
}

const game = new Game()
const renderer = new Renderer(canvas, hud)

game.store.subscribe((state) => renderer.syncHud(state))

const restart = () => game.reset()
bindInput(window, {
  onDirection: (dir) => game.movePlayer(dir, 16),
  onFire: () => game.firePlayer(),
  onRestart: restart,
})

mustGet('restart-btn').addEventListener('click', restart)

// 暴露调试接口，供 E2E 与自动化核验读取内部状态
export interface DebugApi {
  snapshot: () => ReturnType<Game['snapshot']>
  balance: typeof BALANCE
  wallCount: () => number
  restart: () => void
  positions: () => {
    player: { x: number; y: number; dir: string }
    enemies: { x: number; y: number; dir: string; alive: boolean }[]
  }
}
;(window as unknown as { __tankDebug: DebugApi }).__tankDebug = {
  snapshot: () => game.snapshot(),
  balance: BALANCE,
  wallCount: () => game.level.walls.length,
  restart,
  positions: () => ({
    player: { x: game.player.x, y: game.player.y, dir: game.player.dir },
    enemies: game.enemies.map((e) => ({ x: e.x, y: e.y, dir: e.dir, alive: e.alive })),
  }),
}

let last = performance.now()
function frame(now: number): void {
  const dt = Math.min(50, now - last)
  last = now
  game.update(dt)
  renderer.draw(game, now)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
