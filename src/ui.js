import { t, zh, names, combos, enemies } from "./text.js";
import { btn, $, edit, choices, icons, editor, bind, list } from "./editor.js";
import { need } from "./genes.js";
import { members, room, connected } from "./online.js";
import { opt } from "./audio.js";
const esc = (x) =>
  String(x).replace(/[<>&"']/g, (s) => "&#" + s.charCodeAt(0) + ";");
export const language = () => btn("lang", zh ? "EN" : "中文");
export const timer = (n) =>
  Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
export function menu() {
  return (
    '<div class="menu"><div class="eyebrow">MICROCOSM　 /　 0.1</div>' +
    (zh
      ? '<h1 class="zh">失控的<br><b>进化</b></h1>'
      : "<h1>EVOLUTION<br><b>GONE WRONG</b></h1>") +
    "<p>" +
    t("Start as a cell. End as a mistake.|始于细胞，终于一场进化事故。") +
    '</p><div class="row">' +
    btn("solo", "Play solo|单人生存", "main") +
    btn("online", "Online co-op|多人合作") +
    '</div></div><div class="top">' +
    btn("settings", "Settings|设置") +
    language() +
    '</div><div class="footer">' +
    t("PELAGIC ZONE　 •　 180 S + APEX|微光海域　 •　 180 秒 + 精英战") +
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
    t("2–6 guests · 8 seconds to evolve|2～6 名游客 · 进化限时 8 秒") +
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
  const title = p.combo.length
    ? t(combos[p.combo[0]])
    : p.o.length
      ? t(names[p.o[0].k]) + t(" Drifter|漂流兽")
      : t("The Unfinished Cell|未完成的细胞");
  const name =
    t(
      p.m.includes(12)
        ? "Colossal |巨型"
        : p.m.includes(13)
          ? "Tiny |微型"
          : p.kills > 50
            ? "Ravenous |贪食"
            : "Wayward |迷途",
    ) + title;
  return (
    '<div class="menu report"><div class="eyebrow">' +
    t(
      w.result === "win"
        ? "APEX DEFEATED|已击败原初捕食者"
        : "EXTINCT|物种灭绝",
    ) +
    "</div><h2>" +
    name +
    '</h2><div class="stats">' +
    ["Time|存活", "Level|等级", "Kills|击杀", "Eaten|吞噬", "Organs|器官"]
      .map(
        (v, i) =>
          "<div><small>" +
          t(v) +
          "</small><b>" +
          [timer(p.age), p.l, p.kills, p.eaten, p.o.length][i] +
          "</b></div>",
      )
      .join("") +
    "</div><p>" +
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
    btn("home", "Main menu|返回菜单") +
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
  $("#hp").textContent = Math.ceil(p.hp) + " / " + p.max;
  $("#life").style.width = (p.hp / p.max) * 100 + "%";
  $("#xp").style.width = Math.min(100, (p.xp / need(p)) * 100) + "%";
  let boss = w.en.find((e) => e.k === 5);
  $(".clock").innerHTML =
    timer(w.t) +
    (boss
      ? "<small>" +
        t(enemies[5]) +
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
  else if (id === "recipes")
    html =
      "<h2>" +
      t("Combinations|组合进化") +
      "</h2>" +
      combos
        .map(
          (s, i) =>
            "<p>" +
            list(p || { o: [], m: [] }, i) +
            (JSON.parse(localStorage.evoFound || "[]").includes(i)
              ? " ✓"
              : "") +
            "</p>",
        )
        .join("");
  return html + btn("close", "Back|返回");
}
