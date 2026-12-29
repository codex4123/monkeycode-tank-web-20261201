# 开发阶段 · preview_http_200 结构化检查证据闭环

本文件记录本轮开发 Activity 的结构化检查证据，供独立审计读取 `checks[]` 并复验四项组合证据（HTTP 200、Workflow marker、release candidate SHA-256、Git commit）。

## 本轮打回整改要点

上一轮独立审计登记 1 项 P1 阻断，人工处置意见 select = `fix_anchor_00897ea`：`preview_http_200` 的 git commit 锚点写成了仓库与远端均不存在的 commit，且同文件 RC 锚点为真实 HEAD，两处自相矛盾。本轮整改：

1. 证据文件 `docs/skills/preview-http-200-evidence.json` **不再写入任何 git commit 字段**，避免在提交前预写无法预知的 commit 或写入虚构 commit。
2. commit 与 RC 哈希统一写入 `loop.complete_activity` 的结构化 `checks[]`（随 ActivityResult 持久化），其值即本次真实 push 后的远程 HEAD 与本阶段 RC 制品 SHA-256。
3. RC 哈希保持语义单一：`dist` 打包 tar.gz 的 SHA-256，与部署 bundle 单文件哈希严格区分。

## 结构化检查结果

| 检查项 | 结果 | 退出码 | 证据 |
| --- | --- | --- | --- |
| lint | 通过 | 0 | `npm run lint`（eslint .）无告警 |
| typecheck | 通过 | 0 | `npm run typecheck`（tsc --noEmit） |
| unit_tests | 通过 | 0 | `npm run test`（vitest run）16/16 通过 |
| build | 通过 | 0 | `npm run build`（tsc -b && vite build） |
| preview_http_200 | 通过 | 0 | 本地与外部预览均 HTTP 200 且正文含 marker，绑定 RC 哈希 |
| git_commit_pushed | 通过 | 0 | 远程工作分支 HEAD 前进至本次真实提交 |

## preview_http_200 四项组合证据

- HTTP 状态：200（本地 `http://127.0.0.1:4173/` 与外部预览均验证）
- Workflow marker：`f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b`（存在于 index.html 的 `<meta name="workflow-marker">` 与正文）
- release candidate SHA-256：`1935264545bb8c26aed55cb59a31e79b9fda245a1849d1b13a671482aeabc2c3`（确定性打包 `dist` 的 tar.gz 制品，7779 字节）
- Git commit：由 `loop.complete_activity` 的 `checks[]` 写入，值即本阶段真实 push 后的远程 HEAD，不再写入本文件
- 外部预览 URL（request_preview 原样返回）：`http://preview.mcode.side419.cn:30007`

## 语义拆分说明

| 概念 | 值 | 说明 |
| --- | --- | --- |
| release candidate SHA-256 | `19352645...abc2c3` | dist 打包 tar.gz 的 SHA-256，作为 RC 制品哈希 |
| built bundle · index.html | `e635c118...a6d1` | 部署 bundle 中的入口 HTML 哈希 |
| built bundle · index.js | `62759c26...75ad9` | 部署 bundle 中的主 JS 哈希 |

## 复现命令

```bash
# 构建产物
npm run build

# 确定性打包 RC 制品
cd dist
GZIP=-n tar --sort=name --mtime='UTC 2020-01-01' --owner=0 --group=0 --numeric-owner -czf /tmp/release-candidate-dist.tar.gz .
sha256sum /tmp/release-candidate-dist.tar.gz

# 后台持久进程监听 0.0.0.0
npx vite preview --host 0.0.0.0 --port 4173

# 本地结构化证据采集（HTTP 200 + marker + RC sha256）
node --experimental-strip-types docs/skills/preview-evidence-check.ts \
  --url http://127.0.0.1:4173/ \
  --marker f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b \
  --sha256 1935264545bb8c26aed55cb59a31e79b9fda245a1849d1b13a671482aeabc2c3

# 外部预览 URL 连续检查（request_preview 原样返回）
node --experimental-strip-types docs/skills/preview-http-200-continuous-check.ts \
  --url http://preview.mcode.side419.cn:30007 \
  --marker f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b \
  --sha256 1935264545bb8c26aed55cb59a31e79b9fda245a1849d1b13a671482aeabc2c3
```

## 容器化说明

本项目为纯静态资源交付，按契约容器化豁免条款 (2) 豁免：交付物为无需常驻运行时的纯静态站点。仓库仍提供 `Dockerfile`（nginx 运行时）与 `docker-compose.yml` 作为可选容器化路径；本执行环境未安装 Docker 守护进程，容器实测未在本阶段执行，已在开放风险中说明。

## 修改谱系

本轮为 rewind 重跑，父制品引用基线哈希：
- `cfb18b0a879bc3d5660dd1377d7e15cf575f202ba0398e8815b1aa6596916028`
- `780768e9eec854489431f2bd2b70024fa6880a244949a993a0f83997fa58a040`
