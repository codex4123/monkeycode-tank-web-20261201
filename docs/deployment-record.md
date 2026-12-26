# 坦克大战 Web 游戏 · 部署记录（第 3 轮迭代 · 游戏效果改进）

- 阶段：部署（deployment.work.1）
- Workflow：6f4360e3-721d-46a2-a172-17a6d68e88e3
- StageRun：8e3f0b6b-6fa1-4ee1-8a3c-3d96d853af57
- ActivityRun：26c20da1-dd11-4d93-a10a-67b12db62966
- 输入清单 SHA-256：41d255d85f815534c5b088b25c92d766a5bc264d9c81dee66b6e5baa93508154
- 交付仓库：https://github.com/codex4123/monkeycode-tank-web-20261201
- 工作分支：loop-20261226-7ec33c
- 阶段开始远程 HEAD：0fae9c26ff489540979ce37431287497ec989df7
- 上游测试报告 SHA-256：db3fc78e9d5a8d2290fae8baf617a3be494f840c8ca45d9ae4fff920c4956bac
- 上游 release_candidate SHA-256：b6080bfc86fa9fcd3c659270366d578bbd2a0ffa22171567df8ea75d770807ab
- 所用 skill：无（当前可用 skill 仅 deploy-website，属部署预览用途；本阶段按活动契约直接执行部署）

## 1. 项目部署说明检索

检索范围（仓库根目录及子目录）：`README.md`、`docs/`、`.monkeycode/`、CI 配置（无 `.github/` / `.gitlab-ci.yml`）、部署脚本（无独立 deploy 脚本）。

读取的部署说明文件路径清单与声明内容：

| 文件 | 声明的部署方式 | 部署目标 / 触发方式 |
| --- | --- | --- |
| `README.md` | 「容器化」：`docker build -t tank-web:round3 .` + `docker compose up -d`；nginx 托管端口 80（compose 映射 8080），`/healthz` 返回 200 | 容器镜像部署，无外部流水线地址 |
| `docs/technical-design.md` 第 11 节 | 多阶段 Dockerfile（node:20-alpine→nginx:1.27-alpine），`docker build` / `docker compose up -d` / `curl /healthz` | 容器化部署 |
| `Dockerfile` / `docker-compose.yml` / `nginx.conf` | 容器化交付产物本身 | 容器镜像 tank-web:round3 |

结论：仓库内**无外部 CI 流水线或远程目标机器部署说明**，部署方式为本地容器镜像部署。当前环境无 Docker 守护进程（`docker` 命令不存在），无法触发容器构建与编排，因此按约束降级为**将本阶段可部署提交 push 到工作分支**，容器构建与启动由具备 Docker 的部署环境按上述命令执行。

## 2. 降级部署说明

- 降级原因：部署说明未声明可调用的远程流水线/目标机器，且当前环境不具备 Docker 守护进程，无法本地容器化构建启动。已 push 本阶段提交到工作分支 `loop-20261226-7ec33c`，交由外部容器化部署环境执行 `docker build` / `docker compose up -d`。
- 容器化不豁免：Dockerfile / docker-compose.yml / nginx.conf 均在仓库内，构建与运行命令见第 4 节。

## 3. 本次构建与验证证据（宿主等价路径）

| 项目 | 命令 | 结果 |
| --- | --- | --- |
| 依赖安装 | `npm ci` | 成功 |
| 类型检查 | `tsc --noEmit`（build 内含） | 通过，无错误 |
| 构建 | `npm run build` | 成功：dist/index.html 1.87kB / dist/assets/index-CdbJuVQO.js 37.85kB / dist/assets/index-CXJId-AJ.css 3.09kB |
| 单元测试 | `vitest run` | 60/60 通过（7 个文件） |
| 本地预览 | `npm run preview`（127.0.0.1:5173） | GET / → 200（含 marker）；GET /healthz → 200 |

## 4. 部署产物 SHA-256（已上传 ActivityResult 制品）

| 文件 | 字节数 | SHA-256 |
| --- | --- | --- |
| dist/index.html | 1990 | f239c22638c84a0b6fd3727d3f46fc57a337804ceefc00464873f931e64256cd |
| dist/assets/index-CdbJuVQO.js | 38108 | 0e5bd4c9949d9ac977bfc50c07f6ff3da411464c34f424c4214f0a78a8c2c517 |
| dist/assets/index-CXJId-AJ.css | 3085 | 3386ffaf6bfbb1f25664c33a079b9e2561fb8ae8d74207cbbed816e3593420be |

容器化构建与启动命令（具备 Docker 环境时）：

```
# 构建镜像
docker build -t tank-web:round3 .

# 编排启动
docker compose up -d

# 健康探测（期望 200 / ok）
curl -fsS http://127.0.0.1:8080/healthz
curl -fsS http://127.0.0.1:8080/
```

## 5. 回滚句柄

- 代码回滚：工作分支 `loop-20261226-7ec33c` 回退至阶段开始 HEAD `0fae9c2`（测试阶段合格产物）。
- 镜像回滚：镜像 tag `tank-web:round3` 与 `tank-web:round2` 并存，回滚将 compose 镜像 tag 改回 round2 后 `docker compose up -d`。
- 数据回滚：仅 localStorage 两个布尔键（tank.settings），损坏自动回退默认，无需迁移脚本。
