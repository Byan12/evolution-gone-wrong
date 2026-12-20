# 失控的进化 · V0.5

[本地生产预览](http://127.0.0.1:4191/) · [实机音画与版本对照](http://127.0.0.1:4190/focus.html) · [封测报告](V05_PROGRESS.md)

Node 24、pnpm 11。运行 pnpm install --frozen-lockfile 和 pnpm dev。修改代码后运行 node build.js dev。生产预览运行 pnpm run build 和 pnpm preview，或用下载包里的 dist 直接运行 node serve.js prod。pnpm test 运行规则测试。联机脚本会使用真实 iuiu 游客和临时房间。

方向键、WASD 或触屏摇杆移动，空格冲刺，Q 爆发，Tab 协作信号。点击卡片，使用推荐安装或点击合法挂点。拖动预览可以改位置，R 或旋转按钮调整朝向。开发版 F2 提供测试工具。[线上试玩](https://11i.xyz/byan12/evolution-gone-wrong-2hme) · iuiu 项目 proj_a0f2c43bcdfb0b02，托管版本 v2。语音和聊天关闭，CLI 全量校验会在语音步骤收到 403。已单独验证云存档和沙箱好友推送。外部分发未绑定渠道。

<details><summary>旧版本文档</summary>

# 失控的进化 · CHAOS TOGETHER V0.3

请从 [V0.3 试玩、构建与联机测试报告](V03_PROGRESS.md) 开始。运行 pnpm install --frozen-lockfile 和 pnpm dev 后打开 [游戏](http://127.0.0.1:4190/) 或 [验收画廊](http://127.0.0.1:4190/chaos.html)。

<details><summary>V0.2 历史记录</summary>

# 失控的进化 · Evolution Gone Wrong V0.2
UNSTABLE GENOME · 不稳定基因。沿用原项目 proj_2241aa48146e8455，仅本机测试。V0.1 还原标签 baseline-v01，基线记录在 qa/baseline。iuiu.manifest.json 继续保留平台原有发布配置。本轮没有发布。

## 启动
Node 24、pnpm 11，执行 pnpm install --frozen-lockfile 后 pnpm dev，访问 http://127.0.0.1:4190/ 。开发画廊 http://127.0.0.1:4190/gallery.html 提供截图、清单与测试表。修改代码后运行 node build.js dev 刷新。生产预览 pnpm run build 后 pnpm preview，访问 http://127.0.0.1:4191/ 。附带 dist 的压缩包可直接 node serve.js prod。

## 操作
WASD、方向键或左侧拖动游动，Space 冲刺，Q 超频，Esc 设置。三选一后移动到薄荷色核心挂点或紫色器官挂点，R 或滚轮旋转，确认安装。直接确认会用推荐位置。选同种器官可点强化并选定具体节点，八类器官升满后可再选分支。每局三次刷新、两次普通基因排除。5、10、15、20 级完成普通安装后额外抽畸变，每次可在后续选择页面免费重构一个节点及其后代。第 360 秒开始原初生命战。图鉴存于浏览器，结算可查看细节和导出 PNG。
单人 F2 开实验室。每项预设会重置当前构筑。JSON 导入仅恢复永久身体结构，不回放对局。开发版禁用排行榜，生产版不含实验室。联机为房主模拟，14 秒个人选择倒计时，世界继续运行。可在另一独立浏览器会话打开邀请链接，回环链接仅同机可用。

## 代码与验证
Canvas 2D、Web Audio、esbuild。genes.js 管理节点、变异、三选一和世界姿态。combat.js 处理推进、攻击、投射物和子代。world.js 以 60 Hz 更新 AI、海域和事件。paint.js 与 scene.js 绘制。editor.js、main.js、ui.js 管理交互，online.js 负责房间和成绩。
pnpm test 执行核心和新增断言。node qa/sim.js 与 node qa/balance.js 分别执行整局和固定配方短测。预览启动后，node qa/v02.cjs 检查安装、图鉴、组合与分阶段 Boss，node qa/showcase.cjs 检查 24 器官、事件与结构文件，node qa/touch.cjs 验证触屏，node qa/end.cjs 快进验证胜负，node qa/load.cjs 执行压力采样。qa/tree.cjs 与 qa/multi.cjs 会通过 SDK 建立临时双人房间。node qa/gallery.js 根据 qa/balance.txt、qa/pressure.txt 及 shots 内容生成画廊。详见 V02_PROGRESS.md。

</details>

</details>
