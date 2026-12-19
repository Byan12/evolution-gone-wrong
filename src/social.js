import { combos, t, names, desc } from "./text.js";
import { btn, $ } from "./editor.js";
import * as net from "./online.js";
import { room, settings, members, me } from "./online.js";
import { pairs, colors, live } from "./team.js";
import { count, dist, clamp } from "./genes.js";
import { portrait, now } from "./paint.js";
import { sound } from "./audio.js";
export const escape = (x) =>
  String(x).replace(/[<>&"']/g, (s) => "&#" + s.charCodeAt(0) + ";");
export const syn = [
  "Toxic Storm|电毒风暴",
  "Feeding Frenzy|捕食流水线",
  "Gravity Blender|引力绞肉机",
  "Acid Swamp|腐蚀泥潭",
  "Brood Surge|虫群孵化",
  "Living Fortress|活体堡垒",
  "Chain Reaction|连锁爆裂",
  "Overcharge|超级充能",
];
export const globalNames = [
  "Giant Age|巨兽时代",
  "Extra Heads|多头时代",
  "Genetic Leak|基因泄漏",
  "Baby Boom|疯狂繁殖",
  "Nutrient Rush|营养大爆发",
  "Chaotic Current|失控洋流",
  "Hypermetabolism|超级代谢",
  "Species Swap|物种交换",
  "Cambrian Explosion|生物大爆发",
  "Spin to Win|无限旋转",
];
export const phrases = [
  "Help me!|救救我！",
  "Follow me!|跟我来！",
  "Food here!|这里有食物！",
  "Attack this!|集火这个！",
  "I need this gene!|我需要这个基因！",
  "Run!|快跑！",
  "Thanks!|谢谢！",
  "Nice!|干得漂亮！",
  "Link with me!|和我连接！",
  "Sorry!|抱歉！",
];
export function form(id) {
  if (id === "createRoom")
    return (
      "<h2>" +
      t("Create Room|创建房间") +
      "</h2><label>" +
      t("Name|名称") +
      '<input maxlength=26 id=roomName value="Pelagic Sea"></label><label>' +
      t("Capacity|人数上限") +
      "<select id=max>" +
      [2, 3, 4, 5, 6]
        .map(
          (n) =>
            "<option " + (n === 6 ? "selected" : "") + ">" + n + "</option>",
        )
        .join("") +
      "</select></label>" +
      ["Public|公开", "Late join|允许中途加入", "Auto start|自动开始"]
        .map(
          (s, i) =>
            "<label>" +
            t(s) +
            "<input type=checkbox id=opt" +
            i +
            (i === 1 ? " checked" : "") +
            "></label>",
        )
        .join("") +
      btn("create", "Create|创建", "main")
    );
  if (id === "online")
    return `<section class="directory">
<header><div><small>CO-OP　/　2 – 6</small><h2>${t("Room lobby|房间大厅")}</h2></div>
${btn("publicCreate", "+ Public room|＋ 创建公开房", "main")}</header>
<div class="entryCode"><input id="code" aria-label="${t("Room code|房间码")}" maxlength="12" autocomplete="off" placeholder="${t("Enter a room code|输入房间码，加入指定房间")}">${btn("join", "Join|加入")}</div>
<div class="listHead"><strong>${t("Public rooms|公开房间")} <span id="roomCount"></span></strong>${btn("refreshRooms", "↻ Refresh|↻ 刷新", "plain")}</div>
<div id="roomResults" aria-live="polite"></div>
<footer><small id="listInfo"></small>${btn("hallQuick", "Quick play →|快速匹配 →", "plain")}</footer>
</section>`;
  if (id === "leader")
    return (
      "<h2>" +
      t("Leaderboard|排行榜") +
      "</h2>" +
      btn("global", "Solo|单人") +
      btn("coop", "Co-op|合作") +
      "<div id=ranks></div>"
    );
  if (id === "nick")
    return (
      "<h2>" +
      t("Guest name|游客昵称") +
      '</h2><input id=nickText maxlength=18 value="' +
      escape(
        localStorage.evoNick ||
          net.sdk?.auth.getCachedPlayer()?.displayName ||
          "",
      ) +
      '">' +
      btn("rename", "Save|保存", "main")
    );
  if (id === "signals")
    return (
      "<div class=wheel>" +
      phrases
        .map(
          (s, i) =>
            "<button id=ping" +
            i +
            ' style="--x:' +
            Math.cos((i * Math.PI) / 5) * 36 +
            "%;--y:" +
            Math.sin((i * Math.PI) / 5) * 42 +
            '%">' +
            t(s) +
            "</button>",
        )
        .join("") +
      "</div>"
    );
}
export async function ranks(board) {
  let el = $("#ranks");
  el.innerText = "…";
  try {
    let res = await net.sdk.leaderboards.getTop(board, { limit: 15 });
    el.innerHTML =
      res.entries
        .filter((v) => !/^VerifyBot-[AB]$/.test(v.displayName))
        .map(
          (v) =>
            "<p>#" +
            v.rank +
            "　" +
            escape(v.displayName) +
            "　" +
            v.score +
            "</p>",
        )
        .join("") || t("No entries yet|暂无记录");
  } catch {
    el.innerText = t("Service unavailable|排行榜暂时不可用");
  }
}
export const search = () =>
  "<div class=search><div class=pods>" +
  [0, 1, 2, 3, 4]
    .map((i) => '<i style="animation-delay:-' + i * 0.6 + 's"></i>')
    .join("") +
  "</div><h2>" +
  t("Searching for life…|正在寻找其他生命体……") +
  "</h2><p id=matchTime></p>" +
  btn("cancel", "Cancel|取消") +
  "</div>";
export function lobby() {
  if (settings.quick || settings.phase !== "lobby")
    return "<div class=lobby>" + search() + "</div>";
  return (
    "<div class=lobby><small>" +
    escape(settings.name) +
    " · " +
    t(settings.public ? "PUBLIC|公开" : "PRIVATE|私人") +
    "　" +
    members().length +
    "/" +
    settings.max +
    "</small><h1>" +
    escape(room.roomCode) +
    "</h1><div class=players>" +
    members()
      .map(
        (v, i) =>
          '<div style="color:' +
          colors[i] +
          '"><img src="' +
          escape(v.avatarUrl) +
          '">' +
          escape(v.displayName) +
          (v.isHost ? " ♛" : "") +
          (v.state.ready ? " ✓" : " ·") +
          "</div>",
      )
      .join("") +
    "</div><p>" +
    t(
      net.connected
        ? "● Connected · 8s to evolve|● 已连接 · 进化限时 8 秒"
        : "Reconnecting|重连中",
    ) +
    "</p><div class=row>" +
    btn("copy", "Copy invite|复制邀请链接") +
    btn("share", "Share|分享") +
    btn("ready", "Ready ✓|准备 ✓") +
    (room.isHost
      ? btn("late", t("Late join |中途加入 ") + (settings.late ? "✓" : "×")) +
        btn("start", "Begin|开始", "main")
      : "") +
    btn("home", "Leave|退出") +
    "</div><div class=top>" +
    btn("lang", "EN / 中文") +
    "</div></div>"
  );
}
export const hud = () =>
  "<div id=mates></div><div id=offer></div><div id=alert></div><div id=status></div><div id=actions>" +
  btn("signals", "Tab ◌") +
  btn("copy", "Invite|邀请") +
  "" +
  "</div>";
function avatar(canvas, p) {
  let c = canvas.getContext("2d");
  c.clearRect(0, 0, canvas.width, canvas.height);
  c.save();
  c.translate(canvas.width / 2, canvas.height / 2);
  let z = canvas.width / 760;
  c.scale(z, z);
  c.translate(-1200, -480);
  portrait(c, { ...p, age: now, a: p.a + 0.15 * Math.sin(now) });
  c.restore();
}
function set(el, s) {
  if (el._s !== s) {
    el._s = s;
    el.innerHTML = s;
  }
}
let last = "";
export function update(w, p) {
  if (!$("#mates")) return;
  let list = live(w).filter((q) => q !== p);
  set(
    $("#mates"),
    list
      .map((q) => {
        let available = pairs.flatMap(([a, b], i) =>
          (count(p, a) && count(q, b)) || (count(p, b) && count(q, a))
            ? [t(syn[i])]
            : [],
        );
        let linked = w.links.some(
          (l) => l.ids.includes(q.id) && l.ids.includes(p.id),
        );
        return (
          '<div style="--ink:' +
          q.color +
          '"><canvas width=68 height=68 data-p="' +
          escape(q.id) +
          '"></canvas><div>' +
          escape(q.name) +
          " · " +
          q.l +
          " " +
          (q.hp <= 0 ? "✚" : q.choices.length ? "↑" : "") +
          '<meter value="' +
          Math.max(0, q.hp) +
          '" max="' +
          q.max +
          '"></meter><small>' +
          available.slice(0, 1).join("") +
          (available.length > 1 ? " +" + (available.length - 1) : "") +
          "</small></div>" +
          (linked
            ? btn("unlink", "×")
            : dist(p, q) < 300
              ? btn(
                  "link-" + q.id,
                  p.ask?.from === q.id && p.ask.end > w.t
                    ? "Accept|接受"
                    : "Link|连接",
                )
              : "") +
          "</div>"
        );
      })
      .join(""),
  );
  let e = w.prompt,
    html = "";
  if (p.plan)
    html =
      "<b>" +
      t("Catch up · Lv.|追赶 · 等级 ") +
      p.l +
      " · " +
      Math.ceil(p.plan) +
      "s</b>" +
      ["Predator|掠食者", "Stormborn|雷电生物", "Broodmother|虫群母体"]
        .map((v, i) => btn("plan" + i, v))
        .join("");
  else if (e && p.hp > 0 && !Object.hasOwn(e.answers, p.id)) {
    html =
      "<b>" +
      t(
        e.kind === "trade"
          ? "Gene Exchange|基因交换"
          : "Global mutation|全球变异投票",
      ) +
      " · " +
      Math.ceil(e.end - w.t) +
      "s</b>";
    e.items.forEach((v, i) => {
      if (e.kind === "vote") html += btn("vote" + i, globalNames[v]);
      else if (v.from !== p.id) {
        let q = w.p[v.from];
        html +=
          "<span><button id=trade" +
          i +
          '><canvas width=68 height=68 data-p="' +
          escape(q.id) +
          '"></canvas>' +
          escape(q.name) +
          " · " +
          t(names[v.k]) +
          "<small>" +
          t(desc[v.k]) +
          "</small></button>" +
          (p.o.some((o) => !o.temp && o.k === v.k && o.lv < 3)
            ? btn("upgrade" + i, "Boost|强化")
            : "") +
          "</span>";
      }
    });
  } else if (p.guard > 0)
    html = btn(
      "wake",
      t("End protection|结束保护") + " " + Math.ceil(p.guard) + "s",
    );
  set($("#offer"), html);
  for (let el of document.querySelectorAll("[data-p]"))
    if (
      w.p[el.dataset.p] &&
      (!el.painted || now - el.painted > 0.28) &&
      (el.painted = now)
    )
      avatar(el, w.p[el.dataset.p]);
  let v = w.log.at(-1),
    msg = "";
  if (v && w.t - v.t < 3) {
    let a = w.p[v.a],
      b = w.p[v.b];
    let label = {
      rally:
        "Resonance · Gather to recharge shields|共鸣潮汐 · 靠近队友恢复护盾",
      join: "A new species has arrived!|新的物种加入了生态系统！",
      link: "Bio-link|生物连接",
      trade: names[v.k],
      vote: globalNames[v.k],
      sync: syn[v.k],
      save: "Revived|救援成功",
    }[v.type];
    msg = [a?.name, t(label), b?.name].filter(Boolean).map(escape).join(" · ");
    if (v.type === "join" && a?.o.length)
      msg += " · " + t(combos[a.combo.at(-1)] || names[a.o[0].k]);
    if (
      v.type === "sync" ||
      v.type === "link" ||
      v.type === "save" ||
      v.type === "trade"
    ) {
      const chip = (q) =>
        q
          ? '<b style="color:' +
            (/^#[0-9a-f]{6}$/i.test(q.color) ? q.color : "#aaffef") +
            '">' +
            escape(q.name) +
            "</b>"
          : "";
      msg =
        (v.type === "trade" ? t("Gene Exchange · |基因交换 · ") : "") +
        t(label) +
        "!  " +
        chip(a) +
        (b ? " × " + chip(b) : "");
    }
    if (last !== w.key + "/" + v.id) {
      last = w.key + "/" + v.id;
      sound(
        v.type === "sync"
          ? [
              "arc",
              "bite",
              "dash",
              "toxin",
              "spawn",
              "level",
              "burst",
              "combo",
            ][v.k]
          : { save: "rescue", join: "join", vote: "event" }[v.type] || "grow",
      );
    }
  } else if (!list.length && w.t < 5)
    msg = t(
      "You're the first lifeform. Waiting for other species…|你是这片海域的第一个生命体。其他物种正在赶来……",
    );
  set($("#alert"), msg);
  $("#status").innerText =
    p.hp <= 0
      ? t("Core · Stay near allies |细胞核 · 靠近队友 ") +
        Math.round(((p.rescue || 0) / 3) * 100) +
        "%"
      : w.rally > w.t
        ? t("Stay close · Shields |靠近队友 · 回盾 ") +
          Math.ceil(w.rally - w.t) +
          "s"
        : w.global
          ? t(globalNames[w.global.k]) +
            " " +
            Math.ceil(w.global.end - w.t) +
            "s"
          : "";
}
export function result(w) {
  let list = Object.values(w.p),
    sum = (k) => list.reduce((n, p) => n + (p[k] || 0), 0);
  return (
    "<div class=final><small>LIFE UNLEASHED　 /　 " +
    Math.floor(w.t) +
    "s</small><h2>" +
    t(
      w.result === "win"
        ? "Evolution Complete!|进化成功！"
        : "Extinction Event|物种灭绝",
    ) +
    "</h2><canvas width=1440 height=400 id=photo></canvas><div>" +
    [
      sum("kills"),
      Math.round(sum("damage")),
      sum("eaten"),
      sum("exchanges"),
      w.comboCount,
      w.saved || 0,
      w.peak,
      w.bestChain || 0,
    ]
      .map(
        (v, i) =>
          t(
            [
              "Kills|击杀",
              "Damage|伤害",
              "Eaten|吞噬",
              "Trades|交换",
              "Synergies|协同",
              "Saves|救援",
              "Peak brood|子代峰值",
              "Best chain|最高连锁",
            ][i],
          ) +
          " " +
          v,
      )
      .join("　") +
    "</div><small>" +
    t(
      "Lv · Damage · Kills · Saves · Healing · Combos · Synergies|等级 · 伤害 · 击杀 · 救援 · 治疗 · 组合 · 协同",
    ) +
    "</small>" +
    list
      .map(
        (p) =>
          '<div style="color:' +
          p.color +
          '">' +
          escape(p.name) +
          "　" +
          t(
            p.rescues
              ? "The Life Saver|救援专家"
              : p.assists > 4
                ? "Team Battery|团队充电宝"
                : p.born > 10
                  ? "Broodmother|虫群之母"
                  : p.combo.includes(0)
                    ? "Human Blender|生物绞肉机"
                    : p.combo.length >= 3
                      ? "Genetic Disaster|基因灾难"
                      : p.damage === Math.max(...list.map((q) => q.damage))
                        ? "Apex Predator|顶级掠食者"
                        : p.hp > 0
                          ? "Last Survivor|最后的生命"
                          : "Darwin’s Nightmare|达尔文的噩梦",
          ) +
          "　" +
          [
            p.l,
            Math.round(p.damage),
            p.kills,
            p.rescues,
            Math.round(p.healing),
            p.combo.length,
            p.assists,
          ].join(" / ") +
          "</div>",
      )
      .join("") +
    "<div class=row>" +
    btn("saveTeam", "Save photo|保存合照") +
    (room.isHost
      ? btn("again", "Play Again|原班再战", "main") +
        btn("lobby", "Lobby|返回房间")
      : "") +
    btn("quick", "Quick play|重新匹配") +
    btn("home", "Home|主菜单") +
    "</div><small id=score></small></div>"
  );
}
export function photo(w) {
  let canvas = $("#photo");
  if (!canvas) return;
  let b = canvas.getContext("2d"),
    list = Object.values(w.p),
    width = 1440 / list.length;
  b.fillStyle = "#052039";
  b.fillRect(0, 0, 1440, 400);
  list.forEach((p, i) => {
    b.save();
    b.translate(width * (i + 0.5), 172);
    let z = Math.min(0.57, width / 710);
    b.scale(z, z);
    b.translate(-1200, -480);
    portrait(b, { ...p, age: now, a: 0.3 * Math.sin(now + i) });
    b.restore();
    b.fillStyle = p.color;
    b.font = "bold 26px Arial";
    b.textAlign = "center";
    b.fillText(p.name, width * (i + 0.5), 372, width - 12);
  });
  $("#score").innerText = t(
    net.scoreState === "ok"
      ? "Score submitted|成绩已提交"
      : "Local results|本地结算",
  );
}

export async function refreshRooms() {
  const target = $("#roomResults"),
    button = $("#refreshRooms");
  if (!target || button.disabled || document.hidden) return;
  button.disabled = true;
  if (!target.children.length)
    target.textContent = t("Searching…|正在获取公开房间…");
  let timeout;
  try {
    const rooms = await Promise.race([
      net.publicRooms(),
      new Promise((_, reject) => {
        timeout = setTimeout(() => reject(Error("timeout")), 9000);
      }),
    ]);
    if (!target.isConnected) return;
    $("#roomCount").textContent = rooms.length;
    const list =
      rooms
        .map(
          (r, i) => `<div class="roomEntry">
 <div class="colony" aria-hidden="true">${Array.from({ length: Math.min(r.maxPlayers, 6) }, (_, j) => '<i class="' + (j < r.playerCount ? "occupied" : "") + '"></i>').join("")}</div>
 <div class="roomTitle"><strong>${escape(r.title)}</strong><small>#${escape(r.roomCode)}</small></div>
 <span>${r.playerCount} / ${r.maxPlayers}</span>
 <button id="enterRoom${i}" data-code="${escape(r.roomCode)}" ${r.full ? "disabled" : 'class="main"'}>${t(r.full ? "Full|已满" : "Join|加入")}</button></div>`,
        )
        .join("") ||
      `<div class="emptyRooms"><strong>${t("No public rooms yet|暂时没有公开房间")}</strong><p>${t("Create one for others to join, or try quick play.|创建公开房等待队友，或直接快速匹配。")}</p></div>`;
    if (target.lastList !== list) {
      target.innerHTML = list;
      target.lastList = list;
    }
    $("#listInfo").textContent = t(
      "Updates every 8s · Join to check eligibility|每 8 秒更新 · 进入时确认能否中途加入",
    );
  } catch {
    if (!target.isConnected) return;
    target.lastList = "";
    target.textContent = t(
      "Unable to load rooms. Refresh or use a room code.|房间列表加载失败，请刷新或输入房间码。",
    );
    $("#roomCount").textContent = "";
    $("#listInfo").textContent = t("Network unavailable|网络暂不可用");
  } finally {
    clearTimeout(timeout);
    button.disabled = false;
  }
}
