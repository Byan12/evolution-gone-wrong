import fs from "node:fs";
globalThis.localStorage = { evoLang: "zh" };
const { names, t, combos, paths, events, desc } =
  await import("../src/text.js");
const { recipes } = await import("../src/genes.js");
const balance = fs
  .readFileSync("qa/balance.txt", "utf8")
  .trim()
  .split(/\r?\n/)
  .map((s) => s.split(" ").map(Number));
const pressure = fs
  .readFileSync("qa/pressure.txt", "utf8")
  .trim()
  .split(/\r?\n/)
  .map((s) => JSON.parse(s));
let html = `<!doctype html><html lang="zh"><meta charset="utf-8"><link rel="icon" href="/icon.svg"><meta name="viewport" content="width=device-width,initial-scale=1"><title>深海观察档案 · 失控的进化 0.2</title><style>
*{box-sizing:border-box}body{margin:auto;max-width:1280px;padding:4vw;background:radial-gradient(ellipse at top left,#0c404b,transparent 950px),#041728;color:#daeff7;font:16px/1.7 system-ui}h1{font-size:clamp(36px,5vw,70px);margin:10px 0}h2{margin-top:48px}small,a,b{color:#81f9d2}small{letter-spacing:.14em}a{text-decoration:none;margin-right:1em}nav{display:flex;flex-wrap:wrap}section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(337px,100%),1fr));gap:18px}figure{margin:0;background:#103549;padding:9px;border-radius:15px}figure a{margin:0}img{width:100%;border-radius:10px;display:block}figcaption{font-weight:bold;padding:8px}article{border-top:1px solid #3f6674;padding:10px}div{overflow:auto}table{width:100%;white-space:nowrap;border-collapse:collapse}td,th{padding:8px 14px;text-align:right;border-bottom:1px solid #1e4552}td:first-child,th:first-child{text-align:left}p{max-width:79ch;color:#bfd3de}summary{cursor:pointer;color:#fddb99}</style>
<small>UNSTABLE GENOME　 /　 LOCAL TEST　 0.2</small><h1>失控的进化 · 观察档案</h1>
<nav><a href="/">▶ 本地体验</a><a href="#builds">构筑与配方</a><a href="#genes">器官与分支</a><a href="#test">测试与限制</a><a href="/Evolution.zip">下载本地包</a></nav>
<p>WASD 或拖动游动，空格冲刺，Q 爆发。单人按 F2 打开实验室。以下为 Edge 实机浏览器截图，点击查看原图。构筑、Boss 分期及档案样例使用实验室预设和测试状态。</p>`;
function group(items) {
  return (
    "<section>" +
    items
      .map(
        ([f, s]) =>
          '<figure><a href="/shots/' +
          f +
          '.png"><img loading="lazy" src="/shots/' +
          f +
          '.png" alt="' +
          s +
          '"><figcaption>' +
          s +
          "</figcaption></a></figure>",
      )
      .join("") +
    "</section>"
  );
}
html += group([
  ["nested", "嵌套编辑 · 分支末端骨刺"],
  ["ecosystem", "生态竞争 · 生物大爆发"],
  ["tower", "多枝远程炮台"],
  ["cards", "基因抽取"],
  ["mutation", "特殊畸变"],
  ["touch", "触控安装后"],
]);
html += '<h2 id="builds">12 种组合</h2>';
let builds =
  "blender jelly maw plague reaper armor swarm hunter forest gravity parasite marsh ancient perpetual eater"
    .split(" ")
    .map((f, i) => [
      f,
      t(combos[i]) + "　 /　" + recipes[i].map((k) => t(names[k])).join(" + "),
    ]);
html +=
  group(builds.slice(0, 12)) +
  "<details><summary>剧透 · 展开 3 种隐藏进化</summary>" +
  group(builds.slice(12)) +
  "</details>";
html +=
  "<h2>原初生命与物种档案</h2>" +
  group([
    ["boss1", "Ⅰ　触手与冲撞"],
    ["boss2", "Ⅱ　复制器官"],
    ["boss3", "Ⅲ　核心裂变"],
    ["codex", "进化图鉴"],
    ["archive", "物种档案"],
    ["victory", "五倍速 · 预设无敌通关"],
    ["defeat", "灭绝记录"],
    ["coop", "双人同房"],
    ["english-play", "英文界面"],
  ]);
html +=
  '<h2 id="genes">24 种器官 · 16 个分支 · 8 种畸变</h2><section>' +
  names
    .map(
      (s, i) =>
        "<article><b>" +
        String(i + 1).padStart(2, "0") +
        "　" +
        t(s) +
        "</b><br>" +
        t(desc[i]) +
        (paths[i] ? "<br>↳ " + paths[i].map(t).join(" / ") : "") +
        "</article>",
    )
    .join("") +
  "</section><h2>海域事件</h2><p>" +
  events.map(t).join("　·　") +
  "</p>";
html +=
  '<h2 id="test">运行验证</h2><p>Windows · i5-13400F · Edge 159 无头模式 · 触屏为同机模拟。每组预热 1.5 秒，记录 5 秒 requestAnimationFrame。维持至少 103 敌人、320 营养、24 器官、6 子代、3 片持续区域，包含毒雾、电击与粒子。加快孵化并补充实体。P99 为第 99 百分位帧耗时折算帧率。</p>';
function table(cols, rows) {
  return (
    "<div><table><tr>" +
    cols.map((s) => "<th>" + s + "</th>").join("") +
    "</tr>" +
    rows
      .map(
        (r) => "<tr>" + r.map((s) => "<td>" + s + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</table></div>"
  );
}
html += table(
  ["视口", "平均 FPS", "P99 折算", "最慢帧折算", "样本帧数"],
  pressure.map((r) => [
    r.res.join(" × "),
    r.avg.toFixed(1),
    r.p99.toFixed(1),
    r.worst.toFixed(1),
    r.frames,
  ]),
);
html += group([
  ["stress", "桌面压力场景"],
  ["stress-phone", "触屏模拟"],
  ["lab", "开发实验室"],
]);
html +=
  "<h2>同条件构筑对照</h2><p>固定种子，15 级本体，配方器官均为 Lv.2。清场和单独 Boss 各跑最多 20 秒，死亡提前停止。移速为每秒世界单位，成型为按基础安装次数及畸变门槛计算的理论最低等级，不含升到 Lv.2 的成本。Boss 列为累计伤害，最后一列是实际存活秒数。</p>";
html += table(
  ["构筑", "成型", "清场 DPS", "击杀", "移速", "余血 %", "Boss 伤害", "秒"],
  balance.map(([i, ...r]) => [t(combos[i]), ...r]),
);
html += `<p>瘟疫母体与寄生母体清场快，超音速猎手机动性突出，荆棘堡垒及电磁沼泽在贴身对抗中表现较好。自爆虫群的续航与爆发间隔仍需调校。</p>
<h2>验收边界</h2><p>三局固定种子主动模拟均在 360 秒前达到 Lv.24，完成 23 次普通进化、4 次畸变，组合数为 1、4、3，Boss 耗时为 52.6、49.6、50.1 秒。静止样本在 126.8 秒灭绝。浏览器五倍速预设无敌通关为 7 分 10 秒，未据此评估正常难度。</p>
<p>已验证双浏览器中英混合房间、共享巨兽事件与节点树。尚未验证六人长局、弱网断线、房主迁移、物理手机及所有分支的交叉效果。多器官重叠会影响点选，部分继承攻击和拟态使用简化判定。局部网格用于觅食，攻击仍有线性扫描。结果仅供开发测试，未发布。</p>
<h2>下一步 · V0.3</h2><p>优先给节点快照与事件指令增加版本号、增量更新和断线重放。以玩家 ID 和节点 ID 组成稳定引用，将救援、基因池、临时连接、团队 Boss 和投票纳入房主校验，独立保存队友档案与合照所需姿态。</p><a href="/">返回游戏</a></html>`;
fs.writeFileSync("gallery.html", html);

