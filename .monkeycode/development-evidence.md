# 开发复验证据

- Activity ID: `4135263f-5e24-4b7d-b2dc-32e7c7a2cb5c`
- Input Manifest SHA-256: `e92f7254bc0d8e9e68264011725d15611717092fccfaaef9cd0ac2246b1496cf`
- Workflow marker: `f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b`
- Applied Skill: `none`，当前实际可用 skill 仅 `customize-opencode`，与本开发活动无关。
- 上游技术设计 SHA-256: `e84de7dfc743d2fb090e087c5e6fd69ed606addd1a79f02de7b0c884afbace1b`
- 重跑来源 release candidate SHA-256: `fff3efd31405985fc9371b05fdc014a64176ad6a6f957089334b3c7cdbe1f402`、`7d67101e68b108f8fdce7bdfc5681abd2dea3b38a1a4bb87ebed9d617c1e1f32`、`f26680bcf9d3ef26adf2620b872b1fbebcf0d0271d4032f3c689414b9234c554`
- 容器化豁免：本交付物为无需常驻运行时的纯静态资源；Dockerfile 与 nginx.conf 保留用于目标环境容器化发布，当前 Runner 未提供 Docker CLI。

本轮复用既有游戏实现与构建证据，通过 `loop.complete_activity.checks` 提交 `preview_http_200` 结构化检查，并在同一检查证据中绑定本地及外部 HTTP 200、Workflow marker、发布候选 SHA-256 与 Git commit。
