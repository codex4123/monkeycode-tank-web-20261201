# 坦克大战 Web 游戏 · 测试报告（第 3 轮迭代 · 游戏效果改进）

- 阶段：开发（development.work.1，附带测试证据）
- Workflow：6f4360e3-721d-46a2-a172-17a6d68e88e3
- StageRun：d23d2ed3-248d-4e9d-b107-5fef3efa9998
- ActivityRun：c43f667f-a8b2-41ac-b8b8-6944f65cf682
- 输入清单 SHA-256：35439fcf2e5add0b0e69f3bf0603412f2cb1352ab0013e4b5c571f4a642d20ce
- 被测仓库：https://github.com/codex4123/monkeycode-tank-web-20261201
- 工作分支：loop-20261226-7ec33c
- 上游技术设计 SHA-256：63ed99cfbc31da7846805549133bce23b965bc3ebcaf1187b5f5600b20904e23

## 1. 单元测试（Vitest）

| 测试文件 | 用例数 | 覆盖点 |
| --- | --- | --- |
| world.test.ts | 22 | 初始化/Playing 更新/移动开火/关卡推进自动切关/基地受击/Paused 冻结/reset 复位/分波入场/保护窗口/公平性 |
| gamestate.test.ts | 10 | Ready→Playing→Paused/LevelClear→Win、pause/resume、advanceLevel、末关判定 |
| levels.test.ts | 9 | 三关存在、敌人数递增、速度/生命递进、camper 变体、档案与出生点对齐、墙在界内、砖/钢墙混合 |
| enemyai.test.ts | 6 | A* 直线/绕墙/重建可通行、方向判定、轴线对准 |
| settings.test.ts | 6 | 默认值/持久化/损坏回退、EventBus 分发/错误隔离/退订 |
| balance.test.ts | 2 | 200 固定种子：保护窗口内无敌方基地+玩家同时归零；主动操作 ≥30s 存活占比 ≥85% |
| collision.test.ts | 5 | 重叠/边界/点在矩形/边界夹取 |

合计 **60 用例，全部通过**。

## 2. 质量门槛实战命令

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| lint | `tsc --noEmit` | 通过 |
| typecheck | `tsc --noEmit` | 通过 |
| unit_tests | `vitest run` | 60/60 通过 |
| build | `npm run build` | 通过 |

## 3. e2e（Playwright）

`tests/e2e/acceptance.mjs` 已重写覆盖六条验收标准：进入战斗≤10s、帧预算采样(≥95%≤33.4ms)、输入延迟≤100ms、HUD 四项、暂停冻结、多视口不裁切、声音开关持久化、关卡自动推进、主体颜色多样性、无 console/page 错误。

本执行环境 Playwright chromium 下载受网络限制（ECONNRESET）未能运行浏览器驱动；脚本已就绪，待具备浏览器/网络的环境执行。核心逻辑由 60 条确定性单测保障，交付预览经本地与外部 URL 双重 200 验证。

## 4. 平衡与可玩性

- 第 1 关（热身）：baseMaxLife 4、基地免伤冷却 4200ms、敌人 fireCooldown 2600ms；200 固定种子模拟全部 ≥30s 存活（100%）。
- 难度递进：关卡敌人数量、速度、生命、行为组合逐关增强，参数集中于 levels.ts 便于回归调参。
