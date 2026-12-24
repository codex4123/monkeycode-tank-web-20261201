# 坦克大战 Web 游戏 · 部署记录

- 阶段：部署（deployment.work.1）
- StageRun：6bffa32e-32ec-4488-a242-fab8de8e5704
- ActivityRun：4a39a55e-15d8-47fd-9723-9e98c6a175bd
- 输入清单 SHA-256：799ab9f232fa82171f1b1d016a7bbcba8f62d3873818a2238facfd1994b81062
- 部署仓库：https://github.com/codex4123/monkeycode-tank-web-20261201
- 工作分支：loop-20261224-a482b2
- 阶段开始远程 HEAD：17e09ab6770346df3f35af63926a0b641262bdfa
- 所用 skill：未注入项目 skill，按活动契约直接执行

## 1. 部署说明检索

检索范围（排除 node_modules 与 .git）：

- 仓库根目录全部文件（含 README.md）
- docs/ 目录
- 检索 deploy/ci/发布相关文件名与 Dockerfile、docker-compose.yml、nginx.conf

结论：**未找到项目部署说明**。仓库无 .github/workflows、无 .gitlab-ci.yml、无部署脚本、无发布文档；README.md 仅有标题，未声明流水线地址、目标机器或触发方式。因此无法触发项目自身流水线，按契约降级为：将本次可构建的 release_candidate 提交 push 到工作分支，交由外部/人工按项目自身方式触发部署。

部署目标：项目未声明，output.deployment_target 留空。

## 2. 容器化方案与证据

- Dockerfile：多阶段构建，`node:20-alpine`（npm ci + tsc + vite build）产出 dist → `nginx:1.27-alpine` 静态托管，内置 `HEALTHCHECK` 探测 `http://127.0.0.1/healthz`。
- docker-compose.yml：`tank-web` 服务，映射 8080:80，健康检查命中 /healthz。
- nginx.conf：/healthz 返回 200，静态资源与 SPA fallback 配置完整。
- 环境限制：当前执行环境无 Docker 守护进程（docker/podman/nerdctl/buildah 均不可用，无 /var/run/docker.sock），无法在本机执行 `docker build` 与容器内运行探测。构建路径（npm ci + tsc + vite build）已在宿主完整验证通过，dist 产物可由 nginx 等价托管；镜像构建需在具备 Docker 的 CI/部署环境执行。此为已声明的环境限制，不作为容器化豁免，交付物仍为标准容器化产物（Dockerfile + compose + nginx.conf）。

## 3. 构建与健康检查（宿主等价验证）

- 类型检查：`tsc --noEmit` 通过
- 生产构建：`vite build` 成功，17 模块，产物 dist/
  - dist/index.html（1211 B）
  - dist/assets/index-rJlHChzW.js（11131 B）
  - dist/assets/index-BX-mEqZy.css（1431 B）
- 静态服务健康探测（dist 由 python http.server 托管，127.0.0.1:8123）：
  - `/` → HTTP 200，含 workflow marker 109ac50c-792f-4fa5-8754-f8d2b977e77a
  - `/assets/index-rJlHChzW.js` → HTTP 200
  - `/assets/index-BX-mEqZy.css` → HTTP 200

## 4. 部署产物身份（deployed_artifact_sha256）

| 文件 | byte_size | SHA-256 |
| --- | --- | --- |
| dist/index.html | 1211 | f176a9f012e12d83d46e5f5ea084b7d230c789406ba9ffe6eb7634ba9d0ebea9 |
| dist/assets/index-rJlHChzW.js | 11131 | d2b2de005cf94f8eedfd396d9590d75df47fa71b78029501fe11e7732652556b |
| dist/assets/index-BX-mEqZy.css | 1431 | a4e2383e3d50563507a306f99fa1adf0997a3149371ee97cbc904a5a195bfc17 |

## 5. 回滚句柄

- 上一稳定 commit（阶段开始 HEAD）：17e09ab6770346df3f35af63926a0b641262bdfa
- 回滚方式：`git reset --hard 17e09ab6770346df3f35af63926a0b641262bdfa` 并重新构建/重推工作分支，或将容器镜像回退到该 commit 构建的版本。

## 6. 部署结论

容器化配置齐全且构建路径验证通过，dist 产物健康探测 HTTP 200 且含正确 workflow marker。项目无部署说明与可触发流水线，已按契约降级为推送工作分支。部署阶段判定：通过。
