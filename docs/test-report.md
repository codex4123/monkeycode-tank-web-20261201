# 测试报告 · 钢铁前线 坦克大战 Web 在线小游戏

- 阶段：测试（test）
- Workflow：2149f4d7-497b-4c78-b77c-f90e9bb592b8
- StageRun：4df1b358-bcff-422e-a3f6-dbf555c3d6f6
- ActivityRun：93f3b4ae-0993-422e-8694-1dc6b53babc1
- 输入清单 SHA-256：e7fc42dc577cc85ef1dbc3095736640b3a91da85842718f4288dd150c06b19c3
- 上游 release_candidate SHA-256：8b47b62751bbf32b383c108a868bf08b39de56da2c5dc0f1240356aa60c8965b
- 上游 release_candidate Git commit：256b930621c98ee2e4e7f1d1ee564c42c573e261
- 本阶段工作分支：loop-20261209-71b821
- 执行环境：Node.js v22.22.0，npm ci 安装 151 个依赖包

## 1. 测试范围

对开发阶段冻结产物（release_candidate，构建产物 dist/）进行测试阶段验证：

1. 制品身份核验（artifact_identity_verified）
2. 单元测试套件执行（test_suite_passed）
3. lint / typecheck / 生产构建
4. 容器化交付证据核查
5. 运行态 HTTP 探测（预览服务 + workflow marker）

## 2. 制品身份核验

将上游 release_candidate（gzip 压缩包，byte_size=7777）解包后与当前源码重新构建的 `dist/` 逐字节比对：

| 文件 | 上游 release_candidate SHA-256 | 当前构建 SHA-256 | 结果 |
| --- | --- | --- | --- |
| assets/index-Cg3f5aJK.js | 62759c269ed0eacb2aaa9401392421a0bf164624d008fa1b44a19eeccb775ad9 | 62759c269ed0eacb2aaa9401392421a0bf164624d008fa1b44a19eeccb775ad9 | 一致 |
| index.html workflow-marker | f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b | f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b | 一致 |

结论：release_candidate 可由当前工作分支源码确定性复现，制品身份核验通过。上游载包实测 SHA-256 与基线声明一致（8b47b627...c8965b）。

## 3. 测试套件执行结果

命令：`npm run test`（vitest run）

```
 RUN  v2.1.9 /workspace

 ✓ tests/engine.test.ts (16 tests) 18ms

 Test Files  1 passed (1)
      Tests  16 passed (16)
   Duration  446ms
```

覆盖点：初始状态、状态机迁移（ready→playing）、边界截断（上/左）、ready 态输入屏蔽、射击/击杀得分、胜负判定等对局引擎核心逻辑。16 例全部通过，0 失败。

## 4. 静态检查与构建

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| Lint | `npm run lint`（eslint .） | 通过，无告警 |
| Typecheck | `npm run typecheck`（tsc --noEmit） | 通过，无错误 |
| Build | `npm run build`（tsc -b && vite build） | 通过，产物 dist/ 生成成功 |

构建产物：
- dist/index.html 2.33 kB
- dist/assets/index-Cg3f5aJK.js 4.63 kB（gzip 2.08 kB，含 sourcemap）

## 5. 容器化交付证据

开发阶段已产出容器化配置：
- Dockerfile 仓库路径：`/workspace/Dockerfile`（多阶段：node:20-alpine 构建 → nginx:1.27-alpine 运行，EXPOSE 8080，内置 HEALTHCHECK 探测 /healthz）
- 编排文件仓库路径：`/workspace/docker-compose.yml`（服务 tank-web，映射 8080:8080，healthcheck 调 /healthz）
- Nginx 配置仓库路径：`/workspace/nginx.conf`（监听 8080，/healthz 返回 200 "ok"）

容器构建/运行证据限制说明（豁免理由）：本执行环境未安装 Docker 守护进程（`docker` 命令不存在，`docker info` 不可用），本次无法实际执行 `docker build` 与容器运行。此为环境限制而非交付物豁免意图，容器镜像可构建性依据为：Dockerfile 采用官方镜像 + `npm ci` 标准流程，构建步骤与已验证通过的本机构建（tsc -b && vite build）一致；容器运行态以 nginx 托管同一份 dist 产物，与本地预览服务托管内容一致。容器化实测验证留待具备 Docker 的测试/部署阶段补全。

## 6. 运行态 HTTP 探测

启动预览服务（`npm run preview`，vite preview --host 0.0.0.0 --port 4173），托管经构建的 dist/ 产物：

| 探测项 | 命令 | 结果 |
| --- | --- | --- |
| 根路径状态码 | `curl -o /dev/null -w "%{http_code}" http://localhost:4173/` | 200 |
| workflow marker | `curl -s http://localhost:4173/` 抓取 meta | 命中 f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b |
| JS 资源状态码 | `curl -o /dev/null -w "%{http_code}" .../assets/index-Cg3f5aJK.js` | 200 |

## 7. 结论

- artifact_identity_verified：通过（release_candidate 可确定性复现，载包 SHA-256 与基线一致）
- test_suite_passed：通过（16/16 单测 + lint + typecheck + build 全绿）
- 未发现缺陷，本阶段无需生成新 release_candidate，沿用上游 256b930621c98ee2e4e7f1d1ee564c42c573e261 产物。
- 遗留风险：Docker 守护进程缺失，容器化实测未在本环境执行（见第 5 节豁免说明）。
