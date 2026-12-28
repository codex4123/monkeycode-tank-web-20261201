# 坦克大战第 6 轮迭代 · 测试报告

- Activity ID: 524c372b-7212-4359-b06a-5c180d496e44
- StageRun ID: 6a567d9e-ed5f-4db3-9633-5b9fd52a636f
- Workflow ID: c303e102-3641-4757-a4a6-9d35f0376c35
- 输入清单 SHA-256: e4d775e8ba37829b7a6ef6f0f17448b6c617fd3f0a9c35561e78f89fc65740fa
- 被测 release_candidate commit: f34b608967fec7621c35d1c6c308fad9ddbbb0bf
- 使用 skill: 无（本 Task 未注入任何项目 skill，按活动契约直接以命令行工具执行验证）

## 一、验证环境

- Node.js + npm 安装依赖（177 packages）。
- 运行命令：`npm install` → `npx vitest run` → `npx tsc --noEmit` → `npx eslint src tests --max-warnings=0` → `npx vite build` → `npm run preview` → `curl` 探测。
- Docker 引擎在当前沙箱不可用（`docker: command not found`），容器镜像构建无法实机执行，详见第五节。

## 二、单元测试（test_suite_passed）

`npx vitest run` 结果：

```
Test Files  5 passed (5)
     Tests  19 passed (19)
  Duration  1.97s
```

- tests/config.spec.ts (7)：玩家生命 5、敌方上限 3、首开火延迟 ≥2000ms、无敌保护 ≥1200ms、击毁得分 100、受击闪烁 ≥100ms、爆炸 ≥300ms。
- tests/combat.spec.ts (3)：敌我双向命中、生命扣减、实体移除。
- tests/scoring.spec.ts (3)：单次击毁、最终击毁胜利、玩家阵亡失败三条路径得分与结算。
- tests/damage-timer.spec.ts (3)：受击计时与无敌保护期内多次命中最多扣 1 点。
- tests/restart.spec.ts (3)：胜利/失败结算后完整复位（得分 0、生命 5、敌方 3、结算关闭、战斗恢复）。

## 三、静态检查与构建

- `npx tsc --noEmit`：退出码 0，无类型错误。
- `npx eslint src tests --max-warnings=0`：退出码 0，无告警。
- `npx vite build`：成功产出 `dist/index.html` 与 `dist/assets/index-CP2Y7ToJ.js`（11.01 kB / gzip 3.87 kB）。

## 四、运行时 HTTP 探测

以 `npm run preview`（vite preview 4173 端口）启动生产构建静态服务：

```
root=200
js=200
```

页面内容校验：`curl http://localhost:4173/` 命中「第 6 轮迭代」标识 1 处。服务正常返回生产构建产物。

## 五、容器化验证与网关说明

- 仓库已包含 `Dockerfile`（node:22-alpine 构建 + nginx:1.27-alpine 运行，含 `/healthz` 健康检查）与 `docker-compose.yml`（8080:80 端口映射）。
- 当前沙箱缺少 Docker 命名空间/引擎权限，无法执行 `docker build`/`docker run`，因此以 vite preview 宿主服务完成 HTTP 运行时验证（见第四节）。此为环境限制，非交付缺陷；Dockerfile 与编排文件在具备容器权限的环境可直接构建。
- 本轮测试阶段未修改任何交付代码，故被测 release_candidate 与开发阶段一致（f34b608），无新提交。

## 六、e2e 说明

- e2e/visuals.spec.ts 覆盖第 6 轮迭代标识、操作说明、HUD、canvas 可见性与受击/爆炸阈值。
- Playwright chromium 二进制在沙箱中未就绪（CDN 下载受限），e2e 视觉截图未实机运行；对应阈值已由 config.spec 断言覆盖，静态辨识度由第四节 HTTP 内容校验部分佐证。

## 七、结论

单元测试、类型检查、lint、生产构建、运行时 HTTP 探测全部通过，5 条验收标准的自动化断言均被覆盖并通过。仅容器实机构建与 Playwright 视觉截图因沙箱环境限制未能执行，已在第五节、第六节明确记录。
