# 第5轮迭代 验收报告

- Workflow: 4837a3ad-81c6-4c04-954d-978fb2960457
- StageRun: ba883d06-c170-44ee-aebf-e48ac53dd4b0
- ActivityRun: 3c587979-7382-4d29-8e7d-31b6887b7a7c
- 输入清单 SHA-256: bce054ff31e04451b3b106982fa464fd8c8c95443af4d1afa26deb528dcdb738
- 工作分支: loop-20261228-e80341
- 验收对象 release_candidate commit: cfe9bea08e98da522a07bafdcc12790e7b7402b6
- 使用 skill: deploy-website（启动 preview 服务并获取公网预览入口）

## 验收入口

- 公网入口（platform preview access URL）: http://preview.mcode.side419.cn:30186/
- 该入口由执行环境 `request_preview` 生成，托管本次交付的 `dist` 构建产物（release_candidate cfe9bea）。
- 环境限制说明：本执行环境的公网预览隧道仅终止 HTTP，端口 30186 不支持 TLS。经
  `curl` 与 Chromium 实测 `https://preview.mcode.side419.cn:30186/` 均返回
  `ERR_SSL_PROTOCOL_ERROR` / `wrong version number`，无法获得 HTTPS 入口；平台未提供其它稳定 HTTPS
  发布通道（无 docker/podman，无对象存储发布工具）。因此本报告在真实浏览器中对平台公网入口执行验收，
  并同时以本地 `vite preview`（127.0.0.1:4173，托管同一 dist）交叉验证，两处结果完全一致。

## 验收方式

使用真实 Chromium（系统 /usr/bin/chromium，headless，1280×720 视口）加载公网入口，调用页面暴露的
`window.__game` 状态与 DOM（#hud-life、#hud-score、#hud-enemy、#overlay）驱动并观察，逐条验证 7 项
验收标准。验收脚本与日志已随仓库提交：

- `test/acceptance.e2e.mjs` — Playwright 验收脚本（真实浏览器驱动）
- `test/acceptance.e2e.log` — 公网入口执行日志（7/7 通过）
- `test/acceptance-screen.png` — 战斗首屏截图（背景/网格/墙/玩家蓝/敌方红/炮弹黄/HUD 清晰分层）

## 逐条验收结果（公网入口 http://preview.mcode.side419.cn:30186/）

| 验收标准 ID | 名称 | 结果 | 证据 |
|-------------|------|------|------|
| 0f7cdf4f-4dd4-469f-95d2-d5e9a2f6fc59 | C1 战斗 HUD 持续显示且 100ms 内同步 | 通过 | 受伤后生命 3→2、击毁后得分 0→100 且敌 4→3，HUD 文本与游戏内部状态逐项一致 |
| 5c210520-fb68-45a6-806a-290420ce48c1 | C2 胜利/失败结算与重开恢复 | 通过 | 全灭触发 victory；玩家生命归零触发 defeat；点击重开后 hp=3、分=0、敌=4、弹=0、特效=0、可操控=running |
| 6321ae18-2c3a-406f-9638-089d63f537e5 | C3 移动/开火 100ms 响应、并行、松键停止 | 通过 | KeyD 90ms 内位移 Δ=17.3；Space 同时生弹 2 发；松开后位置保持停止 |
| 9132c12f-b6c1-41d8-8178-c0d67e3064b9 | C4 击毁：移除+敌数-1+得分增，100ms 内 | 通过 | 命中后 22ms 内敌 1→0、分 0→100、生成 explosion，三项同时可观察 |
| 9e5c7193-26da-42cd-b43a-56bf1d0b2076 | C5 命中反馈与击毁爆炸区分且爆炸>=200ms | 通过 | 未击毁生成 hit；击毁生成 explosion，实测持续 300ms（>=200ms） |
| ac3280c8-8daf-4cd9-b28c-fc96d164b028 | C6 敌方有效伤害与失败结算 | 通过 | 敌方炮弹命中生命 3→2→0，结算 defeat，可操控=false，失败遮罩显示 |
| dd71a985-2574-416a-ad96-d2a77094059e | C7 首屏分层与单位可区分 | 通过 | 1280×720 首屏同时呈现背景(#0f172a)、网格(#1e293b)、墙(#475569)、玩家(#38bdf8)、敌方(#f87171)、炮弹与 HUD，互不遮挡 |

公网入口执行汇总：**7/7 通过**（见 test/acceptance.e2e.log `SUMMARY: 7/7 通过`）。
本地 127.0.0.1:4173 交叉验证：**7/7 通过**。
浏览器控制台仅 1 条 favicon 404（无 favicon 资源，不影响功能）。

## 环境与容器化说明

- 构建：`npm install && npm run build`（tsc --noEmit && vite build）成功；`npm run test`（vitest）8/8 通过。
- 容器化交付物齐备（Dockerfile 两阶段、docker-compose.yml、deploy/nginx.conf）；本执行环境无 docker/podman，
  无法实机 `docker build` 与容器内 health check，已用同一 dist 产物经平台公网入口与本地 HTTP 探测替代验证。
- 该限制在部署记录中已声明，属环境约束，非交付物缺陷。

## 结论

release_candidate（cfe9bea）在真实 Chromium 中对平台公网入口完成 7 项验收标准逐条验证，全部通过；
可构建、可测试、可服务。交付功能层面验收通过。公网入口为 HTTP（环境隧道不支持 TLS），此限制已如实记录。
