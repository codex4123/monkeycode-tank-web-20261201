# 《坦克大战》第 6 轮迭代 · 技术设计说明

> 阶段：技术设计
> 上游：产品业务设计基线 `.monkeycode/docs/product-design-round6.md`（product_design，SHA-256 56af9783…）；需求冻结验收标准 5 条
> 输入清单 SHA-256：bd7db50599b3bead90a63706c92742bcfb4006245e819980596fdb8991f1023f
> Workflow：c303e102-3641-4757-a4a6-9d35f0376c35
> StageRun：b2c395d9-0373-4c39-8957-717c7dd6c627
> ActivityRun：c4747ced-7162-4750-9f08-43ed6a48b99a
> 所用 skill：customize-opencode（当前唯一注入可用的 skill；本任务不涉及 opencode 自身配置，故仅记录、不采用其步骤，按活动契约直接执行）

---

## 1. 设计目标与范围

把业务设计基线中的 5 条冻结验收标准落成一套可构建、可测试、可容器化运行的实现方案。交付物是一个浏览器坦克大战游戏（第 6 轮迭代），核心是三件事：公平开局、双向对抗的可见反馈、完整的开始—结算—重开闭环。

本设计只覆盖第 6 轮迭代增量；核心玩法沿用经典坦克大战形态。

## 2. 技术栈选型

| 关注点 | 选型 | 理由 |
|--------|------|------|
| 语言 | TypeScript | 核心逻辑类型安全，便于把阈值/规则写成可断言配置 |
| 构建 | Vite 5 | 零配置开发服务器 + 生产构建，满足 allowedHosts/代理规则 |
| 渲染 | HTML5 Canvas 2D | 轻量、逐帧可控时序，满足“下一帧更新”“闪烁/爆炸时长”等时序要求 |
| 游戏循环 | requestAnimationFrame + 固定时间步 | 渲染节奏与逻辑解耦，计时断言稳定 |
| 单元测试 | Vitest | 与 Vite 同栈，支持假定时器精确验证毫秒级阈值 |
| 浏览器实测 | Playwright | 截图 + 计时验证静态辨识度与动态反馈 |
| 运行/交付 | Docker（nginx 托管静态产物） | 契约要求默认容器化，纯静态产物仍以容器承载并留构建/运行证据 |

**架构原则**：核心游戏逻辑（状态机、规则、计时）与渲染（Canvas 绘制）分离。逻辑层为纯 TS 模块，不依赖 DOM，可在 Vitest 中直接断言；渲染层只读取逻辑层快照绘制。这样“阈值断言”与“受击计时测试”可脱离浏览器稳定运行。

## 3. 系统架构与模块划分

```
src/
  core/                 # 纯逻辑，无 DOM，可单测
    config.ts           # 所有可调阈值常量（单一事实来源）
    types.ts            # 实体/状态/事件类型
    GameEngine.ts       # 状态机：playing / victory / defeat，固定步进
    Tank.ts             # 玩家/敌方坦克：生命、无敌、位置
    Bullet.ts           # 子弹：阵营、命中判定
    Obstacle.ts         # 障碍物与碰撞
    rules.ts            # 规则函数：碰撞、击毁结算、受击扣血、胜负判定
    effects.ts          # 受击闪烁 / 爆炸动画的计时器状态
  render/
    CanvasRenderer.ts   # 只读快照 -> Canvas 绘制
    HudRenderer.ts      # HUD：得分/生命/剩余敌方
  input/
    KeyboardInput.ts    # 移动/射击键位映射
  main.ts               # 装配：循环、输入、渲染、重开
  styles.css
tests/
  config.spec.ts        # 配置断言：5/3/2000/1200/100/300
  damage-timer.spec.ts  # 受击无敌计时、保护期只扣 1 点
  combat.spec.ts        # 双向命中 + 生命扣减 + 实体移除
  scoring.spec.ts       # 单次/最终击毁、玩家阵亡三路径 + 结算
  restart.spec.ts       # 从胜/败结算完整复位
e2e/
  visuals.spec.ts       # Playwright 截图 + 闪烁/爆炸计时
Dockerfile
docker-compose.yml
nginx.conf
vite.config.ts
package.json
```

## 4. 配置中心（单一事实来源）

`src/core/config.ts` 集中所有被验收断言引用的阈值，避免散落：

```ts
export const GAME_CONFIG = {
  playerLives: 5,                 // 玩家初始生命
  maxEnemyTanks: 3,               // 同时在场敌方上限
  enemyFirstFireDelayMs: 2000,    // 敌方首次开火延迟（>=2000）
  playerInvincibleMs: 1200,       // 受击后无敌时长（>=1200）
  scorePerKill: 100,              // 每次击毁得分
  hitFlashMs: 100,                // 受击闪烁时长（>=100）
  explosionMs: 300,               // 爆炸动画时长（>=300）
  enemyMaxHp: 3,                  // 敌方坦克生命（连续命中累积）
  playerMaxHp: 5,                 // 玩家生命上限（=初始生命）
  bulletDamage: 1,
  tickMs: 1000 / 60,              // 逻辑固定步长
} as const;
```

所有阈值既被运行时逻辑读取，也被 `config.spec.ts` 断言，从而“配置断言验证全部阈值”这一验收要求有明确对应实现点。

## 5. 核心数据模型

```ts
type Faction = 'player' | 'enemy';
type GameState = 'playing' | 'victory' | 'defeat';

interface Tank {
  id: string;
  faction: Faction;
  x: number; y: number;
  hp: number;
  invincibleUntil: number;   // 逻辑时钟(ms)，<=now 表示可受击
  lastHitAt: number | null;  // 用于闪烁计时
  alive: boolean;
}

interface Bullet {
  id: string;
  faction: Faction;
  x: number; y: number;
  vx: number; vy: number;
  ownerId: string;
}

interface Effect {
  kind: 'hitFlash' | 'explosion';
  substrateTankId?: string;
  x: number; y: number;
  startedAt: number;   // 逻辑时钟(ms)
  durationMs: number;
}

interface GameSnapshot {
  state: GameState;
  score: number;
  player: Tank;
  enemies: Tank[];
  bullets: Bullet[];
  obstacles: Obstacle[];
  effects: Effect[];
  now: number;         // 逻辑时钟
  firstFireAt: number; // 敌方首次允许开火的时间戳
}
```

实体以 id 标识，命中结算以“该坦克是否仍在场（alive）”为准，天然满足“同一辆坦克不重复结算”。

## 6. 状态机与游戏循环

状态机三态：`playing → victory`（剩余敌方归 0）或 `playing → defeat`（玩家生命归 0）。`victory`/`defeat` 下暂停战斗更新，仅响应“重新开始”。

循环采用固定时间步：每帧按 `tickMs` 累加逻辑时钟，调用 `engine.update(dt, input)` 推进逻辑，再 `renderer.draw(engine.snapshot())`。逻辑时钟独立于帧率，使“受击后 1200ms 无敌”以逻辑时间判定，计时测试可用假时钟精确断言。

关键时序承诺的落点：
- “HUD 在下一渲染帧显示新值”：击毁发生在 `update` 内，同一 tick 内 `score`/`enemies.length` 已变；随后本帧 `draw` 读取快照即体现新值，天然满足“下一帧”。
- “受击闪烁 ≥100ms”“爆炸 ≥300ms”：由 `effects.ts` 用逻辑时钟维护 `startedAt + durationMs`，渲染层在窗口内绘制闪烁/爆炸，窗口外移除。

## 7. 规则实现要点（对应 5 条验收标准）

### 7.1 公平开局（ac 3941a2b3）
- 新局：`player.hp = playerLives = 5`，敌方生成上限 `maxEnemyTanks = 3`。
- 敌方首次开火：`firstFireAt = gameStart + enemyFirstFireDelayMs(2000)`，`now < firstFireAt` 时敌方开火被规则拦截。
- 受击保护：玩家被命中且 `now >= invincibleUntil` 时扣 `bulletDamage`，并设 `invincibleUntil = now + playerInvincibleMs(1200)`。保护期内（`now < invincibleUntil`）的后续命中直接忽略，从而“保护期内多次命中最多扣 1 点”。
- 验证：`config.spec.ts` 断言 5/3/2000/1200；`damage-timer.spec.ts` 用假时钟模拟保护期内多次命中，断言仅扣 1 点且到期后可再次受击。

### 7.2 击毁计分与胜负（ac 649ee7b9）
- 玩家子弹命中敌方：`enemy.hp -= bulletDamage`；`hp<=0` 时 `enemy.alive=false`、从 `enemies` 移除、`score += scorePerKill(100)`、生成 `explosion` 效果。
- 结算：`enemies.length===0` → `state='victory'`；`player.hp<=0` → `state='defeat'`；两种态均停止战斗更新。
- 验证：`scoring.spec.ts` 覆盖三条路径——(a) 一次击毁：score+100、敌数-1；(b) 最终击毁：score 累加、敌数归 0、state=victory；(c) 玩家阵亡：hp 归 0、state=defeat。

### 7.3 双向对抗（ac 85e7de2f）
- 玩家子弹 → 敌方：扣敌方 hp，连续命中可击毁移除。
- 敌方子弹 → 玩家：扣玩家 hp（受无敌规则约束）。
- 验证：`combat.spec.ts` 分别构造两方向命中，断言敌方 hp 下降/移除、玩家 hp 下降。

### 7.4 可辨识度与动态反馈（ac e2f7f4d3）
- 玩家/敌方/双方子弹/障碍物用不同颜色+轮廓；页面标题区渲染“第 6 轮迭代”。
- 受击闪烁：命中瞬间为主角实体加 `hitFlash` 效果，时长 `hitFlashMs(100)`。
- 爆炸：击毁瞬间生成 `explosion` 效果，时长 `explosionMs(300)`，视觉比闪烁更重（更大半径/更多帧）。
- 验证：`e2e/visuals.spec.ts` 用 Playwright 截图核对页面标识与实体配色，并以逻辑时钟/性能计时记录确认闪烁≥100ms、爆炸≥300ms。

### 7.5 操作说明与重开复位（ac ff02d41f）
- 常驻说明区展示：移动、射击、重新开始。
- 重新开始：`engine.restart()` 重建新局——score=0、player.hp=5、敌方数量恢复 3、清除结算态与所有特效/子弹、`state='playing'`、重置 `firstFireAt`。
- 验证：`restart.spec.ts` 分别从 victory 与 defeat 触发重开，断言完整复位字段。

## 8. 输入与渲染

- 输入：方向键/WASD 移动、空格射击、R 或结算按钮重新开始；`KeyboardInput` 只产出意图，逻辑层校验状态（暂停/结算时忽略移动射击）。
- 渲染：`CanvasRenderer` 纯函数式读取快照绘制，颜色常量集中在渲染层样式表中，便于 e2e 断言像素/截图。
- HUD：`HudRenderer` 绘制得分/生命/剩余敌方，数据来自快照。

## 9. API 与数据安全评审（check: api_data_security_reviewed）

本交付为纯前端单机游戏，无后端接口、无网络请求、无用户数据上传或持久化：

- 无服务端 API 契约需要设计；无鉴权/会话/令牌。
- 无用户输入进入 DOM 的 `innerHTML`（文本一律 `textContent` 或 Canvas 绘制），规避 XSS。
- 无第三方分析/追踪脚本，无 Cookie、无 localStorage 敏感信息；游戏状态仅存内存。
- 静态资源由 nginx 托管，启用基础安全响应头（见 §12）。
- 结论：无敏感数据处理路径；评审通过，唯一外部面是静态资源交付。

对应可验证证据：源码中无 fetch/XHR/localStorage 写入敏感数据、无 innerHTML 注入、nginx.conf 含安全头。

## 10. 测试设计（单元 + e2e）

| 测试文件 | 覆盖验收标准 | 关键断言 |
|----------|--------------|----------|
| config.spec.ts | 3941a2b3、e2f7f4d3 | 5/3/2000/1200/100/300 全部阈值 |
| damage-timer.spec.ts | 3941a2b3 | 保护期内多次命中仅扣 1；1200ms 后可再受击 |
| combat.spec.ts | 85e7de2f | 双方向命中、hp 变化、实体移除 |
| scoring.spec.ts | 649ee7b9 | 单次/最终击毁、阵亡三路径与结算 |
| restart.spec.ts | ff02d41f | 胜/败重开后 score=0/生命5/敌3/结算关闭/战斗恢复 |
| e2e/visuals.spec.ts | e2f7f4d3 | 截图核对辨识度与“第6轮迭代”；闪烁≥100ms、爆炸≥300ms 计时 |

运行命令：
- 单元测试：`npm run test`（vitest run）
- 类型检查：`npm run typecheck`（tsc --noEmit）
- e2e：`npm run e2e`（playwright test）

## 11. 回滚方案（check: test_rollback_plan_ready）

- 版本回滚：所有变更在 `loop-20261228-0fb6ec` 分支提交；出问题以 `git revert` 回退到上一个稳定提交，无需数据库迁移或数据修复（无持久化数据）。
- 构建回滚：生产产物为静态资源，重新 `npm run build` 生成 `dist/`，容器镜像按 tag 重建即可切回旧镜像。
- 特性开关：阈值全部集中在 `config.ts`，若某项规则行为异常，可单独调回上一个稳定阈值而不改动其他逻辑，便于快速定位与降级。
- 数据：无持久化数据，回滚不涉及数据兼容问题。
- 测试回归：回滚后必须重跑 `npm run test` + `npm run typecheck`，确保退回版本仍通过全部阈值与路径测试。

## 12. 容器化部署方案（契约要求，默认采用 Docker）

本交付虽是纯静态前端，但按契约默认以容器方式交付并留存构建/运行证据。

| 关注点 | 方案 |
|--------|------|
| 基础镜像（构建） | `node:22-alpine` 执行 `npm ci && npm run build` |
| 基础镜像（运行） | `nginx:1.27-alpine`，仅拷贝 `dist/` 静态产物 |
| 构建方式 | 多阶段构建：build 阶段产出 `dist/`，运行阶段 nginx 托管 |
| 运行时依赖 | 仅 nginx；无 Node 运行时常驻 |
| 端口 | 容器内 `80`，compose 映射宿主机 `8080:80` |
| 环境变量 | 无运行时必需 env；`TZ` 可选项 |
| 数据持久化 | 无（游戏状态在浏览器内存，无服务端数据），无需数据卷 |
| 健康检查 | `GET /healthz`（nginx 返回 200）或 `GET /` 返回首页 |
| 安全头 | nginx.conf 增加 `X-Content-Type-Options`、`X-Frame-Options`、`Content-Security-Policy`(允许 self 与内联 canvas 脚本) |

Dockerfile 要点（多阶段）：

```dockerfile
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost/healthz || exit 1
```

编排：`docker-compose.yml` 单服务 `game`，`ports: ["8080:80"]`，`restart: unless-stopped`。

证据留存（开发/测试阶段执行并记录）：镜像构建命令与结果、容器启动后 `curl -I http://localhost:8080/healthz` 的 200 探测结果，均写入开发/部署记录。

> 说明：本阶段环境未预装 docker（`docker not found`），故构建与运行证据在开发与部署阶段补齐；本设计明确容器化路径与文件清单，不构成豁免（§豁免仅在部署记录中按规则显式声明）。

## 13. 前端目录与 Vite 配置

- `vite.config.ts`：配置 `server.allowedHosts: ['.monkeycode-ai.online']`；纯静态无后端代理需求。
- 开发预览：`npm run dev`（Vite dev server），生产预览走 nginx 容器。

## 14. 验收标准 → 设计落点 → 验证 映射

| 验收标准 ID | 设计落点 | 验证手段 |
|-------------|----------|----------|
| 3941a2b3 公平开局 | §4 config、§7.1 | config.spec + damage-timer.spec |
| 649ee7b9 击毁计分/结算 | §7.2 | scoring.spec |
| 85e7de2f 双向对抗 | §7.3 | combat.spec |
| e2f7f4d3 辨识/动态反馈 | §7.4、§8 | e2e/visuals.spec + config.spec |
| ff02d41f 说明/重开复位 | §7.5 | restart.spec |

## 15. 风险与依赖

- 时序稳定性：用固定时间步 + 逻辑时钟规避帧率抖动对计时断言的影响。
- 敌方 AI 复杂度：本迭代只需“不早于 2000ms 开火 + 能命中玩家”，AI 保持简单（定时/朝玩家方向射击），避免过度设计。
- 容器证据：本环境无 docker，需在开发/部署阶段补装或由具备 docker 的环境补齐镜像构建与运行证据。
- 产物：本阶段仅产出技术设计，不实现代码。
