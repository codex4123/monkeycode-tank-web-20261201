# 开发复验证据

- Activity ID: `114397c0-ff64-4a1c-9ca1-57641620b00b`
- Input Manifest SHA-256: `61735bff4fdaf9eb0e6a9ae26aba2daf0ba9c41b2631d7c6f1452b99d025a8b6`
- Workflow marker: `f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b`
- Applied Skill: `none`，当前实际可用 skill 仅 `customize-opencode`，与本开发活动无关。
- 上游技术设计 SHA-256: `e84de7dfc743d2fb090e087c5e6fd69ed606addd1a79f02de7b0c884afbace1b`
- 重跑来源 release candidate SHA-256: `4c2abdfbb7042dea7c2cd2344ee8b6a59a78be473aa9eb6eaf7850489849f8a8`

本轮复用既有游戏实现与构建证据，通过 `loop.complete_activity.checks` 提交 `preview_http_200` 结构化检查，并在同一检查证据中绑定本地及外部 HTTP 200、Workflow marker、发布候选 SHA-256 与 Git commit。
