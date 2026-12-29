# 验收报告 · 《坦克大战》第 6 轮迭代 · 可玩性平衡与我方击毁反馈闭环

- 工作流：c303e102-3641-4757-a4a6-9d35f0376c35
- StageRun：fab7ab1e-82ea-45e7-b370-6831b7cb7bd3
- ActivityRun：e5672c74-09ca-452b-b76b-7797302b3add
- 输入清单 SHA-256：6e876456e7a905824dded86632f54bef56ce884be8a13e896d70688b483371d1
- 验收基线（release_candidate）：998ab79af78ca9ebd91fa56cc1cf05c9f081788b88daa3ea4d689ed45c472008（git 7fa6161cf5e91653a00d4545c74694d6a401e8cf）
- 输入清单哈希：6e876456e7a905824dded86632f54bef56ce884be8a13e896d70688b483371d1
- 使用 skill：环境中未注入可用 skill，按活动契约直接执行

## 一、环境与产物核对

- 依赖：`npm ci`（镜像源）安装 177 个包成功，与 lockfile 约定一致。
- 构建产物哈希与部署阶段 deployed_static 基线逐一比对一致：
  - dist/index.html = b397694fd78fe82594587d4f10b1f2ec6a4aabb7c8d3150c5700e8b3dc933afc（= baseline deployed_static_index_html）
  - dist/assets/index-CP2Y7ToJ.js = a8359e2b5110ff97b1b3d606294cade650451874b8640cdc68a3f94d0a0f1258（= baseline deployed_static_bundle_js）
  说明当前工作树与部署交付的 release_candidate 完全一致，未发生漂移。
- 仓库 HEAD 仍为 7fa6161cf5e91653a00d4545c74694d6a401e8cf（= 阶段基线 HEAD）。本次验收未修改任何代码/配置/测试，故不产生新提交，按契约不对未改动仓库空推。

## 二、自动化检查结果

| 检查 | 命令 | 结果 |
|------|------|------|
| 单元/行为测试 | `npm test`（vitest run） | 5 文件 19 用例全部通过 |
| 静态检查 | `npm run lint`（eslint --max-warnings=0） | 通过，0 warning |
| 类型+构建 | `npm run build`（tsc --noEmit && vite build） | 通过，11 模块，产物见上 |

测试覆盖：config(7)、damage-timer(3)、scoring(3)、combat(3)、restart(3)。

## 三、逐条验收标准

### 标准 1 · 可玩性平衡阈值（id 3941a2b3）
- 配置断言：src/core/config.ts 定义 playerLives:5、maxEnemyTanks:3、enemyFirstFireDelayMs:2000、playerInvincibleMs:1200；config.spec 断言全部阈值。
- 引擎行为：GameEngine 依 maxEnemyTanks 生成敌坦克（第 58 行）；firstFireAt = startTime + enemyFirstFireDelayMs（第 51 行）；damagePlayer 在 now < invincibleUntil 时直接 return（第 202 行），受击后置 invincibleUntil = now + playerInvincibleMs（第 205 行），保证保护期内多次命中最多扣 1。
- damage-timer.spec 覆盖无敌窗口内二次命中不重复扣血。
- 结论：通过。

### 标准 2 · 得分与胜负结算（id 649ee7b9）
- damageEnemy：击毁时 score += scorePerKill(100)（第 193 行），敌方数组过滤器移除死亡实体，剩余数量随之减 1；敌全灭置 state='victory'（第 196 行）；玩家 hp<=0 置 state='defeat'（第 212 行）。
- HUD 每帧 update(snapshot) 写入 score/剩余敌方（HudRenderer.update），结算 overlay 显示对应文案；state!=='playing' 时 engine.update 直接 return，战斗暂停。
- scoring.spec 覆盖一次击毁、最终击毁（胜利）、玩家阵亡（失败）三条路径。
- 结论：通过。

### 标准 3 · 双向命中与生命扣减/移除（id 85e7de2f）
- resolveHits：玩家子弹命中敌方走 damageEnemy（hp -= bulletDamage，归零则 alive=false 并从 enemies 移除）；敌方子弹命中玩家走 damagePlayer（hp 扣减、归零阵亡）。
- combat.spec 分别触发双方命中，断言敌方 HP 变化与实体移除、玩家 HP 变化。
- 结论：通过。

### 标准 4 · 迭代标示/辨识度/动态反馈（id e2f7f4d3）
- 页面 index.html 第 12 行 round-badge 文案"第 6 轮迭代"；页面标题亦为"坦克大战 · 第6轮迭代"。
- CanvasRenderer.COLORS 对玩家(#3ea6ff蓝)、敌方(#ff5f5f红)、玩家弹(#ffe066黄)、敌弹(#ff9f43橙)、障碍物(#6b7a8f灰)使用不同颜色+轮廓，静态可辨识。
- 受击闪烁：lastHitAt 起闪白（CanvasRenderer 第 65 行 100ms 判定），并叠加 hitFlashMs=100 的闪烁特效；击毁爆炸 explosionMs=300 的爆炸特效（effects.ts）。
- 浏览器实测说明：沙箱 Playwright chromium 二进制下载持续超时（多次重试仍失败），无法执行真实浏览器截图与计时；已以静态资源 HTTP 实测 + 配置/渲染源码 + 阈值断言替代取证。对应风险在部署阶段已登记。
- 结论：静态辨识度与两类动态反馈在实现与阈值层面通过；真实浏览器截图与计时受沙箱浏览器缺失限制未能实机取证（降级说明）。

### 标准 5 · 操作说明与完整复位（id ff02d41f）
- index.html help 区展示 WASD/方向键移动、空格射击、R/结算按钮重新开始；结算 overlay 含"重新开始"按钮。
- restart 触发 engine.restart()→setupMatch()：score=0、player.hp=playerLives(5)、重新生成 maxEnemyTanks(3) 敌坦克、state='playing'、overlay 隐藏、战斗恢复。
- restart.spec 从胜利与失败两种结算态分别验证完整复位。
- 结论：通过。

## 四、发布入口验收

- 预览入口：http://preview.mcode.side419.cn:30015
- 本地服务：vite preview 监听 4173，HTTP 200。
- 经预览入口实测：GET / 返回 HTTP 200，size 1554，<title>坦克大战 · 第6轮迭代</title>；/assets/index-CP2Y7ToJ.js 返回 HTTP 200，size 11078。
- HTTPS 说明：同端口 https 访问出现 TLS 连接被重置（status 000），当前环境预览隧道仅 HTTP 生效；以 HTTP 入口完成资源与内容验收。

## 五、容器化与交付说明

- 仓库含 Dockerfile、docker-compose.yml、nginx.conf；交付物为纯静态前端（vite 构建产物 + nginx 托管），在沙箱无 Docker 引擎条件下未实机构建镜像，已在部署阶段以静态服务方式验证等价的构建与运行结果（产物哈希一致）。

## 六、结论

5 条验收标准在配置断言、引擎行为、自动化测试与真实 HTTP 入口层面全部满足。遗留受限项：真实浏览器截图/计时因沙箱缺少 playwright chromium 未能实机取证；HTTPS 预览隧道未生效，以 HTTP 入口取证。上述均为环境能力限制，非交付质量问题。

- 输入清单哈希：6e876456e7a905824dded86632f54bef56ce884be8a13e896d70688b483371d1
- 当前 Activity ID：e5672c74-09ca-452b-b76b-7797302b3add
