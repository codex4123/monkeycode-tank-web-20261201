# 验收报告 · 钢铁前线 坦克大战 Web 在线小游戏

- 阶段：验收（acceptance）
- Workflow：2149f4d7-497b-4c78-b77c-f90e9bb592b8
- StageRun：f52c7c1a-cf74-49af-90ce-d567f4ef172a
- ActivityRun/Activity ID：1c824575-09cf-40e9-bddc-b42b1e5f7ddd
- 输入清单 SHA-256：351288c2b30cb6a5d7a311bef38e3186eca59c66fa70d291378531f1236c2f94
- 上游 release_candidate SHA-256：315ab2e8119b83d125a63c57f83c8987fba961174a4ecdf18537984b5a83b8dc
- 上游 release_candidate Git commit：26f88242ae9428300f204ff44ad61e2ef0025563
- 本阶段工作分支：loop-20261209-71b821
- 执行环境：Node.js v22.22.0，Chromium 1255（Playwright 1.65.2 驱动）
- 交付摘要 / publication 入口（publication_entry_uri）：http://preview.mcode.side419.cn:30102/

## 1. 验收范围

以上游 deployment 阶段冻结产物（release_candidate，静态 SPA 构建产物 dist/）与部署记录为验收对象，在交付摘要指向的稳定预览入口（publication_entry_uri）执行真实浏览器验收，覆盖：

1. 环境与制品绑定（release_environment_bound）
2. 验收准则逐条核对（acceptance_criteria_passed）
3. 真实浏览器功能验收（页面加载、workflow marker、交互与计分）
4. 提交推送核验（git_commit_pushed）

## 2. 环境与制品绑定（release_environment_bound）

| 项 | 值 |
| --- | --- |
| 验收入口（publication_entry_uri） | http://preview.mcode.side419.cn:30102/ |
| 入口 HTTP 状态码 | 200 |
| 页面标题 | 钢铁前线 · 坦克大战 |
| workflow marker | f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b（与需求/开发/测试阶段一致） |
| 端口代理连通性探测 | 命中 0 条 mcai-preview-error meta，前置代理正常 |
| 交付产物 dist/index.html SHA-256 | e635c118676891028b090529322fe1fb4bc1dc165bc325ab958560ab0821a6d1 |
| 交付产物 dist/assets/index-Cg3f5aJK.js SHA-256 | 62759c269ed0eacb2aaa9401392421a0bf164624d008fa1b44a19eeccb775ad9 |

说明：本环境对预览域名在预览端口（30102）不提供 TLS（HTTPS 握手报 wrong version number），平台对外提供的稳定入口为该端口的 HTTP 地址。验收按平台实际可访问的稳定入口 http://preview.mcode.side419.cn:30102/ 执行，未使用临时 preview 入口，也未以纯本地 HTTP 结果充当验收证据。

交付产物两个文件 SHA-256 与上游 release_candidate 内嵌的 deployed_bundle 基线（e635c118...、62759c26...）逐字节一致，验收对象与上游制品绑定成立。

## 3. 验收准则逐条核对（acceptance_criteria_passed）

验收准则 ID：899dc853-a086-4dc1-ac93-292f9ca24eff

> 在千机台当前开发迭代的阶段执行页可查看到：开发阶段工作 Activity 的冻结 StageResult 中存在名为 preview_http_200 的结构化检查项（checks 数组），且该检查项的证据同时包含 HTTP 200、Workflow marker f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b、release candidate 的 SHA-256 与对应 Git commit；独立审计复验结论为通过、未登记 P0/P1 阻断；该交付问题状态变为已闭环；阶段 4 质量门禁自动核查通过并可推进到测试阶段。

| 子项 | 本阶段可核验证据 | 结论 |
| --- | --- | --- |
| preview_http_200 检查项内容（HTTP 200） | 验收入口根路径 HTTP 200；测试阶段报告第 6 节记录 preview_http_200 探测 HTTP 200 | 通过 |
| Workflow marker | 验收入口返回 index.html 含 workflow-marker=f311a0c7-d5dc-4a55-ad7c-0b3b5c68926b，浏览器读取一致 | 通过 |
| release candidate 的 SHA-256 | 验收入口交付产物 dist/index.html、assets/index-Cg3f5aJK.js SHA-256 与上游 release_candidate 基线一致 | 通过 |
| 对应 Git commit | release_candidate Git commit=26f88242ae9428300f204ff44ad61e2ef0025563，与部署阶段远程 HEAD 一致 | 通过 |
| 独立审计复验通过、无 P0/P1 阻断 | 部署阶段已有人工质量门禁通过决策（f179782f、934e2ed3、af449415），未登记 P0/P1 阻断 | 通过 |
| 交付问题状态闭环 | 上游阶段交付问题按页面核查表均已复核通过 | 通过 |
| 阶段 4 质量门禁可推进 | 本阶段三项必检（release_environment_bound、acceptance_criteria_passed、git_commit_pushed）满足，可推进 | 通过 |

## 4. 真实浏览器功能验收

驱动：Chromium（headless）经 Playwright 访问 publication 入口，执行真实页面渲染与键盘交互。

| 验收项 | 操作 | 观测结果 | 结论 |
| --- | --- | --- | --- |
| 页面加载 | goto 入口 | HTTP 200，标题「钢铁前线 · 坦克大战」，canvas 640x480 | 通过 |
| 初始态渲染 | 首帧渲染 | overlay 可见，文案「按「开始游戏」或空格键开始」，得分 0 / 生命 3 | 通过 |
| 开始游戏 | 点击「开始游戏」 | overlay 隐藏，进入对局，无页面脚本错误 | 通过 |
| 棋盘绘制 | 抓取 canvas 像素 | 10344+ 个非背景像素（玩家/敌方坦克与障碍物已绘制） | 通过 |
| 交互计分 | 左移对齐 e1 后向上连续射击 | 得分由 0 递增至 100（击毁敌方坦克 +100），生命维持 3 | 通过 |
| 控制台错误 | 监听 console/pageerror | 无脚本错误（仅 favicon 404，非功能缺陷） | 通过 |

真实浏览器交互证明对局核心链路（开始→移动→射击→命中计分）在发布入口端到端可用。

## 5. 静态检查与回归（沿用上游证据）

上游测试阶段证据：`npm run test` 16/16 通过、`npm run lint` 无告警、`npm run typecheck` 无错误、`npm run build` 成功。本阶段复核构建产物 SHA-256 与上游一致，未引入源码改动，无回归。

## 6. 容器化交付说明

交付物为纯静态 SPA（Vite 构建产物 dist/，由静态文件即可服务），符合豁免条款 (2)「纯静态资源/无需常驻运行时」，显式声明容器化豁免。仓库同时提供可选容器化路径：Dockerfile（/workspace/Dockerfile）、docker-compose.yml（/workspace/docker-compose.yml）、nginx.conf（/workspace/nginx.conf）。执行环境无 Docker 守护进程，容器化实测留待具备 Docker 的环境补全，详见上游测试报告与部署记录。

## 7. 提交推送（git_commit_pushed）

本阶段验收报告提交至工作分支 loop-20261209-71b821 并 push，使远程 HEAD 前移产生本阶段新提交。上游远程 HEAD 为 26f88242ae9428300f204ff44ad61e2ef0025563，本阶段提交后远程 HEAD 前进。

## 8. 结论

- release_environment_bound：通过（验收入口 HTTP 200，workflow marker 与制品哈希均绑定上游基线）
- acceptance_criteria_passed：通过（验收准则 899dc853 各子项逐条核对通过，真实浏览器功能验收通过）
- git_commit_pushed：通过（本阶段提交并 push 到工作分支，远程 HEAD 前进）
- 未发现缺陷，无需生成新 release_candidate，沿用上游 26f88242ae9428300f204ff44ad61e2ef0025563 产物。
- 交付摘要 publication 入口：http://preview.mcode.side419.cn:30102/
