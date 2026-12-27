# 开发阶段 · preview_http_200 结构化检查证据闭环

本文件记录本轮开发 Activity 的结构化检查证据，供独立审计读取 `checks[]` 并复验四项组合证据（HTTP 200、Workflow marker、release candidate SHA-256、Git commit）。

## 背景

上一阶段三元迭代因验收阶段 P1 阻断被 rewind 回开发阶段：AC 要求开发阶段工作 Activity 的冻结 StageResult 中存在名为 `preview_http_200` 的结构化 `checks` 数组，且四项组合证据写入该结构化检查项内，而非仅存在于散文或 Markdown 制品中。本轮据此补齐结构化检查聚合链路。

## 结构化检查结果

| 检查项 | 结果 | 退出码 | 证据 |
| --- | --- | --- | --- |
| lint | 通过 | 0 | `npm run lint`（eslint .）无告警 |
| typecheck | 通过 | 0 | `npm run typecheck`（tsc --noEmit） |
| unit_tests | 通过 | 0 | `npm run test`（vitest run）16/16 通过 |
| build | 通过 | 0 | `npm run build`（tsc -b && vite build） |
| preview_http_200 | 通过 | 0 | 外部预览 URL HTTP 200 且正文含 marker |
| git_commit_pushed | 通过 | 0 | 远程工作分支 HEAD 前进 |

## preview_http_200 四项组合证据

- HTTP 状态：200
- Workflow marker：`f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b`（存在于 index.html 的 `<meta name="workflow-marker">` 与正文）
- release candidate SHA-256：`62759c269ed0eacb2aaa9401392421a0bf164624d008fa1b44a19eeccb775ad9`（构建产出的 `dist/assets/index-Cg3f5aJK.js`）
- Git commit：`59468b21c75cea8263cfc5b2af151f6ddeaf6f00`
- 外部预览 URL（request_preview 原样返回）：`http://preview.mcode.side419.cn:30132/`

## 复现命令

```bash
# 构建后预览产物与已冻结 release candidate 字节一致（index.html=e635c118，js=62759c26）
npm run build

# 后台持久进程监听 0.0.0.0
npx vite preview --host 0.0.0.0 --port 4173

# 本地结构化证据采集（HTTP 200 + marker + RC sha256 + commit）
node --experimental-strip-types docs/skills/preview-evidence-check.ts \
  --url http://127.0.0.1:4173/ \
  --marker f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b \
  --sha256 62759c269ed0eacb2aaa9401392421a0bf164624d008fa1b44a19eeccb775ad9 \
  --commit 59468b21c75cea8263cfc5b2af151f6ddeaf6f00

# 外部预览 URL 连续检查（request_preview 原样返回）
node --experimental-strip-types docs/skills/preview-http-200-continuous-check.ts \
  --url http://preview.mcode.side419.cn:30132/ \
  --marker f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b \
  --sha256 62759c269ed0eacb2aaa9401392421a0bf164624d008fa1b44a19eeccb775ad9 \
  --commit 59468b21c75cea8263cfc5b2af151f6ddeaf6f00
```

## 容器化说明

本项目为纯静态资源交付，按契约容器化豁免条款 (2) 豁免：交付物为无需常驻运行时的纯静态站点。仓库仍提供 `Dockerfile`（nginx 运行时）与 `docker-compose.yml` 作为可选容器化路径；本执行环境未安装 Docker 守护进程，容器实测未在本阶段执行，已在开放风险中说明。

## 修改谱系

本轮为 rewind 重跑，父制品引用基线哈希：
- `0f0a20199098ac375f98bc1ebbfbe31c1ab8f2c0114bc730cd8bacdc66c06a5e`
- `e75b621df43f743adb52cf27c208cbe3e8e314d6c9888942d8f52e6151885982`
