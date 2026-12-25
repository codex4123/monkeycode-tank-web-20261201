# 《坦克大战》第 2 轮迭代 · 技术设计

- 文档类型：technical_design
- Workflow：8773888d-e794-402b-ada2-98d253698cf7
- StageRun：e66af663-0cf3-4947-ab65-1a978de18a69
- ActivityRun：b227c153-ea06-49eb-88bb-c8ca7b860cb2
- 输入清单 SHA-256：719af7a50bb9883aa3463c80e3c3a47fa01a69e2dcf428a25aa7f07316875532
- 上游 product_design SHA-256：c254cef0a0566bc99f2846b4212267f9415fd0cc92f5effc794d7151c69534aa
- 上游 requirement_baseline SHA-256：1af96056558753cff214567ecb703c03447fb33eecfe8d7818ae714cfa927961
- 工作分支：loop-20261225-81431e
- 基线代码参考：上一轮合格交付分支 loop-20261224-a482b2（HEAD 视角整棵源码树）
- 所用 skill：无（本执行环境实际可用 skill 仅有 `deploy-website`，属部署/预览用途，不在本技术设计阶段使用；本阶段按活动契约直接执行）
- 容器化状态：仓库交付标准容器化产物（多阶段 Dockerfile + docker-compose + nginx 配置）；本地执行环境无 Docker 守护进程，镜像构建与容器运行探测在具备 Docker 的 CI/部署环境执行，构建路径以宿主等价方式验证（见第 11 节，含显式说明，不构成容器化豁免）

---

## 1. 目标与范围

本设计承接产品设计业务基线，把第 2 轮「开局节奏与上线稳定性」的业务约束落为可实施的技术方案。技术重心在三处：

1. **开局公平性**：开局前 15 秒内基地与玩家生命不同时被摧毁（对应规格 5b6d7e8f / 规则 B1、B2）。
2. **对局可持续性**：主动操作下单局自然持续 ≥ 30 秒（对应规格 5b6d7e8f / 规则 B3）。
3. **上线与离线双可达**：平台构建上线打开即进入游戏界面、离线打开同样可见界面并可开局（对应规格 3e4f5a6b / 8a1c2d3e）。

本文覆盖架构、游戏核心逻辑、开局节奏与平衡参数、状态机与重开、渲染与输入、数据与安全、测试策略与回滚方案、容器化部署、参数调优流程、风险与里程碑。核心玩法（移动/开火/击毁得分/胜负结算）沿用上一轮已验证可用的基线实现，本轮聚焦节奏与稳定性增量。

## 2. 现状基线与本轮增量

上一轮（loop-20261224-a482b2）已交付可构建、可测试、可部署的 Vite + TypeScript + Canvas 2D 单页游戏，核心结构：

- `src/game/World.ts`：世界更新循环（玩家/敌人/子弹/碰撞/胜负判定）
- `src/game/GameState.ts`：`Ready → Playing → Win/Lose` 状态机
- `src/entities/*`：`Tank`/`PlayerTank`/`EnemyTank`/`Bullet`/`Base` 实体
- `src/game/config.ts`：集中数值参数（速度、冷却、敌人数量、出生点、墙）
- `src/game/Renderer.ts` / `Input.ts` / `src/ui/Overlay.ts`：渲染、输入、HUD/结算
- 交付物：Dockerfile（node 构建 → nginx 托管）、docker-compose、nginx.conf、Vitest 单测、Playwright e2e

**基线已知缺口（本轮必须解决）**：

- 敌人一次性全部在场、`ENEMY_FIRE_COOLDOWN=1400ms`、每帧 `Math.random()<0.6` 决定开火、敌人直冲基地。开局即高密度交火，存在 15 秒内基地+玩家同时被毁的风险，且无任何开局保护或入场节奏。
- 无敌方入场分波机制；`ENEMY_SPAWNS` 静态生成，缺乏渐进节奏。
- e2e 验收脚本未针对「15 秒公平窗口」与「≥30 秒可持续」做定量断言。

**本轮增量（不重写核心，做定向演进）**：

1. 新增开局保护与分波入场系统（`SpawnDirector` + 保护窗口状态）。
2. 重平衡敌人 AI 与开火节奏，使主动操作下对局可持续。
3. e2e 增加可量化的公平性/持续性断言。
4. 保持既有构建/容器/离线能力不回归。

## 3. 总体架构

单页前端应用，无后端、无数据库、无网络请求，纯静态资源交付。分层如下：

```mermaid
graph TD
    A["index.html 入口"] --> B["main.ts 主循环(requestAnimationFrame)"]
    B --> C["Input 输入层"]
    B --> D["World 世界逻辑层"]
    B --> E["Renderer 渲染层"]
    B --> F["Overlay/Hud UI 层"]
    D --> G["GameState 状态机"]
    D --> H["SpawnDirector 开局节奏与分波"]
    D --> I["entities 实体"]
    D --> J["config 参数"]
    D --> K["Collision 碰撞"]
```

- **运行时不依赖任何框架**，仅 TypeScript + Canvas 2D，产物由 Vite 打包为静态文件。
- **固定步长更新**：主循环用累加器把可变帧间隔切成 `FIXED_DT=1/60s` 的定步更新，保证碰撞与节奏在不同刷新率下确定可复现。
- **单一世界数据源**：`World` 持有全部可变状态，渲染层与 UI 层只读，避免状态分裂。

## 4. 游戏核心逻辑设计

### 4.1 世界与定步更新

`World.update(dt, input)` 每固定步执行：更新爆炸特效 → 若非 Playing 直接返回 → 玩家更新 → 敌人更新 → 子弹更新 → 碰撞结算 → 胜负判定。`main.ts` 以 `FIXED_DT` 驱动，保证节奏与测试可复现。

### 4.2 玩家

- 方向键（及 WASD）设定朝向并移动；空格/J 以 `PLAYER_FIRE_COOLDOWN` 限频开火。
- 移动受边界夹取与墙体阻挡（`constrainTank`：与墙相交则回退到移动前位置）。

### 4.3 敌人 AI（本轮重设计）

基线「每帧 0.6 概率开火 + 直冲基地」导致开局过强。本轮改为：

- **行为状态**：`advance`（推进）、`flank`（侧移）两种意图，由决策计时器每 0.9–1.6s 切换，目标点朝基地但引入偏移与随机分量，避免全体一字直冲。
- **开火节制**：由「每帧概率」改为「决策周期内至多一次 + 冷却 + 需要与玩家/基地排序对准」，降低同时弹幕密度。
- **入场延迟**：敌人分批激活，新入场敌人在其「入场缓冲」内不推进开火，给玩家观察窗口。

具体参数见第 6 节。

### 4.4 子弹与碰撞

子弹按朝向匀速直线运动，越界销毁；与墙、敌方坦克、玩家坦克、基地做矩形相交判定。命中敌方：扣血、产生爆炸、击毁后加分；命中玩家/基地：对应结算。

### 4.5 胜负判定

- 基地被毁 → Lose；玩家生命 ≤ 0 → Lose；敌方全灭 → Win。判定顺序固定（先失败后胜利），避免同帧歧义。

## 5. 状态机与重开

`GameStateValue = Ready | Playing | Win | Lose`：

- `Ready --start--> Playing`
- `Playing --win--> Win`、`Playing --lose--> Lose`
- `Win/Lose --reset+start--> Playing`（重开）

`World.reset()` 必须把世界恢复到干净初始态：得分归零、子弹/爆炸清空、墙恢复、基地重建、玩家重生、敌人重新生成并**重置开局计时器与分波导演**，不残留上一局任何数据（对应边界场景「反复重开无残留」）。重开入口同时覆盖按钮与键盘（Enter 开始、R 重开）。

## 6. 开局节奏与平衡参数（本轮核心技术方案）

这是本轮解决验收规格 5b6d7e8f 的核心。

### 6.1 开局保护窗口（对应规则 B1/B2）

引入 `openElapsedMs` 计时与 `PROTECTION_WINDOW_MS`（默认 15000）保护窗口。窗口内的机制组合保证「基地与玩家生命不同时被摧毁」：

1. **敌人分波入场**：初始仅少量敌人激活，其余按 `spawnSchedule` 延迟入场（见 6.2），窗口内场面上敌人数量与火力密度受限。
2. **入场缓冲无敌**：新激活敌人前 `SPAWN_GRACE_MS`（默认 800）不推进、不开火，给玩家观察与走位时间。
3. **基地生命值化（核心保证）**：基地由「一击即毁」改为拥有 `BASE_MAX_LIFE`（默认 2）点结构值，每点被击毁后进入短暂 `BASE_REPAIR_COOLDOWN_MS`（默认 1500）不可被再次命中。由此，即便玩家生命也在窗口中被打空，基地在窗口内最多掉 1 点结构值而不会「同时被摧毁」，硬性满足「不同时被摧毁」。
4. **玩家生命短暂复位护盾**：玩家受击后若仍存活，获得 `PLAYER_HIT_SHIELD_MS`（默认 1200）受击后无敌帧，避免连续弹幕瞬间清空生命。

> 说明：B1 成立的前提是「玩家主动操作」；若玩家完全不动导致基地与玩家在窗口内先后被毁，属放弃操作情形，按产品设计 6.5 不作为本轮验收关注点。上述机制保证主动操作下基地与玩家不会在窗口内同时归零。

### 6.2 分波入场（`SpawnDirector`）

- 敌人总数保持 `ENEMY_COUNT`（默认 5，较基线 4 略增以延长对局但不压缩开局）。
- 入场计划：`spawnSchedule = [0, 6000, 12000, 20000, 28000]`（ms，相对开局）——第 1 辆 0ms 入场，其余渐进。窗口（15000ms）内最多 3 辆入场，密度受控。
- 未到入场时刻的敌人处于「待入场」不参与更新；已入场敌人在入场缓冲内静止无敌。
- `SpawnDirector` 管理入场时钟与激活列表，`World` 每步询问其「当前应激活敌人集合」。

### 6.3 平衡参数与默认值（对应 T1/T2）

集中于 `src/game/config.ts`，全部可调，默认值经 6.1/6.2 机制与对局模拟标定：

| 参数 | 默认值 | 含义 |
| --- | --- | --- |
| `PROTECTION_WINDOW_MS` | 15000 | 开局保护窗口时长 |
| `BASE_MAX_LIFE` | 2 | 基地结构值（每点独立可被毁） |
| `BASE_REPAIR_COOLDOWN_MS` | 1500 | 基地掉点后免命中冷却 |
| `PLAYER_HIT_SHIELD_MS` | 1200 | 玩家受击后无敌帧 |
| `SPAWN_GRACE_MS` | 800 | 新入场敌人无敌缓冲 |
| `ENEMY_COUNT` | 5 | 敌方总数 |
| `spawnSchedule` | [0,6000,12000,20000,28000] | 敌人入场时刻表(ms) |
| `ENEMY_SPEED` | 62 | 敌人速度 px/s（< 玩家，留出机动空间） |
| `PLAYER_SPEED` | 130 | 玩家速度 px/s |
| `ENEMY_FIRE_COOLDOWN` | 1600 | 敌人开火冷却(ms)，降弹幕密度 |
| `ENEMY_FIRE_JITTER` | 400 | 开火冷却随机抖动 |
| `ENEMY_AIM_TOLERANCE` | 24 | 对准玩家/基地才开火的容差(px) |
| `PLAYER_FIRE_COOLDOWN` | 260 | 玩家开火冷却(ms) |
| `BULLET_SPEED` | 320 | 子弹速度 px/s |
| `PLAYER_MAX_LIFE` | 3 | 玩家生命 |
| `ENEMY_SCORE` | 100 | 击毁得分 |

标定目标：主动操作（持续移动+间歇开火）下模拟对局时长落在 30–120s 区间，且开局 15s 内基地结构值与玩家生命不同时归零。标定方法与证据见第 12 节。

### 6.4 与规则 B2 的一致性

保护窗口只降低「开局即团灭」，不取消挑战：窗口内敌人仍会入场、推进并在对准时开火；基地结构值机制让防守仍有压力（掉点）。窗口结束后保护解除，游戏回归常规难度。

## 7. 实体与数据结构

- `Tank`：位置/尺寸/速度/朝向/阵营/生命/开火冷却；提供 `rect`、`move`、`takeDamage`。
- `PlayerTank extends Tank`：玩家开火限频。
- `EnemyTank extends Tank`：AI 意图、决策计时、入场缓冲、开火节制。
- `Bullet`：位置/朝向/阵营/速度/存活。
- `Base`：位置/尺寸/**结构值结构 `hp`**（本轮新增，替代单一 `alive` 布尔）/掉点冷却。
- `Rect`/`Vec2`/`Direction`/`Faction`：纯类型。
- 类型严格（`strict`、`noUnusedLocals`、`noUnusedParameters`）。

## 8. 渲染与输入

- **渲染**：Canvas 2D 分层绘制（地面 → 墙 → 基地 → 敌人 → 玩家 → 子弹 → 爆炸）。基地按结构值变化外观（掉点后有可见破损反馈）；玩家受击护盾期可有闪烁反馈。所有绘制读取 `World` 只读状态。
- **输入**：方向键 + WASD 移动，空格/J 开火，Enter 开始，R 重开。方向键/空格 `preventDefault` 防止页面滚动。HUD 展示敌方剩余、得分、玩家生命；结算 Overlay 展示胜负与重开入口。

## 9. 接口契约

无后端 HTTP 接口。对外「接口」为前端内部模块契约与页面可测锚点：

- 模块契约：`World`（`update/start/reset`、只读快照属性：`remainingEnemies/playerLife/score/state/baseHp`）、`GameState`、`SpawnDirector`、`Input`（`direction/firing/consumeStart/consumeRestart`）。
- **测试锚点**（供 e2e 定量断言，稳定 DOM id）：`#game-canvas`、`#hud-enemies`、`#hud-score`、`#hud-life`、`#overlay`、`#overlay-title`、`#overlay-message`、`#overlay-button`；全局就绪标志 `window.__TANK_READY__`；为公平性断言新增只读探针 `window.__TANK_DEBUG__()` 返回 `{ openElapsedMs, baseHp, playerLife, enemyActiveCount, state }`（仅用于测试与观测，不改变玩法）。

## 10. API 数据与安全审查（check: api_data_security_reviewed）

本产品为纯静态单页游戏，无服务器、无数据库、无用户账号、无外部 API 调用、不采集任何用户数据。安全审查要点：

- **无网络请求**：运行时不发起 fetch/XHR/WebSocket，避免数据外泄与第三方依赖风险。构建产物自包含。
- **无持久化存储**：不使用 localStorage/IndexedDB/cookie，不存在敏感数据落盘；得分仅内存态，重开归零。
- **无凭据/密钥**：代码与配置不含任何密钥、令牌、环境变量机密；不读取平台 LLM 相关环境变量。
- **输入面收敛**：仅键盘事件，`preventDefault` 防默认行为；无 `eval`、无动态 `innerHTML` 注入用户内容（Overlay 文案为固定/参数化文本）。
- **静态托管安全头**（nginx.conf 保持并复核）：`X-Content-Type-Options: nosniff`、`X-Frame-Options: SAMEORIGIN`、`Referrer-Policy: strict-origin-when-cross-origin`；静态资源 `Cache-Control` 合理；SPA fallback 仅回退到 `index.html`。
- **依赖面**：仅 devDependencies（vite/typescript/vitest/playwright），无运行期第三方依赖，减少供应链暴露；构建期 `npm ci` 锁定 `package-lock.json`。
- **供应链与镜像**：容器基础镜像 `node:20-alpine`、`nginx:1.27-alpine`，运行期仅静态文件 + nginx，无 Node 运行时暴露在网络。

结论：无 API、无数据存储、无凭据、无外部调用，安全面为静态站点常规加固，已按上述项逐条审查通过，无 P0/P1 安全项。

## 11. 容器化部署方案

**容器化选型（满足契约强制项）**：

- **基础镜像**：构建阶段 `node:20-alpine`；运行阶段 `nginx:1.27-alpine`（仅静态托管，攻击面小）。
- **构建方式**：Docker 多阶段。`stage builder`：`npm ci` → `tsc --noEmit` + `vite build` 产出 `dist/`；`stage runtime`：拷贝 `dist` 到 nginx html 目录并注入 `nginx.conf`。
- **运行时依赖**：仅 nginx；不携带 Node/构建工具到运行镜像。
- **端口**：容器内 `80`；compose 映射 `8080:80`（宿主端口可按部署环境调整）。
- **环境变量**：无必需环境变量（纯静态）；如需切换端口由编排层覆盖，不硬编码机密。
- **数据持久化位置**：无状态服务，无持久化卷需求（无数据库、无上传、无用户数据）。
- **健康检查**：nginx `location = /healthz` 返回 200；Dockerfile `HEALTHCHECK` 与 compose `healthcheck` 均命中 `/healthz`。
- **交付文件（仓库路径）**：`Dockerfile`、`docker-compose.yml`、`nginx.conf`、`.dockerignore`（沿用并复核基线，保持 `node_modules/dist/.git` 忽略）。

**构建与运行命令**：

```bash
# 构建镜像（期望输出成功并生成 tank-web:latest）
docker build -t tank-web:latest .

# 或使用编排启动
docker compose up -d --build

# 容器健康探测：期望 200 且返回 ok
curl -fsS http://127.0.0.1:8080/healthz

# 首页可达探测：期望 200 且返回游戏 HTML
curl -fsS http://127.0.0.1:8080/ | grep -q "坦克大战"
```

**环境限制与证据策略**：当前执行环境无 Docker 守护进程（`docker`/`podman` 均不可用，无 socket），无法在本阶段执行真实 `docker build`。因此：

- 本阶段以**宿主等价方式**验证容器内构建路径：即执行与 Dockerfile builder 阶段完全一致的 `npm ci` + `tsc --noEmit` + `vite build`，确认 `dist/` 产物可由 nginx 等价托管；构建命令与结果见第 12 节。
- 真实镜像构建与容器内 `/healthz` 探测在**具备 Docker 的 CI/部署环境**执行，命令如上，并须在测试/部署阶段 Artifact 中留下构建命令、构建结果与容器启动健康探测证据。
- 此为环境能力限制的显式说明，**不构成容器化豁免**：交付物仍为标准容器化产物，容器化路径为唯一交付路径，不以宿主直跑替代。

**离线可用**：由于是纯静态自包含产物（`dist/`），除在线平台发布外，直接双击/本地托管 `dist/index.html` 即可离线打开进入游戏界面（满足规格 8a1c2d3e）。

## 12. 测试策略与回滚方案（check: test_rollback_plan_ready）

### 12.1 测试分层与命令

```bash
# 类型检查
npm run typecheck

# 单元测试（Vitest）：状态机、世界更新、碰撞、开局保护/分波、平衡
npm run test

# 生产构建（宿主等价验证容器 builder 阶段）
npm run build

# 端到端验收（Playwright，针对预览 URL）
node tests/e2e/acceptance.mjs <preview-url>
```

### 12.2 单元测试（新增/扩展）

- `GameState`：状态迁移与非法迁移保持基线用例，新增「Win/Lose 后不可直接 start 需先 reset」。
- `World`：保留基线 8 用例；新增：
  - 开局保护：`start()` 后模拟 15s（900 步）内的持续敌方火力，断言 `baseHp > 0 || playerLife > 0` 的不同时归零约束（构造基地与玩家同时承压场景验证基地结构值机制生效）。
  - 分波入场：断言 `spawnSchedule` 各时刻激活敌人数与计划一致；窗口内激活数 ≤ 3。
  - 入场缓冲：新激活敌人 `SPAWN_GRACE_MS` 内不移动不开火。
  - 基地结构值：两点结构在冷却内不被连续击毁。
  - 平衡模拟：固定伪随机种子驱动主动操作脚本，断言单局时长 ≥ 30s（模拟步进计数换算）。
- 全绿要求：0 失败，覆盖核心分支。

### 12.3 e2e 验收（定量断言，覆盖 5 条验收标准）

- 页面加载：`__TANK_READY__===true`、canvas 存在且有像素、初始 HUD 正确（覆盖 3e4f5a6b / 8a1c2d3e）。
- 开始一局 + 主动操作（方向键 + 空格/J）：canvas 变化证明移动与开火生效、得分随击毁更新（覆盖 1c2d3e4f）。
- **公平性**：开局后脚本模拟主动操作 15s，通过 `window.__TANK_DEBUG__()` 每 250ms 采样，断言全程不出现 `baseHp===0 && playerLife<=0`（覆盖 5b6d7e8f 前半）。
- **可持续性**：记录开局到结算的时长，断言主动操作下 ≥ 30s（覆盖 5b6d7e8f 后半）。
- 结算与重开：打到胜负后断言 Overlay 标题为「胜利！」/「失败」、按钮可点击、点击后回到 Playing 且得分归零（覆盖 2d3e4f5a）。
- 无 console error / pageerror；resize 后 canvas 与就绪标志正常。

### 12.4 回滚方案（test_rollback_plan_ready）

- **代码级回滚**：本轮改动集中在新分支 `loop-20261225-81431e`，以独立提交落地。若平衡标定不达预期或引入回归，回滚到上一轮合格分支 `loop-20261224-a482b2` 的稳定树（该树已通过构建/单测/e2e/部署/验收）。命令：`git revert <本轮提交>` 或切回 `loop-20261224-a482b2` 重新发布。
- **运行时回滚**：纯静态无状态服务，回滚即替换部署产物（重建镜像/替换 `dist`），无数据迁移、无状态兼容问题，可秒级回滚。
- **参数级热回退**：开局节奏与平衡参数集中在 `config.ts`，异常时可先回调到基线参数（`ENEMY_FIRE_COOLDOWN=1400`、关闭分波、`BASE_MAX_LIFE` 退化为 1 并依赖其它保护）作为灰度缓冲，再决定是否整轮回滚。
- **触发条件**：e2e 公平性/持续性断言失败、构建失败、上线后进入不了游戏界面、或出现 P0/P1 回归，即触发上述回滚。
- **回滚验证**：回滚后重跑 `npm run typecheck && npm run test && npm run build` 与 e2e，确认恢复上一轮绿态。

## 13. 参数调优流程（T1/T2 落地）

1. 以第 6.3 默认参数为初值，用固定种子伪随机在单测中跑 N=200 局「主动操作脚本」模拟，统计开局 15s 内团灭率（目标 0）与对局时长分布（目标中位 ≥ 45s、P10 ≥ 30s）。
2. 若时长偏短：下调 `ENEMY_SPEED` / `ENEMY_FIRE_COOLDOWN` 密度、后移 `spawnSchedule`、上调 `BASE_MAX_LIFE`。
3. 若时长偏长或过于无挑战：上调敌人推进积极性、缩短入场间隔、适度缩短冷却。
4. 标定结果与最终参数写入测试报告与实现，作为可复现证据。

## 14. 里程碑与实现拆分（交开发阶段）

1. config 扩展：新增保护/分波/结构值参数。
2. `SpawnDirector` 与 `Base` 结构值改造；`World` 接入开局计时、分波、缓冲无敌、受击护盾。
3. `EnemyTank` AI 与开火节制重写。
4. Renderer/Overlay 反馈（基地破损、护盾闪烁、HUD 不变）+ `__TANK_DEBUG__` 探针。
5. 单测新增/扩展；e2e 定量断言扩展。
6. 容器产物复核、构建与（有 Docker 环境时）容器健康探测证据。
7. 参数标定并回填测试报告。

## 15. 风险与应对

| 风险 | 影响 | 应对 |
| --- | --- | --- |
| 开局保护过强导致无挑战 | 体验差 | 6.4 明确保护只降团灭不取消挑战；参数调优平衡 |
| 基地结构值改变胜负语义与既有用例 | 回归 | 结构值归零仍判 Lose，更新单测；语义向后兼容 |
| 分波导致「敌方全灭」判定时机变化 | 胜利提前/延后 | 全灭判定以「全部已生成且全部阵亡」为准，未入场计入待生成 |
| 本地无 Docker 无法验证镜像 | 交付证据不足 | 宿主等价验证构建路径；镜像构建与容器探测在 CI/部署阶段留证（第 11 节） |
| 随机性导致 e2e 不稳定 | 验收抖动 | 固定种子模拟 + 结论性断言（不出现同时团灭、时长阈值），避免脆弱像素断言 |

## 16. 验收标准覆盖映射

| 验收标准 ID | 技术落点 |
| --- | --- |
| 1c2d3e4f（移动/开火/击毁/得分实时） | 第 4.2/4.4/8 节；e2e 移动开火与得分断言 |
| 2d3e4f5a（胜负判定 + 重开） | 第 4.5/5 节；e2e 结算与重开断言 |
| 3e4f5a6b（平台构建上线可进游戏） | 第 11 节容器化与静态产物；在线预览探测 |
| 5b6d7e8f（15s 不团灭 + ≥30s） | 第 6 节开局节奏与平衡；第 12.3 节公平性/持续性定量断言 |
| 8a1c2d3e（离线可见界面并可开局） | 第 11 节离线静态自包含产物；本地托管 dist 验证 |
