import { chromium } from '/tmp/pw/node_modules/playwright/index.mjs';

const URL = process.argv[2] || 'http://127.0.0.1:4173/';
const results = [];

function rec(id, name, pass, detail) {
  results.push({ id, name, pass, detail });
  console.log(`[${pass ? 'PASS' : 'FAIL'}] ${name} :: ${detail}`);
}

const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const consoleErrors = [];
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
page.on('pageerror', (e) => consoleErrors.push(String(e)));

await page.goto(URL, { waitUntil: 'networkidle' });
await page.waitForTimeout(400);

const hasGame = await page.evaluate(() => !!window.__game);
if (!hasGame) {
  rec('boot', '页面加载与游戏初始化', false, 'window.__game 不存在');
  await browser.close();
  process.exit(1);
}

// C7: 首屏分层 & 单位可区分
{
  const info = await page.evaluate(() => {
    const c = document.getElementById('game');
    const hud = document.getElementById('hud');
    const ctx = c.getContext('2d');
    // 采样画布非背景色像素占比，证明有内容绘制
    const img = ctx.getImageData(0, 0, c.width, c.height).data;
    let nonBg = 0;
    for (let i = 0; i < img.length; i += 4) {
      const r = img[i], g = img[i + 1], b = img[i + 2];
      if (Math.abs(r - 15) > 12 || Math.abs(g - 23) > 12 || Math.abs(b - 42) > 12) nonBg++;
    }
    const total = img.length / 4;
    const hudRect = hud.getBoundingClientRect();
    const game = window.__game;
    return {
      coverage: nonBg / total,
      hudVisible: hudRect.width > 0 && hudRect.height > 0,
      hudTop: hudRect.top,
      hasPlayer: !!game.state.player,
      enemyCount: game.aliveEnemyCount(),
      canvasW: c.width, canvasH: c.height,
    };
  });
  const pass = info.coverage > 0.02 && info.hudVisible && info.hasPlayer && info.enemyCount > 0 && info.canvasW === 1280 && info.canvasH === 720;
  rec('dd71a985', 'C7 首屏分层与单位可区分', pass,
    `画布内容占比=${(info.coverage * 100).toFixed(1)}% HUD可见=${info.hudVisible} 敌=${info.enemyCount} 画布=${info.canvasW}x${info.canvasH}`);
}

// C3: 移动/开火 100ms 响应，松开停止，可并行
{
  const r = await page.evaluate(async () => {
    const game = window.__game;
    game.reset();
    const startX = game.state.player.pos.x;
    const t0 = performance.now();
    return await new Promise((resolve) => {
      const keyDown = (code) => window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
      const keyUp = (code) => window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
      keyDown('KeyD');
      keyDown('Space');
      setTimeout(() => {
        const movedX = game.state.player.pos.x;
        const bullets = game.state.bullets.length;
        const afterMove = { movedX, bullets, elapsed: performance.now() - t0 };
        keyUp('KeyD');
        keyUp('Space');
        setTimeout(() => {
          const stopX = game.state.player.pos.x;
          // 再等一小段，确认停止后不再移动
          setTimeout(() => {
            const stopX2 = game.state.player.pos.x;
            resolve({ startX, ...afterMove, stopX, stopX2 });
          }, 120);
        }, 120);
      }, 90);
    });
  });
  const moved = r.movedX > r.startX;
  const fired = r.bullets > 0;
  const stopped = Math.abs(r.stopX2 - r.stopX) < 1;
  rec('6321ae18', 'C3 移动/开火响应并行与停止', moved && fired && stopped,
    `移动Δ=${(r.movedX - r.startX).toFixed(1)} 弹=${r.bullets} 停止保持=${stopped}`);
}

// C4: 击毁流程 —— 敌被摧毁、敌数-1、得分+>0，100ms 内
{
  const r = await page.evaluate(async () => {
    const game = window.__game;
    game.reset();
    const enemy = game.makeEnemyFragile(0);
    // 仅保留该敌，置于玩家右侧同一行
    game.state.enemies.forEach((e) => { if (e.id !== enemy.id) e.alive = false; });
    enemy.pos = { x: game.state.player.pos.x + 80, y: game.state.player.pos.y };
    enemy.hp = 1;
    const before = { enemy: game.aliveEnemyCount(), score: game.state.score };
    // 直接放置玩家子弹命中
    game.state.bullets.push({
      id: 'acc-bullet', owner: 'player', pos: { x: enemy.pos.x - 40, y: enemy.pos.y },
      dir: 'right', speed: 420, radius: 5, alive: true,
    });
    const eid = enemy.id;
    return await new Promise((resolve) => {
      let done = false;
      const start = performance.now();
      const tick = () => {
        const now = performance.now();
        const gone = !game.state.enemies.find((e) => e.id === eid && e.alive);
        const ecount = game.aliveEnemyCount();
        const score = game.state.score;
        const effects = game.state.effects.map((e) => e.kind);
        if (gone && ecount === before.enemy - 1 && score > before.score) {
          done = true;
          resolve({ ok: true, dt: now - start, before, after: { ecount, score }, effects });
          return;
        }
        if (now - start > 600) { resolve({ ok: false, before, after: { ecount, score }, gone, effects }); return; }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  });
  rec('9132c12f', 'C4 击毁：移除+敌数-1+得分增', r.ok === true,
    `用时=${r.dt ? r.dt.toFixed(0) : '?'}ms 敌 ${r.before.enemy}->${r.after.ecount} 分 ${r.before.score}->${r.after.score} 特效=${(r.effects||[]).join(',')}`);
}

// C5: 命中反馈 vs 击毁爆炸，爆炸>200ms
{
  const r = await page.evaluate(async () => {
    const game = window.__game;
    // 命中未击毁
    game.reset();
    let hitKind = null;
    {
      const enemy = game.makeEnemyFragile(0);
      game.state.enemies.forEach((e) => { if (e.id !== enemy.id) e.alive = false; });
      enemy.pos = { x: game.state.player.pos.x + 80, y: game.state.player.pos.y };
      enemy.hp = 2;
      game.state.bullets.push({ id: 'b1', owner: 'player', pos: { x: enemy.pos.x - 40, y: enemy.pos.y }, dir: 'right', speed: 420, radius: 5, alive: true });
      await new Promise((res) => { const s = performance.now(); const t = () => { const h = game.state.effects.find((e) => e.kind === 'hit'); if (h) { hitKind = 'hit'; res(); } else if (performance.now() - s > 400) res(); else requestAnimationFrame(t); }; requestAnimationFrame(t); });
    }
    // 击毁爆炸 + 持续时间
    game.reset();
    let expKind = null, expMs = 0;
    {
      const enemy = game.makeEnemyFragile(0);
      game.state.enemies.forEach((e) => { if (e.id !== enemy.id) e.alive = false; });
      enemy.pos = { x: game.state.player.pos.x + 80, y: game.state.player.pos.y };
      enemy.hp = 1;
      const ex = enemy.pos.x, ey = enemy.pos.y;
      game.state.bullets.push({ id: 'b2', owner: 'player', pos: { x: enemy.pos.x - 40, y: enemy.pos.y }, dir: 'right', speed: 420, radius: 5, alive: true });
      await new Promise((res) => {
        const start = performance.now(); let seenAt = null;
        const t = () => {
          const now = performance.now();
          const exp = game.state.effects.find((e) => e.kind === 'explosion');
          if (exp && seenAt === null) seenAt = now;
          const stillExp = game.state.effects.some((e) => e.kind === 'explosion');
          if (seenAt !== null && !stillExp) { expKind = 'explosion'; expMs = now - seenAt; res(); return; }
          if (now - start > 900) { expKind = exp ? 'explosion' : null; expMs = seenAt ? now - seenAt : 0; res(); return; }
          requestAnimationFrame(t);
        };
        requestAnimationFrame(t);
      });
    }
    return { hitKind, expKind, expMs };
  });
  const pass = r.hitKind === 'hit' && r.expKind === 'explosion' && r.expMs >= 200;
  rec('9e5c7193', 'C5 命中/爆炸区分且爆炸>=200ms', pass,
    `命中反馈=${r.hitKind} 爆炸=${r.expKind} 爆炸持续=${r.expMs.toFixed(0)}ms`);
}

// C6: 敌方炮弹伤害玩家 & 生命归零失败结算 & 停止操控
{
  const r = await page.evaluate(async () => {
    const game = window.__game;
    game.reset();
    const startHp = game.state.player.hp;
    // 让敌方炮弹直接命中玩家
    const p = game.state.player;
    game.state.bullets.push({ id: 'e-b1', owner: 'enemy', pos: { x: p.pos.x - 40, y: p.pos.y }, dir: 'right', speed: 420, radius: 5, alive: true });
    await new Promise((res) => { const s = performance.now(); const t = () => { if (game.state.player.hp < startHp || performance.now() - s > 500) res(); else requestAnimationFrame(t); }; requestAnimationFrame(t); });
    const hpAfterHit = game.state.player.hp;
    // 打到 0
    game.state.player.hp = 1;
    game.state.outcome = 'running';
    const p2 = game.state.player;
    game.state.bullets.push({ id: 'e-b2', owner: 'enemy', pos: { x: p2.pos.x - 40, y: p2.pos.y }, dir: 'right', speed: 420, radius: 5, alive: true });
    await new Promise((res) => { const s = performance.now(); const t = () => { if (game.state.outcome !== 'running' || performance.now() - s > 600) res(); else requestAnimationFrame(t); }; requestAnimationFrame(t); });
    return {
      startHp, hpAfterHit,
      finalHp: game.state.player.hp,
      outcome: game.state.outcome,
      controllable: game.state.player.controllable,
      overlayVisible: !document.getElementById('overlay').classList.contains('hidden'),
      overlayTitle: document.getElementById('overlay-title').textContent,
    };
  });
  const pass = r.hpAfterHit < r.startHp && r.finalHp <= 0 && r.outcome === 'defeat' && r.controllable === false && r.overlayVisible;
  rec('ac3280c8', 'C6 敌方伤害->失败结算->停止操控', pass,
    `生命 ${r.startHp}->${r.hpAfterHit}->${r.finalHp} 结算=${r.outcome} 可操控=${r.controllable} 遮罩=${r.overlayVisible} 标题=${r.overlayTitle}`);
}

// C2: 胜利与失败结算 + 重新开始恢复初始
{
  const r = await page.evaluate(async () => {
    const game = window.__game;
    // 胜利
    game.reset();
    game.state.enemies.forEach((e) => { e.alive = false; });
    await new Promise((res) => { const s = performance.now(); const t = () => { if (game.state.outcome === 'victory' || performance.now() - s > 400) res(); else requestAnimationFrame(t); }; requestAnimationFrame(t); });
    const victoryOk = game.state.outcome === 'victory';
    const victoryTitle = document.getElementById('overlay-title').textContent;
    // 失败：将玩家 hp 降到 1，再用敌方炮弹命中触发 defeat
    game.reset();
    game.state.player.hp = 1;
    const pp = game.state.player;
    game.state.bullets.push({ id: 'defeat-b', owner: 'enemy', pos: { x: pp.pos.x - 40, y: pp.pos.y }, dir: 'right', speed: 420, radius: 5, alive: true });
    await new Promise((res) => { const s = performance.now(); const t = () => { if (game.state.outcome === 'defeat' || performance.now() - s > 500) res(); else requestAnimationFrame(t); }; requestAnimationFrame(t); });
    const defeatOk = game.state.outcome === 'defeat';
    const defeatTitle = document.getElementById('overlay-title').textContent;
    // 重新开始：点击后立即读取，验证上一局残留被清除
    document.getElementById('restart-btn').click();
    const immediate = {
      hp: game.state.player.hp, score: game.state.score, enemies: game.aliveEnemyCount(),
      outcome: game.state.outcome, bullets: game.state.bullets.length, effects: game.state.effects.length,
      controllable: game.state.player.controllable,
    };
    return {
      victoryOk, victoryTitle, defeatOk, defeatTitle,
      afterRestart: immediate,
    };
  });
  const a = r.afterRestart;
  const pass = r.victoryOk && r.defeatOk &&
    a.hp === 3 && a.score === 0 && a.enemies === 4 && a.outcome === 'running' &&
    a.bullets === 0 && a.effects === 0 && a.controllable === true;
  rec('5c210520', 'C2 胜利/失败结算与重开恢复', pass,
    `胜利=${r.victoryOk} 失败=${r.defeatOk} 重开hp=${a.hp} 分=${a.score} 敌=${a.enemies} 弹=${a.bullets} 特效=${a.effects}`);
}

// C1: HUD 持续显示且100ms内同步
{
  const r = await page.evaluate(async () => {
    const game = window.__game;
    game.reset();
    await new Promise((r2) => setTimeout(r2, 60));
    const read = () => ({
      life: document.getElementById('hud-life').textContent,
      score: document.getElementById('hud-score').textContent,
      enemy: document.getElementById('hud-enemy').textContent,
    });
    const wait = (ms) => new Promise((res) => requestAnimationFrame(() => setTimeout(res, ms)));
    const init = read();
    // 先受伤：放敌方炮弹命中玩家（保留全部敌人，避免触发胜利提前返回）
    const beforeLife = game.state.player.hp;
    let p = game.state.player;
    game.state.bullets.push({ id: 'eb', owner: 'enemy', pos: { x: p.pos.x - 40, y: p.pos.y }, dir: 'right', speed: 420, radius: 5, alive: true });
    await wait(120);
    const afterHit = read();
    const lifeGameHp = game.state.player.hp;
    // 再击毁一个敌人：得分+敌数变化（仍有 3 个敌人存活，不会立即胜利）
    const enemy = game.makeEnemyFragile(0);
    enemy.pos = { x: game.state.player.pos.x + 80, y: game.state.player.pos.y };
    enemy.hp = 1;
    game.state.bullets.push({ id: 'b', owner: 'player', pos: { x: enemy.pos.x - 40, y: enemy.pos.y }, dir: 'right', speed: 420, radius: 5, alive: true });
    await wait(120);
    const afterKill = read();
    return {
      init, afterHit, afterKill, beforeLife,
      lifeGameHp,
      finalGameHp: game.state.player.hp,
      gameScore: game.state.score,
      gameEnemy: game.aliveEnemyCount(),
    };
  });
  const lifeMatch = Number(r.afterHit.life) === r.lifeGameHp && Number(r.afterHit.life) < r.beforeLife;
  const scoreMatch = Number(r.afterKill.score) === r.gameScore && r.gameScore > 0;
  const enemyMatch = Number(r.afterKill.enemy) === r.gameEnemy;
  const pass = lifeMatch && scoreMatch && enemyMatch;
  rec('0f7cdf4f', 'C1 HUD 持续显示与100ms内同步', pass,
    `初始=${JSON.stringify(r.init)} 受伤后=${JSON.stringify(r.afterHit)} 击毁后=${JSON.stringify(r.afterKill)} 游戏态hp=${r.finalGameHp} 分=${r.gameScore} 敌=${r.gameEnemy}`);
}

console.log('\nCONSOLE_ERRORS:', consoleErrors.length, consoleErrors.slice(0, 5).join(' | '));
const passed = results.filter((x) => x.pass).length;
console.log(`\nSUMMARY: ${passed}/${results.length} 通过`);
console.log('RESULT_JSON=' + JSON.stringify({ results, consoleErrors, passed, total: results.length }));
await browser.close();
process.exit(passed === results.length ? 0 : 2);
