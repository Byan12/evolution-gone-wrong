import { adapt } from "./depth.js";
import * as historyView from "./history.js";
import { inspect } from "./scene.js";
import * as social from "./social.js";
import { networkLab } from "./networkLab.js";
import { mount as testMount } from "./genes.js";
import { prompt as testPrompt, globalEvent as testGlobal } from "./team.js";
import { spawn as testSpawn, food as testFood, world, step } from "./world.js";
import { PI, h, delta } from "./genes.js";
import { zh, t, swap, combos } from "./text.js";
import { c, W, H, time, resize } from "./paint.js";
import { dissolve, scene, effect, showcase, camera } from "./scene.js";
import {
  seen,
  options,
  icons,
  btn,
  $,
  edit,
  paintEditor,
  select,
  selection,
} from "./editor.js";
import * as net from "./online.js";
import { room, me, round } from "./online.js";
import { opt, save, unlock, sound, score } from "./audio.js";
import { flags, showLab } from "./lab.js";
import * as ui from "./ui.js";
const modal = $("dialog"),
  aside = $("aside");
let searchStart = 0;
let solo = null,
  screen = "",
  key = "",
  dialog = "",
  done = 0,
  oldLevel = 0,
  oldGenes = "",
  oldCombos = [],
  pending,
  clock = 0,
  slow = 0,
  shock = 0,
  then = 0,
  lastState = 0,
  frames = 0,
  fpsTime = 0,
  netEvents = [],
  toastTimer,
  notice = 0;
let dbg = __DEV__ ? flags : { speed: 1 };
const keys = new Set();
const game = () => (room ? round : solo),
  player = () => game()?.p[me];
function toast(text) {
  $("output").textContent = t(text);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("output").textContent = ""), 2200);
}
let roomTimer;
function close() {
  clearInterval(roomTimer);
  dialog = "";
  modal.close();
  modal.innerHTML = "";
}
function open(id) {
  clearInterval(roomTimer);
  dialog = id;
  modal.innerHTML =
    id === "connecting"
      ? social.search()
      : ["boost", "move", "exclude"].includes(id)
        ? options(player(), id) + btn("close", "Back|返回")
        : ui.dialogBody(id, player());
  modal.showModal();
  modal.scrollTop = 0;
  if (id === "online") {
    social.refreshRooms();
    roomTimer = setInterval(social.refreshRooms, 8000);
  }
  if (id === "codex") ui.codexIcons();
  resetInput();
}
let retryCode;
function failure(s = "") {
  retryCode = room?.roomCode;
  pending?.abort();
  leave();
  dialog = "error";
  let msg =
    {
      version: "Incompatible room|版本不兼容",
      busy: "Late joins closed|已停止中途加入",
      ended: "Round ended|对局已结束",
      expired: "Room expired|房间已过期",
      offline: "Connection lost|连接已断开",
    }[s] ||
    (/full|capacity/i.test(s)
      ? "Room full|房间已满"
      : /not found|404|invalid/i.test(s)
        ? "Room not found|房间不存在"
        : "Cannot connect. Check the room code and network.|连接失败，请检查房间码或网络。");
  modal.innerHTML =
    "<h2>" +
    t(msg) +
    "</h2>" +
    (retryCode
      ? btn("retry", "Retry|重新连接", "main")
      : btn("quick", "Retry|重新匹配", "main")) +
    btn("online", "Room lobby|房间大厅") +
    btn("createRoom", "Create room|创建房间") +
    btn("solo", "Solo|单机") +
    btn("home", "Home|返回主菜单");
  modal.showModal();
}
async function connect(options) {
  if (dialog === "connecting") return;
  leave();
  searchStart = performance.now();
  pending = new AbortController();
  let c = pending;
  open("connecting");
  let timeout = setTimeout(() => {
    if (!c.signal.aborted) failure("offline");
  }, 18000);
  try {
    await net.join(options, failure, c.signal);
    if (!c.signal.aborted) close();
  } catch (e) {
    if (!c.signal.aborted) failure(e.message);
  } finally {
    clearTimeout(timeout);
  }
}
function leave() {
  pending?.abort();
  close();
  net.quit();
  solo = null;
  aside.className = "";
  aside.innerHTML = "";
  key = "";
  $("output").textContent = "";
  edit.k = -1;
}
function reset() {
  leave();
  solo = world();
  solo.key = Date.now();
  camera.x = camera.y = 0;
  camera.z = 1;
  if (__DEV__) Object.assign(flags, { paused: false, speed: 1 });
}
function install(custom) {
  let p = player();
  if (!p?.choices.length || (!custom && edit.k < 0)) return;
  net.command(game(), { ...(custom || selection(p)), type: "pick" });
  edit.k = -1;
}
function lab() {
  if (__DEV__ && room) {
    networkLab();
    return;
  }
  if (__DEV__ && solo && !solo.result) showLab(solo, reset);
}
document.addEventListener("click", async (e) => {
  let id = e.target.closest("button")?.id;
  if (!id) return;
  unlock();
  sound("click");
  if (historyView.action(id)) return;
  if (id.startsWith("enterRoom") && dialog === "online") {
    connect({ code: e.target.closest("button").dataset.code });
    return;
  }
  let p = player();
  let match = id.match(/^(vote|plan|trade|upgrade|ping)(\d+)$/);
  if (match) {
    if (dialog === "signals") close();
    if (room && round)
      net.command(round, {
        type: match[1] === "upgrade" ? "trade" : match[1],
        up: match[1] === "upgrade",
        i: +match[2],
        id: round.prompt?.id,
      });
    return;
  }
  if (id.startsWith("link-")) {
    net.command(round, { type: "link", target: id.slice(5) });
    return;
  }
  if (/^move[0-9]/.test(id)) {
    close();
    let o = p.o.find((o) => o.id === +id.slice(4));
    if (o) select(p, o.k, o.id);
    return;
  }
  if (/^ban[0-9]/.test(id)) {
    close();
    net.command(game(), { type: "exclude", k: +id.slice(3) });
    return;
  }
  if (/^up[0-9]/.test(id)) {
    let [index, path] = id.slice(2).split("-").map(Number);
    close();
    install({ k: edit.k, mode: "boost", index, path });
    return;
  }
  if (id.startsWith("pick")) {
    let k = +id.slice(4);
    if (k >= 24) install({ k });
    else select(p, k);
    return;
  }
  switch (id) {
    case "skipGuide":
      ui.tutorial(false);
      break;
    case "tutorial":
      ui.tutorial(true);
      key = "";
      close();
      break;
    case "turn":
      inspect.angle += PI / 4;
      break;
    case "zoom":
      inspect.zoom = inspect.zoom >= 1.6 ? 0.8 : inspect.zoom + 0.3;
      break;
    case "full":
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        toast("Fullscreen unavailable|当前浏览器不支持全屏");
      }
      break;
    case "retry":
      connect({ code: retryCode });
      break;
    case "publicCreate":
      open("createRoom");
      $("#opt0").checked = true;
      $("#roomName").select();
      break;
    case "refreshRooms":
      social.refreshRooms();
      break;
    case "hallQuick":
    case "quick":
      connect({ quick: true });
      break;

    case "auto":
    case "unlink":
    case "wake":
      net.command(round, { type: id });
      break;
    case "rename":
      localStorage.evoNick = $("#nickText").value.trim().slice(0, 18);
      close();
      break;
    case "leader":
      open(id);
      social.ranks("global");
      break;
    case "coop":
    case "global":
      social.ranks(id);
      break;
    case "lobby":
      net.lobby();
      break;
    case "late":
      net.toggleLate();
      break;
    case "ready":
      room.setMyState({
        ready: !net.members().find((v) => v.playerId === me)?.state.ready,
      });
      break;
    case "share":
      try {
        if (navigator.share) await navigator.share({ url: location.href });
        else await navigator.clipboard.writeText(location.href);
        toast("Shared / copied|已分享或复制");
      } catch {
        toast(location.href);
      }
      break;
    case "saveTeam": {
      let a = document.createElement("a");
      a.download = "ChaosTogether.png";
      a.href = $("#photo").toDataURL();
      a.click();
      break;
    }
    case "lang":
      swap();
      if (dialog) open(dialog);
      break;
    case "close":
      close();
      break;
    case "cancel":
      leave();
      break;
    case "solo":
      reset();
      break;
    case "again":
    case "start":
      if (!room) reset();
      else if (net.settings.public || net.members().length >= 2) net.begin();
      else toast("Need two players|至少需要两人");
      break;
    case "home":
      leave();
      break;
    case "create":
      connect({
        name: $("#roomName").value.trim(),
        max: +$("#max").value,
        public: $("#opt0").checked,
        late: $("#opt1").checked,
        auto: $("#opt2").checked,
      });
      break;
    case "join": {
      let code = $("#code").value.trim().toUpperCase();
      if (code) connect({ code });
      else $("#code").focus();
      break;
    }
    case "copy":
      try {
        await navigator.clipboard.writeText(location.href);
        toast("Copied|已复制");
      } catch {
        toast(location.href);
      }
      break;

    case "undo":
      edit.k = -1;
      break;
    case "rotate":
      edit.d += PI / 8;
      break;
    case "install":
      install();
      break;
    case "export":
      ui.exportImage(game(), p);
      break;
    case "roll":
      net.command(game(), { type: "roll" });
      break;
    case "dash":
    case "q":
      break;
    default:
      open(id);
  }
});
modal.oninput = (e) => {
  let el = e.target;
  if (el.id in opt) {
    opt[el.id] =
      el.id === "quality"
        ? el.value
        : el.type === "checkbox"
          ? el.checked
          : +el.value;
    save();
    if (el.id === "quality") resize();
  }
};
modal.oncancel = (e) => {
  e.preventDefault();
  pending?.abort();
  close();
};
let dash = false,
  q = false,
  joy = null,
  ax = 0,
  ay = 0;
function resetInput() {
  keys.clear();
  joy = null;
  ax = ay = 0;
  dash = q = false;
  if ($(".pad b")) {
    $(".pad b").style.transform = "";
    $(".pad").style.cssText = "";
  }
}
addEventListener("resize", resetInput);
window.visualViewport?.addEventListener("resize", resize);
document.addEventListener("contextmenu", (e) => {
  if (!e.target.closest("input")) e.preventDefault();
});
window.onblur = resetInput;
document.onvisibilitychange = resetInput;
window.onkeydown = (e) => {
  unlock();
  if (e.target.id === "code" && e.key === "Enter" && !e.isComposing) {
    e.preventDefault();
    $("#join").click();
    return;
  }
  if (["INPUT", "SELECT"].includes(e.target.tagName)) return;
  if (e.code === "Tab" && room && screen === "play") {
    e.preventDefault();
    if (!dialog) open("signals");
    return;
  }
  if (__DEV__ && e.code === "F2") {
    e.preventDefault();
    lab();
    return;
  }
  if (e.code === "Escape" && !dialog && game()) {
    e.preventDefault();
    open("pause");
    return;
  }
  if (dialog) return;
  if (e.code === "KeyR") edit.d += PI / 8;
  if (e.code === "Space") {
    e.preventDefault();
    if (!e.repeat) dash = true;
  }
  if (e.code === "KeyQ" && !e.repeat) q = true;
  keys.add(e.code);
};
window.onkeyup = (e) => {
  keys.delete(e.code);
  if (e.code === "Tab" && dialog === "signals") close();
};
window.onpointerdown = (e) => {
  unlock();
  slow = 0;
  if (screen !== "play" || dialog || e.target.closest("aside")) return;
  let b = e.target.closest("button");
  if (b) {
    if (b.id === "dash") dash = true;
    if (b.id === "q") q = true;
    return;
  }
  if (e.clientX < W * 0.68 && !joy && !e.target.closest("aside")) {
    joy = { id: e.pointerId, x: e.clientX, y: e.clientY };
    let a = $(".pad");
    if (a) {
      a.style.left = e.clientX - a.offsetWidth / 2 + "px";
      a.style.top = e.clientY - a.offsetHeight / 2 + "px";
    }
  }
};
window.onpointermove = (e) => {
  if (joy?.id !== e.pointerId) return;
  let x = e.clientX - joy.x,
    y = e.clientY - joy.y,
    l = Math.max(h(x, y), 43);
  ax = x / l;
  ay = y / l;
  if ($(".pad b"))
    $(".pad b").style.transform =
      "translate(" + ax * 28 + "px," + ay * 28 + "px)";
};
window.onpointerup = window.onpointercancel = (e) => {
  if (joy?.id === e.pointerId) {
    joy = null;
    ax = ay = 0;
    if ($(".pad")) {
      $(".pad").style.cssText = "";
      $(".pad b").style.cssText = "";
    }
  }
};
function input(w) {
  let down = (a, b) => +(keys.has(a) || keys.has(b));
  net.input(
    w,
    ax + down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft"),
    ay + down("KeyS", "ArrowDown") - down("KeyW", "ArrowUp"),
    dash,
    q,
  );
  dash = q = false;
}
let victoryAt = 0,
  prevHP,
  prevEvent,
  lastStage = 0;
function track(w, p) {
  if (prevHP > 0 && p.hp <= 0) sound("down");
  prevHP = p.hp;
  if (w.event >= 0 && prevEvent !== w.event) sound("event");
  prevEvent = w.event;
  let stage = w.en.find((e) => e.k === 5)?.stage || 0;
  if (stage && stage !== lastStage) {
    toast(
      t(
        [
          "",
          "The First One · Target its back|原初生命 · 绕后攻击",
          "Mimicry · Your organs copied|拟态 · 已复制器官",
          "Frenzy · Core exposed|狂暴 · 核心暴露",
        ][stage],
      ),
    );
    sound("boss");
    effect({ k: "wave", x: p.x, y: p.y, c: "#ff8e74" });
  }
  lastStage = stage;
  if (notice !== w.key) {
    notice = w.key;
    oldLevel = 1;
    oldCombos = [];
    oldGenes = "";
    netEvents = [];
    net.startScore(w.online);
  }
  let discoveries = [
    ...p.o
      .filter((o) => !o.temp)
      .flatMap((o) => [
        "g" + o.k,
        ...(o.path ? ["b" + o.k + "-" + o.path] : []),
      ]),
    ...p.m.map((k) => "g" + k),
    ...p.combo.map((i) => "c" + i),
  ].join(",");
  if (p.recorded !== discoveries) {
    p.recorded = discoveries;
    if (discoveries)
      localStorage.evoGenome = JSON.stringify([
        ...new Set([...seen(), ...discoveries.split(",")]),
      ]);
  }
  if (p.l > oldLevel) {
    sound("level");
    oldLevel = p.l;
  }
  const genes = p.o.map((o) => o.id + ":" + o.lv + ":" + o.path).join();
  if (genes !== oldGenes) {
    oldGenes = genes;
    if (genes) {
      sound(p.m.length && p.l % 5 === 0 ? "rare" : "grow");
      effect({ k: "wave", x: p.x, y: p.y, c: "#85ffdf" });
    }
  }
  for (let i of p.combo)
    if (!oldCombos.includes(i)) {
      toast(
        (i >= 12 ? "✧ ✧ ✧  " : "") +
          p.combo
            .filter((v) => !oldCombos.includes(v))
            .map((v) => t(combos[v]))
            .join(" + "),
      );
      sound(i >= 12 ? "hidden" : "combo");
      if (i >= 12) {
        sound("win");
        for (let j = 0; j < 8; j++)
          effect({
            k: "burst",
            x: p.x + Math.cos(j * 0.785) * 86,
            y: p.y + Math.sin(j * 0.785) * 86,
            c: "#ce95ff",
          });
      }
      slow = i >= 12 ? 1.2 : 0.65;
      effect({ k: "wave", x: p.x, y: p.y, c: "#ffd585" });
      if (!room)
        localStorage.evoFound = JSON.stringify([
          ...new Set([...JSON.parse(localStorage.evoFound || "[]"), i]),
        ]);
    }
  oldCombos = [...p.combo];
  if (w.result && done !== w.key) {
    done = w.key;
    victoryAt = performance.now();
    sound(w.result);
    net.finishScore(p, w).catch(() => {});
    if (!room) {
      const best = JSON.parse(localStorage.evoBest || "[0,0,0]");
      localStorage.evoBest = JSON.stringify(
        [p.l, Math.floor(p.age), p.kills].map((n, i) => Math.max(n, best[i])),
      );
      localStorage.evoSpecies = JSON.stringify({ l: p.l, o: p.o, m: p.m });
    }
    aside.className = "";
    aside.innerHTML = "";
  }
}
function render(w, p) {
  if (
    p &&
    !(edit.move && p.moves && p.choices.length) &&
    !p.choices.includes(edit.k)
  )
    edit.k = -1;
  let next = !w
    ? room
      ? "lobby"
      : "menu"
    : w.result
      ? "result"
      : p.choices.length
        ? edit.k < 0
          ? "choose"
          : "edit"
        : "play";
  let k = [
    next,
    zh,
    w?.key,
    edit.k,
    p?.choices,
    p?.moves,
    p?.ban,
    room && next === "lobby"
      ? [
          net.settings.phase,
          net.settings.late,
          net.connected,
          net.members().map((v) => v.playerId + v.isHost + v.state.ready),
        ]
      : "",
  ].join("/");
  if (k === key) return;
  if (dialog && ["move", "exclude", "boost", "signals"].includes(dialog))
    close();
  if (next === "play" && screen === "lobby") close();
  if (next !== screen) {
    resetInput();
    if (next === "edit" || next === "choose") $("output").textContent = "";
    if (next === "result" || screen === "choose" || screen === "edit") close();
  }
  key = k;
  screen = next;
  if (next === "choose" || next === "edit")
    ui.overlay(p, install, () => toast("Aim for a socket|请指向膜上的挂点"));
  else $("#ui").innerHTML = next === "play" ? ui.hud() : ui[next](w, p);
  if (next === "result")
    $("#ui").insertAdjacentHTML("beforeend", historyView.markup());
  uiTime = 0;
}
let uiTime = 0,
  lastMeal = -1;
function frame(ms) {
  const dt = Math.min(0.1, (ms - then) / 1000);
  if (then && adapt(ms - then, !!(round?.team && round.size > 3))) resize();
  then = ms;
  time(ms / 1000);
  slow -= dt;
  shock = Math.max(0, shock - dt * 24);
  net.poll();
  const matchTime = $("#matchTime");
  if (matchTime) {
    const message =
      Math.max(0, Math.floor((ms - searchStart) / 1000)) +
      "s　 ·　" +
      net.members().length +
      " / " +
      (net.settings.max || 6);
    if (matchTime.textContent !== message) matchTime.textContent = message;
  }
  const w = game(),
    p = player();
  score(w, p);
  if (w && p) {
    track(w, p);
    if (p.meal && lastMeal !== p.meal.t) {
      lastMeal = p.meal.t;
      sound("devour");
      if (p.meal.first)
        toast("First prey · Energy absorbed|首次捕食 · 能量回流");
    }
    if (!w.result) {
      if (!p.choices.length && !dialog) input(w);
      else net.input(w, 0, 0, false, false);
      const simulate = room
        ? room.isHost && net.connected
        : !dialog && !dbg.paused && !p.choices.length;
      if (simulate) {
        let rate = room
          ? __DEV__ && !net.settings.public
            ? net.metrics.testSpeed || 1
            : 1
          : dbg.speed;
        if (!room && slow > 0 && !opt.flash) rate *= 0.35;
        clock += dt * rate;
        while (clock >= 1 / 60) {
          step(w);
          clock -= 1 / 60;
        }
      }
      for (let ev of w.fx) {
        effect(ev);
        sound(
          ev.k === "eat" && ev.c === "#ffe78c"
            ? "devour"
            : ev.k === "hurt" && p.o.some((o) => o.k === 8)
              ? "armor"
              : ev.k,
        );
        if (ev.k === "hurt" || ev.n > 35) shock = 5;
        if (ev.n > 60 && !room) slow = Math.max(slow, 0.056);
      }
      if (room?.isHost) {
        netEvents.push(...w.fx);
        if (ms - lastState >= 96 || w.result) {
          net.sync(netEvents);
          lastState = ms;
          netEvents = [];
        }
      }
      w.fx.length = 0;
    }
  }
  if (w && p) historyView.record(w, p);
  render(w, p);
  if (!w) showcase();
  else if (w.result) {
    if (!historyView.show(ms)) {
      if (w.remains && ms - victoryAt < 1150) {
        dissolve(w.remains, Math.max(0, (ms - victoryAt) / 1150));
      } else showcase(p);
    }
    if (w.team) social.photo(w);
    else if ($("#score"))
      $("#score").innerText = t(
        net.scoreState === "ok"
          ? "Score submitted|成绩已提交"
          : "Local results|本地结算",
      );
  } else {
    if (room && !room.isHost) {
      const view = { ...w, p: {} };
      for (let a of Object.values(w.p)) {
        let f =
          1 -
          Math.exp(
            -dt *
              (Math.hypot((a.rx ?? a.x) - a.x, (a.ry ?? a.y) - a.y) > 80
                ? 29
                : 16),
          );
        a.rx = (a.rx ?? a.x) * (1 - f) + a.x * f;
        a.ry = (a.ry ?? a.y) * (1 - f) + a.y * f;
        a.ra = (a.ra ?? a.a) + delta(a.a - (a.ra ?? a.a)) * f;
        let lead = Math.min(
          0.15,
          (performance.now() - net.metrics.last) / 1000 +
            Math.min(0.065, (net.metrics.rtt || 90) / 2000),
        );
        view.p[a.id] = {
          ...a,
          x: a.rx + (a.id === me ? net.prediction.x * 170 : a.vx) * lead,
          y: a.ry + (a.id === me ? net.prediction.y * 170 : a.vy) * lead,
          a: a.ra,
        };
      }
      scene(view, view.p[me], opt, {}, opt.shake ? 0 : shock);
    } else scene(w, p, opt, room ? {} : dbg, opt.shake ? 0 : shock);
    if (screen === "edit") {
      c.fillStyle = "#001226e6";
      c.fillRect(0, 0, W, H);
      paintEditor(p);
    }
    if (ms - uiTime > 85) {
      if (screen === "choose") icons(p);
      ui.update(w, p);
      if (w.team) social.update(w, p);
      uiTime = ms;
    }
    if (__DEV__) {
      frames++;
      if (ms - fpsTime > 850) {
        if ($("#perf"))
          $("#perf").textContent =
            Math.round((1000 * frames) / (ms - fpsTime)) +
            " FPS · " +
            (w.en.length + w.kids.length + w.food.length);
        frames = 0;
        fpsTime = ms;
      }
    }
  }
  requestAnimationFrame(frame);
}
if (__DEV__) {
  window.evoWorld = game;
  window.evoNet = net;
  window.evoTools = {
    mount: testMount,
    spawn: testSpawn,
    food: testFood,
    prompt: testPrompt,
    globalEvent: testGlobal,
  };
}
if (__DEV__)
  window.inspectEvo = () => {
    let w = game();
    return (
      w && {
        t: w.t,
        en: w.en.length,
        people: Object.values(w.p).map((p) => [
          p.x,
          p.y,
          p.a,
          p.l,
          p.o.map((o) => [o.k, o.a, o.d]),
        ]),
        kids: w.kids.length,
      }
    );
  };
requestAnimationFrame(frame);
const code = new URLSearchParams(location.search).get("room");
if (code) connect({ code });
// Guest initialization is independent of rendering and never gates solo play.
if (!code && navigator.onLine) net.guest().catch(() => {});
