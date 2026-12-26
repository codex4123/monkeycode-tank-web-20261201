# 《坦克大战》第 3 轮迭代 · 游戏效果改进 · 技术设计

- 文档类型：technical_design
- Workflow：6f4360e3-721d-46a2-a172-17a6d68e88e3
- StageRun：f01045b1-8601-4d6b-8c78-922610334d3e
- ActivityRun：d5fe0700-6635-43c8-94cc-c3b92ae05104
- Activity ID：d5fe0700-6635-43c8-94cc-c3b92ae05104
- 输入清单 SHA-256：3a3ff5fb194fe19bf6bc3900e2206f75cafeb3c6c2df00d7d64d74d3cb8d3004
- 上游 product_design SHA-256：ad0725c736a0802fff58dff19ccd29f3a9513e214846ea1c5f3489a7f81eb086
- 上游 requirement_baseline SHA-256：b48a8d109681aa056e0e20b173a7442169e3d1a7b1ae6845f16e4e5aacc87e5b
- 工作分支：loop-20261226-7ec33c
- 基线代码参考：上一轮合格交付分支 loop-20261225-81431e（现有可玩单关游戏，commit 9f8babf）
- 所用 skill：无（本执行环境实际可用 skill 仅有 `deploy-website`，属部署/预览用途，不在技术设计阶段使用；本阶段按活动契约直接执行技术设计）
- 容器化状态：仓库交付标准容器化产物（多阶段 `Dockerfile` + `docker-compose.yml` + `nginx.conf`）。开发阶段产出 Dockerfile 并留下镜像构建与容器启动探测证据；本地执行环境无 Docker 守护进程时，构建期以宿主等价构建（`npm ci && npm run build`）与静态服务探测验证同一产物路径，部署阶段在具备 Docker 的 CI/部署环境执行容器化路径（详见第 11 节，含显式说明，不构成容器化豁免）。

> 本文把产品设计业务基线（六条验收标准 A–F、12 条业务规则 R1–R12、七类任务流）落为可实现、可验证、可部署的技术方案。所有接口/数据结构/技术栈/部署决策在此确定；产品设计阶段留给技术评估的 6 项待确认项（第 12 节）在此给出结论并回填。

---

## 1. 目标与范围

本轮技术重心是把"能玩通的单关演示"升级为"看得清、听得见、有层次、跨设备可用"的完整小游戏，技术上分四个增量域：

1. **感知层（视觉+听觉）**：主体视觉区分、事件驱动的动效与粒子系统、Web Audio 合成音效与音乐、音乐/音效独立开关与跨刷新持久化。
2. **关卡流程层**：关卡数据表（≥3 关）、关卡状态推进、关卡过渡、难度曲线参数化、状态复位。
3. **敌人行为层**：从单点 AI 升级为带寻路（A*）与多种行为变体的敌人，含避障与主动攻击。
4. **跨设备适配层**：响应式布局（360–1440px 不裁切）、HUD 四项常显、暂停/继续、触屏虚拟控件。

**沿用不改**：核心玩法（四方向移动、开火、碰撞、生命、胜负判定）、固定步长主循环、`World` 单一数据源、上一轮开局节奏保护机制（保护窗口 + 分波入场 + 受击护盾）。

**不引入**：后端、数据库、网络请求、账号体系。仍为纯静态单页应用，交付形态与上一轮一致（静态资源 + nginx 容器）。

---

## 2. 现状基线与本轮增量

### 2.1 现有结构（基线 loop-20261225-81431e）

- 技术栈：Vite 5 + TypeScript 5 + Canvas 2D，无运行时框架；Vitest 单测 + Playwright e2e。
- 关键模块：`src/game/World.ts`（世界更新）、`src/game/GameState.ts`（`Ready→Playing→Win/Lose`）、`src/game/SpawnDirector.ts`（分波入场）、`src/game/Input.ts`（键盘）、`src/game/Renderer.ts`（Canvas 绘制）、`src/entities/*`（实体）、`src/ui/Overlay.ts`（Overlay+Hud）、`src/game/config.ts`（数值与墙布局）。
- 容器：多阶段 `Dockerfile`（node 构建 → nginx 托管），`docker-compose.yml`，`nginx.conf`（含 `/healthz`）。

### 2.2 基线缺口（本轮必须解决，对应产品设计第 1.1 节）

| 缺口 | 现状 | 本轮方案归属 |
| --- | --- | --- |
| 主体区分度不足 | 所有主体都是色块，玩家/敌人仅靠绿/红区分 | 第 6 节 视觉系统 |
| 反馈单一偏弱 | 仅一个命中爆炸环，无分事件动效 | 第 6 节 特效/粒子系统 |
| 完全无声 | 无音频 | 第 7 节 音频系统 |
| 仅一张图单向流程 | 固定墙、固定 5 敌、打完重开同一图 | 第 8 节 关卡系统 |
| 信息与操控只面向桌面全尺寸 | HUD 缺"关卡/暂停"，无响应式与触控 | 第 9 节 适配/触控 |

### 2.3 本轮增量清单（不推翻既有能力）

1. `config.ts` → 拆分为 `config.ts`（全局常量）+ `levels.ts`（关卡数据表）+ `audio.ts`（音频参数）；墙/出生点/敌人数/难度参数从全局常量迁入关卡数据，保留默认导出以兼容旧测试。
2. `GameState` 增加关卡推进能力（`currentLevel`、`advanceLevel()`、`LevelClear` 过渡态）。
3. `Renderer` 重写主体绘制（每类主体独立形态）+ 新增 `Effects` 粒子/动画系统 + 屏幕震动。
4. 新增 `AudioManager`（Web Audio 合成），接入事件总线；新增 `Settings`（localStorage 持久化开关）。
5. 新增 `EnemyAI` 寻路（A*）+ 三档行为变体；`EnemyTank` 持有行为档案。
6. 新增 `TouchControls` 虚拟控件；`Input` 抽象为统一输入源（键盘 + 触控）。
7. `index.html` / `style.css` 重做响应式布局与 HUD 四项常显 + 暂停/声音开关 + 关卡过渡与结算层。
8. e2e / 单测补齐六条验收标准的定量断言。

---

## 3. 总体架构

单页前端应用，无后端。分层与数据流：

```mermaid
graph TD
    A["index.html 入口 + 响应式容器"] --> B["main.ts 主循环(rAF + 定步累加器)"]
    B --> C["InputHub 统一输入(键盘+触控)"]
    B --> D["World 世界逻辑(单一数据源)"]
    B --> E["Renderer 渲染 + Effects 特效"]
    B --> F["UI 层 Overlay/Hud/Pause/Settings/TouchControls"]
    B --> G["AudioManager 音频"]
    D --> H["GameState 状态机(含关卡推进)"]
    D --> I["LevelManager 关卡数据与难度"]
    D --> J["EnemyAI 寻路与行为"]
    D --> K["entities 实体"]
    D --> L["EventBus 事件总线"]
    L --> G
    L --> E
    M["Settings localStorage"] --> F
    M --> G
```

- **单向数据流**：`World.update` 是唯一改动游戏状态的地方；`EventBus` 承载"发生了什么"（开火/命中/摧毁/受击/胜负/过关），`Renderer`、`AudioManager`、`UI` 只订阅、只读，避免表现层与逻辑层耦合。
- **固定步长**：沿用 `FIXED_DT=1/60s`，保证节奏、碰撞、AI、测试可复现。
- **表现与逻辑分离**：音频缺失、触控缺失、特效降级都不得阻断 `World` 逻辑（对应 R4 与异常场景"声音缺失不影响可玩性"）。

---

## 4. 关卡与状态机设计

### 4.1 状态机扩展

在既有 `GameStateValue` 基础上新增 `LevelClear` 与 `Paused` 两个运行态，形成：

```
Ready --start--> Playing
Playing --pause--> Paused --resume--> Playing
Playing --allEnemyDead & 非末关--> LevelClear --next--> Playing(下一关)
Playing --allEnemyDead & 末关--> Win
Playing --playerLife<=0 或 baseDead--> Lose
Win/Lose/任意 --restart--> Ready -> Playing(第1关)
```

- `Paused` 与 `LevelClear` 均**冻结** `World` 逻辑更新（帧仍渲染，特效 ttl 也冻结）；`Paused` 保留全部战斗状态无损，`LevelClear` 仅保留分数与关卡进度、清理战场残留。
- `GameState` 增加 `currentLevel: number`（1 起）、`advanceLevel()`、`isPaused()`、`pause()/resume()`。`LevelClear` 采用**限时自动推进**（默认 1500ms 后进入下一关，见 4.4 待确认项结论），期间可点击"继续"提前推进。

### 4.2 关卡数据结构

```ts
// src/game/levels.ts
export interface EnemyProfile {
  behavior: 'chaser' | 'hunter' | 'camper'   // 行为变体
  speed: number
  maxLife: number
  fireCooldownMs: number
}
export interface LevelConfig {
  index: number                 // 1 起
  name: string
  walls: LevelWall[]            // 含 destructible 标记
  playerSpawn: Vec2
  basePosition: Vec2
  baseMaxLife: number
  enemySpawns: Vec2[]
  enemyProfiles: EnemyProfile[] // 与 enemySpawns 一一对应
  spawnSchedule: number[]       // 相对开局 ms 的入场时刻
  protectionWindowMs: number    // 开局保护窗口
}
export const LEVELS: LevelConfig[] = [/* 3 关 */]
```

- 墙、出生点、敌人组合、入场节奏、保护窗口**全部关卡化**，全局 `config.ts` 只保留与关卡无关的物理与循环常量（`CANVAS_*`、`TILE`、`FIXED_DT`、`BULLET_SIZE` 等）。
- `World` 依据 `GameState.currentLevel` 从 `LevelManager` 取当前 `LevelConfig` 构建世界；`reset()` 回到第 1 关；`advanceLevel()` 切换到下一关并重建战场。

### 4.3 三关的内容差异与难度曲线（对应验收 F `c51984a5`、业务规则 R5）

| 维度 | 第 1 关（热身） | 第 2 关（夹击） | 第 3 关（高压） |
| --- | --- | --- | --- |
| 地图布局 | 对称开阔，砖墙为主，2 处钢墙掩体，通路宽 | 中央十字钢墙切割成四象限，多段砖墙 | 迷宫式多通道，钢墙+砖墙混合，基地前方双砖墙 |
| 敌人数 | 4 | 5 | 6 |
| 敌人行为 | 全 `chaser`（直冲为主动攻击） | `chaser` + `hunter`（会追击玩家） | `chaser` + `hunter` + `camper`（蹲守要道） |
| 敌人速度 | 70 基准 | 80–90 | 90–105（含 1 辆高速） |
| 敌人生命 | 全 1 | 混 1–2 | 混 1–3（含 1 辆装甲兵） |
| 敌人开火冷却 | 1800ms | 1500ms | 1200ms |
| 开局保护窗口 | 15s | 12s | 10s |
| 可感知差异 | 开阔对枪 | 迂回夹击 | 通道遭遇+装甲压力 |

- 难度提升由"数量 + 速度 + 生命 + 行为组合"共同形成，逐关可感知（对应 R5）。三关均在可完成范围内：每关提供足够墙体掩体与保护窗口；难度参数集中定义，便于回归调参（第 14 节）。
- **末关判定**：`currentLevel === LEVELS.length` 时过关即 `Win`。

### 4.4 待确认项结论（回填产品设计第 10 节）

1. **关卡过渡交互形态**：采用"限时自动推进为主 + 可点击提前推进"（自动 1500ms，期间展示"第 N 关通过"面板）。理由：连续进入体验顺畅、不打断心流，同时满足"玩家可主动推进"。
2. **触控控件布局**：采用**左下方向键组（十字四键）+ 右下圆形开火键**（非摇杆）。理由：方向键组在窄屏定位稳定、可精确控制四方向（符合坦克四方向移动），摇杆在小屏易误触且与四方向玩法不符。
3. **声音资源与自动播放限制**：使用 Web Audio 运行时**合成**（无外部音频文件），播放链路在玩家首次交互（点击开始 / 按键 / 触屏）后 `AudioContext.resume()`；自动播放被拦截时静默降级，游戏照常可玩。
4. **性能目标可验证口径**：见第 13 节；用 rAF 帧间隔采样 + 输入时间戳（`performance.now()` 到画面更新）测量。目标：期间 ≥95% 帧耗时 ≤33.4ms，输入→画面响应 ≤100ms，无未捕获异常。
5. **难度曲线参数**：由 4.3 表格标定；集中存放于 `levels.ts`。
6. **声音开关默认状态与持久化**：默认**音乐关、音效开**（音乐默认关闭避免突兀，音效默认开保证"听得见"）。持久化载体为 `localStorage`（键前缀 `tank.*`），只存布尔开关，不采集任何个人信息，符合"可记忆 + 无数据采集"底线。

---

## 5. 游戏核心逻辑设计（沿用 + 增量）

### 5.1 世界更新顺序（保持不变，新增订阅点）

`World.update(dt, input)`：更新特效计时 → 若非 `Playing` 直接返回（`Paused`/`LevelClear`/结算冻结逻辑）→ 玩家更新 → 敌人更新（AI+移动+开火）→ 子弹更新 → 碰撞结算 → 胜负判定。新增：每个游戏事件在产生处向 `EventBus` 发布（如 `emit('fire', {...})`、`emit('hit', {...})`），表现层订阅消费，逻辑层不感知表现。

### 5.2 玩家 / 敌人 / 子弹 / 基地 / 墙

沿用既有 `Tank`/`Bullet`/`Base` 与碰撞逻辑（`Collision.ts` 的 `rectsIntersect`/`clampToBounds`），做以下增量：

- `Tank` 增加 `behavior` 字段（敌人用）与 `hitFlashMs`（受击闪烁，供渲染读取）。
- `EnemyTank` 接入 `EnemyAI`（第 10 节），每帧由 AI 决定下一方向意图与是否开火。
- 碰撞结算新增事件发布与粒子触发：墙体命中（可破坏墙碎裂）、坦克摧毁（爆炸+得分）、玩家/基地受击（震动+反馈）。

### 5.3 重开与关卡复位（对应 R10）

`restart()` 执行：`GameState.reset()`（回到 `Ready`、`currentLevel=1`）→ `World.reset()`（清空 enemies/bullets/effects/score，重建第 1 关战场与玩家/基地）→ 音频停掉当前音乐、重置 HUD。确保反复重开无任何残留（e2e 断言：重开后 score=0、level=1、enemies 为第 1 关数量、bullets 清空）。

---

## 6. 视觉系统设计（对应验收 D `55b65119`、R1、R2、R3）

### 6.1 主体视觉区分（R1）

每类主体采用**形态 + 颜色 + 图案**三重区分，无需文字即可辨认：

| 主体 | 形态特征 | 主色 | 关键细节 |
| --- | --- | --- | --- |
| 玩家坦克 | 方形车体 + 炮塔圆 + 炮管 + 履带条纹 | 青绿 `#4adc6a` | 履带刻痕、炮塔高光，方向随朝向旋转炮管 |
| 敌人坦克 | 棱角车体 + 炮管 + **头顶敌我图标（红色三角标）** | 深红 `#e85c5c` | 有明显"敌"标记图案；装甲兵有双层甲片 |
| 炮弹 | 小圆点 + 拖尾 | 亮黄 `#ffe066` | 沿飞行方向短拖尾 |
| 可破坏障碍（砖墙） | 砖块纹理（交错砖缝） | 砖橙 `#b06a3a` | 被打后碎裂成砖块粒子 |
| 不可破坏障碍（钢墙） | 金属块（对角高光线） | 冷灰蓝 `#6a6a8a` | 命中有火花但不变形 |
| 基地 | 鹰徽/星形盾牌图样 + 生命条 | 金黄 `#ffd24a` | 受损裂缝随 hp 降低加深，摧毁变灰飞散 |

### 6.2 事件动效与粒子系统（R2、R3，命中 100ms 内开始）

新增 `Effects` 系统（对象池 + ttl），订阅 `EventBus` 事件：

| 事件 | 视觉反馈 | 声音 |
| --- | --- | --- |
| 移动 | 履带扬尘小粒子（低频） | 引擎低鸣（可选，默认静音级） |
| 开火（玩家/敌人） | 炮口闪光 + 炮管后坐 1 帧 | 射击音 |
| 炮弹命中（墙/坦克/基地） | 命中点爆点粒子 + 屏幕轻微震动 | 命中/爆裂音 |
| 坦克摧毁 | 多帧爆炸（膨胀光圈 + 碎片飞散） | 爆炸音 |
| 基地受击 | 强震动 + 红色闪烁 + 裂缝加深 | 基地受击音 |
| 胜利/失败 | 全屏结算缓动 + 音效 | 胜利/失败音 |

- **即时性保障**：事件在 `World.update` 内产生当帧即入 `Effects` 队列，`Renderer` 同一帧绘制，事件到首帧渲染 <16.7ms，远低于 100ms 上限；e2e 通过 `__TANK_DEBUG__` 暴露的事件时间戳与首帧渲染时间校验。
- 粒子采用对象池（上限约 300 个）防止 GC 抖动，低性能设备可降级（减少粒子数、关闭屏幕震动），但主体与命中反馈不降级。

### 6.3 渲染层级与顺序

背景 → 地面网格 → 不可破坏墙 → 可破坏墙 → 基地 → 敌方坦克 → 玩家坦克 → 子弹 → 粒子/特效层 → 屏幕震动偏移（整体 transform）。屏幕震动作用于 canvas 内部绘制偏移，不移动 DOM，避免布局抖动。

---

## 7. 音频系统设计（对应验收 E `6e140522`、R3、R4）

### 7.1 AudioManager（Web Audio 合成）

- 单例 `AudioManager`，内部一个 `AudioContext`、一个 `GainNode`（master）。所有声音用 OscillatorNode / 噪声 Buffer 运行时合成，无外部音频文件（减小产物、规避版权与加载失败）。
- 声音表：`shoot`（短方波滑音）、`hit`（噪声爆破短促）、`explode`（低频噪声衰减）、`baseHit`（低沉撞击）、`win`（上行琶音）、`lose`（下行音）、`move`（低音量履带音，可选）、`bgm`（简单循环旋律，音乐关）。
- **首次交互解锁**：`AudioContext` 创建时不 `resume`，在 `start` 点击 / 首次键盘 / 首次触控时调用 `resume()`；若仍处于 `suspended`（策略拦截）则静默禁用发声，`available=false`，不抛错、不阻断。

### 7.2 事件接入与"关闭即停、逻辑继续"（R4）

- `AudioManager` 订阅 `EventBus`：仅当对应开关开启且 `available` 时才播放对应声音。
- **立即停止**：关闭音效时把 `sfxGain.gain` 平滑降至 0（约 30ms 渐隐并 `cancelScheduledValues` 停止已调度短音）；关闭音乐时停止 `bgm` 源。`World` 逻辑不受任何影响（音频只是订阅者，不参与更新循环）。
- 音频与逻辑解耦由架构保证：`EventBus` 单向广播，音频异常被 `try/catch` 吞掉并降级，绝不影响 `World.update`。

### 7.3 设置持久化（R4 跨刷新）

- `Settings` 模块：`musicOn`、`sfxOn` 两个布尔，读写 `localStorage`（键 `tank.settings`，存 JSON）。默认 `musicOn=false`、`sfxOn=true`。
- 页面加载即读取并应用到 UI 开关与 `AudioManager`；切换时写回。刷新后保持（e2e 断言：切换→reload→状态一致）。
- 隐私：仅两个布尔值，不记录任何标识/行为数据。

---

## 8. 关卡系统与 HUD

### 8.1 关卡推进实现

- `LevelManager`：持有 `LEVELS`，提供 `get(level)`、`count`。`World` 构造/`loadLevel(level)` 根据配置重建墙、敌人、基地、玩家、`SpawnDirector`（用该关 `spawnSchedule`/`enemySpawns`）。
- 过关判定：当前关所有敌人被击毁 → 若为末关 `Win`，否则 `LevelClear`。
- `SpawnDirector` 泛化为接受任意 `total` 与该关 `schedule`（已具备该能力，仅改为按关传入）。

### 8.2 HUD 四项常显（R7、验收 C）

HUD 新增字段：**当前关卡 `Lv.N / 3`**、**分数**、**生命**、**剩余敌人**。以固定顶层信息条呈现（DOM，非 canvas 内绘制），保证任何视口可见（见第 9 节）。数据每帧从 `World`/`GameState` 只读刷新。

### 8.3 暂停 / 继续 / 重开（R8、验收 C）

- 暂停：键盘 `P` 或 `Esc` 或 HUD 暂停按钮 → `GameState.pause()` → `Paused`（冻结更新，显示暂停面板，含"继续""重新开始"按钮）。
- 继续：面板按钮或再按 `P` → `resume()`，状态无损恢复（e2e 断言：暂停前快照与继续后快照一致）。
- 重开：结算/暂停面板及 `R` 键触发 `restart()`。

---

## 9. 跨设备适配与触控（对应验收 C `41480827`、R9）

### 9.1 响应式布局（360–1440px 不裁切）

- 布局用 CSS Flex/Grid：`#app` 纵向 = HUD 条（吸顶）+ 游戏舞台 + 触控区（仅触屏显示）。舞台用固定逻辑分辨率 `640×480` 的 canvas，通过 `CSS max-width:100%` + `aspect-ratio` 等比缩放，始终完整可见不被裁切。
- HUD 用 `flex-wrap` 与弹性字号，在 360px 宽下四项仍单行或自动换行完整显示；断点：`≤560px` 缩小 HUD 字号与触控键尺寸但保证可点（≥44px 触摸目标）。
- 关键内容（关卡/分数/生命/剩余敌人 + 战场 + 暂停/声音开关）在任何 360–1440px 视口均可见（e2e 多视口断言）。

### 9.2 触控控件（R9、触屏可完成一局）

- `TouchControls` 组件：**左下十字方向键组**（上/下/左/右四键）+ **右下圆形开火键**；仅当检测到触屏（`matchMedia('(pointer: coarse)')` 或 `'ontouchstart' in window`）时显示，键盘用户不显示。
- 触控事件（`pointerdown/up`）写入统一 `InputHub`，与键盘共享同一 `direction`/`firing` 语义，互不冲突（并存设备两种输入都可用）。

### 9.3 统一输入抽象

`InputHub` 聚合键盘 `Input` 与 `TouchControls`：对外暴露 `direction`、`firing`、以及一次性动作 `consumeStart/consumeRestart/consumePause`。`World` 只消费 `InputHub` 快照，不关心来源。

---

## 10. 敌人 AI 设计（对应验收 F `c51984a5`、R6）

### 10.1 寻路：网格 A*

- 战场按 `TILE=32` 栅格化，障碍格不可通行，运行期生成 walkability 网格（墙被摧毁后更新对应格）。
- `EnemyAI` 用 A*（Manhattan 启发）计算从当前格到目标格的路径，沿路径决定下一步方向；路径周期性重算（约 500–800ms 或撞墙时），避免每帧寻路开销。
- 目的：敌人**避开不可通行区域**（R6），不再无脑撞墙；目标格为"玩家所在区"或"基地所在区"，由行为变体决定。

### 10.2 行为变体

| 变体 | 追击目标 | 决策特征 | 用途 |
| --- | --- | --- | --- |
| `chaser` | 基地为主、随机偏移 | 直取基地路径，开火看朝向对齐 | 压力来源 |
| `hunter` | 玩家为主 | 追击玩家所在区，靠近后开火 | 主动威胁玩家 |
| `camper` | 蹲守要道格 | 移动到预设卡点后驻守，对准通道开火 | 制造遭遇战 |

- 开火规则沿用"轴线对齐容差内开火"，冷却按关卡 `fireCooldownMs`。
- AI 计算与 `World` 定步一致，纯确定性（可注入 RNG 供测试），保证 e2e 可复现。

### 10.3 性能

- 栅格 20×15=300 格，A* 单次开销极小；每敌每 500–800ms 重算一次，6 敌同帧最坏 ≤12 次小规模寻路，远低于帧预算。路径缓存 + 网格化使 60 帧稳定（第 13 节性能验证覆盖）。

---

## 11. 容器化与部署设计（默认容器化，非豁免）

### 11.1 容器化方案

| 项 | 方案 |
| --- | --- |
| 基础镜像 | 构建阶段 `node:20-alpine`；运行阶段 `nginx:1.27-alpine`（多阶段，产物最小） |
| 构建方式 | `npm ci` → `npm run build`（`tsc --noEmit` 类型校验 + `vite build` 产出 `dist/`） |
| 运行时依赖 | 仅 nginx 静态托管，无 Node 运行时依赖 |
| 端口与环境变量 | 容器监听 `80`；无必需环境变量；`docker-compose` 映射 `8080:80` |
| 数据持久化 | 无服务端数据；玩家设置存于浏览器 `localStorage`（客户端），容器无状态、无需卷 |
| 健康检查 | `HEALTHCHECK` + `/healthz` 返回 `200 ok`（沿用 nginx 配置） |
| 安全响应头 | nginx 设置 `X-Content-Type-Options`、`X-Frame-Options`、`Referrer-Policy`、CSP（见 12 节） |

产物文件（仓库路径）：`Dockerfile`、`docker-compose.yml`、`nginx.conf`、`.dockerignore`。

### 11.2 构建与运行验证路径

- **构建命令**：`docker build -t tank-web:round3 .`；**编排**：`docker compose up -d`。
- **健康探测**：容器启动后 `curl -fsS http://127.0.0.1:8080/healthz`（期望 `ok`）、`curl -fsS http://127.0.0.1:8080/` 返回 `index.html`。
- **本地等价验证（当前环境无 Docker 守护进程时）**：以宿主 `npm ci && npm run build` + 本地静态预览 `npm run preview` 探测同一 `dist/` 产物与 `/healthz` 等价路径，并把结果记录在 `docs/deployment-record.md`；容器化构建与启动证据在具备 Docker 的 CI/部署环境补齐。此说明为"环境限制下的等价验证路径说明"，容器化交付不豁免。

---

## 12. API / 数据 / 安全设计（对应 required_check：api_data_security_reviewed）

### 12.1 接口与数据

- 本应用**无后端接口、无数据库**。所有游戏状态在浏览器内存中，唯一的持久化是 `localStorage` 中的两个布尔设置与（可选）最高分。
- 若新增"最高分"记录：仅存整数于 `localStorage`（键 `tank.highscore`），无任何个人标识。设置与分数键全部带 `tank.` 前缀并做 JSON 解析容错（损坏则回退默认值），避免脏数据导致启动异常。
- 游戏状态通过 `window.__TANK_DEBUG__()` 只读探针暴露给 e2e（仅读取，不改状态），生产环境可通过构建开关关闭（默认保留，便于自动化验收）。

### 12.2 安全审查结论

| 审查项 | 结论 |
| --- | --- |
| 注入风险（XSS） | 无用户输入渲染为 HTML；HUD/Overlay 均用 `textContent` 设值，不使用 `innerHTML` 拼接动态内容 |
| 外部资源/供应链 | 不加载任何第三方脚本/字体/音频 CDN；全部本地打包，无运行期外链 |
| CSP | nginx 增加 `Content-Security-Policy`：`default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' data:; connect-src 'self'`（样式内联为 Vite 产物需要，脚本禁止内联） |
| localStorage 滥用 | 仅存布尔与整数，无 PII、无令牌、无敏感数据；不向上游发送 |
| 点击劫持 | `X-Frame-Options: SAMEORIGIN` + CSP `frame-ancestors 'self'` |
| 依赖漏洞 | 依赖保持 Vite/TS/Vitest/Playwright 官方包，`npm ci` 锁定版本（`package-lock.json`）；开发期可跑 `npm audit` 记录 |
| 权限/凭据 | 应用无账号、无密钥、无环境变量注入，天然无凭据泄露面 |

**结论**：数据面无后端攻击面，安全风险集中在静态交付与浏览器端；已用 CSP + 安全响应头 + 无内联脚本 + `textContent` 渲染 + 本地化资源收敛，无 P0/P1 安全阻断项。

---

## 13. 测试与验证设计（对应 required_check：test_rollback_plan_ready + 验收 B `3dd419d4` 等）

### 13.1 单元测试（Vitest）

- 关卡数据：三关存在、敌人数/速度/生命/行为符合 4.3 表；墙可破坏标记正确。
- 状态机：`Playing→LevelClear→下一关`、末关 `→Win`、`Paused/Resume` 无损、`restart` 复位。
- AI：A* 能绕开不可破坏墙到达目标；三变体目标选择正确；对齐开火判定。
- 音频/设置：`Settings` 读写与容错；`AudioManager` 在 `available=false` 时不抛错、事件不阻断逻辑。
- 碰撞/平衡：沿用既有 `collision.test.ts`、`balance.test.ts`，补充关卡化后的断言。

### 13.2 e2e（Playwright，覆盖六条验收标准）

| 标准 | e2e 断言要点 |
| --- | --- |
| A `0e492a1b` | 打开→（Playwright 计时）≤10s 进入 Playing；可移动并发射；完成一局到结算并可重开；全程无 `pageerror` |
| B `3dd419d4` | 连续 60s 运行标准战斗：注入 rAF 帧耗时采样，≥95% ≤33.4ms；输入时间戳→画面更新 ≤100ms；`pageerror` 为空 |
| C `41480827` | HUD 四项文本存在且更新；暂停后快照冻结、继续后一致；重开复位；360/768/1280/1440 视口 `scrollWidth<=clientWidth` 且 HUD 元素可见；触屏上下文（`hasTouch`）出现触控控件且可驱动 |
| D `55b65119` | 通过 `__TANK_DEBUG__` 触发命中并读取事件时间戳与首帧渲染时间差 ≤100ms；主体绘制通过像素/元素特征抽样（至少区分玩家/敌人/砖/钢/基地颜色差异断言） |
| E `6e140522` | 关闭音效后 `sfxGain≈0` 且逻辑继续（敌方仍在动）；音乐/音效开关切换→reload→状态保持 |
| F `c51984a5` | 依次清空三关敌人（可用调试加速）验证 `LevelClear→Lvl2→Lvl3→Win`；三关敌人数/配置不同；敌人有位移（位置随时间变化） |

- 性能采样实现：`main.ts` 在每帧记录 `performance.now()` 差值到环形缓冲，`__TANK_DEBUG__.perf()` 返回样本供 e2e 断言；输入延迟用一个测试用 `lastInputTs`（按键/触控时刻）与该帧渲染时刻之差测量。

### 13.3 回滚方案（test_rollback_plan_ready）

- **版本回滚**：本轮在独立分支 `loop-20261226-7ec33c` 交付；生产回滚即回退到上一轮合格产物 `loop-20261225-81431e`（已知稳定单关版本）。部署侧使用镜像 tag：`tank-web:round3` 与 `tank-web:round2` 并存，回滚只需把 compose 的镜像 tag 改回 `round2` 并 `docker compose up -d`。
- **功能降级开关**：通过 `Settings`/构建常量提供降级——关闭音乐（默认关）、关闭屏幕震动/减少粒子（低性能）、禁用触控（纯桌面）。即使功能异常也可降级到"看得见、打得动"。
- **数据回滚**：仅 `localStorage` 两个键，无迁移；若格式异常代码回退默认值，无需数据清理脚本。
- **回滚验证**：回滚后跑 A 标准 smoke（打开即玩）确认恢复可用。

---

## 14. 参数调优与风险

### 14.1 调优流程

难度、AI 冷却、保护窗口等参数集中于 `levels.ts`；调整后跑单测 + e2e 公平性/性能断言回归，确认"可完成且可感知递进"。

### 14.2 风险与对策

| 风险 | 影响 | 对策 |
| --- | --- | --- |
| 三关难度过高导致不可完成 | 验收 F 失败 | 参数集中可调，e2e 提供调试加速通道验证可通关；保护窗口随关卡递减但保留生存空间 |
| A* 每帧开销过大 | 验收 B 帧率 | 定期重算 + 路径缓存 + 小栅格；性能采样兜底 |
| 浏览器自动播放拦截 | 验收 E 无声 | 首次交互解锁 + 静默降级，不阻断 |
| 移动端触控误触/布局裁切 | 验收 C 失败 | 触摸目标 ≥44px + 多视口 e2e 断言 + Flex 布局 |
| localStorage 损坏 | 启动异常 | 解析容错回退默认 |
| 容器构建在无 Docker 环境 | 交付证据缺失 | 宿主等价构建 + 在 CI/部署环境补容器证据（第 11 节） |

---

## 15. 里程碑（供开发/测试/部署阶段对齐）

1. 配置与关卡数据重构（`config.ts`/`levels.ts`/`GameState` 扩展）。
2. 视觉系统（Renderer 主体重绘 + Effects 粒子 + 震动）。
3. 音频系统（AudioManager + Settings 持久化）。
4. 关卡流程（LevelManager + 过渡 + HUD 四字段）。
5. 敌人 AI（A* + 三变体）。
6. 适配与触控（响应式布局 + TouchControls + InputHub）。
7. 测试补齐（单测 + e2e 六标准）+ 多方视口/性能验证。
8. 容器化产物与部署记录（Dockerfile/compose/nginx/CSP + 构建运行证据）。

---

## 16. 验收标准到技术方案映射（acceptance_mapping_covered）

| 上游标准 | 技术落点 |
| --- | --- |
| A `0e492a1b` | 主循环/状态机（4.1）、核心逻辑（5）、重开复位（5.3）、e2e A（13.2） |
| B `3dd419d4` | 定步循环（3）、AI 性能（10.3）、性能探针与 e2e B（13.2） |
| C `41480827` | HUD 四字段（8.2）、暂停/重开（8.3）、响应式+触控（9）、e2e C（13.2） |
| D `55b65119` | 视觉区分（6.1）、特效粒子（6.2）、渲染层级（6.3）、e2e D（13.2） |
| E `6e140522` | 音频合成（7.1）、事件接入与即停（7.2）、设置持久化（7.3）、e2e E（13.2） |
| F `c51984a5` | 关卡数据与难度曲线（4.2/4.3）、AI 寻路与变体（10）、e2e F（13.2） |
