# 部署记录 · 第 4 轮迭代 · 敌我对抗闭环

- Activity ID: 3774ac43-aa60-450b-bd9d-9c45bbf6953e
- StageRun ID: 5d674902-db87-44ad-8af1-50dfd8d5e7d2
- Workflow ID: 561cab86-50ea-433d-a406-f07dae915980
- 输入清单 SHA-256: 68375d2ee6c9554d9ed68db3f876d84697f49a16077c9adf4ecc9247d259f33c
- 上游 release_candidate SHA-256: 92909a309c9593093dd5a5d55516754c1c3b73762573d986b35522ec78a0f194 (git e3e56d16f5b62c878c71b89cbe2f92eeedd323c9)
- 工作分支: loop-20261227-729539

## 项目部署说明检索

检索范围：仓库根目录全部文件、README.md、Dockerfile、docker-compose.yml、nginx.conf、.github/（不存在）、.monkeycode/（不存在）、CI 配置。

结论：未找到独立流水线/CI 部署说明文件。项目部署方式仅在 README.md「容器化」章节与 Dockerfile / docker-compose.yml 中声明。

- 部署说明文件路径清单：
  - /workspace/README.md（「容器化」章节）
  - /workspace/Dockerfile
  - /workspace/docker-compose.yml
  - /workspace/nginx.conf
- 项目声明的部署目标：容器镜像 tank-web:round4，容器内 nginx 监听 80，端口映射 8080:80，健康检查 /healthz。
- 触发方式：docker build / docker compose up（无远程流水线地址、无目标机器声明）。

## 部署执行与降级说明

当前执行环境不具备 Docker（`docker: command not found`），无法触发镜像构建与容器启动；项目未声明可远程触发的流水线。因此降级为：将本阶段构建产物与部署配置随提交 push 到工作分支 loop-20261227-729539，交由外部/人工按项目自身 Dockerfile 与 docker-compose.yml 触发容器化部署。升级路径：具备 Docker 的环境执行 `docker build -t tank-web:round4 .` 与 `docker compose up -d`。

容器化方案说明（非豁免，仍为容器化交付物）：Dockerfile 多阶段构建（node:20-alpine 构建 → nginx:1.27-alpine 运行），docker-compose.yml 定义 tank-web 服务与健康检查；镜像构建因宿主无 Docker 未能本地执行，此处如实记录。

## 构建与验证证据

- 构建命令：`npm run build`（tsc --noEmit && vite build），结果成功。
- 构建产物：
  - dist/index.html  sha256=3dc00bbaddb7d01e69080b14f2dfe12dcaed5a7ace6f613a62f0eb77d2dc0d10  byte=1512
  - dist/assets/index-DwzYuNbN.js  sha256=1b3003fbe978b9de1cdee7a4b8777df0a0ff42274d89f7d0df6ae98cf87ac65c  byte=15794
  - dist/assets/index-CsxaM2tD.css  sha256=043ed0390aac1befbd2f6d87aead3fd1f4c8a871e4d708a58e3eb23f1f42483c  byte=1569
- 健康检查：本地 `vite preview --host 0.0.0.0 --port 4173` 启动，`GET /` 返回 HTTP 200，Content-Type text/html。容器内等价健康端点 /healthz（nginx 返回 200）。

## 回滚句柄

- 回滚目标 commit（本阶段开始前上游基线）：e3e56d16f5b62c878c71b89cbe2f92eeedd323c9
- 工作分支：loop-20261227-729539
- 回滚方式：`git reset --hard e3e56d16f5b62c878c71b89cbe2f92eeedd323c9` 后重新构建并按 Dockerfile 重新部署；或回退容器镜像至上一版本。
