# 部署记录 · 钢铁前线 坦克大战 Web 在线小游戏

- 阶段：部署（deployment）
- Workflow：2149f4d7-497b-4c78-b77c-f90e9bb592b8
- StageRun：fcd10ed8-d6de-4797-9674-040ab1b9da5d
- ActivityRun：55fcde68-676d-4148-970b-c4c4ae358291
- Activity ID：55fcde68-676d-4148-970b-c4c4ae358291
- Activity key：deployment.work.1
- 输入清单 SHA-256：937e743c94a8c620dd85e2cf83ca477f09bee2d42690a90372a6fe546d6ffcff
- 上游 release_candidate SHA-256：8a96ec043d2d1a8f20d0a22ae3846e1cd8d4c116ac868c341961bbd9099ebcfa
- 上游 release_candidate Git commit：f3820abb79c50d369d115243f692f7bbee814244
- 上游 test_report SHA-256：43e5a80d2f8f971eda12a39b1dc7134bf407107ab586c935feca20be3f33a20e
- 本阶段工作分支：loop-20261209-71b821
- 本阶段起始远程 HEAD：f3820abb79c50d369d115243f692f7bbee814244
- 执行环境：Node.js v22.22.0；Docker 守护进程：不可用（docker not found）
- 所用 skill：无（execution_profile 未注入本阶段专用 skill，按活动契约直接执行）

## 0. 阶段说明

本阶段为部署阶段第 3 次 ActivityAttempt。上游 release_candidate（8a96ec04 / git f3820ab）与 test_report（43e5a80d）均已核验对齐。本阶段在既有产物基础上重新执行依赖安装、Lint、Typecheck、单元测试、生产构建、运行态健康检查与部署记录更新，并重建门禁核查证据。

## 1. 部署说明检索结果

检索范围：仓库根目录、docs/ 全量；匹配关键字 deploy / 部署 / pipeline / 流水线 / release / CI / 发布；并检查常见 CI 配置文件（.github/workflows/、.gitlab-ci.yml、azure-pipelines.yml、Jenkinsfile、Makefile）。实际读取的相关文件路径清单：

- /workspace/README.md
- /workspace/Dockerfile
- /workspace/docker-compose.yml
- /workspace/nginx.conf
- /workspace/package.json
- /workspace/docs/ 下全部阶段产物文档

结论：**未找到项目部署说明**。仓库内不含部署/发布文档、CI 流水线定义或部署脚本；Dockerfile/docker-compose.yml/nginx.conf 为容器化交付路径，确属交付物而非流水线定义。唯一提及部署的文件为 docs/test-report.md 与 docs/deployment-record.md（阶段产物，非部署说明）。

项目部署目标：无法从仓库确定，output.deployment_target 留空（不编造）。

## 2. 交付形态与容器化说明

交付物为纯静态 SPA（Vite 构建产物 dist/，由静态文件即可服务），属于「纯静态资源/无需常驻运行时」情形，按容器化约束豁免条款 (2) 豁免。

尽管按条款 (2) 豁免，仓库已提供可选容器化方案：

- Dockerfile：多阶段构建，builder 阶段 node:20-alpine 执行 npm install + npm run build，runtime 阶段 nginx:1.27-alpine 托管 dist/，监听 8080，内置 /healthz 健康检查。
- docker-compose.yml：单服务 tank-web，映射 8080:8080，配置 healthcheck。
- nginx.conf：静态托管 + /healthz 返回 200 + SPA history fallback + 基础安全头。

本阶段执行环境无 Docker 守护进程（docker not found），无法实测镜像构建；容器化交付以设计/测试阶段证据为准。本阶段采用静态产物 + 本地静态服务器（vite preview）方式完成运行态健康检查。

## 3. 构建与验证

| 步骤 | 命令 | 结果 |
| --- | --- | --- |
| 依赖安装 | npm install | 成功 |
| Lint | npm run lint | 通过（无告警输出） |
| Typecheck | npm run typecheck | 通过 |
| 单元测试 | npm test | 16/16 通过 |
| 生产构建 | npm run build | 成功，生成 dist/ |

构建产物：
- dist/index.html：2457 字节，SHA-256 e635c118676891028b090529322fe1fb4bc1dc165bc325ab958560ab0821a6d1
- dist/assets/index-Cg3f5aJK.js：4686 字节，SHA-256 62759c269ed0eacb2aaa9401392421a0bf164624d008fa1b44a19eeccb775ad9

## 4. 运行态健康检查

以 `npm run preview`（vite preview --host 0.0.0.0 --port 4173）启动静态服务器：

- HTTP 探测：GET http://localhost:4173/ 返回 **200**
- workflow marker 命中：dist/index.html 含 `<meta name="workflow-marker" content="f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b" />`
- JS 资源探测：GET /assets/index-Cg3f5aJK.js 返回 **200**

结论：部署产物可正常服务，健康检查通过。

## 5. 回滚句柄

- 回滚基线 Git commit：f3820abb79c50d369d115243f692f7bbee814244（本阶段开始前的远程 HEAD，已存在于 loop-20261209-71b821）
- 回滚方式：将工作分支重置/回退到上述 commit 并重新构建发布，即可恢复至本阶段部署前状态。
- 回滚产物 SHA-256：见第 3 节构建产物清单（e635c118… / 62759c26…）。

## 6. 部署目标与触发方式

Loop 仅负责将可部署的本阶段提交 push 到工作分支 loop-20261209-71b821；不触发任何项目自身流水线，也不直接部署到目标机器。外部/人工按项目实际操作触发部署。仓库未声明部署目标，故不填写具体流水线地址或机器。
