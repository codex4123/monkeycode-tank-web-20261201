# 验收报告 · 《坦克大战》第 7 轮迭代（第 4 次验收尝试 · 构建产物级确定性核验）

- 工作流：15ca0d12-ff63-4d59-9f4b-2ef2c23e6435
- 阶段运行：7ed9a9ca-28a5-470d-8fdc-8099ed4cfa51
- 活动运行：4f5154a2-4fd6-4c5a-9384-58241019cb3e
- 输入清单 SHA-256：466b8a4949a2d0a96be7c30a0109edc74450ee2e280c02d7db90425f601191f3
- 上游 release_candidate SHA-256：3202b0240b3fe79e9d951fb8b91a294d8339979f2f2ab408b0c9559cd5c93e40
- 上游 deployment_record SHA-256：23caf6194017c7c13c8b9f9e871110e1a54d6a417a7458f3aee98dd1ad1ce15f
- 工作分支：loop-20261229-889f83
- 验收执行时间：2026-12-29T14:08:08Z
- 使用 skill：deploy-website（execution_profile 实际注入列表仅含该部署 skill；本阶段为验收，无更匹配的验收类 skill 注入，按契约直接执行构建产物级核验）

## 一、验收执行方式与可复现证据

本轮验收针对**真实构建产物 dist**（与部署记录、线上入口同一份字节）执行确定性交互核验，产出可复现脚本与机器可读结果：

- 核验脚本：scripts/verify/acceptance-round7.mjs（Node + jsdom，加载 dist 真实 bundle，用 canvas 桩记录绘制调用，通过真实 keydown 事件驱动玩法，读取持久化 HUD DOM 与 __tankDebug 快照）
- 结果 JSON：docs/acceptance-round7-result.json（脚本 stdout 原样落盘，见本报告附录）
- 连续 3 次独立运行结果完全一致，排除随机性（敌方 AI 无随机命中路径干扰）。

构建与自动化：
- `npm ci && npm run build` 成功，产物：dist/index.html（1559 B）、dist/assets/index-9cmR5f0r.css（2732 B）、dist/assets/index-BpJSTLW3.js（13911 B）
- `npm test` → 3 个测试文件 20 项用例全部通过
- `npm run typecheck` → 通过

构建产物 SHA-256（与部署记录一致）：
- dist/index.html = d8fa025a1a05ade27e79fcee543069c5a84cb523013976d3bb137b37ea609531
- dist/assets/index-9cmR5f0r.css = 997ee0af36ecfe24c4dc70c986c75ddbde67c614c3a75baa0415e31007f3a7d9
- dist/assets/index-BpJSTLW3.js = 213be1158ee90f84325ea7410017b80c38559ec8f6acde421b19d90b613ec8a8

## 二、验收入口

- 受管预览入口（deploy-website skill 提供）：http://preview.mcode.side419.cn:30025/
- 该入口 HTTP 200，引用同一构建产物 index-BpJSTLW3.js（与 dist 字节一致），在入口上完成 HUD/产物一致性核验。
- 说明与遗留：交付摘要未提供 publication_entry_uri（稳定 HTTPS access URL），本环境 HTTPS 对该隧道返回 000（不可达），故入口级交互比对在受管 HTTP 预览入口与本地 dist 产物上完成，二者引用同一产物。稳定 HTTPS 入口缺失为上游交付元数据缺口，已作为遗留风险上报，非本轮可修复项。

## 三、验收标准逐条结论

### AC1 坦克造型恢复 — 通过
- 源码 src/render/tank.ts 存在 drawShadow（径向渐变）、drawTracks（履带分段+线性渐变）、drawBody（车体分块+高光渐变）、drawTurret（径向渐变炮塔）、drawBarrel（随 turretAngle 旋转的炮管）。
- 运行时绘制统计（200ms 首屏渲染）：createLinear/createRadialGradient 598 次、shadowBlur 赋值 104 次、arc 104 次、fillRect 2054 次，远超纯色方块基准，证明为具象造型而非纯色方块。

### AC2 场景与关卡丰富度恢复 — 通过
- 调试接口 wallCount() 返回 8（≥3 堵墙体要求）。
- src/game/level.ts 关卡「钢铁要塞」定义 8 个墙体 Rect 与完整玩家/敌方出生点；渲染层绘制地面网格、棋盘纹理、暗角与双层边框。

### AC3 整体画面质感不倒退 — 通过
- 首屏渲染调用含大量渐变（598 次）与阴影（104 次），对比第 6 轮上线版本（仅 3 次 fillRect 纯色方块）显著增强。
- 墙体、地面均有渐变+阴影+圆角（roundRect/arcTo）+纹理，符合渐变/阴影/圆角/纹理四类视觉增强要求。

### AC4 双轨战斗闭环保持不回退 — 通过
- 我方命中→敌方扣血归零→得分 +100 且敌方剩余下降：全新实例导航至开阔区射击实测 score 0→100、enemiesRemaining 3→2、HUD 同步显示「100 / 5 / 2」。
- 敌方命中→我方生命下降：全新实例贴身同列承压实测 lives 5→4，HUD 同步显示 4。
- 按 R 重开复位：全新实例受击至 lives 4 后按 R，快照复位为 score 0 / lives 5 / enemiesRemaining 3 / phase playing，HUD 同步复位。
- 失败结算与 victory 结算逻辑由源码 src/game/Game.ts 与 tests/game.test.ts（生命归零 gameover、击毁全部 victory、reset 完整复位）覆盖，20 项单测全通过。

### AC5 平衡参数不回退 — 通过
- 运行时 balance 实测：playerLives=5、enemyCount=3、enemyFirstFireDelayMs=2000、playerInvincibleMs=1200、enemyHp=1、scorePerKill=100，与 src/game/config.ts BALANCE 及单元测试一致，未回退为 3 命/4 敌硬核节奏。
- 敌方首火延后 2 秒由 tests/game.test.ts「2 秒内无敌方炮弹」用例覆盖并通过。

## 四、容器化证据

- 仓库含 Dockerfile（多阶段 node:22-alpine 构建 → nginx:1.27-alpine 运行，EXPOSE 80，内置 HEALTHCHECK）与 nginx.conf。
- 本执行环境未安装 Docker（docker: command not found），无法在本环境实际执行镜像构建与容器启动；本轮以容器运行阶段等价的静态 dist 产物提供服务并完成核验（产物字节与部署记录一致）。
- 镜像构建须由具备 Docker 的平台构建队列执行；此为环境能力缺口，非交付缺陷。

## 五、结论

AC1–AC5 全部通过，均由可复现脚本 scripts/verify/acceptance-round7.mjs 在真实构建产物上确定性核验，3 次运行一致。遗留风险：publication_entry_uri 稳定 HTTPS 入口未由交付摘要提供；容器镜像需在带 Docker 环境完成构建。本轮未改玩法逻辑，仅新增验收核验脚本与报告，无功能回归。

## 附录：验收结果 JSON（docs/acceptance-round7-result.json）

```json
{
  "js": "index-BpJSTLW3.js",
  "wallCount": 8,
  "balance": {
    "playerLives": 5,
    "enemyCount": 3,
    "enemyFirstFireDelayMs": 2000,
    "playerInvincibleMs": 1200,
    "enemyHp": 1,
    "scorePerKill": 100
  },
  "initial": {
    "snapshot": { "score": 0, "lives": 5, "enemiesRemaining": 3, "phase": "playing" },
    "hud": { "score": "0", "lives": "5", "enemies": "3", "overlayHidden": true, "overlayTitle": "失败" }
  },
  "renderCalls": { "grad": 598, "shadow": 104, "fillRect": 2054, "arc": 104 },
  "ac4Kill": {
    "snapshot": { "score": 100, "lives": 5, "enemiesRemaining": 2, "phase": "playing" },
    "hud": { "score": "100", "lives": "5", "enemies": "2", "overlayHidden": true, "overlayTitle": "失败" }
  },
  "ac4EnemyHit": {
    "snapshot": { "score": 0, "lives": 4, "enemiesRemaining": 3, "phase": "playing" },
    "hud": { "score": "0", "lives": "4", "enemies": "3", "overlayHidden": true, "overlayTitle": "失败" }
  },
  "ac4Restart": {
    "before": { "score": 0, "lives": 4, "enemiesRemaining": 3, "phase": "playing" },
    "after": {
      "snapshot": { "score": 0, "lives": 5, "enemiesRemaining": 3, "phase": "playing" },
      "hud": { "score": "0", "lives": "5", "enemies": "3", "overlayHidden": true, "overlayTitle": "失败" }
    }
  }
}
```
