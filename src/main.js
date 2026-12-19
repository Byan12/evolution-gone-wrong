import { world, step } from "./world.js";
import { PI, h, delta } from "./genes.js";
import { zh, t, swap, combos } from "./text.js";
import { c, W, H, time } from "./paint.js";
import { scene, effect, showcase, camera } from "./scene.js";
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
import { opt, save, unlock, sound } from "./audio.js";
import { flags, showLab } from "./lab.js";
import * as ui from "./ui.js";
const modal = $("dialog"),
  aside = $("aside");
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
function close() {
  dialog = "";
  modal.close();
  modal.innerHTML = "";
}
function open(id) {
  dialog = id;
  modal.innerHTML =
    id === "connecting"
      ? t("Connecting…|连接中…") + btn("cancel", "Cancel|取消")
      : ["boost", "move", "exclude"].includes(id)
        ? options(player(), id) + btn("close", "Back|返回")
        : ui.dialogBody(id, player());
  modal.showModal();
  modal.scrollTop = 0;
  if (id === "codex") ui.codexIcons();
  resetInput();
}
function failure(s) {
  close();
  toast(
    s === "busy"
      ? "Round in progress|已开局"
      : s === "host"
        ? "Host left the room|房主已离开"
        : "Cannot join. Check code or connection.|加入失败，请检查房间码和网络。",
  );
  open("online");
}
async function connect(code) {
  close();
  pending = new AbortController();
  const controller = pending;
  const timeout = setTimeout(() => {
    if (!room) {
      controller.abort();
      failure();
    }
  }, 25000);
  open("connecting");
  try {
    await net.join(code, failure, controller.signal);
    if (!controller.signal.aborted) close();
  } catch (e) {
    if (!controller.signal.aborted) failure(e.message);
  } finally {
    clearTimeout(timeout);
  }
}
function leave() {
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
  if (__DEV__ && solo && !solo.result) showLab(solo, reset);
}
document.addEventListener("click", async (e) => {
  let id = e.target.closest("button")?.id;
  if (!id) return;
  unlock();
  let p = player();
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
    case "lang":
      swap();
      if (dialog) open(dialog);
      break;
    case "close":
      close();
      break;
    case "cancel":
      pending.abort();
      close();
      break;
    case "solo":
      reset();
      break;
    case "again":
    case "start":
      if (!room) reset();
      else if (net.members().length >= 2) net.begin();
      else toast("Need two players|至少需要两人");
      break;
    case "home":
      leave();
      break;
    case "create":
      connect();
      break;
    case "join": {
      let code = $("#code").value.trim().toUpperCase();
      if (code) connect(code);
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
    case "lab":
      lab();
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
    opt[el.id] = el.type === "checkbox" ? el.checked : +el.value;
    save();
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
  if ($(".pad b")) $(".pad b").style.transform = "";
}
window.onblur = resetInput;
document.onvisibilitychange = resetInput;
window.onkeydown = (e) => {
  if (e.target.tagName === "INPUT") return;
  if (e.code === "F2" && __DEV__) {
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
window.onkeyup = (e) => keys.delete(e.code);
window.onpointerdown = (e) => {
  unlock();
  if (screen !== "play" || dialog) return;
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
function track(w, p) {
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
      sound("grow");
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
      sound("combo");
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
      ? net.members().map((v) => v.playerId + v.isHost)
      : "",
  ].join("/");
  if (k === key) return;
  if (dialog && ["move", "exclude", "boost"].includes(dialog)) close();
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
  uiTime = 0;
}
let uiTime = 0;
function frame(ms) {
  const dt = Math.min(0.1, (ms - then) / 1000);
  then = ms;
  time(ms / 1000);
  slow -= dt;
  shock = Math.max(0, shock - dt * 24);
  const w = game(),
    p = player();
  if (w && p) {
    track(w, p);
    if (!w.result) {
      if (!p.choices.length && !dialog) input(w);
      else net.input(w, 0, 0, false, false);
      const simulate = room
        ? room.isHost
        : !dialog && !dbg.paused && !p.choices.length;
      if (simulate) {
        let rate = room ? 1 : dbg.speed;
        if (!room && slow > 0) rate *= 0.35;
        clock += dt * rate;
        while (clock >= 1 / 60) {
          step(w);
          clock -= 1 / 60;
        }
      }
      for (let ev of w.fx) {
        effect(ev);
        sound(ev.k);
        if (ev.k === "hurt" || ev.n > 35) shock = 5;
        if (ev.n > 60 && !room) slow = Math.max(slow, 0.056);
      }
      if (room?.isHost) {
        netEvents.push(...w.fx);
        if (ms - lastState > 135 || w.result) {
          net.sync(netEvents);
          lastState = ms;
          netEvents = [];
        }
      }
      w.fx.length = 0;
    }
  }
  render(w, p);
  if (!w) showcase();
  else if (w.result) showcase(p);
  else {
    if (room && !room.isHost) {
      const view = { ...w, p: {} };
      for (let a of Object.values(w.p)) {
        let f = Math.min(1, dt * 17);
        a.rx = (a.rx ?? a.x) * (1 - f) + a.x * f;
        a.ry = (a.ry ?? a.y) * (1 - f) + a.y * f;
        a.ra = (a.ra ?? a.a) + delta(a.a - (a.ra ?? a.a)) * f;
        view.p[a.id] = { ...a, x: a.rx, y: a.ry, a: a.ra };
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
if (__DEV__) window.evoWorld = game;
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
if (code) connect(code);
