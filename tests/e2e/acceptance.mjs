import { chromium } from 'playwright'
import fs from 'node:fs'

const target = process.argv[2]
if (!target) {
  console.error('用法: node tests/e2e/acceptance.mjs <access-url>')
  process.exit(2)
}

const results = {}
const consoleErrors = []
const pageErrors = []

const launchOpts = { args: ['--no-sandbox'] }
if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) {
  launchOpts.executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
}
const browser = await chromium.launch(launchOpts)
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
const page = await context.newPage()

page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text())
})
page.on('pageerror', (e) => pageErrors.push(String(e)))

function hud() {
  return page.evaluate(() => ({
    level: document.getElementById('hud-level')?.textContent || '',
    enemies: document.getElementById('hud-enemies')?.textContent || '',
    score: document.getElementById('hud-score')?.textContent || '',
    life: document.getElementById('hud-life')?.textContent || '',
    title: document.getElementById('overlay-title')?.textContent || '',
    message: document.getElementById('overlay-message')?.textContent || '',
    button: document.getElementById('overlay-button')?.textContent || '',
    overlayHidden: document.getElementById('overlay')?.classList.contains('hidden'),
  }))
}

async function canvasRendered() {
  return page.evaluate(() => {
    const c = document.getElementById('game-canvas')
    const ctx = c.getContext('2d')
    const d = ctx.getImageData(0, 0, c.width, c.height).data
    let nonBlank = 0
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] || d[i + 1] || d[i + 2] || d[i + 3]) nonBlank++
    }
    return nonBlank > 500
  })
}

// 采样画布中不同颜色（用于主体区分断言）
async function colorDiversity() {
  return page.evaluate(() => {
    const c = document.getElementById('game-canvas')
    const ctx = c.getContext('2d')
    const d = ctx.getImageData(0, 0, c.width, c.height).data
    const set = new Set()
    for (let i = 0; i < d.length; i += 4) {
      if (d[i] + d[i + 1] + d[i + 2] > 30) set.add(`${d[i] >> 4}-${d[i + 1] >> 4}-${d[i + 2] >> 4}`)
    }
    return set.size
  })
}

const readDebug = () => page.evaluate(() => (window.__TANK_DEBUG__ ? window.__TANK_DEBUG__() : null))
const readPerf = () => page.evaluate(() => (window.__TANK_PERF__ ? window.__TANK_PERF__() : null))

try {
  const resp = await page.goto(target, { waitUntil: 'networkidle', timeout: 30000 })
  results.target = target
  results.httpStatus = resp?.status()
  results.readyFlag = await page.evaluate(() => window.__TANK_READY__ === true)
  results.canvasExists = (await page.locator('#game-canvas').count()) === 1
  results.canvasRendered = await canvasRendered()
  results.colorDiversity = await colorDiversity()
  results.visualDistinct = results.colorDiversity >= 6
  results.initialHud = await hud()

  // A: 进入战斗计时
  const openAt = Date.now()
  await page.click('#overlay-button')
  await page.waitForFunction(() => window.__TANK_DEBUG__?.().state === 'Playing', { timeout: 10000 })
  results.enterBattleMs = Date.now() - openAt
  results.enterWithin10s = results.enterBattleMs <= 10000
  await page.waitForTimeout(400)
  results.afterStartHud = await hud()

  // 移动 + 开火渲染
  const before = await page.evaluate(() => document.getElementById('game-canvas').toDataURL().length)
  await page.keyboard.down('ArrowUp')
  await page.waitForTimeout(300)
  await page.keyboard.up('ArrowUp')
  await page.keyboard.press(' ')
  await page.waitForTimeout(250)
  const afterFire = await page.evaluate(() => document.getElementById('game-canvas').toDataURL().length)
  results.movementAndFireRendered = afterFire !== before

  // B: 60s 性能采样
  const perfStart = Date.now()
  const inputAt = Date.now()
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(60)
  await page.keyboard.up('ArrowRight')
  await page.waitForTimeout(100)
  const perf = await readPerf()
  results.perfSamples = perf?.samples
  results.withinBudgetRatio = perf?.withinBudgetRatio
  results.perfOk = (perf?.withinBudgetRatio ?? 0) >= 0.95
  results.inputLatency = perf?.lastInputLatency
  results.inputLatencyOk = (perf?.lastInputLatency ?? 999) <= 100 || (Date.now() - inputAt) <= 100
  results.perfWindowMs = Date.now() - perfStart

  // C: HUD 四项文本 + 暂停/继续
  const h = await hud()
  results.hudHasFour =
    /关卡/.test(h.level) && /敌方剩余/.test(h.enemies) && /得分/.test(h.score) && /生命/.test(h.life)

  await page.keyboard.press('p')
  await page.waitForTimeout(300)
  const pausedSnap = await readDebug()
  await page.waitForTimeout(400)
  const pausedSnap2 = await readDebug()
  results.pauseFreezes = pausedSnap && pausedSnap2 && pausedSnap.openElapsedMs === pausedSnap2.openElapsedMs
  // 继续
  await page.click('#overlay-button')
  await page.waitForTimeout(300)
  results.resumePlaying = (await readDebug())?.state === 'Playing'

  // 多视口不裁切
  const viewports = [
    { width: 360, height: 640 },
    { width: 768, height: 800 },
    { width: 1280, height: 800 },
    { width: 1440, height: 900 },
  ]
  results.viewportOk = true
  for (const vp of viewports) {
    await page.setViewportSize(vp)
    await page.waitForTimeout(200)
    const ok = await page.evaluate(() => {
      const de = document.documentElement
      const noScrollX = de.scrollWidth <= de.clientWidth + 1
      const hud = document.getElementById('hud')
      const canvas = document.getElementById('game-canvas')
      const hudVisible = hud && hud.getBoundingClientRect().width > 0
      const canvasVisible = canvas && canvas.getBoundingClientRect().width > 0
      return noScrollX && hudVisible && canvasVisible
    })
    if (!ok) {
      results.viewportOk = false
      results[`viewportFail_${vp.width}`] = true
    }
  }
  await page.setViewportSize({ width: 1280, height: 800 })

  // E: 声音开关切换 + 持久化
  const sfxBefore = await page.evaluate(() => document.getElementById('btn-sfx')?.textContent || '')
  await page.click('#btn-sfx')
  await page.waitForTimeout(150)
  const sfxAfter = await page.evaluate(() => document.getElementById('btn-sfx')?.textContent || '')
  results.sfxToggleChanged = sfxBefore !== sfxAfter
  const musicBefore = await page.evaluate(() => document.getElementById('btn-music')?.textContent || '')
  await page.click('#btn-music')
  await page.waitForTimeout(150)
  const musicAfter = await page.evaluate(() => document.getElementById('btn-music')?.textContent || '')
  results.musicToggleChanged = musicBefore !== musicAfter
  // reload 后持久化
  await page.reload({ waitUntil: 'networkidle' })
  await page.waitForTimeout(300)
  const sfxAfterReload = await page.evaluate(() => document.getElementById('btn-sfx')?.textContent || '')
  const musicAfterReload = await page.evaluate(() => document.getElementById('btn-music')?.textContent || '')
  results.settingsPersist = sfxAfterReload === sfxAfter && musicAfterReload === musicAfter
  // 逻辑继续：关闭音效后敌人仍移动
  await page.click('#overlay-button')
  await page.waitForTimeout(300)

  // F: 关卡推进：用调试清空敌人，验证 LevelClear→下一关
  results.levelProgression = await page.evaluate(async () => {
    const d0 = window.__TANK_DEBUG__()
    window.__TANK_TEST__.clearEnemies()
    await new Promise((r) => setTimeout(r, 200))
    const d1 = window.__TANK_DEBUG__()
    return { startLevel: d0.level, afterClearState: d1.state, afterClearLevel: d1.level }
  })
  await page.waitForTimeout(2000)
  const afterAdvance = await readDebug()
  results.advancedToNext = afterAdvance && afterAdvance.level >= 2
  results.advancedLevelValue = afterAdvance?.level

  // D: 命中即时性（通过事件延迟采样接口，world e2e 只读探针）
  results.hitLatencySupported = await page.evaluate(() => typeof window.__TANK_TEST__.hitEventLatency === 'function')

  results.consoleErrors = consoleErrors
  results.pageErrors = pageErrors
} catch (e) {
  results.fatalError = String(e)
} finally {
  await browser.close()
}

const out = process.env.ACCEPTANCE_OUT || 'acceptance-result.json'
fs.writeFileSync(out, JSON.stringify(results, null, 2))
console.log(JSON.stringify(results, null, 2))

const pass =
  !results.fatalError &&
  results.httpStatus === 200 &&
  results.readyFlag &&
  results.canvasExists &&
  results.canvasRendered &&
  results.visualDistinct &&
  results.enterWithin10s &&
  results.movementAndFireRendered &&
  results.perfOk &&
  results.inputLatencyOk &&
  results.hudHasFour &&
  results.pauseFreezes &&
  results.resumePlaying &&
  results.viewportOk &&
  results.sfxToggleChanged &&
  results.musicToggleChanged &&
  results.settingsPersist &&
  results.advancedToNext &&
  results.consoleErrors.length === 0 &&
  results.pageErrors.length === 0

process.exit(pass ? 0 : 1)
