import * as social from "./social.js";
import { preview, portrait } from "./paint.js";
import {
  desc,
  events,
  paths,
  phases,
  t,
  zh,
  names,
  combos,
  enemies,
} from "./text.js";
import {
  seen,
  btn,
  $,
  edit,
  choices,
  icons,
  editor,
  bind,
  list,
} from "./editor.js";
import { missing, recipes, mass, genes, need } from "./genes.js";
import { members, room, connected } from "./online.js";
import { opt } from "./audio.js";
const esc = (x) =>
  String(x).replace(/[<>&"']/g, (s) => "&#" + s.charCodeAt(0) + ";");
export const language = () => btn("lang", zh ? "EN" : "中文");
export const timer = (n) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
export function menu() {
  return (
    '<div class="menu"><div class="eyebrow">LIFE UNLEASHED　 /　 0.5</div>' +
    (zh
      ? '<h1 class="zh">失控的<br><b>进化</b></h1>'
      : "<h1>EVOLUTION<br><b>GONE WRONG</b></h1>") +
    "<p>" +
    t("Start as a cell. End as a mistake.|始于细胞，终于一场进化事故。") +
    '</p><div class="row">' +
    btn("quick", "Quick Play|快速匹配", "main") +
    btn("solo", "Solo Survival|单人生存", "single") +
    btn("createRoom", "Create Room|创建房间") +
    btn("online", "Join Room|加入房间") +
    btn("leader", "Leaderboard|排行榜") +
    btn("codex", "Evolution Codex|进化图鉴") +
    '</div></div><div class="top">' +
    btn("nick", "Nickname|昵称") +
    btn("settings", "Settings|设置") +
    btn("full", "⛶") +
    language() +
    '</div><div class="footer">' +
    t(
      "PELAGIC ZONE　 •　 360 S + THE FIRST ONE|微光海域　 •　 360 秒 + 原初生命",
    ) +
    "</div>"
  );
}
export const lobby = social.lobby;
let since = 0,
  guide = JSON.parse(localStorage.evoGuide || "{}");
export function tutorial(reset) {
  since = 0;
  guide = reset ? {} : { skip: true };
  localStorage.evoGuide = JSON.stringify(guide);
}
function coach(w, p) {
  if (guide.skip) return "";
  function done(key) {
    if (!guide[key]) {
      guide[key] = true;
      localStorage.evoGuide = JSON.stringify(guide);
    }
  }
  if (Math.hypot(p.vx, p.vy) > 40) done("move");
  if (!guide.move)
    return t(
      navigator.maxTouchPoints
        ? "Drag left thumb to swim|左手拖动摇杆游动"
        : "WASD · Swim|WASD · 游动",
    );
  if ((p.eaten >= 4 && p.age > 3) || p.l > 1) done("feed");
  if (!guide.feed) return t("Eat to grow.|吞噬营养，不断成长。");
  if (p.o.length && p.kills) done("hunt");
  if (!guide.hunt && p.o.length)
    return t("Approach prey to attack|靠近猎物，器官自动攻击");
  if (p.cd > 0) done("dash");
  if (!guide.dash && w.en.some((e) => e.k === 3 || e.wind > 0))
    return t(
      navigator.maxTouchPoints
        ? "Tap Dash to dodge|点击冲刺躲避"
        : "Space · Dash to dodge|空格冲刺躲避",
    );
  if (!guide.combo) {
    let i = recipes
      .slice(0, 12)
      .findIndex((_, j) => missing(p, j).length === 1);
    if (i >= 0) {
      since ||= performance.now();
      if (performance.now() - since > 4200) done("combo");
      return list(p, i);
    }
  }
  return "";
}
export function hud() {
  return (
    '<div class="hud"><div class="bars"><b id="lv"></b><b id="hp"></b></div><div class="bar"><i id="life"></i></div><div class="bar xp"><i id="xp"></i></div></div><div class="clock"></div><div class="top"><b id="kills"></b>' +
    language() +
    btn("pause", "Ⅱ") +
    '</div><div class="kit"></div><div class="hint"></div><div class="pad"><b></b></div><div class="controls">' +
    btn("q", "Q") +
    btn("dash", "Space") +
    "</div>" +
    (!guide.skip ? btn("skipGuide", "Skip|跳过引导") : "") +
    (room ? social.hud() : "") +
    ""
  );
}
export function result(w, p) {
  if (w.team) return social.result(w);
  const name = species(p);
  return (
    '<div class="menu report"><div class="eyebrow">' +
    t(
      w.result === "win" ? "APEX DEFEATED|已击败原初生命" : "EXTINCT|物种灭绝",
    ) +
    "</div><h2>" +
    name +
    '</h2><div class="stats">' +
    [
      "Time|存活",
      "Level|等级",
      "Kills|击杀",
      "Eaten|吞噬",
      "Organs|器官",
      "Mass|质量",
      "Brood|子代",
    ]
      .map(
        (v, i) =>
          "<div><small>" +
          t(v) +
          "</small><b>" +
          [
            timer(p.age),
            p.l,
            p.kills,
            p.eaten,
            p.o.length,
            mass(p).toFixed(2),
            p.born || 0,
          ][i] +
          "</b></div>",
      )
      .join("") +
    "</div><p>" +
    t("Focus · |主导方向 · ") +
    t(
      names[
        [...p.o].sort(
          (a, b) =>
            (p.stats?.[b.id]?.damage || b.lv) -
            (p.stats?.[a.id]?.damage || a.lv),
        )[0]?.k
      ] || "Survival|生存",
    ) +
    "<br>" +
    [...p.combo.map((i) => t(combos[i])), ...p.m.map((i) => t(names[i]))].join(
      " · ",
    ) +
    "<br>" +
    t(
      p.combo.length
        ? "Nature would like a word.|大自然想约你谈谈。"
        : p.kills > 15
          ? "An ecosystem with teeth.|你把食物链吃短了。"
          : "A promising accident.|一场潜力十足的意外。",
    ) +
    '</p><div class="row">' +
    (!room || room.isHost ? btn("again", "Play Again|再次游玩", "main") : "") +
    btn("turn", "↻") +
    btn("zoom", "＋ / −") +
    btn("details", "Anatomy|身体细节") +
    btn("export", "Save PNG|保存图片") +
    btn("home", "Menu|菜单") +
    '<small id="score"></small>' +
    '</div></div><div class="top">' +
    language() +
    "</div>"
  );
}
export function overlay(p, install, error) {
  const fit = edit.k >= 0;
  $("#ui").innerHTML =
    '<div class="overlay ' +
    (fit ? "fit" : "") +
    '"><div class="top">' +
    language() +
    "</div>" +
    (fit ? editor(p) : choices(p)) +
    (room ? btn("auto", "Auto-fit|推荐安装") : "") +
    "</div>";
  if (fit) bind(p, install, error);
  else {
    icons(p);
    if ($("#roll")) $("#roll").disabled = !p.free;
  }
}
export function update(w, p) {
  if ($("#limit"))
    $("#limit").textContent = room ? Math.ceil(p.timer) + "s" : "";
  if (!$("#hp")) return;
  const until = (p.nextLevel ?? 5.8) - p.age;
  $("#lv").textContent = "LV " + p.l;
  $("#hp").textContent =
    (p.shield > 1 ? "◇" + Math.floor(p.shield) + "  " : "") +
    Math.ceil(p.hp) +
    " / " +
    p.max;
  $("#life").style.width = (p.hp / p.max) * 100 + "%";
  $("#xp").style.width = Math.min(100, (p.xp / need(p)) * 100) + "%";
  let boss = w.en.find((e) => e.k === 5);
  $(".clock").innerHTML =
    timer(w.boss ? Math.max(0, w.t - 360) : Math.max(0, Math.ceil(360 - w.t))) +
    "<small>" +
    (boss
      ? ""
      : w.event >= 0
        ? t(events[w.event]) + " " + Math.ceil(w.until - w.t) + "s"
        : w.when - w.t <= 3 && w.t < 360
          ? t(events[w.upcoming]) + " · " + Math.ceil(w.when - w.t)
          : boss
            ? ""
            : t(
                phases[
                  [30, 90, 150, 210, 270, 330, Infinity].findIndex(
                    (n) => w.t < n,
                  )
                ],
              )) +
    "</small>" +
    (boss
      ? "<small>" +
        t(enemies[5]) +
        " · " +
        (boss.stage || 1) +
        '</small><div class="bar"><i style="width:' +
        (100 * boss.hp) / boss.max +
        '%"></i></div>'
      : "");
  $("#kills").textContent = t("Kills |击杀 ") + p.kills;
  rack(p);
  $(".hint").textContent = !connected
    ? t("Reconnecting…|正在重连…")
    : p.hp <= 0
      ? t("Spectating|观战中")
      : boss && boss.wind > 0
        ? t(
            [
              "Dodge sideways!|侧向躲避！",
              "Escape the ring!|离开红圈！",
              "Incoming swarm!|虫群来袭！",
              "Tentacles!|躲开触手！",
              "Mutation!|畸变攻击！",
            ][boss.action],
          )
        : "";
  if (boss && !$(".hint").textContent)
    $(".hint").textContent = w.en.some((e) => e.node)
      ? t("Destroy the three nodes|击破三个护盾节点")
      : boss.stage === 3
        ? t("Core exposed · Strike now|核心暴露 · 全力攻击")
        : t("Strike the golden spot from behind|绕后攻击金色弱点");
  if (!$(".hint").textContent && !boss) $(".hint").textContent = coach(w, p);
  if ($("#skipGuide"))
    $("#skipGuide").hidden = guide.skip || !$(".hint").textContent || !!boss;
  for (let id of ["dash", "q"]) {
    let el = $("#" + id),
      cd = id === "dash" ? p.cd : p.q;
    el.hidden = id === "q" && !p.o.length;
    el.innerHTML =
      (cd > 0 ? cd.toFixed(1) : t(id === "dash" ? "Dash|冲刺" : "Burst|爆发")) +
      "<small>" +
      (navigator.maxTouchPoints ? "" : id === "q" ? "Q" : "SPACE") +
      "</small>";
  }
}
export function dialogBody(id, p) {
  let extra = social.form(id);
  if (extra) return extra + btn("close", "Back|返回");
  let html = "";
  if (id === "settings" || id === "pause") {
    html =
      "<h2>" +
      t("Settings|设置") +
      "</h2>" +
      Object.entries({
        master: "Master|总音量",
        music: "Music|音乐",
        water: "Ambience|环境音",
        fx: "Combat|战斗音效",
        ui: "Interface|界面音效",
        mute: "Mute|静音",
        intensity: "Visual effects|特效强度",
        numbers: "Damage numbers|伤害数字",
        shake: "Reduce shake|减少震动",
        flash: "Reduce flashes|减少闪烁",
      })
        .map(
          ([k, label]) =>
            "<label>" +
            t(label) +
            '<input id="' +
            k +
            '" ' +
            (typeof opt[k] === "number"
              ? 'type="range" min="0" max="1" step=".01" value="' + opt[k] + '"'
              : 'type="checkbox" ' + (opt[k] ? "checked" : "")) +
            "></label>",
        )
        .join("") +
      "<label>" +
      t("Graphics|画质") +
      '<select id="quality">' +
      ["auto", "low", "medium", "high"]
        .map(
          (k, i) =>
            '<option value="' +
            k +
            '" ' +
            (opt.quality === k ? "selected" : "") +
            ">" +
            t(["Auto|自动", "Low|低", "Medium|中", "High|高"][i]) +
            "</option>",
        )
        .join("") +
      "</select></label>" +
      language() +
      btn("tutorial", "Restart tips|重新开启引导") +
      btn("recipes", "Recipes|组合配方") +
      (p ? btn("home", "Quit|退出") : "");
  } else if (id === "online")
    html =
      "<h2>" +
      t("Co-op test|联机测试") +
      "</h2><p>" +
      t("One shared ocean. No account needed.|共享海域，无需注册。") +
      "</p>" +
      btn("create", "Create room|创建房间", "main") +
      '<hr><input id="code" maxlength="10" placeholder="' +
      t("Room code|房间码") +
      '">' +
      btn("join", "Join|加入");
  else if (id === "codex") html = codex();
  else if (id === "details")
    html =
      "<h2>" +
      species(p) +
      "</h2>" +
      p.combo.map((i) => t(combos[i])).join(" · ") +
      p.o
        .map(
          (o) =>
            "<p>#" +
            o.id +
            " " +
            t(names[o.k]) +
            " Lv." +
            o.lv +
            " ← " +
            (o.parent ? "#" + o.parent : t("Core|核心")) +
            " " +
            (o.path ? t(paths[o.k][o.path - 1]) : "") +
            "</p>",
        )
        .join("");
  else if (id === "recipes")
    html =
      "<h2>" +
      t("Combinations|组合进化") +
      "</h2>" +
      combos
        .slice(0, 12)
        .map(
          (s, i) =>
            "<p>" +
            list(p || { o: [], m: [] }, i) +
            (JSON.parse(localStorage.evoFound || "[]").includes(i) ||
            seen().includes("c" + i)
              ? " ✓"
              : "") +
            "</p>",
        )
        .join("");
  return id === "codex"
    ? btn("close", "← Back|← 返回") + html
    : html + btn("close", "Back|返回");
}

function species(p) {
  let dominant = [...p.o].sort(
    (a, b) =>
      (p.stats?.[b.id]?.damage || b.lv) - (p.stats?.[a.id]?.damage || a.lv),
  )[0];
  let base = dominant ? names[dominant.k] : "Cell|细胞";
  let tone = dominant
    ? parseInt(genes[dominant.k].color.slice(1, 3), 16) > 210
      ? "Amber |琥珀"
      : "Jade |碧玉"
    : "Clear |透明";
  return [Number(zh)]
    .map((i) =>
      [
        tone,
        p.o.some((o) => o.parent)
          ? "Branching |多枝"
          : p.m.includes(24)
            ? "Giant |巨型"
            : "Pelagic |浮游",
        p.combo.length ? combos[p.combo.at(-1)] : base,
      ]
        .map((v) => v.split("|")[i])
        .join(""),
    )
    .join(" · ");
}
function codex() {
  let data = seen(),
    n = 0,
    entries = [];
  function row(id, title, hint) {
    let known = data.includes(id);
    if (known) n++;
    let k = +id.slice(1),
      icon = id.startsWith("g")
        ? '<canvas width="160" height="112" data-g="' + k + '"></canvas>'
        : "";
    let more = id.startsWith("c")
      ? recipes[k].map((g) => t(names[g])).join(" + ")
      : id.startsWith("g")
        ? t(desc[k])
        : t(hint);

    return (
      '<div class="entry ' +
      (known ? "known" : "") +
      '">' +
      icon +
      "<b>" +
      (known ? t(title) : "◈　???") +
      "</b><small>" +
      (known ? more : t(hint)) +
      "</small></div>"
    );
  }
  for (let i = 0; i < 24; i++)
    entries.push(
      row(
        "g" + i,
        names[i],
        i % 2 ? "Look for tissue|寻找组织" : "Try a new build|尝试新构筑",
      ),
    );
  let groups = [
    entries,
    Object.entries(paths).flatMap(([k, v]) =>
      v.map((s, i) => row("b" + k + "-" + (i + 1), s, names[k])),
    ),
    names.slice(24).map((s, i) => row("g" + (i + 24), s, "Lv.5+")),
    combos.map((s, i) =>
      row("c" + i, s, i < 12 ? "Recipe|组合" : "Secret|隐藏"),
    ),
  ];
  return (
    "<h2>" +
    t("Evolution Codex|进化图鉴") +
    " · " +
    n +
    "/63</h2>" +
    groups
      .map(
        (g, i) =>
          "<h3>" +
          t(
            [
              "Organs|器官",
              "Branches|分支",
              "Mutations|畸变",
              "Combinations|组合",
            ][i],
          ) +
          '</h3><div class="entries">' +
          g.join("") +
          "</div>",
      )
      .join("")
  );
}
export function exportImage(w, p) {
  let out = document.createElement("canvas");
  out.width = 1600;
  out.height = 1000;
  let b = out.getContext("2d");
  b.fillStyle = "#02132a";
  b.fillRect(0, 0, 1600, 1000);
  portrait(b, p);
  b.fillStyle = "#031528ee";
  b.fillRect(0, 0, 810, 1000);
  b.fillStyle = "#9effce";
  b.font = "bold 24px Arial";
  b.fillText("UNSTABLE GENOME    /    02", 60, 130);
  b.font = "bold 42px Arial";
  b.fillText(species(p), 60, 235, 710);
  b.fillStyle = "#ffffff";
  b.font = "26px Arial";
  b.fillText(
    "LV " +
      p.l +
      "    " +
      timer(p.age) +
      "    " +
      p.kills +
      " K.O.    ×" +
      p.o.length,
    60,
    315,
  );
  p.o.forEach((o, i) =>
    b.fillText(
      "#" + o.id + " " + t(names[o.k]) + "  Lv." + o.lv,
      60 + 345 * Math.floor(i / 18),
      383 + 32 * (i % 18),
      320,
    ),
  );
  let a = document.createElement("a");
  a.download = "Evolution-" + p.l + ".png";
  a.href = out.toDataURL();
  a.click();
}
export function codexIcons() {
  for (let canvas of document.querySelectorAll("[data-g]"))
    preview(canvas, +canvas.dataset.g);
}

function rack(p) {
  const box = $(".kit"),
    sig = p.combo.join() + "/" + p.o.map((o) => o.k + "." + o.lv).join();
  if (box.dataset.sig === sig) return;
  box.dataset.sig = sig;
  const stacks = new Map();
  for (let o of p.o) {
    let v = stacks.get(o.k) || { k: o.k, n: 0, score: 0 };
    v.n++;
    v.score += o.lv;
    stacks.set(o.k, v);
  }
  let icons = [
    ...p.combo.map((i) => ({ i })),
    ...[...stacks.values()].sort((a, b) => b.score - a.score),
  ];
  box.innerHTML = icons.length
    ? '<button id="details" aria-label="' +
      t("Anatomy|身体细节") +
      '">' +
      icons
        .slice(0, 7)
        .map(({ i, k, n }) =>
          i != null
            ? '<i class="comboGlyph" title="' +
              t(combos[i]) +
              '">' +
              "⚙ϟ◉✣✧⬡✲➤❧◌✤☄❖✿◈"[i] +
              "</i>"
            : '<i title="' +
              t(names[k]) +
              '"><canvas width=160 height=112></canvas>' +
              (n > 1 ? "<b>" + n + "</b>" : "") +
              "</i>",
        )
        .join("") +
      "<strong>" +
      (icons.length > 7 ? "+" + (icons.length - 7) : "⋯") +
      "</strong></button>"
    : "";
  let j = 0;
  for (let { k } of icons.slice(0, 7))
    if (k != null) preview(box.querySelectorAll("canvas")[j++], k);
}
