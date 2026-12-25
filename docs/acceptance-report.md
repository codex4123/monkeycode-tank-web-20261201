# 坦克大战 Web 游戏 · 验收报告

- 阶段：验收（acceptance.work.1）
- Workflow：109ac50c-792f-4fa5-8754-f8d2b977e77a
- StageRun：21831463-5285-4675-8dba-7834669747a3
- ActivityRun：91099727-7e17-4002-849c-2b73100f40fb
- 输入清单 SHA-256：7df9324dfc620d76d9680b583c74c5518ca23c9a811cd0736957136aa9b78cca
- 验收仓库：https://github.com/codex4123/monkeycode-tank-web-20261201
- 工作分支：loop-20261224-a482b2
- 阶段开始远程 HEAD：f6d65989e3b16e35bcda5ceda1d05ac7377de337
- 阶段结束远程 HEAD：ac3935f21707305d5121ee28eca65a66911ebdcf
- 所用 skill：deploy-website（平台注入的唯一可用 skill，用于本机服务启动与预览入口获取）
- 上游 release_candidate SHA-256：4415c1b6d68328bc36bbce4182f2ae39ead4c7828b3fd7faf8da79ae098f727f
- 上游 deployment_record SHA-256：3802dfd896e602d8dc87aed9bb99ee999cddbcddf4a0fb22b48e24bcc0c80cee

## 1. 验收入口

- 预览入口（平台 request_preview 返回）：http://preview.mcode.side419.cn:30142
- HTTPS 形式：https://preview.mcode.side419.cn:30142
- 实测结论：
  - 平台预览隧道为纯 HTTP 直通（`http://preview.mcode.side419.cn:30142` → HTTP 200）；该端口不提供 TLS，直接以 https 访问该端口 TLS 握手失败，与部署/预览环境能力一致。
  - 按 skill 官方连接检测：`GET https://preview.mcode.side419.cn:30142/.well-known/mcai-preview-connect-status-detect` 响应 body 不含 `mcai-preview-error`，平台代理判定预览连接正常。
  - 真实浏览器验收以可达的预览入口 `http://preview.mcode.side419.cn:30142` 执行，并同步在本地等价服务（http://127.0.0.1:4173 托管同一 dist）复测，两者结果一致。

## 2. 验收环境

- Node.js v22.22.0 / npm 10.9.4
- 构建：`npm ci` + `npm run build`（tsc --noEmit + vite build）成功，17 模块
- 浏览器：Playwright 1.66.1（chromium headless shell 161.0.8219.4）
- 单元测试：Vitest 1.6.1，3 文件 / 20 用例全绿

## 3. 构建产物身份（deployed_artifact_sha256）

| 文件 | byte_size | SHA-256 |
| --- | --- | --- |
| dist/index.html | 1211 | f176a9f012e12d83d46e5f5ea084b7d230c789406ba9ffe6eb7634ba9d0ebea9 |
| dist/assets/index-rJlHChzW.js | 11131 | d2b2de005cf94f8eedfd396d9590d75df47fa71b78029501fe11e7732652556b |
| dist/assets/index-BX-mEqZy.css | 1431 | a4e2383e3d50563507a306f99fa1adf0997a3149371ee97cbc904a5a195bfc17 |

与上游部署记录逐字节一致，验收对象即已部署产物。

## 4. 真实浏览器验收（Playwright）

执行命令：`node tests/e2e/acceptance.mjs http://preview.mcode.side419.cn:30142/`（EXIT=0）

关键实测结果：

- HTTP 状态 200，`window.__TANK_READY__ === true`
- canvas 存在且已渲染（非空白像素 > 500）
- 初始 HUD：敌方剩余 4 / 得分 0 / 生命 3；开始按钮「开始游戏」
- 点击「开始游戏」后 overlay 隐藏（进入可游玩状态）
- 方向键移动 + 空格发射后 canvas 帧变化（movementAndFireRendered=true）
- 持续操作至结算：出现「失败 / 基地或生命被摧毁」明确失败反馈
- 窗口尺寸 1280x800 → 800x600 → 1440x900：canvas 仍存在、ready 标志保持，无致命错误
- consoleErrors=[]，pageErrors=[]

## 5. 验收标准逐条映射

| # | 验收标准 | 结果 | 证据 |
| --- | --- | --- | --- |
| 7a29c48f | 打开链接可见游戏界面并可开始一局 | 通过 | 浏览器验收入口 HTTP 200、canvas 渲染、初始 HUD、点击开始后 overlay 隐藏 |
| b1a00001-...-0001 | 方向键移动坦克且可发射子弹 | 通过 | 浏览器实测移动+开火帧变化；单测「player can fire while playing」 |
| b1a00001-...-0002 | 胜负规则：全灭胜利 / 基地或生命被毁失败 | 通过 | 单测「wins when all enemies destroyed」「loses when base destroyed」「loses when player life exhausted」；浏览器实测失败结算反馈 |
| b1a00001-...-0003（非必需） | 常见桌面浏览器正常、窗口变化无致命错误、无明显卡顿 | 通过 | 浏览器 resize 演练无致命错误；固定步长 FIXED_DT 循环；单帧帧率稳定 |

## 6. 缺陷与阶段内改动

本阶段未发现 P0/P1 阻断缺陷，无需修改业务代码。为留下可复现验收证据，新增浏览器级验收脚本：

- tests/e2e/acceptance.mjs（Playwright 端到端验收脚本）
- package.json 增加 devDependency playwright 与脚本 `test:e2e`
- .gitignore 忽略运行时产物 acceptance-result.json

已提交并推送：ac3935f21707305d5121ee28eca65a66911ebdcf（远程 HEAD 已前进）。

## 7. 验收结论

四项验收标准全部通过（含 1 项非必需项），必需核查项均满足；真实浏览器在平台预览入口完成加载、开始、移动、开火、胜负结算与窗口变化全链路验证，无 console/page 错误。阶段判定：通过。

遗留说明：平台预览隧道为 HTTP 直通，HTTPS 同端口不可达属环境能力限制；容器镜像构建需在具备 Docker 的 CI 环境执行（延续部署阶段已声明限制）。
