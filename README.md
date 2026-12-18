# 失控的进化 · Evolution Gone Wrong 0.1

独立游戏与独立 iuiu 项目 proj_2241aa48146e8455。未正式发布。

## 运行

使用 Node 24、pnpm 11。在本目录执行以下命令。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

浏览器访问 http://127.0.0.1:4190/ ，实测截图位于 http://127.0.0.1:4190/gallery.html 。修改代码后重新运行 node build.js dev 并刷新。浏览器预览只绑定本机回环地址。生产包使用 pnpm run build，运行 pnpm preview 后访问 http://127.0.0.1:4191/ 。压缩包内附构建结果，解压后也可直接 node serve.js prod。

## 操作

WASD 或方向键游动，Space 冲刺，首个器官解锁 Q 爆发，Esc 进入设置。触屏在左侧按住并拖动，右下角冲刺或爆发。选择进化后，点击或拖向膜上挂点，R、滚轮或旋转键修正朝向。喷口向外，推力相反。已有同类器官可以强化。三次免费刷新。经验满时等级旁显示下一次生长的剩余时间。5、10、15 级有额外畸变。活过 180 秒后击败精英才算胜利。红色攻击预警出现时横移，弱点在捕食者背侧。

单人开发版使用 F2 或点击 LAB，选择四套预设、刷怪、无敌、暂停、倍率及碰撞可视化。再次按 F2 收起。调试入口和检查函数不进入生产包。开发版完全禁止排行榜申请与提交。生产版使用 SDK 的 startRun 和 submit，单人与团队分别使用 global 与 coop。断网可单人，成绩不补传。签名只能校验平台令牌与时长，不能排除客户端作弊。

联机测试请用两个独立浏览器配置文件或普通窗口加 InPrivate 窗口。房主创建房间并复制链接，客人打开链接后自动加入。当前回环链接仅本机有效。最多 6 人，实测 2 人。模拟在房主端运行，房主离开会终止对局。多人进化不暂停世界，8 秒后自动安装。无假玩家。未加入跨公网托管、救援和基因交换。

## 工程

JavaScript ES 模块、Canvas 2D、Web Audio、esbuild。src/genes.js 负责器官配置和构筑，combat.js 负责伤害、推进器和召唤，world.js 负责固定步长海域与 AI，paint.js 和 scene.js 绘制生物和海域，online.js 处理 iuiu，editor.js、ui.js、text.js、audio.js、lab.js、main.js 负责编辑、界面、翻译、音频、测试与主循环。

pnpm test 运行核心断言。qa/sim.js 运行随机平衡模拟。qa 下的 cjs 用 Playwright 和本机 Edge，运行前先启动预览。node qa/view.cjs、node qa/builds.cjs、node qa/multi.cjs、node qa/touch.cjs、node qa/end.cjs、node qa/perf.cjs 会更新实测截图。浏览器联机测试连接真实平台。pnpm run verify 调用官方 CLI，原始记录见 qa/verify.txt。

## 测试边界

开发版正常载入，实测首次进化约 3.9 秒。双游客接入、独立移动与方向、器官和世界快照、第二轮超时安装通过。第二轮对照两端均为 55 个敌人，位置最大差异小于 0.01 个世界单位。开发版 5 倍速、无敌、预设水母的通关样本耗时 223 游戏秒。重开后生成精英，关闭无敌的失败样本耗时 27 游戏秒。

无头 Edge 短样本以 requestAnimationFrame 回调计算，1366×768 开局约 314、群战约 317 次/秒，844×390 触屏模拟约 319 和 317 次/秒。此环境未锁刷新率，不能当作显示器实际呈现帧率或真机基准。未完成长时间内存稳定性、满房、异地网络和手机硬件测试。CLI 全部通过，第八项未报告送达数。没有执行 publish。

后续重点为真机性能、弱网预测、房主迁移、普通玩家通关率与终局平衡。
