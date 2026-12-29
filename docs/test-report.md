# 测试报告 · 钢铁前线 坦克大战 Web 在线小游戏

- 阶段：测试（test）
- Workflow：2149f4d7-497b-4c78-b77c-f90e9bb592b8
- StageRun：1a6629d7-04cc-4d64-b20b-40ea71962878
- ActivityRun：0a4051d1-43fd-485e-a2d3-4919737246cc
- Activity ID：0a4051d1-43fd-485e-a2d3-4919737246cc
- 输入清单 SHA-256：345d588ec59e3305276e1f987edbf2f22f3458c133da20ed35889122f3eeb5b3
- 上游 release_candidate SHA-256：1935264545bb8c26aed55cb59a31e79b9fda245a1849d1b13a671482aeabc2c3
- 上游 release_candidate Git commit：4977ac69247ed3f5a0a81d0917797144f27ca948
- 打回基线（rewind_of_artifact_sha256）：bc71887867410a70862ca32efe3884f5bf81b90c17055eb0abf391956113cb2f, 315ab2e8119b83d125a63c57f83c8987fba961174a4ecdf18537984b5a83b8dc, 688d934d7c40d6961357748cf33de264ebee097baa1d368b5246dd1a827f2db6
- 本阶段工作分支：loop-20261209-71b821
- 执行环境：Node.js v22.22.0，npm ci 安装依赖（151 个包）
- 本阶段所用 skill：无（execution_profile 未注入 skill，按活动契约直接执行）

## 1. 测试范围

对开发阶段冻结产物（release_candidate，SHA-256 19352645...，构建产物 dist/）进行测试阶段验证：

1. 制品身份核验（artifact_identity_verified）
2. 单元测试套件执行（test_suite_passed）
3. lint / typecheck / 生产构建
4. 运行态 HTTP 探测（预览服务 + workflow marker）
5. 容器化交付证据核查

## 2. 制品身份核验（artifact_identity_verified）

从基线下载上游 release_candidate（gzip 压缩包），实测 SHA-256 = 1935264545bb8c26aed55cb59a31e79b9fda245a1849d1b13a671482aeabc2c3，与基线声明一致；字节大小 7779。

解包后与当前分支源码重新构建的 `dist/` 逐字节比对（`diff -r` 无差异）：

| 文件 | 上游 release_candidate SHA-256 | 当前构建 SHA-256 | 结果 |
| --- | --- | --- | --- |
| index.html | e635c118676891028b090529322fe1fb4bc1dc165bc325ab958560ab0821a6d1 | e635c118676891028b090529322fe1fb4bc1dc165bc325ab958560ab0821a6d1 | 一致 |
| assets/index-Cg3f5aJK.js | 62759c269ed0eacb2aaa9401392421a0bf164624d008fa1b44a19eeccb775ad9 | 62759c269ed0eacb2aaa9401392421a0bf164624d008fa1b44a19eeccb775ad9 | 一致 |
| index.html workflow-marker | f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b | f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b | 一致 |

结论：release_candidate 可由当前工作分支源码确定性复现，制品身份核验通过。

## 3. 测试套件执行结果（test_suite_passed）

命令：`npm run test`（vitest run）

```
 RUN  v2.1.9 /workspace

 ✓ tests/engine.test.ts (16 tests) 15ms

 Test Files  1 passed (1)
      Tests  16 passed (16)
   Duration  407ms
```

覆盖点：初始状态、状态机迁移（ready→playing）、边界截断（上/左）、ready 态输入屏蔽、射击/击杀得分、胜负判定等对局引擎核心逻辑。16 例全部通过，0 失败。

## 4. 静态检查与构建

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| Lint | `npm run lint`（eslint .） | 通过，退出码 0，无告警 |
| Typecheck | `npm run typecheck`（tsc --noEmit） | 通过，退出码 0 |
| Build | `npm run build`（tsc -b && vite build） | 通过，退出码 0，产物 dist/ 生成成功 |

构建产物：
- dist/index.html 2.33 kB（gzip 1.14 kB），SHA-256 e635c118676891028b090529322fe1fb4bc1dc165bc325ab958560ab0821a6d1
- dist/assets/index-Cg3f5aJK.js 4.63 kB（gzip 2.08 kB），SHA-256 62759c269ed0eacb2aaa9401392421a0bf164624d008fa1b44a19eeccb775ad9

## 5. 容器化交付证据

开发阶段已产出容器化配置：
- Dockerfile 仓库路径：`/workspace/Dockerfile`（多阶段：node:20-alpine 构建 → nginx:1.27-alpine 运行，EXPOSE 8080，内置 HEALTHCHECK 探测 /healthz）
- 编排文件仓库路径：`/workspace/docker-compose.yml`（服务 tank-web，映射 8080:8080，healthcheck 调 /healthz）
- Nginx 配置仓库路径：`/workspace/nginx.conf`（监听 8080，/healthz 返回 200 "ok"）

容器化豁免声明：交付物为纯静态 SPA（Vite 构建产物 dist/，静态文件即可服务），按容器化约束豁免条款 (2)「纯静态资源或无需常驻运行时」豁免。豁免理由显式记录于本报告与部署记录。

环境限制补充：本执行环境未安装 Docker 守护进程（`docker` 命令不存在），无法实际执行 `docker build` 与容器运行。容器镜像可构建性依据为：Dockerfile 采用官方镜像 + `npm ci` 标准流程，构建步骤与已验证通过的本机构建（tsc -b && vite build）一致；容器运行态以 nginx 托管同一份 dist 产物，与本地预览服务托管内容一致。容器化实测验证留待具备 Docker 的部署阶段补全。

## 6. 运行态 HTTP 探测

启动预览服务（`npm run preview`，vite preview --host 0.0.0.0 --port 4173），托管经构建的 dist/ 产物：

| 探测项 | 命令 | 结果 |
| --- | --- | --- |
| 根路径状态码 | `curl -o /dev/null -w "%{http_code}" http://localhost:4173/` | 200 |
| workflow marker | `curl -s http://localhost:4173/` 抓取 meta | 命中 f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b |
| JS 资源状态码 | `curl -o /dev/null -w "%{http_code}" .../assets/index-Cg3f5aJK.js` | 200 |

## 7. 结论

- artifact_identity_verified：通过（release_candidate 实测 SHA-256 与基线一致，且可由当前分支源码确定性复现）
- test_suite_passed：通过（16/16 单测 + lint + typecheck + build 全绿）
- 未发现缺陷，本阶段无需修改代码；沿用上游 release_candidate（SHA-256 19352645...，commit 4977ac6），与远程 HEAD 一致。
- 遗留风险：Docker 守护进程缺失，容器化实测未在本环境执行；交付物为纯静态资源，按豁免条款 (2) 豁免。
