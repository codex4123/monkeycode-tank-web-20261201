// 第 7 轮验收脚本：在 Node + jsdom 中加载真实构建产物 dist，用 canvas 桩驱动，逐条核验 AC1–AC5。
// 用法：node scripts/verify/acceptance-round7.mjs
// 每个交互场景使用一个全新的页面实例（重新 eval 构建产物），避免状态污染。
import { JSDOM } from 'jsdom'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const html = readFileSync(resolve(root, 'dist/index.html'), 'utf8')
const jsName = html.match(/assets\/(index-[A-Za-z0-9_-]+\.js)/)[1]
const js = readFileSync(resolve(root, 'dist/assets', jsName), 'utf8')

function createWorld() {
  const calls = { grad: 0, shadow: 0, fillRect: 0, arc: 0 }
  const ctx = {}
  for (const m of ['clearRect', 'beginPath', 'moveTo', 'lineTo', 'stroke', 'fill', 'save', 'restore',
    'translate', 'rotate', 'scale', 'arcTo', 'ellipse', 'closePath', 'rect', 'strokeRect',
    'bezierCurveTo', 'setTransform', 'roundRect']) ctx[m] = () => {}
  ctx.fillRect = () => { calls.fillRect++ }
  ctx.arc = () => { calls.arc++ }
  ctx.createLinearGradient = () => { calls.grad++; return { addColorStop() {} } }
  ctx.createRadialGradient = () => { calls.grad++; return { addColorStop() {} } }
  ctx.measureText = () => ({ width: 10 })

  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true })
  const { window } = dom
  window.HTMLCanvasElement.prototype.getContext = () => new Proxy(ctx, {
    set(o, p, v) { if (p === 'shadowBlur') calls.shadow++; o[p] = v; return true },
    get(o, p) { return o[p] },
  })
  let raf = []
  window.requestAnimationFrame = (cb) => { raf.push(cb); return 0 }
  let t = 0
  Object.defineProperty(window.performance, 'now', { value: () => t, configurable: true })
  window.eval(js)

  const D = window.__tankDebug
  const el = (id) => window.document.getElementById(id)
  const hud = () => ({
    score: el('hud-score').textContent, lives: el('hud-lives').textContent,
    enemies: el('hud-enemies').textContent, overlayHidden: el('overlay').hidden,
    overlayTitle: el('overlay-title').textContent,
  })
  const step = (ms) => { for (let i = 0; i < ms; i += 16) { t += 16; const c = raf; raf = []; c.forEach((cb) => cb(t)) } }
  const kd = (k) => window.dispatchEvent(new window.KeyboardEvent('keydown', { key: k, bubbles: true }))
  const goSet = (axis, target) => {
    let g = 0
    while (g < 1400) {
      const p = D.positions().player
      const d = axis === 'x' ? target - p.x : target - p.y
      if (Math.abs(d) < 5) break
      kd(axis === 'x' ? (d > 0 ? 'ArrowRight' : 'ArrowLeft') : (d > 0 ? 'ArrowDown' : 'ArrowUp'))
      step(16); g++
    }
  }
  return { window, D, hud, step, kd, goSet, calls }
}

const out = { js: jsName }

// AC2 / AC5 / AC1 / AC3：静态参数 + 初始渲染统计
{
  const w = createWorld()
  out.wallCount = w.D.wallCount()
  out.balance = w.D.balance
  out.initial = { snapshot: w.D.snapshot(), hud: w.hud() }
  w.step(200)
  out.renderCalls = { ...w.calls }
}

// AC4（攻击）：全新实例，导航至开阔区域击毁敌方 -> 得分 +100、敌方 3->2、HUD 同步
{
  const w = createWorld()
  w.goSet('x', 148); w.goSet('x', 356); w.goSet('x', 380); w.goSet('y', 130)
  for (let i = 0; i < 120 && w.D.snapshot().score < 100; i++) {
    const p = w.D.positions().player
    const es = w.D.positions().enemies.filter((e) => e.alive)
    if (!es.length) break
    const tgt = es[0]
    if (Math.abs(tgt.x - p.x) > 10) w.kd(tgt.x > p.x ? 'ArrowRight' : 'ArrowLeft')
    else w.kd(tgt.y < p.y ? 'ArrowUp' : 'ArrowDown')
    w.step(60)
    if (Math.abs(tgt.x - p.x) < 15) w.kd(' ')
  }
  out.ac4Kill = { snapshot: w.D.snapshot(), hud: w.hud() }
}

// AC4（受伤）：全新实例，移动到开阔区贴身承压 -> 我方生命下降
{
  const w = createWorld()
  w.goSet('x', 380); w.goSet('y', 130)
  let firstHit = null
  for (let i = 0; i < 200000 && firstHit === null; i++) {
    const p = w.D.positions().player
    const e = w.D.positions().enemies.filter((x) => x.alive)[0]
    if (e && Math.abs(e.x - p.x) > 8) w.kd(e.x > p.x ? 'ArrowRight' : 'ArrowLeft')
    w.step(16)
    const s = w.D.snapshot()
    if (s.lives < 5) firstHit = { snapshot: s, hud: w.hud() }
  }
  out.ac4EnemyHit = firstHit
}

// AC4（重开）：全新实例，先受击后按 R -> 状态复位
{
  const w = createWorld()
  w.goSet('x', 380); w.goSet('y', 130)
  let guard = 0
  while (w.D.snapshot().lives === 5 && guard < 200000) {
    const p = w.D.positions().player
    const e = w.D.positions().enemies.filter((x) => x.alive)[0]
    if (e && Math.abs(e.x - p.x) > 8) w.kd(e.x > p.x ? 'ArrowRight' : 'ArrowLeft')
    w.step(16); guard++
  }
  const before = w.D.snapshot()
  w.kd('r'); w.step(32)
  out.ac4Restart = { before, after: { snapshot: w.D.snapshot(), hud: w.hud() } }
}

console.log(JSON.stringify(out, null, 2))
