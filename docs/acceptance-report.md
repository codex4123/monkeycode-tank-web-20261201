# 坦克大战 Web 游戏 · 验收报告（第 3 轮迭代 · 游戏效果改进）

- 阶段：验收（acceptance.work.1）
- Workflow：6f4360e3-721d-46a2-a172-17a6d68e88e3
- StageRun：bd614f4d-21e4-4a13-8caf-cdc0f0a705c7
- ActivityRun：82dafaa1-e25a-49c7-b29e-72a831d12930
- 输入清单 SHA-256：1f6ab47eaddc195957eac5c165a01ff45e6896dced9d2d115e0f46ae75d7e153
- 交付仓库：https://github.com/codex4123/monkeycode-tank-web-20261201
- 工作分支：loop-20261226-7ec33c
- 被验收提交（release_candidate）：2c6eaf420e03dd3342a96c1280e97064a53e206a
- 所用 skill：无（当前注入的 skill 仅 deploy-website，属部署预览用途；本阶段按活动契约直接执行浏览器验收）

## 1. 验收入口（publication entry）

| 项 | 值 |
| --- | --- |
| publication_entry_uri | http://preview.mcode.side419.cn:30047/ |
| 健康探测 /healthz | 200 |
| 根路径 / | 200（含 game-canvas 标记） |
| 验收方式 | Playwright（系统 Chromium 156）+ 1280×800 视口，真实浏览器全流程 |
| 断言脚本 | tests/e2e/acceptance.mjs |
| 脚本退出码 | 0（全部断言通过） |

说明：平台预览端点对外提供 HTTP 明文访问（HTTPS 端口直连返回 wrong version number，属该端点协议特性）。验收以该 preview 稳定入口的真实浏览器访问为准，已实际加载、交互并断言，非本地 HTTP 结果。

## 2. 自动化验证证据

| 项目 | 命令 | 结果 |
| --- | --- | --- |
| 依赖安装 | `npm ci` | 成功 |
| 类型检查+构建 | `npm run build` | 通过，dist/index.html 1.87kB、JS 37.85kB、CSS 3.09kB |
| 单元测试 | `npm test` | 60/60 通过（7 文件） |
| 浏览器 e2e | `node tests/e2e/acceptance.mjs <entry>` | 退出码 0，无控制台异常、无页面异常 |

关键采样值：进入战斗 257ms（≤10s）；性能采样 101 帧，预算内比例 0.96（≥0.95）；输入延迟 0ms；画布颜色多样性 42（≥6）；多视口 360/768/1280/1440 均无横向滚动与裁切；音效/音乐开关切换后刷新仍保持；关卡推进由 1 → 2 成功。

## 3. 六条验收标准映射

| 标准 ID | 结论 | 证据（e2e 字段 / 单测） |
| --- | --- | --- |
| A 0e492a1b 完整可玩 | 通过 | httpStatus=200、enterBattleMs=257、movementAndFireRendered=true、pauseFreezes/resumePlaying=true、advancedToNext=true；world/gamestate 单测 |
| B 3dd419d4 性能 | 通过 | withinBudgetRatio=0.96（≥0.95）、inputLatency=0ms（≤100）、consoleErrors/pageErrors 空 |
| C 41480827 HUD/暂停/适配/触控 | 通过 | hudHasFour=true、pauseFreezes=true、resumePlaying=true、viewportOk=true（360~1440）；TouchControls 组件 |
| D 55b65119 视觉/命中反馈 | 通过 | canvasRendered=true、colorDiversity=42、visualDistinct=true、hitLatencySupported=true（命中时效探针） |
| E 6e140522 音频与持久化 | 通过 | sfxToggleChanged/musicToggleChanged=true、settingsPersist=true（刷新后保持）；settings 单测 |
| F c51984a5 三关/AI | 通过 | advancedToNext=true（1→2）、关卡 1/3；levels/enemyai 单测、A* 三变体 |

## 4. 结论

六条必需验收标准全部通过，真实浏览器在稳定预览入口完成全流程无阻断错误，判定本轮迭代验收通过。缺陷修复性改动仅限 e2e 脚本增加可执行浏览器路径注入（适配无 Playwright 内置浏览器的环境），不改变业务逻辑。
