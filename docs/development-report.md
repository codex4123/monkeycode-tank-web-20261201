# 坦克大战 Web 游戏 · 开发报告（第 2 轮迭代 · 打回重跑修正）

- 阶段：开发（development.work.1）
- Workflow：8773888d-e794-402b-ada2-98d253698cf7
- StageRun：7b7261f3-a129-4b52-b1c9-492255eb2f19
- ActivityRun：44dbbd34-f197-476f-8164-c4f314a59da3
- 输入清单 SHA-256：989a95d5db7d58e10a2e667d175b4498b9696f438c7f7f2e4b98fcd5d0df7b90
- 上游技术设计 SHA-256：8dee28bd04cf9d98cc3b55da51594c4b414e4e1c8ab089bd70811452164d2f49
- 上游 requirement_baseline SHA-256：1af96056558753cff214567ecb703c03447fb33eecfe8d7818ae714cfa927961
- 被打回基线 release_candidate SHA-256：35fccabbb3625c571faab663b4a4a21e46aceb5a8121f2ae92d46cd88f96f147
- 交付仓库：https://github.com/codex4123/monkeycode-tank-web-20261201
- 工作分支：loop-20261225-81431e
- 阶段开始远程 HEAD：0efefe48eb4b61996d7d3541f09ab97513d6e0ea
- 所用 skill：本执行环境实际可用 skill 仅 `customize-opencode`（面向 opencode 自身配置），与游戏开发无关，故本阶段按活动契约直接执行，未强制套用。

## 1. 本轮（打回重跑）修正内容

在上轮已交付、已通过类型检查/单测/构建的基线之上，针对重跑暴露的关键问题做定向修正，未重写核心玩法：

1. **workflow marker 陈旧**：`index.html` 中 `<meta name="workflow-marker">` 与隐藏 `#workflow-marker` 仍是上一工作流的 `109ac50c-...`，与本阶段 Workflow `8773888d-e794-402b-ada2-98d253698cf7` 不一致。已更正为当前 Workflow ID，使平台预览校验的 marker 命中当前工作流。
2. **favicon 404 造成 console error**：浏览器自动请求 `/favicon.ico` 返回 404，污染 e2e 的 console error 断言。已内置 `data:` SVG favicon，消除 404 与 console error，e2e 达成零 console 错误。

其余开局保护（保护窗口 + 分波入场 + 基地结构值 + 玩家受击护盾）与平衡参数沿用上轮已标定实现，本轮回归验证全部通过。

## 2. 自动化检查结果（全部通过）

| 检查项 | 命令 | 结果 |
| --- | --- | --- |
| lint | `npm run lint`（tsc --noEmit） | 通过（EXIT=0） |
| typecheck | `npm run typecheck` | 通过（EXIT=0） |
| unit_tests | `npm run test`（vitest run） | 通过，4 文件 / 34 用例全绿 |
| build | `npm run build` | 成功，产物 dist/ |

单测明细：

- tests/world.test.ts：20 用例（含开局保护、分波、入场缓冲、基地结构值、公平性窗口）
- tests/balance.test.ts：2 用例（200 固定种子，窗口内无同时团灭；主动操作 ≥30s 占比 ≥85%）
- tests/gamestate.test.ts：7 用例
- tests/collision.test.ts：5 用例

## 3. 预览与 e2e（preview_http_200）

- 后台持久进程 `vite preview` 监听 0.0.0.0:5173，本地 `curl http://127.0.0.1:5173/` 返回 HTTP 200 且正文含 marker `8773888d-e794-402b-ada2-98d253698cf7`。
- 平台预览 URL（`request_preview` 原样返回）：`http://preview.mcode.side419.cn:30001` → HTTP 200，正文含当前 marker。
- Playwright e2e 对本地与平台预览 URL 均 EXIT=0：
  - 页面加载 `__TANK_READY__===true`、canvas 有像素渲染、初始 HUD 正确
  - 方向键移动 + 空格开火后 canvas 变化（movementAndFireRendered=true）
  - 公平性：开局 15s 内采样全程无 `baseHp===0 && playerLife<=0`（fairnessOk=true）
  - 可持续性：主动操作下单局时长本地 31.3s、平台 78.7s，均 ≥30s（sustained30s=true）
  - 结算与重开：结算 Overlay 标题正确，重开回到 Playing 且得分归零（restartOk=true）
  - 零 console error、零 pageerror

## 4. 容器化交付证据

- 仓库标准容器化产物：`Dockerfile`（node:20-alpine 构建 → nginx:1.27-alpine 运行，含 `/healthz` HEALTHCHECK）、`docker-compose.yml`、`nginx.conf`、`.dockerignore`。
- 本环境无 Docker 守护进程（`docker`/`podman` 不可用，无 `/var/run/docker.sock`），无法执行真实 `docker build`。
- 以宿主等价方式验证容器 builder 阶段构建路径：`npm ci` → `tsc --noEmit` → `vite build` 全部成功，dist 产物可被 nginx 静态托管（与第 11 节技术设计一致，属环境能力限制的显式说明，不构成容器化豁免）。容器镜像构建与容器内健康探测须在具备 Docker 的 CI/部署环境执行。

## 5. 验收标准覆盖

| 验收标准 ID | 本轮证据 |
| --- | --- |
| 1c2d3e4f（移动/开火/击毁/得分实时） | e2e movementAndFireRendered=true；world.test 移动/开火/得分用例 |
| 2d3e4f5a（胜负判定 + 重开） | e2e gameEnded + restartOk；world.test 胜负用例 |
| 3e4f5a6b（平台构建上线可进游戏） | build 成功 + 平台预览 HTTP 200 且进入游戏界面 |
| 5b6d7e8f（15s 不团灭 + ≥30s） | balance.test 200 种子全绿 + e2e fairnessOk/sustained30s |
| 8a1c2d3e（离线可见界面并可开局） | 纯静态自包含 dist，可本地静态托管打开进入游戏界面 |

## 6. 结论

类型检查、34 个单元测试、生产构建、本地与平台预览 e2e 全部通过；已修正陈旧 workflow marker 与 favicon 404 两项重跑问题。开发阶段判定：通过。
