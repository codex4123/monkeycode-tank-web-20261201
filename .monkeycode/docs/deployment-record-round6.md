# 部署记录 · 《坦克大战》第 6 轮迭代

- workflow_id: c303e102-3641-4757-a4a6-9d35f0376c35
- stage_run_id: 741878b8-e8e8-4426-a46d-613f913d02a3
- activity_id: c90b93b2-0e21-475e-a736-576fb56ac825
- input_manifest_hash: 24bbb322819cc691993ad8bb6a02ad908f7592f9308573123b63706ed374950b
- repo: https://github.com/codex4123/monkeycode-tank-web-20261201
- work_branch: loop-20261228-0fb6ec
- deployed_commit: 77bc17ea63cc34c788d76bbed308ca76041351e6

## 部署说明检索
检索范围：仓库根目录及 .github、.codingmatrix、.config、.monkeycode/docs、docs 等，按 deploy/release/*.yml/*.yaml/CI 关键字检索。
- 未找到 CI 配置文件（无 .github/workflows、无 GitLab CI、无 Jenkinsfile、无流水线定义）。
- 未找到独立的部署/发布说明文档（无 DEPLOY.md / deploy 文档）。
- 唯一部署相关文件：`Dockerfile`、`docker-compose.yml`、`nginx.conf`，以及技术设计文档 `.monkeycode/docs/technical-design-round6.md` §12 容器化部署方案。
- 结论：未找到项目部署说明（可调用的流水线/CI）。项目声明部署方式为 Docker（nginx 托管静态产物，compose 映射 8080:80）。部署目标流水线地址与目标机器均未在仓库中声明。

## 部署方式与降级说明
- 本环境无 docker（`docker not found`，无 daemon），无法在本沙箱执镜像构建/容器启动；技术设计 §12 与开发记录已记录该环境限制。
- 本交付为纯静态前端产物（Vite 构建 dist/），无后端服务与常驻运行时。
- 降级原因：项目未声明可调用的流水线/CI 触发方式；本环境不具备 docker 运行时，无法执行容器构建。按契约降级为将可部署的本阶段提交 push 到工作分支，交由外部/人工按项目自身 Docker 方式（docker build + docker-compose up）触发部署。

## 容器化豁免声明
- 豁免依据：交付物为纯静态资源、无需常驻运行时（契约豁免条件第 2 项）。已提供可构建 Dockerfile（多阶段 node:22-alpine → nginx:1.27-alpine）与 docker-compose.yml（8080:80，/healthz 健康检查），但本沙箱无 docker 引擎，镜像构建与容器启动在本环境无法实机执行，交由具备容器权限的环境按仓库内 Dockerfile/docker-compose 构建运行。

## 构建与健康检查（宿主静态预览路径）
- build: `npm run build`（tsc --noEmit && vite build）成功，exit 0，产出 dist/index.html、dist/assets/index-CP2Y7ToJ.js。
- unit_tests: `npm run test`（vitest run）5 文件 19 用例全通过，exit 0。
- lint: `npm run lint` 通过 exit 0；typecheck: `npm run typecheck` 通过 exit 0。
- health_check（本地）：`npm run preview` 起 4173，`curl http://localhost:4173/` 返回 HTTP 200，页面含“第 6 轮迭代”与 marker c303e102。
- health_check（平台隧道）：`request_preview(4173)` → http://preview.mcode.side419.cn:30004，curl 返回 HTTP 200，页面含“第 6 轮迭代”。

## 部署产物 SHA-256
- dist/index.html: b397694fd78fe82594587d4f10b1f2ec6a4aabb7c8d3150c5700e8b3dc933afc (1554 bytes)
- dist/assets/index-CP2Y7ToJ.js: a8359e2b5110ff97b1b3d606294cade650451874b8640cdc68a3f94d0a0f1258 (11078 bytes)

## 回滚句柄
- 回滚对象：分支 loop-20261228-0fb6ec 上的部署提交。
- 上一已知良好提交（阶段前基线）：77bc17e（test 阶段提交，亦是本次部署候选提交，因本阶段无新增代码改动）。
- 回滚方式：静态产物无需持久状态，重新构建任意历史提交的 dist/ 并用旧镜像 tag 覆盖即可；或 `git checkout 77bc17e` 后重建部署。因纯静态无数据迁移，回滚无副作用。
