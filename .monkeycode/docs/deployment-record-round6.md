# 部署记录 · 《坦克大战》第 6 轮迭代

- workflow_id: c303e102-3641-4757-a4a6-9d35f0376c35
- stage_run_id: b0644e6a-e7ac-4da5-a2a5-cd05db960b7b
- activity_id: d13d18ae-3ecc-49e3-ba8f-ceb76888dcd5
- input_manifest_hash: 86fdb5e86dc2d4abed49bfd2438ebdb558a51a1e65fe5d9c7c79bcaa6a783c3d
- repo: https://github.com/codex4123/monkeycode-tank-web-20261201
- work_branch: loop-20261228-0fb6ec
- skill: deploy-website
- 阶段前基线 HEAD: 3e2449aecf1bab18ab6864dfe8d47c725867d30a

## 部署说明检索（本阶段实际读取的路径清单）
- `.monkeycode/docs/technical-design-round6.md`（§11 回滚方案、§12 容器化部署方案）
- `.monkeycode/docs/deployment-record-round6.md`（上一阶段部署记录）
- `Dockerfile`、`docker-compose.yml`、`nginx.conf`（容器化交付文件）
- `package.json`（构建/预览/测试脚本）
- 检索 CI 关键字：无 `.github/workflows`、无 GitLab CI、无 Jenkinsfile、无流水线定义。
- 结论：未找到项目部署说明（可调用的流水线/CI）。仓库声明的部署方式为 Docker（多阶段 node:22-alpine 构建 → nginx:1.27-alpine 托管 dist/，compose 映射 8080:80，容器内 /healthz 健康检查）。部署目标流水线地址与目标机器均未在仓库中声明，故 output.deployment_target 留空。

## 部署方式与降级说明
- 本交付为纯静态前端产物（Vite 构建 dist/），无后端服务、无持久化数据。
- 本沙箱环境无 docker 引擎（`docker not found`），无法在沙箱内执行镜像构建与容器启动；此为技术设计 §12 已记录的环境限制。
- 项目未声明可调用的流水线/CI 触发方式，当前环境不具备触发条件。
- 降级原因（符合契约降级条件）：部署说明缺失可调用流水线 + 环境无 docker 运行时。按契约降级为将可部署的本阶段提交 push 到工作分支 `loop-20261228-0fb6ec`，交由外部/人工按项目自身 Docker 方式（`docker build -t tank-battle-round6 .` + `docker compose up -d`，容器内 curl http://localhost/healthz 期望 200）触发部署。

## 容器化交付证据
- Dockerfile 路径：`/workspace/Dockerfile`（多阶段构建：build 阶段 `node:22-alpine` 执行 `npm ci && npm run build`；运行阶段 `nginx:1.27-alpine` 拷贝 `dist/` 与 `nginx.conf`，`EXPOSE 80`，`HEALTHCHECK` 探测 `/healthz`）。
- 编排文件路径：`/workspace/docker-compose.yml`（单服务 `game`，`ports: ["8080:80"]`，`restart: unless-stopped`）。
- 镜像构建命令（预期，在具备 docker 的环境执行）：`docker build -t tank-battle-round6:latest .`；本沙箱 `docker not found`，镜像构建未实机执行。
- 运行与健康检查命令（预期）：`docker compose up -d` 后 `curl -I http://localhost:8080/healthz` 期望 HTTP 200。
- 宿主静态路径健康检查（本沙箱实机执行）：`npm run build` 产出 dist/ 后 `vite preview` 起 4173，`curl http://localhost:4173/` 返回 HTTP 200，页面含“第 6 轮迭代”。

## 构建与测试证据（本阶段实机执行）
- install: `npm ci`（重试后成功，exit 0）。
- build: `npm run build`（tsc --noEmit && vite build）exit 0，产出 dist/index.html、dist/assets/index-CP2Y7ToJ.js。
- tests: `npm run test`（vitest run）5 文件 19 用例全通过，exit 0。
- lint: `npm run lint` 通过 exit 0。
- health_check（本地 4173）：`curl http://localhost:4173/` → HTTP 200，含“第 6 轮迭代”。
- health_check（平台隧道 4173）：`request_preview(4173)` → http://preview.mcode.side419.cn:30006，`curl` → HTTP 200，含“第 6 轮迭代”。

## tested_artifact_digest_matched 说明
本阶段构建产物 SHA-256 与测试阶段 release_candidate 一致（见下表），证明部署的是被测试过的同一产物：
- dist/index.html: b397694fd78fe82594587d4f10b1f2ec6a4aabb7c8d3150c5700e8b3dc933afc (1554 bytes)
- dist/assets/index-CP2Y7ToJ.js: a8359e2b5110ff97b1b3d606294cade650451874b8640cdc68a3f94d0a0f1258 (11078 bytes)

## 回滚句柄
- 回滚对象：分支 `loop-20261228-0fb6ec` 上的部署提交。
- 上一已知良好提交（阶段前基线）：`3e2449aecf1bab18ab6864dfe8d47c725867d30a`。
- 回滚方式：静态产物无持久状态，`git revert` 或 `git checkout 3e2449a` 后 `npm run build` 重建 dist/，或按旧镜像 tag 覆盖容器即可切回；无数据迁移、无副作用。
- 版本回滚锚点：`git revert <本阶段部署提交>` 或退回至 `3e2449a`。
