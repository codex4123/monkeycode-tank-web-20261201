# 部署记录 · 钢铁前线 坦克大战 Web 在线小游戏

- 阶段：部署（deployment）
- Workflow：2149f4d7-497b-4c78-b77c-f90e9bb592b8
- StageRun：1ec1c431-3aa7-4b1b-937d-bc6e5864eb41
- ActivityRun：3f9a6cdc-29d9-4204-b319-3297e662c566
- Activity ID：3f9a6cdc-29d9-4204-b319-3297e662c566
- 输入清单 SHA-256：8bea3254f85bb90f5998b673b0ca69a332714405b4fb3b54d4bd1e3c498afd2f
- 上游 release_candidate SHA-256：315ab2e8119b83d125a63c57f83c8987fba961174a4ecdf18537984b5a83b8dc
- 上游 release_candidate Git commit：bcfe5e8ca07dae64c4cf7215d92306c0c666f556
- 本阶段工作分支：loop-20261209-71b821
- 执行环境：Node.js v22.22.0

## 1. 部署说明检索结果

检索范围：仓库根目录及 docs/ 全量，匹配关键字 deploy / 部署 / pipeline / 流水线 / release，并检查常见 CI 配置（.github/、.gitlab-ci.yml、azure-pipelines.yml、Jenkinsfile）。

结论：**未找到项目部署说明**。仓库内不含部署/发布文档、CI 流水线定义或部署脚本。唯一提及部署的文件为 docs/test-report.md（测试阶段产物，非部署说明）。

项目部署目标：无法从仓库确定，output.deployment_target 留空（不编造）。

## 2. 交付形态与容器化说明

交付物为纯静态 SPA（Vite 构建产物 dist/，由静态文件即可服务），属于「纯静态资源/无需常驻运行时」情形，可豁免容器化强制要求。

尽管如此，仓库已提供容器化方案作为可选交付路径：

- Dockerfile：多阶段构建，builder 阶段 node:20-alpine 执行 npm install + npm run build，runtime 阶段 nginx:1.27-alpine 托管 dist/，监听 8080，内置 /healthz 健康检查。
- docker-compose.yml：单服务 tank-web，映射 8080:8080，配置 healthcheck。
- nginx.conf：静态托管 + /healthz 返回 200 + SPA history fallback（try_files → /index.html）+ 基础安全头。

本阶段执行环境无 Docker 守护进程（docker not found），无法实测镜像构建；容器化交付以此前设计/测试阶段的证据为准。本阶段采用静态产物 + 本地静态服务器（vite preview）方式完成运行态健康检查。

## 3. 构建与验证

| 步骤 | 命令 | 结果 |
| --- | --- | --- |
| 依赖安装 | npm install | 成功 |
| Lint | npm run lint | 通过 |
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

结论：部署产物可正常服务，健康检查通过。

## 5. 回滚句柄

- 回滚基线 Git commit：bcfe5e8ca07dae64c4cf7215d92306c0c666f556（上游 release_candidate 对应提交，已 push 到 loop-20261209-71b821）
- 回滚方式：将工作分支重置/回退到上述 commit 并重新构建发布，即可恢复至本阶段部署前状态。
- 回滚产物 SHA-256：见第 3 节构建产物清单。

## 6. 部署目标与触发方式

Loop 仅负责将可部署的本阶段提交 push 到工作分支 loop-20261209-71b821；不触发任何项目自身流水线，也不直接部署到目标机器。外部/人工按项目实际操作触发部署。仓库未声明部署目标，故不填写具体流水线地址或机器。
