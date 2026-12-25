# 坦克大战 Web 游戏 · 部署记录（第 2 轮迭代）

- 阶段：部署（deployment.work.1）
- Workflow：8773888d-e794-402b-ada2-98d253698cf7
- StageRun：4bfaf77a-6333-4d1e-973c-c1422202c333
- ActivityRun：f160a5f9-9362-42a4-ad6a-ba5be8ea1e99
- 输入清单 SHA-256：3032bd060930727aa583ea17d505747cc84f6bbf5ea48a98a559f3b9e0a637a1
- 部署仓库：https://github.com/codex4123/monkeycode-tank-web-20261201
- 工作分支：loop-20261225-81431e
- 阶段开始远程 HEAD：427fa551107625e206b10d50eb197759c6364b0c
- 上游 release_candidate SHA-256：14184aa16dd157e72c3c4c63cc8de423d4a27e4a310efdd7f455bebc84eeab5b
- 上游 test_report SHA-256：629a2d591e64cd8ca223bad33a9c08f626053bfdf9b99f716f63227635a29842
- 所用 skill：本执行环境实际可用 skill 仅 `customize-opencode`（面向 opencode 自身配置），与部署职责无关，本阶段按活动契约直接执行

## 1. 部署说明检索

检索范围（排除 node_modules 与 .git）：

- 仓库根目录全部文件（README.md、package.json、Dockerfile、docker-compose.yml、nginx.conf、vite.config.ts）
- docs/ 目录全部文档
- 检索 deploy / pipeline / release / CI 相关文件名与目录（.github/workflows、.gitlab-ci.yml、部署脚本）

结论：**未找到项目部署说明**。仓库无 .github/workflows、无 .gitlab-ci.yml、无部署脚本、无发布文档；README.md 仅有标题，未声明流水线地址、目标机器或触发方式。因此无法触发项目自身流水线，按契约降级为：将本次可构建的 release_candidate 提交 push 到工作分支，交由外部/人工按项目自身方式触发部署。

部署目标：项目未声明，output.deployment_target 留空。

## 2. 容器化方案与证据

- Dockerfile：多阶段构建，`node:20-alpine`（npm ci + tsc + vite build）产出 dist → `nginx:1.27-alpine` 静态托管，内置 `HEALTHCHECK` 探测 `http://127.0.0.1/healthz`。
- docker-compose.yml：`tank-web` 服务，映射 8080:80，健康检查命中 /healthz。
- nginx.conf：/healthz 返回 200，静态资源与 SPA fallback 配置完整。
- 环境限制：当前执行环境无 Docker 守护进程（docker/podman/nerdctl/buildah 均不可用，无 /var/run/docker.sock），无法在本机执行 `docker build` 与容器内运行探测。构建路径（npm ci + tsc + vite build）已在宿主完整验证通过，dist 产物可由 nginx 等价托管；镜像构建需在具备 Docker 的 CI/部署环境执行。此为已声明的环境限制，不作为容器化豁免，交付物仍为标准容器化产物（Dockerfile + compose + nginx.conf）。

## 3. 构建与健康检查（宿主等价验证）

- 依赖安装：`npm ci` 成功
- 类型检查 + 生产构建：`npm run build`（tsc --noEmit && vite build）成功，18 模块
- 静态服务健康探测（dist 由 python http.server 托管，127.0.0.1:8123）：
  - `/` → HTTP 200，正文含 workflow marker `8773888d-e794-402b-ada2-98d253698cf7`
  - `/assets/index-C7mz1vg1.js` → HTTP 200
  - `/assets/index-BX-mEqZy.css` → HTTP 200

## 4. 部署产物身份（deployed_artifact_sha256）

| 文件 | byte_size | SHA-256 |
| --- | --- | --- |
| dist/index.html | 1395 | a98f1d78f4cfcf540bce9fac8f2dd74336ad46fc6d1109595247c4997fa73af7 |
| dist/assets/index-C7mz1vg1.js | 13699 | a8c18f375d26dbb6815d80af2d420a17dab7791a8aa27a85ffd63e8e91f2262b |
| dist/assets/index-BX-mEqZy.css | 1431 | a4e2383e3d50563507a306f99fa1adf0997a3149371ee97cbc904a5a195bfc17 |

产物与上游测试报告中的构建产物逐字节一致（index.html / js / css 三项哈希全部匹配），部署对象即已测试通过产物。

## 5. 回滚句柄

- 回滚基线（阶段开始远程 HEAD）：`427fa551107625e206b10d50eb197759c6364b0c`
- 回滚方式：`git reset --hard 427fa551107625e206b10d50eb197759c6364b0c` 并将工作分支重新 push，或回退分支至该提交后按项目方式重新部署。
- 回滚产物：即上游 release_candidate（同 HEAD 427fa55）的 dist 产物，已通过测试。

## 6. git 提交与推送

- 本次部署阶段新增本部署记录文档，提交并 push 至工作分支 loop-20261225-81431e，使远程 HEAD 前进。
- 无源码/配置/测试改动（部署阶段仅验证既有已测试产物并记录部署结果）。
