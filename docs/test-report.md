# 坦克大战 Web 游戏 · 测试报告（第 2 轮迭代）

- 阶段：测试（test.work.1）
- Workflow：8773888d-e794-402b-ada2-98d253698cf7
- StageRun：9b7afd3f-77a6-407e-b666-f425c9a674a7
- ActivityRun：8dd72fcd-e6f6-404f-b66f-12388e96a1f4
- 输入清单 SHA-256：f6f4a95d288c8b11266bcf8f69e8fbeee20875eaac26bbab8bd1d0d114d9db9e
- 被测仓库：https://github.com/codex4123/monkeycode-tank-web-20261201
- 被测分支 / HEAD（测试前）：loop-20261225-81431e / 2a24ad8914c5e826dd8b163c09153feed605608b
- 上游 release_candidate SHA-256：19c4d90d43e538129fc766e5c47e8086b098d58f5e770e838117be677d972d76
- 上游 development_report SHA-256：f2086a16f05a45801a018e538162688e6d9ecef8cb031b47a2cdf7865585408b
- 所用 skill：可用 skill 仅 `deploy-website`（Web 部署预览类），与本阶段自动化测试职责不匹配；按活动契约直接执行测试（vitest + e2e），未调用该 skill。

## 1. 测试环境

- Node.js v22.22.0 / npm 10.9.4
- 依赖安装：`npm install` 成功
- 测试框架：Vitest 1.6.1
- 构建工具：Vite 5.4.21 + TypeScript 5
- E2E：Playwright（chromium 161.0.8219.4 headless）+ 系统依赖已安装

## 2. 自动化检查结果

| 检查项 | 命令 | 结果 |
| --- | --- | --- |
| 类型检查 | `tsc --noEmit` | 通过（EXIT=0） |
| 单元测试 | `vitest run` | 通过，4 文件 / 34 用例全绿 |
| 生产构建 | `npm run build` | 成功，18 模块，产物 dist/ |

单元测试明细：

- tests/world.test.ts：20 用例通过
- tests/balance.test.ts：2 用例通过（含开局节奏/公平性相关）
- tests/gamestate.test.ts：7 用例通过
- tests/collision.test.ts：5 用例通过

构建产物（dist/）：

- dist/index.html：a98f1d78f4cfcf540bce9fac8f2dd74336ad46fc6d1109595247c4997fa73af7（1.33 kB）
- dist/assets/index-BX-mEqZy.css：a4e2383e3d50563507a306f99fa1adf0997a3149371ee97cbc904a5a195bfc17（1.43 kB）
- dist/assets/index-C7mz1vg1.js：a8c18f375d26dbb6815d80af2d420a17dab7791a8aa27a85ffd63e8e91f2262b（13.57 kB）
- 产物 index.html 含 workflow-marker = `8773888d-e794-402b-ada2-98d253698cf7`（与当前 Workflow 一致）

## 3. E2E 验收测试（Playwright）

验证目标一：本地 vitest preview（http://localhost:5173/）→ 退出码 0。
验证目标二：平台在线预览（http://preview.mcode.side419.cn:30007/）→ 退出码 0。

关键断言（两处均通过）：

| 断言 | 本地 | 平台预览 |
| --- | --- | --- |
| httpStatus | 200 | 200 |
| readyFlag（window.__TANK_READY__） | true | true |
| canvasExists / canvasRendered | true/true | true/true |
| 开始后 overlay 隐藏 | true | true |
| movementAndFireRendered（方向键+空格绘制变化） | true | true |
| fairnessOk（开局 15s 内基地与玩家生命不同时归零） | true | true |
| gameEnded（胜利/失败结算） | true | true |
| roundDurationMs（对局时长） | 66436 ms | 41371 ms |
| sustained30s（可持续 >= 30s） | true | true |
| restartOk（重开回到游玩且得分归零） | true | true |
| resizeCanvasPresent（缩放后 canvas 仍在） | true | true |
| consoleErrors / pageErrors | 0 / 0 | 0 / 0 |

## 4. 容器化说明

- 仓库含 Dockerfile（node:20-alpine 构建 → nginx:1.27-alpine 静态托管，含 /healthz 健康检查）、docker-compose.yml、nginx.conf，路径均在仓库根目录。
- 交付物本质为纯静态前端资源（vite build 产物由 nginx 静态托管，无常驻运行时业务进程），满足活动契约容器化豁免条件 (2)「交付物为纯静态资源或无需常驻运行时」，据此本阶段以构建产物 + 静态服务 HTTP 探测作为服务可用性证据。
- 环境限制：当前执行环境无 Docker 守护进程（`docker` 命令不存在），无法在本机执行 `docker build`。镜像构建需在具备 Docker 的 CI/部署环境完成。

## 5. 验收标准覆盖

| 验收标准 | 覆盖证据 |
| --- | --- |
| 8a1c2d3e 离线打开可见游戏界面并有开始入口 | e2e readyFlag/canvasExists/canvasRendered + 初始 HUD「开始游戏」按钮 |
| 1c2d3e4f 方向键移动、空格/J 发射并击毁得分实时更新 | vitest world 移动/开火用例 + e2e movementAndFireRendered、endHud.score=300 |
| 2d3e4f5a 全灭胜利 / 基地或生命被毁失败，可重开 | vitest 胜利/失败用例 + e2e gameEnded、restartOk |
| 3e4f5a6b 新版本构建成功并在线可访问进入游戏界面 | npm run build 成功 + 平台预览 HTTP 200 + e2e 全通过 |
| 5b6d7e8f 开局 15s 内不同时毁灭、单局 >= 30s | vitest balance.test + e2e fairnessOk、sustained30s（round 41~66s） |

## 6. 结论

类型检查、34 个单元测试、生产构建、Playwright E2E（本地 + 平台预览）全部通过，零 console/page 错误；五项验收标准均有可核验证据。测试阶段判定：通过。
