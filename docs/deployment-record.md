# 坦克大战 Web 游戏 · 部署记录（第 3 轮迭代 · 游戏效果改进）

- 阶段：开发（development.work.1，附带部署证据）
- Workflow：6f4360e3-721d-46a2-a172-17a6d68e88e3
- StageRun：d23d2ed3-248d-4e9d-b107-5fef3efa9998
- ActivityRun：c43f667f-a8b2-41ac-b8b8-6944f65cf682
- 输入清单 SHA-256：35439fcf2e5add0b0e69f3bf0603412f2cb1352ab0013e4b5c571f4a642d20ce
- 交付仓库：https://github.com/codex4123/monkeycode-tank-web-20261201
- 工作分支：loop-20261226-7ec33c
- 阶段开始远程 HEAD：3974c11f8826b3a44f791c4cf830d69debe19641
- 上游技术设计 SHA-256：63ed99cfbc31da7846805549133bce23b965bc3ebcaf1187b5f5600b20904e23
- 容器化镜像 tag：tank-web:round3（compose 已更新）

## 1. 容器化产物（仓库路径）

- `Dockerfile`：多阶段 node:20-alpine（npm ci + npm run build）→ nginx:1.27-alpine 静态托管；EXPOSE 80；HEALTHCHECK /healthz
- `docker-compose.yml`：服务 tank-web，镜像 tank-web:round3，端口映射 8080:80，healthcheck
- `nginx.conf`：静态托管 + /healthz 健康检查 + 安全响应头（X-Content-Type-Options / X-Frame-Options / Referrer-Policy / CSP）
- `.dockerignore`：排除 node_modules/dist 等

## 2. 环境限制说明（非豁免）

当前执行环境无 Docker 守护进程（`docker` 命令不存在），无法在本机执行 `docker build` / `docker compose up` 与容器内探测。依据技术设计第 11.2 节「本地等价验证」，以宿主等价路径验证同一产物：`npm ci && npm run build` 产出 dist/，以 `vite preview` 静态服务探测 `/` 与 `/healthz`。容器化交付不豁免，镜像构建与容器启动证据须在具备 Docker 的 CI/部署环境按以下命令补齐：

```
# 构建镜像
docker build -t tank-web:round3 .

# 编排启动
docker compose up -d

# 健康探测（期望 200 / ok）
curl -fsS http://127.0.0.1:8080/healthz
curl -fsS http://127.0.0.1:8080/
```

## 3. 本次等价验证证据

| 项目 | 命令 | 结果 |
| --- | --- | --- |
| 依赖安装 | `npm ci` | 79 包安装成功 |
| 类型检查 | `tsc --noEmit` | 通过，无错误 |
| 构建 | `npm run build` | 成功：dist/assets/index-CVn79vUo.js 37.85kB / css 3.09kB |
| 本地预览 | `npm run preview`（0.0.0.0:5173） | GET / → 200；含 marker 8773888d-e794-402b-ada2-98d253698cf7；/healthz → 200 |
| 外部预览 | request_preview → http://preview.mcode.side419.cn:30025 | GET / → 200；含 marker；原样 URL 未改写协议 |

## 4. 回滚句柄

- 生产回滚至上一轮合格产物分支 loop-20261225-81431e（commit 9f8babf）。
- 镜像 tag `tank-web:round3` 与 `tank-web:round2` 并存，回滚将 compose 镜像 tag 改回 round2 后 `docker compose up -d`。
- 数据回滚：仅 localStorage 两个布尔键（tank.settings），损坏自动回退默认，无需迁移脚本。
