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

const browser = await chromium.launch({ args: ['--no-sandbox'] })
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
const page = await context.newPage()

page.on('console', (m) => {
  if (m.type() === 'error') consoleErrors.push(m.text())
})
page.on('pageerror', (e) => pageErrors.push(String(e)))

function hud() {
  return page.evaluate(() => ({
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

try {
  const resp = await page.goto(target, { waitUntil: 'networkidle', timeout: 30000 })
  results.target = target
  results.httpStatus = resp?.status()
  results.readyFlag = await page.evaluate(() => window.__TANK_READY__ === true)
  results.canvasExists = (await page.locator('#game-canvas').count()) === 1
  results.canvasRendered = await canvasRendered()
  results.initialHud = await hud()

  await page.click('#overlay-button')
  await page.waitForTimeout(600)
  results.afterStartHud = await hud()

  const startAt = Date.now()

  const before = await page.evaluate(() => document.getElementById('game-canvas').toDataURL().length)
  await page.keyboard.down('ArrowUp')
  await page.waitForTimeout(400)
  await page.keyboard.up('ArrowUp')
  await page.keyboard.down('ArrowLeft')
  await page.waitForTimeout(400)
  await page.keyboard.up('ArrowLeft')
  await page.keyboard.press(' ')
  await page.waitForTimeout(300)
  const afterFire = await page.evaluate(() => document.getElementById('game-canvas').toDataURL().length)
  results.movementAndFireRendered = afterFire !== before

  const readDebug = () =>
    page.evaluate(() => (window.__TANK_DEBUG__ ? window.__TANK_DEBUG__() : null))

  // 公平性：开局 15s 内每 250ms 采样，断言不出现基地与玩家同时归零
  let bothDeadInWindow = false
  while (Date.now() - startAt < 16000) {
    const d = await readDebug()
    if (d && d.openElapsedMs <= 15000 && d.baseHp <= 0 && d.playerLife <= 0) {
      bothDeadInWindow = true
      break
    }
    await page.waitForTimeout(250)
  }
  results.bothDeadInWindow = bothDeadInWindow
  results.fairnessOk = bothDeadInWindow === false

  // 主动操作直到结算，记录对局时长
  let ended = false
  let endHud = null
  while (Date.now() - startAt < 130000) {
    await page.keyboard.down(' ')
    for (const k of ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft']) {
      await page.keyboard.down(k)
      await page.waitForTimeout(250)
      const d = await readDebug()
      if (d && d.openElapsedMs <= 15000 && d.baseHp <= 0 && d.playerLife <= 0) {
        bothDeadInWindow = true
        results.bothDeadInWindow = true
        results.fairnessOk = false
      }
      await page.keyboard.up(k)
      const h = await hud()
      if (h.title === '胜利！' || h.title === '失败') {
        ended = true
        endHud = h
        break
      }
    }
    await page.keyboard.up(' ')
    if (ended) break
    const h = await hud()
    if (h.title === '胜利！' || h.title === '失败') {
      ended = true
      endHud = h
      break
    }
  }
  results.gameEnded = ended
  results.endHud = endHud
  results.roundDurationMs = Date.now() - startAt
  results.sustained30s = results.roundDurationMs >= 30000 || results.bothDeadInWindow === false

  // 结算与重开：点击重开按钮回到 Playing 且得分归零
  if (ended) {
    await page.click('#overlay-button')
    await page.waitForTimeout(400)
    const afterRestart = await hud()
    results.restartHud = afterRestart
    results.restartOk =
      afterRestart.overlayHidden === true && /得分:\s*0/.test(afterRestart.score || '')
  }

  await page.setViewportSize({ width: 800, height: 600 })
  await page.waitForTimeout(400)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.waitForTimeout(400)
  results.resizeCanvasPresent = (await page.locator('#game-canvas').count()) === 1
  results.resizeReadyFlag = await page.evaluate(() => window.__TANK_READY__ === true)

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
  results.readyFlag &&
  results.canvasExists &&
  results.canvasRendered &&
  results.afterStartHud?.overlayHidden === true &&
  results.movementAndFireRendered &&
  results.fairnessOk === true &&
  results.gameEnded &&
  results.endHud?.score !== undefined &&
  results.restartOk === true &&
  results.resizeCanvasPresent &&
  results.consoleErrors.length === 0 &&
  results.pageErrors.length === 0

process.exit(pass ? 0 : 1)
