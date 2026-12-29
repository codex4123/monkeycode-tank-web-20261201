# 第 7 轮迭代 · 验收报告（第 9 次 ActivityAttempt / 验收阶段）

- Workflow：15ca0d12-ff63-4d59-9f4b-2ef2c23e6435
- StageRun：0112515e-ddef-4498-b00a-9851fdd31746
- ActivityRun：953f77c6-fe1f-4cad-a8f9-a2f90fc0fd8b
- 输入清单 SHA-256：54bd75a3192f698bb1cfa5266ced8267570a66774299d6faf03a5955a15f957d
- 工作分支：loop-20261229-889f83
- 阶段开始前远程 HEAD：5fd2d41bd0b408d5c7a20ec197bf99dedebcc168
- 使用 skill：本环境实际注入的可用 skill 列表不含验收专用 skill（仅 deploy-website 为部署 skill），故按本契约直接执行验收流程。
- 上游 deployment_record SHA-256：23caf6194017c7c13c8b9f9e871110e1a54d6a417a7458f3aee98dd1ad1ce15f
- 上游 release_candidate SHA-256：3202b0240b3fe79e9d951fb8b91a294d8339979f2f2ab408b0c9559cd5c93e40

## 一、验收环境绑定

- 构建：`npm ci && npm run build`（vite 生产构建）成功
- 构建产物（本轮重新构建，SHA-256 见第五章）
- 本地服务：`PORT=4173 node scripts/serve.mjs`，`GET /` → HTTP 200
- 预览入口：`http://preview.mcode.side419.cn:30026` → HTTP 200，可访问本构建产物（含 workflow-id meta = 15ca0d12-ff63-4d59-9f4b-2ef2c23e6435）
- HTTPS 说明：该预览隧道为明文 HTTP 反向代理，对 `https://` 访问无法完成 TLS 握手（OpenSSL wrong version number）。已改用平台提供的 HTTP 预览入口完成真实页面加载验收，且页面内容确为本轮构建产物。

## 二、自动化核验（构建产物级确定性）

核验脚本：`node scripts/verify/acceptance-round7.mjs`，在 jsdom 中加载真实构建产物 dist，用 canvas 桩驱动，逐条核验 AC1–AC5。

关键输出：
- js 产物：index-BpJSTLW3.js
- wallCount：8（≥3，满足 AC2）
- balance：playerLives=5，enemyCount=3，enemyFirstFireDelayMs=2000，playerInvincibleMs=1200，enemyHp=1，scorePerKill=100（满足 AC5）
- renderCalls（200ms 渲染统计）：createLinearGradient/createRadialGradient 累计 grad=598，shadowBlur 设置 shadow=104，arc=104，fillRect=2054（满足 AC3 视觉增强）
- ac4Kill：score 0→100，enemiesRemaining 3→2，HUD 同步 score=100 / enemies=2（满足 AC4 攻击闭环）
- ac4EnemyHit：我方 lives 5→4，HUD 同步 lives=4（满足 AC4 受伤闭环）
- ac4Restart：受击后按 R，lives 复位为 5、score 归零、enemiesRemaining 归 3（满足 AC4 重开闭环）

## 三、逐条验收结论

### AC1 坦克造型恢复
- 代码核验：src/render/tank.ts 实现 drawShadow（径向渐变阴影）、drawTracks（履带线性渐变+履带相位）、drawBody（车体分块渐变）、drawTurret/drawBarrel（炮塔朝向随 turretAngle 旋转）。
- 构建产物统计：createRadialGradient 4 处、createLinearGradient 7 处、shadowBlur 2 处，均用于坦克/场景绘制，非纯色方块。
- 结论：通过。

### AC2 场景与关卡丰富度
- 代码核验：src/render/scene.ts 绘制地面径向/线性渐变、网格纹理、棋盘格纹理、暗角；关卡 walls 数量 = 8。
- 结论：通过（≥3 堵墙体且含完整关卡布局）。

### AC3 整体画面质感不倒退
- 渲染统计：200ms 内渐变调用 598 次、阴影设置 104 次、圆弧 104 次，远超第 6 轮纯色 fillRect 水平。
- 结论：通过。

### AC4 双轨战斗闭环
- 攻击：命中→得分 +100→敌方剩余 -1，HUD 实时同步。
- 受伤：敌方命中→生命 -1，HUD 同步。
- 重开：按 R → 状态复位。
- 结论：通过。

### AC5 平衡参数
- 玩家 5 命、敌方 3 辆、首次开火延后 2000ms、受击无敌 1200ms，代码与实测一致。
- 结论：通过。

## 四、测试与类型检查

- `npm test`：3 个测试文件 / 20 项用例全部通过
- `npm run typecheck`：通过

## 五、本轮构建产物 SHA-256

| 文件 | SHA-256 | byte_size |
|------|---------|-----------|
| dist/index.html | 3202b0240b3fe79e9d951fb8b91a294d8339979f2f2ab408b0c9559cd5c93e40 | 1559 |
| dist/assets/index-9cmR5f0r.css | 997ee0af36ecfe24c4dc70c986c75ddbde67c614c3a75baa0415e31007f3a7d9 | 2732 |
| dist/assets/index-BpJSTLW3.js | 213be1158ee90f84325ea7410017b80c38559ec8f6acde421b19d90b613ec8a8 | 13911 |

## 六、结论

AC1–AC5 全部通过，验收通过。本轮较此前次验收新增了基于最新源码的重新构建与构建产物级确定性核验，并重新运行完整单测与类型检查。
