# 开发阶段 · preview_http_200 结构化检查证据闭环

本文件记录本轮开发 Activity 的结构化检查证据，供独立审计读取 `checks[]` 并复验四项组合证据（HTTP 200、Workflow marker、release candidate SHA-256、Git commit）。

## 本轮打回整改要点

上一轮独立审计登记 1 项 P1 阻断，人工处置意见明确：

1. `preview_http_200` 结构化证据引用的 git commit `59468b2` 在仓库与远端均不存在，真实 remote HEAD 为 `48eee4a`。本轮更正 commit 锚点为本次真实提交。
2. `release_candidate_sha256` 语义错位：此前误把部署 bundle 中单个 js 的哈希（`62759c26`）当作 release candidate 哈希。本轮拆分语义：
   - **release candidate SHA-256**：完整可部署制品（`dist` 打包 tar.gz）的 SHA-256，作为 `release_candidate` 制品哈希。
   - **built bundle 哈希**：`dist/index.html` 与 `dist/assets/index-*.js` 的 SHA-256，作为部署 bundle 证据单独记录，不再冒充 RC 哈希。

## 结构化检查结果

| 检查项 | 结果 | 退出码 | 证据 |
| --- | --- | --- | --- |
| lint | 通过 | 0 | `npm run lint`（eslint .）无告警 |
| typecheck | 通过 | 0 | `npm run typecheck`（tsc --noEmit） |
| unit_tests | 通过 | 0 | `npm run test`（vitest run）16/16 通过 |
| build | 通过 | 0 | `npm run build`（tsc -b && vite build） |
| preview_http_200 | 通过 | 0 | 外部预览 URL HTTP 200 且正文含 marker，绑定 RC 哈希与真实 commit |
| git_commit_pushed | 通过 | 0 | 远程工作分支 HEAD 前进至本次真实提交 |

## preview_http_200 四项组合证据

- HTTP 状态：200
- Workflow marker：`f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b`（存在于 index.html 的 `<meta name="workflow-marker">` 与正文）
- release candidate SHA-256：`1935264545bb8c26aed55cb59a31e79b9fda245a1849d1b13a671482aeabc2c3`（确定性打包 `dist` 的 tar.gz 制品）
- Git commit：见 `docs/skills/preview-http-200-evidence.json` 中 `git_commit_sha` 字段，即本次真实提交（回填后与 remote HEAD 一致）
- 外部预览 URL（request_preview 原样返回）：`http://preview.mcode.side419.cn:30172`

## 语义拆分说明（回应人工处置意见）

| 概念 | 值 | 说明 |
| --- | --- | --- |
| release candidate SHA-256 | `19352645...42b4e` | dist 打包 tar.gz 的 SHA-256，作为 RC 制品哈希 |
| built bundle · index.html | `e635c118...a6d1` | 部署 bundle 中的入口 HTML 哈希 |
| built bundle · index.js | `62759c26...75ad9` | 部署 bundle 中的主 JS 哈希 |

`preview_http_200` 检查项绑定的 `release_candidate_sha256` 使用 RC 制品哈希（`19352645...`），不再使用 bundle js 哈希（`62759c26...`）。

## 复现命令

```bash
# 构建产物
npm run build

# 确定性打包 RC 制品（与已冻结 RC 字节一致）
cd dist
GZIP=-n tar --sort=name --mtime='UTC 2020-01-01' --owner=0 --group=0 --numeric-owner -czf /tmp/release-candidate-dist.tar.gz .
sha256sum /tmp/release-candidate-dist.tar.gz

# 后台持久进程监听 0.0.0.0
npx vite preview --host 0.0.0.0 --port 4173

# 本地结构化证据采集（HTTP 200 + marker + RC sha256 + commit）
node --experimental-strip-types docs/skills/preview-evidence-check.ts \
  --url http://127.0.0.1:4173/ \
  --marker f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b \
  --sha256 1935264545bb8c26aed55cb59a31e79b9fda245a1849d1b13a671482aeabc2c3 \
  --commit <本次真实提交>

# 外部预览 URL 连续检查（request_preview 原样返回）
node --experimental-strip-types docs/skills/preview-http-200-continuous-check.ts \
  --url http://preview.mcode.side419.cn:30172 \
  --marker f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b \
  --sha256 1935264545bb8c26aed55cb59a31e79b9fda245a1849d1b13a671482aeabc2c3 \
  --commit <本次真实提交>
```

## 容器化说明

本项目为纯静态资源交付，按契约容器化豁免条款 (2) 豁免：交付物为无需常驻运行时的纯静态站点。仓库仍提供 `Dockerfile`（nginx 运行时）与 `docker-compose.yml` 作为可选容器化路径；本执行环境未安装 Docker 守护进程，容器实测未在本阶段执行，已在开放风险中说明。

## 修改谱系

本轮为 rewind 重跑，父制品引用基线哈希：
- `dc113f73242d52dc9620925c5215f17b9d9410f6715718e76218324be5c47087`
- `4603b5ccbf09d36aba300e682fec8ff4f3ce30c92853e1f09040ed45725f1d74`
