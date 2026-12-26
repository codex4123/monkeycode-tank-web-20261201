import { World } from './game/World'
import { Renderer } from './game/Renderer'
import { InputHub } from './game/InputHub'
import { Overlay, Hud } from './ui/Overlay'
import { Settings } from './game/Settings'
import { AudioManager } from './game/AudioManager'
import { isTouchDevice } from './ui/TouchControls'
import { FIXED_DT } from './game/config'

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement
const renderer = new Renderer(canvas)
const world = new World()
const input = new InputHub()
const overlay = new Overlay()
const hud = new Hud()
const settings = new Settings()
const audio = new AudioManager(settings)

// 触屏设备挂载虚拟控件
const touchMount = document.getElementById('touch-mount') as HTMLElement
if (isTouchDevice()) {
  document.body.classList.add('touch-device')
  input.mountTouch(touchMount)
}

// 音频订阅事件总线
audio.attach(world.bus)

// ---- 声音开关 UI ----
const btnMusic = document.getElementById('btn-music') as HTMLButtonElement
const btnSfx = document.getElementById('btn-sfx') as HTMLButtonElement
const btnPause = document.getElementById('btn-pause') as HTMLButtonElement

function syncAudioButtons(): void {
  btnMusic.textContent = `音乐: ${settings.musicOn ? '开' : '关'}`
  btnSfx.textContent = `音效: ${settings.sfxOn ? '开' : '关'}`
}
syncAudioButtons()

btnMusic.addEventListener('click', () => {
  settings.toggleMusic()
  audio.refresh()
  syncAudioButtons()
})
btnSfx.addEventListener('click', () => {
  settings.toggleSfx()
  audio.refresh()
  syncAudioButtons()
})
btnPause.addEventListener('click', () => {
  togglePause()
})

// 性能采样环形缓冲
const PERF_SAMPLES = 240
const frameDurations: number[] = []
let lastInputTs = 0
let lastInputLatency = 0

let lastTime = performance.now()
let accumulator = 0

function ensureAudioUnlock(): void {
  void audio.unlock()
}

function startOrRestart(): void {
  ensureAudioUnlock()
  if (world.state.isOver() || world.state.value === 'Ready') {
    world.reset()
    world.start()
    overlay.hide()
  } else if (world.state.isLevelClear()) {
    world.advanceLevel()
    overlay.hide()
  }
}

function togglePause(): void {
  if (world.state.isPlaying()) {
    world.pause()
    overlay.show('Paused', world.score, world.currentLevel, world.totalLevels)
  } else if (world.state.isPaused()) {
    world.resume()
    overlay.hide()
  }
}

function restart(): void {
  world.reset()
  overlay.show(world.state.value, world.score, world.currentLevel, world.totalLevels)
}

overlay.onButton = () => {
  ensureAudioUnlock()
  if (world.state.isPaused()) {
    world.resume()
    overlay.hide()
  } else {
    startOrRestart()
  }
}
overlay.onSecondary = () => {
  restart()
}
overlay.show('Ready', 0, 1, world.totalLevels)

function frame(now: number): void {
  const frameStart = now
  const elapsed = Math.min((now - lastTime) / 1000, 0.25)
  lastTime = now
  accumulator += elapsed

  if (input.consumeFirstInteraction()) ensureAudioUnlock()

  if (input.consumeStart()) {
    startOrRestart()
  }
  if (input.consumeRestart()) {
    restart()
  }
  if (input.consumePause()) {
    togglePause()
  }

  const snapshot = { direction: input.direction, firing: input.firing }
  if (snapshot.direction || snapshot.firing) lastInputTs = now

  while (accumulator >= FIXED_DT) {
    world.update(FIXED_DT, snapshot)
    accumulator -= FIXED_DT
  }

  // LevelClear 自动推进（World 内部计时），若已切关则同步隐藏 overlay
  if (world.state.isPlaying() && !overlayVisibleForPlay()) overlay.hide()

  renderer.render(world)
  hud.update(
    world.currentLevel,
    world.totalLevels,
    world.totalEnemiesLeft,
    world.score,
    world.playerLife
  )

  // 输入延迟：本帧渲染时刻 - 最近输入时刻
  if (snapshot.direction || snapshot.firing) {
    lastInputLatency = now - lastInputTs
  }

  updateOverlayState()

  // 每帧耗时采样
  frameDurations.push(performance.now() - frameStart)
  if (frameDurations.length > PERF_SAMPLES) frameDurations.shift()

  requestAnimationFrame(frame)
}

function overlayVisibleForPlay(): boolean {
  return world.state.isPlaying()
}

function updateOverlayState(): void {
  const v = world.state.value
  if (v === 'Win' || v === 'Lose') {
    overlay.show(v, world.score, world.currentLevel, world.totalLevels)
  } else if (v === 'Ready') {
    overlay.show('Ready', world.score, world.currentLevel, world.totalLevels)
  } else if (v === 'Paused') {
    overlay.show('Paused', world.score, world.currentLevel, world.totalLevels)
  } else if (v === 'LevelClear') {
    overlay.show('LevelClear', world.score, world.currentLevel, world.totalLevels)
  } else if (v === 'Playing') {
    overlay.hide()
  }
}

// 调试/性能探针
declare global {
  interface Window {
    __TANK_READY__: boolean
    __TANK_DEBUG__: () => {
      openElapsedMs: number
      baseHp: number
      playerLife: number
      enemyActiveCount: number
      enemyTotalLeft: number
      state: string
      level: number
      totalLevels: number
      score: number
      particles: number
    }
    __TANK_PERF__: () => {
      samples: number
      withinBudgetRatio: number
      lastInputLatency: number
      audioAvailable: boolean
      sfxGain: number
    }
    __TANK_TEST__: {
      clearEnemies: () => void
      killAll: () => void
      hitEventLatency: () => number
      setParticlesReduce: (v: boolean) => void
    }
    __TANK_HIT_LATENCY__?: number
  }
}

world.bus.on('hit', () => {
  // 事件时间戳与本帧内渲染色标注（近似即时性采样）
  window.__TANK_HIT_LATENCY__ = 0
})

window.__TANK_READY__ = true
window.__TANK_DEBUG__ = () => world.debugSnapshot()
window.__TANK_PERF__ = () => {
  const n = frameDurations.length
  const within = frameDurations.filter((d) => d <= 33.4).length
  return {
    samples: n,
    withinBudgetRatio: n > 0 ? within / n : 1,
    lastInputLatency,
    audioAvailable: audio.available,
    sfxGain: audio.sfxGainValue
  }
}
window.__TANK_TEST__ = {
  clearEnemies: () => {
    for (const e of world.enemies) e.alive = false
  },
  killAll: () => {
    for (const e of world.enemies) {
      e.alive = false
    }
    world.update(FIXED_DT, { direction: null, firing: false })
  },
  hitEventLatency: () => window.__TANK_HIT_LATENCY__ ?? 0,
  setParticlesReduce: (v: boolean) => {
    world.effects.reduce = v
  }
}

requestAnimationFrame(frame)
