# 部署记录（deployment.work.1）

- ActivityRun: b89bdbd5-09df-43ec-a274-b6e637c2dd03
- StageRun: 24e05b20-1535-454a-8aef-c2326b7bd692
- 输入清单 SHA-256: 58509d66054c612cfb60c8815be2a7aef41d9235737eca25cc4fe1818e3b6dd6
- 工作分支: loop-20261217-d7fbb1
- 基线提交: eda53da2879a5b919879352f8695dc1652249135

## 协作决议
按协作请求 c01d7720 方向1：将交付物声明为纯静态站点，豁免容器运行，用构建产物 dist/ 做健康检查。

## 构建
- 命令: `npm ci && npm run build`
- 结果: tsc --noEmit 通过，vite build 成功
- 产物: dist/index.html, dist/assets/index-SDYrEcN6.js

## 部署产物 SHA-256
- dist/index.html: b64e5bc7151b1e8099d5985c36987761bb576b3cff274ba9e60680f015d5ad84
- dist/assets/index-SDYrEcN6.js: 55b17046ac5cc8ebd02884538f859e2c80800fd2151ecb9f61f68bd887bcf1dd

## 健康检查
- `vite preview --host 0.0.0.0 --port 4173` 启动
- GET / => 200，返回 index.html（坦克大战标题）
- GET /assets/index-SDYrEcN6.js => 200

## 容器化豁免
交付物为纯静态 Canvas 前端站点，无需常驻运行时（命中契约豁免条件2）。仓库内仍保留 Dockerfile / nginx.conf / docker-compose.yml（构建+nginx 静态托管+/healthz），可构建容器方案供具备 docker 的环境使用；当前执行环境无 docker/podman 守护进程，故以静态产物健康检查路径验证。

## 项目部署说明检索
- 检索范围: 仓库根目录、README.md、TEST_REPORT.md、*.yml/*.yaml/*deploy*
- 读取文件: README.md（内容仅标题）、TEST_REPORT.md、docker-compose.yml
- 结论: 未找到该项目自身的 CI/CD 流水线定义或目标机器部署说明；docker-compose.yml 声明本地容器运行方式（端口 8080:80，/healthz 健康检查）。deployment_target 留空。

## 回滚句柄
- 回退到基线提交: git reset --hard eda53da2879a5b919879352f8695dc1652249135（远程分支可 checkout 基线提交）
- 回滚 handle: git://codex4123/monkeycode-tank-web-20261201@eda53da2879a5b919879352f8695dc1652249135

## 本轮提交
- 仅新增本部署记录与更新 TEST_REPORT 之外的说明，不触发项目自身流水线；部署由外部/人工按项目自身流程触发。
