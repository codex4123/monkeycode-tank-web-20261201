# 坦克大战 Web 游戏 · 验收报告（第 2 轮迭代）

- 阶段：验收（acceptance.work.1）
- Workflow：8773888d-e794-402b-ada2-98d253698cf7
- StageRun：e55c1685-bf8f-4def-9851-b2c63b7b9c87
- ActivityRun：1baccfbb-5f1e-4e83-99d1-19521024ebeb
- 输入清单 SHA-256：9b1ce58465cac4426f29e321252b48364f9b78eb7022b4f3c8744011b9fd4223
- 验收仓库：https://github.com/codex4123/monkeycode-tank-web-20261201
- 工作分支：loop-20261225-81431e
- 阶段开始远程 HEAD：0d385181c28dfb17e8c177036adcf5dceb8befdc
- 所用 skill：本执行环境未注入与验收职责对应的 skill（仅 customize-opencode 面向 opencode 自身配置），本阶段按活动契约直接执行
- 上游 release_candidate SHA-256：b5d04e1e4cf401fa61ddfc4b7c2a073ee5727650f478aa0151b6815f9155bb8c（远程 HEAD 0d38518）
- 上游 deployment_record SHA-256：28fe33000818e360101555ee8c086d06d2e00202e56b87c9e83003587a406aed

## 1. 验收发布入口（publication_entry_uri）

- 发布入口（平台 request_preview 返回）：http://preview.mcode.side419.cn:30011
- 入口可达性：`GET http://preview.mcode.side419.cn:30011/` → HTTP 200，正文含 workflow marker `8773888d-e794-402b-ada2-98d253698cf7`。
- 环境能力说明：该预览端口为纯 HTTP 直通隧道，不提供 TLS（`https://preview.mcode.side419.cn:30011/` TLS 握手失败，返回 000），与部署/预览环境能力一致；真实浏览器验收在该发布入口上执行。
- 验收服务实体：本次以 `npx vite preview --host 0.0.0.0 --port 4173` 托管 dist 产物，经平台预览隧道发布为上述入口。

## 2. 验收环境

- Node.js v22.22.0 / npm 10.9.4
- 构建：`npm ci` + `npm run build`（tsc --noEmit + vite build）成功，18 模块
- 浏览器：Playwright 1.66.1（chromium headless shell 161.0.8219.4），真实浏览器
- 单元测试：Vitest 1.6.1，4 文件 / 34 用例全绿

## 3. 构建产物身份（deployed_artifact_sha256）

| 文件 | byte_size | SHA-256 |
| --- | --- | --- |
| dist/index.html | 1395 | a98f1d78f4cfcf540bce9fac8f2dd74336ad46fc6d1109595247c4997fa73af7 |
| dist/assets/index-C7mz1vg1.js | 13699 | a8c18f375d26dbb6815d80af2d420a17dab7791a8aa27a85ffd63e8e91f2262b |
| dist/assets/index-BX-mEqZy.css | 1431 | a4e2383e3d50563507a306f99fa1adf0997a3149371ee97cbc904a5a195bfc17 |

与上游部署记录逐字节一致，验收对象即已部署产物。

## 4. 结论文档

- 每条 acceptance_evidence.evidence 均含本验收报告 SHA-256，逐条映射验收标准（详见 complete_activity acceptance_evidence）。
- 容器化：Dockerfile + docker-compose.yml + nginx.conf 齐备（见部署记录）；本阶段验收对象为已构建 dist 产物经静态托管发布。

## 5. 逐条验收标准结论

| 标准 | 结果 | 证据 |
| --- | --- | --- |
| 1c2d3e4f 方向键移动、空格/J 发射、击毁敌方、得分实时更新 | 通过 | movementAndFireRendered=true；endHud.enemies=「敌方剩余: 0」、score=500 |
| 2d3e4f5a 敌方全灭判胜利、基地/生命被毁判失败、结果后可重开 | 通过 | gameEnded=true，endHud.title=「胜利！」；restartOk=true（重开后 overlayHidden 且得分归零） |
| 3e4f5a6b 平台构建成功、上线运行、打开在线链接可进游戏界面 | 通过 | build 成功（18 模块）；发布入口 HTTP 200；canvasRendered=true，进入游戏界面 |
| 5b6d7e8f 前 15 秒基地与生命不同时被毁、单局持续≥30 秒 | 通过 | fairnessOk=true（bothDeadInWindow=false）；roundDurationMs=61355ms（≥30000） |
| 8a1c2d3e 离线可见坦克大战界面并存在开始一局入口 | 通过 | initialHud.title=「坦克大战」，button=「开始游戏」，overlay 显示开始入口 |

无控制台错误与页面错误（consoleErrors=[]，pageErrors=[]）。
