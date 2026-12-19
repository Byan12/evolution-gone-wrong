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
import { recipes, mass, genes, need } from "./genes.js";
import { members, room, connected } from "./online.js";
import { opt } from "./audio.js";
const esc = (x) =>
  String(x).replace(/[<>&"']/g, (s) => "&#" + s.charCodeAt(0) + ";");
export const language = () => btn("lang", zh ? "EN" : "中文");
export const timer = (n) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
export function menu() {
  return (
    '<div class="menu"><div class="eyebrow">UNSTABLE GENOME　 /　 0.2</div>' +
    (zh
      ? '<h1 class="zh">失控的<br><b>进化</b></h1>'
      : "<h1>EVOLUTION<br><b>GONE WRONG</b></h1>") +
    "<p>" +
    t("Start as a cell. End as a mistake.|始于细胞，终于一场进化事故。") +
    '</p><div class="row">' +
    btn("solo", "Play solo|单人生存", "main") +
    btn("online", "Online co-op|多人合作") +
    btn("codex", "Evolution Codex|进化图鉴") +
    '</div></div><div class="top">' +
    btn("settings", "Settings|设置") +
    language() +
    '</div><div class="footer">' +
    t(
      "PELAGIC ZONE　 •　 360 S + THE FIRST ONE|微光海域　 •　 360 秒 + 原初生命",
    ) +
    "</div>"
  );
}
export function lobby() {
  return (
    '<div class="lobby"><small>' +
    t("CO-OP TEST / ROOM CODE|合作测试 / 房间码") +
    "</small><h1>" +
    room.roomCode +
    '</h1><div class="players">' +
    members()
      .map(
        (v) =>
          '<div><img src="' +
          esc(v.avatarUrl) +
          '">' +
          esc(v.displayName) +
          (v.isHost ? " · " + t("Host|房主") : "") +
          "</div>",
      )
      .join("") +
    "</div><p>" +
    t("2–6 guests · 14 seconds to evolve|2～6 名游客 · 进化限时 14 秒") +
    '</p><div class="row">' +
    btn("copy", "Copy invite|复制邀请链接") +
    (room.isHost
      ? btn("start", "Begin|开始", "main")
      : t("Waiting for host|等待房主")) +
    btn("home", "Leave|离开") +
    '</div><div class="top">' +
    language() +
    "</div></div>"
  );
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
    (__DEV__ && !room ? btn("lab", "F2 LAB") : "")
  );
}
export function result(w, p) {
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
    (!room || room.isHost ? btn("again", "Play again|再来一局", "main") : "") +
    btn("details", "Anatomy|身体细节") +
    btn("export", "Save PNG|保存图片") +
    btn("home", "Menu|菜单") +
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
  const until = (p.nextLevel ?? 3.6) - p.age;
  $("#lv").textContent =
    "LV " +
    p.l +
    (p.xp >= need(p) && until > 0 && !w.boss
      ? " · " + Math.ceil(until) + "s"
      : "");
  $("#hp").textContent =
    (p.shield > 1 ? "◇" + Math.floor(p.shield) + "  " : "") +
    Math.ceil(p.hp) +
    " / " +
    p.max;
  $("#life").style.width = (p.hp / p.max) * 100 + "%";
  $("#xp").style.width = Math.min(100, (p.xp / need(p)) * 100) + "%";
  let boss = w.en.find((e) => e.k === 5);
  $(".clock").innerHTML =
    timer(w.t) +
    "<small>" +
    (w.event >= 0
      ? t(events[w.event]) + " " + Math.ceil(w.until - w.t) + "s"
      : w.when - w.t <= 3 && w.t < 360
        ? t(events[w.upcoming]) + " · " + Math.ceil(w.when - w.t)
        : boss
          ? ""
          : t(
              phases[
                [30, 90, 150, 210, 270, 330, Infinity].findIndex((n) => w.t < n)
              ],
            ) + (w.t >= 330 ? " · " + Math.ceil(360 - w.t) + "s" : "")) +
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
  $(".kit").textContent = [
    ...new Set(p.o.map((o) => t(names[o.k]))),
    ...p.combo.map((i) => t(combos[i])),
  ].join(" · ");
  $(".hint").textContent = !connected
    ? t("Reconnecting…|正在重连…")
    : p.hp <= 0
      ? t("Spectating|观战中")
      : w.t < 7
        ? t(
            "Move to feed · WASD / arrows / drag · Space to dash|移动吞噬 · WASD / 方向键 / 拖动 · 空格冲刺",
          )
        : p.l === 2 && w.t < 18
          ? t("Q · Burst and overcharge all organs|Q · 震荡并超频所有器官")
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
  for (let id of ["dash", "q"]) {
    let el = $("#" + id),
      cd = id === "dash" ? p.cd : p.q;
    el.hidden = id === "q" && !p.o.length;
    el.innerHTML =
      (cd > 0 ? cd.toFixed(1) : t(id === "dash" ? "Dash|冲刺" : "Burst|爆发")) +
      "<small>" +
      (id === "q" ? "Q" : "SPACE") +
      "</small>";
  }
}
export function dialogBody(id, p) {
  let html = "";
  if (id === "settings" || id === "pause") {
    html =
      "<h2>" +
      t("Settings|设置") +
      "</h2>" +
      Object.keys(opt)
        .map(
          (k, i) =>
            "<label>" +
            t(
              [
                "Music|音乐",
                "Ambience|环境音",
                "Effects|音效",
                "Damage numbers|伤害数字",
                "Reduce shake|减少震动",
                "Reduce flashes|减少闪烁",
              ][i],
            ) +
            '<input id="' +
            k +
            '" ' +
            (i < 3
              ? 'type="range" min="0" max="1" step=".01" value="' + opt[k] + '"'
              : 'type="checkbox" ' + (opt[k] ? "checked" : "")) +
            "></label>",
        )
        .join("") +
      language() +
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
  return [0, 1]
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
