# 坦克大战 Web 游戏 · 测试报告

- 阶段：测试（test.work.1）
- StageRun：1b059666-61f5-4b2c-9a4c-f20ee0d5ca29
- ActivityRun：9a2c3c01-1ef7-4ea5-a85c-24664287ab14
- 输入清单 SHA-256：4fbc7c12b425763ba907375586eaacb4b794e4dac455147134bf520ba9499142
- 被测仓库：https://github.com/codex4123/monkeycode-tank-web-20261201
- 被测分支/HEAD（测试前）：loop-20261224-a482b2 / 577a8871621f8d8ecf4ba5a10a67cf2a0b0ee600
- 上游 release_candidate SHA-256：1ba59676fa5f69e66885282ac34dba8e6f8a8f23fe1e4d336818fc9ac3161a4f
- 所用 skill：未注入项目 skill，按活动契约直接执行

## 1. 测试环境

- Node.js v22.22.0 / npm 10.9.4
- 依赖安装：`npm ci` 成功（added 77 packages）
- 测试框架：Vitest 1.6.1
- 构建工具：Vite 5.4.21 + TypeScript 5

## 2. 自动化检查结果

| 检查项 | 命令 | 结果 |
| --- | --- | --- |
| 类型检查 | `tsc --noEmit` | 通过（EXIT=0） |
| 单元测试 | `vitest run` | 通过，3 文件 / 20 用例全绿 |
| 生产构建 | `vite build` | 成功，17 模块，产物 dist/ |

单元测试明细：

- tests/world.test.ts：8 用例通过（初始化状态、非游玩期忽略输入、玩家移动、开火、全灭胜利、基地被毁失败、生命耗尽失败、reset 复原）
- tests/gamestate.test.ts：7 用例通过
- tests/collision.test.ts：5 用例通过

构建产物：

- dist/index.html（1.15 kB）
- dist/assets/index-BX-mEqZy.css（1.43 kB）
- dist/assets/index-rJlHChzW.js（11.00 kB）

## 3. 在线预览 HTTP 探测

- 本地产物服务（vite preview 127.0.0.1:4173）：
  - `/` → HTTP 200，含 workflow-marker `109ac50c-792f-4fa5-8754-f8d2b977e77a`
  - `/assets/index-rJlHChzW.js` → HTTP 200
  - `/assets/index-BX-mEqZy.css` → HTTP 200
- 平台预览 URL（http://preview.mcode.side419.cn:30134/）→ HTTP 200，响应含 workflow-marker

## 4. 容器化验证

- 仓库存在 Dockerfile（node:20-alpine 构建 → nginx:1.27-alpine 运行，含 /healthz 健康检查）、docker-compose.yml、nginx.conf。
- 构建路径（npm ci + tsc + vite build）已在宿主完整验证通过，dist 产物可被 nginx 静态托管。
- 限制：当前执行环境无 Docker 守护进程（`docker`、`podman`、`nerdctl`、`buildah` 均不可用，无 /var/run/docker.sock），无法在本环境执行 `docker build` 与容器内健康探测。容器镜像构建需在具备 Docker 的 CI/部署环境中执行；测试阶段以构建产物 + 静态服务 HTTP 探测作为等价服务可用性证据，并如实声明该环境限制。

## 5. 验收标准覆盖

| 验收标准 | 覆盖证据 |
| --- | --- |
| 页面加载游戏界面并可开始 | index.html 含 canvas、开始按钮 overlay；HTTP 200 marker 命中 |
| 方向键移动 + 发射子弹 | world.test.ts 移动/开火用例通过 |
| 胜负结算（全灭胜利 / 基地或生命被毁失败） | world.test.ts 胜利/失败用例通过 |
| 窗口尺寸变化无明显致命错误 | Canvas 固定内部分辨率 + CSS 布局；未纳入自动化，标注为需人工复核（非必需项） |

## 6. 结论

类型检查、20 个单元测试、生产构建全部通过；本地与平台预览均返回 HTTP 200 且含正确 workflow marker。功能与容器化配置文件齐全，唯一遗留为执行环境无 Docker 守护进程导致无法在本机执行镜像构建，已在第 4 节如实说明。测试阶段判定：通过。
