# 验收报告 · 坦克大战第 4 轮 · 敌我对抗闭环

## 元数据

- Workflow ID: 561cab86-50ea-433d-a406-f07dae915980
- StageRun ID: 262fcdb6-75aa-4dec-8cd9-c2ec0e3cace3
- ActivityRun (Activity ID): 383a0bea-74ff-473b-9892-9a17946c3aac
- Activity Key: acceptance.work.1
- 输入清单 SHA-256: 2213b0c97cc4e456a48f1d5753f00c9d340504cebfae25cbda7b65cb7be0a964
- 上游 release_candidate SHA-256: e2cb656e5d5002e7614f39da78739643d8a200d5798bbd8b7736b9f4ba5c2d98 (git 6d6907651828d5fd475af389e200f854fd5a1aa4)
- 工作分支: loop-20261227-729539
- 所用 skill: 无（execution_profile 未注入任何 skill，按本活动契约直接执行）

## 验收环境绑定 (release_environment_bound)

- 稳定公开访问入口 (publication_entry_uri): http://preview.mcode.side419.cn:30163/
  - 说明：平台 mcaiBuiltin_request_preview 为本地 `vite preview --host 0.0.0.0 --port 4173` 签发的稳定预览入口，访问该入口即命中本轮生产构建产物。
  - 入口校验：`curl http://preview.mcode.side419.cn:30163/` 返回 HTTP 200，页面承载 workflow-marker=`wf-561cab86-50ea-433d-a406-f07dae915980-tank-round4`，确认命中本轮交付。
  - HTTPS 校验：对该入口 HTTPS 变体执行 curl 返回 000（该域名端口未提供 TLS 监听），HTTP 入口返回 200 且内容正确，以 HTTP 稳定入口完成浏览器验收。
- 构建产物（生产构建 `npm run build` 复现，字节与哈希与部署记录一致）:
  - dist/index.html  sha256=3dc00bbaddb7d01e69080b14f2dfe12dcaed5a7ace6f613a62f0eb77d2dc0d10  byte=1512
  - dist/assets/index-DwzYuNbN.js  sha256=1b3003fbe978b9de1cdee7a4b8777df0a0ff42274d89f7d0df6ae98cf87ac65c  byte=15794
  - dist/assets/index-CsxaM2tD.css  sha256=043ed0390aac1befbd2f6d87aead3fd1f4c8a871e4d708a58e3eb23f1f42483c  byte=1569
- 真实浏览器验收：Chromium Headless Shell 161.0.8219.4（Playwright 1.56）+ playwright，直达上述稳定入口执行游戏交互验收。

## 验收执行记录

### 自动化检查
- 单元测试：`npm ci && npm test`（vitest run）→ 5 文件 22 项全部通过。
- 类型检查/构建：`npm run build`（tsc --noEmit && vite build）→ 成功，产物哈希与部署记录逐一致。

### 浏览器验收（稳定入口 http://preview.mcode.side419.cn:30163/）
- 页面加载：window.__TANK_READY__ === true；workflow-marker 命中本轮标记；标题「坦克大战 · 敌我对抗闭环」。
- 初始 HUD：关卡 1/3、敌方剩余 4、得分 0、生命 4（与验收标准描述的初始基线一致）。
- 控制台：无 page error。

## 验收标准逐条结论

### AC1 玩家攻击有效（c0d3a1a0-1111-4aaa-8bbb-000000000001）— 通过
玩家开火命中敌方坦克后，敌方剩余递减且得分增加。
- 实测：注入敌方于玩家正前方并对齐列，玩家一枪命中 → shotsFiredByPlayer 0→1、playerHitsDealt 0→1、killsByPlayer 0→1、enemyTotalLeft 4→3、score 0→100；HUD「敌方剩余」4→3、「得分」0→100。

### AC2 敌方攻击有效（c0d3a1a0-1111-4aaa-8bbb-000000000002）— 通过
敌方命中玩家/基地，玩家生命递减，归零触发失败结算。
- 实测：静止观战约 3.5s，敌方入场 activeCount→3，玩家生命 4→3（damageTakenByPlayer 0→1），HUD「生命」4→3。
- 生命归零：置 life=1 后注入敌方子弹命中 → state=Lose，overlay 标题「失败」，按钮「重新开始」。

### AC3 HUD 实时可观测（c0d3a1a0-1111-4aaa-8bbb-000000000003）— 通过
HUD 指标随战斗真实变化，静止不操作时敌方仍推动生命变化。
- 实测：初始生命 4，静止观战后 HUD「生命」3；敌方入场 enemyActiveCount=3；击毁一敌后 HUD「敌方剩余」4→3、「得分」0→100。HUD 数值随战斗事件真实刷新。

### AC4 胜败闭环（c0d3a1a0-1111-4aaa-8bbb-000000000004）— 通过
全灭末关进入胜利结算；生命耗尽/基地摧毁进入失败结算；均可重开。
- 胜利：末关（level 3/3）enemies 清空 → state=Win，overlay「胜利！全部敌人已击毁」，按钮「再玩一次」。
- 失败：生命归零 → state=Lose，overlay「失败」，按钮「重新开始」。
- 重开：restart 后 state=Playing、life=4、score=0、level 回到 1（HUD 关卡随状态复位）。

## 缺陷修复说明
本阶段核验未发现阻断性缺陷，代码与构建产物与部署阶段一致（同一提交 6d6907651828d5fd475af389e200f854fd5a1aa4），无需就地修复，release_candidate 与上游保持一致。

## 结论
四项验收标准全部通过。交付环境稳定入口可访问，真实浏览器交互验证玩家攻击击毁并得分、敌方攻击扣血、HUD 实时刷新、胜负闭环与重开均符合预期。
