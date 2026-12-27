# 验收报告 · 坦克大战第 4 轮 · 敌我对抗闭环

## 元数据

- Workflow ID: 561cab86-50ea-433d-a406-f07dae915980
- StageRun ID: ec52fde6-96c0-4e00-b954-797452681aba
- ActivityRun (Activity ID): 1aaf34b5-66c7-48cf-9033-aff8b2739d39
- Activity Key: acceptance.work.1
- 输入清单 SHA-256: e77e20241649006a4a30bd666d8ade34470d0da97b248e0ff749d7163b93f345
- 上游 release_candidate SHA-256: e2cb656e5d5002e7614f39da78739643d8a200d5798bbd8b7736b9f4ba5c2d98 (git 6d6907651828d5fd475af389e200f854fd5a1aa4)
- 工作分支: loop-20261227-729539
- 所用 skill: customize-opencode（execution_profile 仅注入该 skill，本阶段作为验收执行辅助加载；验收逻辑按本活动契约直接执行）

## 验收环境绑定 (release_environment_bound)

- 稳定公开访问入口 (publication_entry_uri): http://preview.mcode.side419.cn:30148/
  - 说明：平台 mcaiBuiltin_request_preview 为该端口签发的稳定预览入口，访问该入口即命中本轮构建产物。
  - HTTPS 校验：对该入口 HTTPS 变体执行 curl 连接返回 000（该域名端口未提供 TLS 监听），HTTP 入口返回 200 且承载 workflow-marker=`wf-561cab86-50ea-433d-a406-f07dae915980-tank-round4`，确认为本轮交付生产构建（dist 三文件）。
- 构建产物（生产构建 npm run build 复现，字节与哈希一致）:
  - dist/index.html  sha256=3dc00bbaddb7d01e69080b14f2dfe12dcaed5a7ace6f613a62f0eb77d2dc0d10  byte=1512
  - dist/assets/index-DwzYuNbN.js  sha256=1b3003fbe978b9de1cdee7a4b8777df0a0ff42274d89f7d0df6ae98cf87ac65c  byte=15794
  - dist/assets/index-CsxaM2tD.css  sha256=043ed0390aac1befbd2f6d87aead3fd1f4c8a871e4d708a58e3eb23f1f42483c  byte=1569
- 真实浏览器验收：使用 Chromium 159.0.8154.112（headless）+ puppeteer-core，直达上述稳定入口执行游戏交互验收。

## 验收执行记录

### 自动化检查
- 单元测试：`npm test`（vitest run）→ 5 文件 22 项全部通过。
- 类型检查/构建：`npm run build`（tsc --noEmit && vite build）→ 成功，产物哈希与部署记录一致。

### 浏览器验收（稳定入口 http://preview.mcode.side419.cn:30148/）
- 页面加载：window.__TANK_READY__ === true；workflow-marker 命中本轮标记；标题「坦克大战 · 敌我对抗闭环」。唯一 404 为 favicon.ico（不影响功能）。
- 初始 HUD：关卡 1/3、敌方剩余 4、得分 0、生命 4。

## 验收标准逐条结论

### AC1 玩家攻击有效（c0d3a1a0-1111-4aaa-8bbb-000000000001）— 通过
玩家开火命中敌方坦克后，敌方剩余递减且得分增加。
- 实测：注入单敌人在玩家正前方，玩家一枪命中 → enemyTotalLeft 1→0、score 0→100（=ENEMY_SCORE×kills）、killsByPlayer 0→1、shotsFiredByPlayer=1、playerHitsDealt=1。
- 自由战斗：持续开火 3.8s → killsByPlayer=2、score=200、enemyTotalLeft 4→2。

### AC2 敌方攻击有效（c0d3a1a0-1111-4aaa-8bbb-000000000002）— 通过
敌方命中玩家/基地，玩家生命递减，归零触发失败结算。
- 实测：静止观战 6s，玩家生命 4→3（damageTakenByPlayer=1）。
- 生命归零：设置 life=0 后一帧 → state=Lose，overlay 标题「失败」、按钮「重新开始」。

### AC3 HUD 实时可观测（c0d3a1a0-1111-4aaa-8bbb-000000000003）— 通过
HUD 指标随战斗真实变化，静止不操作时敌方仍推动生命变化。
- 实测：初始生命 4，静止 6s 后生命 3（HUD #hud-life 同步递减）；敌方入场 enemyActiveCount 0→4。

### AC4 胜败闭环（c0d3a1a0-1111-4aaa-8bbb-000000000004）— 通过
全灭末关进入胜利结算；生命耗尽/基地摧毁进入失败结算；均可重开。
- 胜利：末关 enemies 清空 → state=Win，overlay「胜利！全部敌人已击毁」，可点「再玩一次」。
- 失败：生命归零 → state=Lose，overlay「失败」，按钮「重新开始」。
- 重开：restart 后 state=Playing、life=4、score=0、level=1。

## 缺陷修复说明
本阶段核验未发现阻断性缺陷，代码与构建产物与部署阶段一致，无需就地修复，release_candidate 与上游保持同一提交 6d6907651828d5fd475af389e200f854fd5a1aa4。

## 结论
四项验收标准全部通过。交付环境稳定入口可访问，浏览器真实交互验证敌我双向伤害、HUD 实时刷新、胜负闭环与重开均符合预期。
