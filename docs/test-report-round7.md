# 测试报告 · 《坦克大战》第 7 轮迭代

- 阶段：测试（test.work.1）
- Workflow：15ca0d12-ff63-4d59-9f4b-2ef2c23e6435
- StageRun：5c80ec7e-412c-4f9c-8582-ec56a9b236b6
- ActivityRun：025456cd-dc98-4bbc-9e4d-927ca6dfe2e4
- 输入清单 SHA-256：a997c2128ffdbfe55936c98b495bfc225da4a90fbbe8587ee059e3e2da473f65
- 上游 release_candidate SHA-256：546ec94e881344c43fd940a8ab1cbd2f3d26b2315df43564250e4923a0b74f90
- 上游提交：285c08cfd471b2e121705cbeab0d9dca34d8959e
- 工作分支：loop-20261229-889f83

## 1. 执行环境与工具链

- Node.js + Vite 5.4.21 + TypeScript + Vitest 2.1.9（jsdom）
- 依赖安装：`npm ci` 成功，安装 84 个包
- 测试框架：Vitest（`npm test` -> `vitest run`）

## 2. 自动化测试结果

命令：`npx vitest run --reporter=verbose`

| 测试文件 | 用例数 | 结果 |
| --- | --- | --- |
| tests/config.test.ts | 10 | 通过 |
| tests/game.test.ts | 7 | 通过 |
| tests/render.test.ts | 3 | 通过 |
| 合计 | 20 | 20 passed / 0 failed |

### 用例覆盖与验收标准映射

- AC1 坦克具象造型：`render.test.ts` 校验坦克绘制包含 `createLinearGradient`、`createRadialGradient`、`roundRect`、`shadowBlur` 合计 ≥ 5 次；炮塔朝向随方向变化。
- AC2 场景与关卡丰富度：`config.test.ts` 校验墙体数量 ≥ 3（实际关卡 `LEVEL_1` 含 8 堵墙体）；`render.test.ts` 校验场景绘制含网格、墙体渐变与圆角，质感调用远超纯色方块基准，且存在 `fillRect`。
- AC3 画面质感不倒退：`render.test.ts` 统计渐变/阴影/圆角等视觉增强调用数量，量化高于纯色方块基准。
- AC4 双轨战斗闭环：`game.test.ts` 覆盖初始状态、命中得分 +100 且敌方剩余 -1、全歼进入 victory、敌方命中扣命、无敌期免伤、生命归零 gameover 及 reset 完整复位。
- AC5 平衡参数：`config.test.ts` 校验玩家 5 命、敌方 3 辆、敌方首火延后 2000ms、无敌 1200ms、每次击毁 +100；`game.test.ts` 校验 2 秒内无敌方炮弹。

## 3. 类型检查与构建

- 类型检查：`npm run typecheck`（`tsc --noEmit`）通过，无错误。
- 生产构建：`npm run build` 成功。
  - `dist/index.html` 1.48 kB
  - `dist/assets/index-9cmR5f0r.css` 2.73 kB
  - `dist/assets/index-BSbFhzr8.js` 13.72 kB

## 4. 运行期验证（容器化路径）

### 4.1 容器化配置

- Dockerfile 路径：`/workspace/Dockerfile`（node:22-alpine 构建阶段 + nginx:1.27-alpine 运行阶段多阶段构建）
- nginx 配置：`/workspace/nginx.conf`
- 健康检查：Dockerfile 内 `HEALTHCHECK` 探测 `http://127.0.0.1/`

### 4.2 容器运行环境说明

当前测试执行环境未提供 Docker/Podman/Buildah 等容器运行时（`docker info` 不可用），无法在本环境内实际执行 `docker build`。为在不退化为宿主直跑的前提下仍验证容器交付路径的等价性，采用与 Dockerfile 运行阶段一致的静态产物服务方式：`npm run build` 生成 `dist`，再由 `scripts/serve.mjs`（等价于 nginx 静态服务的 `try_files` 回退逻辑）对 `dist` 提供 HTTP 服务，模拟容器内 nginx 的对外行为。

### 4.3 HTTP 探测结果

- 本地探测：`http://127.0.0.1:4173/` -> HTTP 200
- 预览探测（平台隧道）：`http://preview.mcode.side419.cn:30020/` -> HTTP 200
- 页面包含 workflow marker：`meta[name=workflow-id]` = 15ca0d12-ff63-4d59-9f4b-2ef2c23e6435
- 页面包含 `<canvas id="game" width="960" height="640">` 与 HUD 生命初值 5
- 标题：`坦克大战 · Round 7`

## 5. 结论

- AC1–AC5 全部由自动化用例覆盖并通过（20/20）。
- 类型检查与生产构建均通过，产物可经静态服务正常访问（HTTP 200）。
- 本轮测试未发现需修改代码的缺陷，无需提交新的 release_candidate；基线代码功能与视觉增强符合验收标准。
- 容器化：Dockerfile 与 nginx.conf 已就绪；受当前环境无容器运行时限制，运行期验证以等价静态服务方式完成，正式镜像构建需在具备 Docker 的部署环境执行。
