import { mountGameOverlay } from "@iuiu-game/ui";
import { createGameClient, createInterpolator } from "@iuiu-game/sdk";
import cfg from "../iuiu.config.json";
import { world } from "./world.js";
import { choose, draft, auto, pick } from "./genes.js";
import { admit, action, setup } from "./team.js";
import { encode, decode } from "./wire.js";
function platform() {
  try {
    return createGameClient(cfg);
  } catch {
    return null;
  }
}
export const sdk = platform(),
  version = __DEV__ ? "EGW05D" : "EGW05",
  metrics = {
    up: 0,
    down: 0,
    rtt: 0,
    inputs: 0,
    frames: 0,
    last: 0,
    retries: 0,
    delay: 0,
    jitter: false,
  };
export let room,
  me = "self",
  round,
  connected = true,
  settings = {},
  scoreState = "";
export const members = () => room?.players.filter((v) => v.connected) || [];
const now = () => performance.now();
let repairing = false,
  resumeSince = 0;
let orders = 0,
  sent = 0,
  latest = 0,
  parts = {},
  cache = {},
  force = true,
  run,
  offTime = 0,
  onError,
  started,
  previousHost,
  waiting = 0,
  requestAt = 0,
  phaseAt = 0;
export function startScore(multi) {
  run = null;
  scoreState = "";
  if (
    !sdk ||
    __DEV__ ||
    !navigator.onLine ||
    (multi && (!connected || round?.result || round?.p[me]?.age > 2))
  )
    return;
  let board = multi ? "coop" : "global";
  run = {
    board,
    token: guest()
      .then(() => sdk.leaderboards.startRun(board))
      .catch(() => null),
  };
}
export async function finishScore(p, w) {
  if (__DEV__) return;
  let entry = run;
  run = null;
  scoreState = "local";
  if (
    !entry ||
    !navigator.onLine ||
    !connected ||
    p.age < 1 ||
    w.debug ||
    (w.online && !w.teamPlayed)
  )
    return;
  let data = await entry.token;
  if (!data?.token) return;
  let score = Math.floor(
    p.age * 5 +
      p.kills * 30 +
      p.l * 50 +
      (w.result === "win" ? 1500 : 0) +
      (w.online
        ? (p.assists || 0) * 48 +
          (p.rescues || 0) * 280 +
          (p.healing || 0) * 2 +
          Math.sqrt(p.damage || 0) * 4
        : 0),
  );
  let res = await sdk.leaderboards.submit(entry.board, score, {
    runToken: data.token,
  });
  if (res.accepted && !res.flagged) scoreState = "ok";
}
export function quit() {
  let r = room;
  resumeSince = 0;
  room = null;
  overlay?.setRoom(null);
  motion.clear();
  r?.leave();
  me = "self";
  round = null;
  settings = {};
  connected = true;
  run = null;
  parts = {};
  cache = {};
  latest = orders = waiting = offTime = sent = 0;
  force = true;
  previousHost = null;
  history.replaceState({}, "", location.pathname);
}
function state(patch) {
  Object.assign(settings, patch);
  room.setRoomState(patch);
}
export function toggleLate() {
  if (room?.isHost) state({ late: !settings.late });
}
export function lobby() {
  if (!room?.isHost) return;
  round = null;
  state({
    phase: "lobby",
    time: 0,
    auto: false,
    quick: false,
    returned: true,
    roster: [],
  });
}
export function begin() {
  if (
    !room?.isHost ||
    !connected ||
    (round && !round.result) ||
    members().length < (settings.public ? 1 : 2)
  )
    return;
  round = world(members().map((v) => v.playerId));
  round.key = Date.now();
  setup(round, members());
  cache = {};
  force = true;
  state({
    phase: "play",
    key: round.key,
    time: 0,
    roster: Object.keys(round.p),
  });
  sync([]);
}
function act(w, p, cmd) {
  if (!p || p.off || w.result) return;
  if (cmd.type === "move") {
    let { x, y } = cmd;
    if (!Number.isFinite(x + y)) return;
    let l = Math.max(1, Math.hypot(x, y));
    p.input = {
      x: x / l,
      y: y / l,
      dash: p.input.dash || !!cmd.dash,
      q: p.input.q || !!cmd.q,
    };
    p.afk = 0;
    return;
  }
  if (w.online && action(w, p, cmd)) return;
  if (p.hp <= 0 || !p.choices.length) return;
  let timer = p.timer;
  if (
    cmd.type === "exclude" &&
    p.ban.length < 2 &&
    cmd.k < 24 &&
    p.choices.includes(cmd.k)
  ) {
    p.ban.push(cmd.k);
    draft(p);
    p.timer = timer;
  }
  if (cmd.type === "pick") choose(p, cmd);
  if (cmd.type === "auto") auto(p);
  if (cmd.type === "roll" && p.free && p.choices[0] < 24) {
    p.free--;
    draft(p);
    p.timer = timer;
  }
}
function send(name, data, id) {
  let r = room;
  if (!r?.connected) return;
  metrics.up += JSON.stringify(data).length + name.length;
  let emit = () => {
    if (room === r && r.connected) r.emit(name, data, id);
  };
  if (__DEV__ && (metrics.delay || metrics.jitter))
    setTimeout(emit, metrics.delay + (metrics.jitter ? Math.random() * 65 : 0));
  else emit();
}
export function command(w, cmd) {
  if (!room || room.isHost) act(w, w.p[me], cmd);
  else send("intent", { ...cmd, seq: ++orders, key: w.key }, room.hostPlayerId);
}
export const prediction = { x: 0, y: 0 };
export function input(w, x, y, dash, q) {
  prediction.x = x;
  prediction.y = y;
  if (!room || room.isHost || dash || q || now() - sent >= 55) {
    if (room && !room.isHost) metrics.inputs++;
    command(w, { type: "move", x, y, dash, q });
    sent = now();
  }
}
function valid(r, quick) {
  let s = r.state;
  if (s.version !== version || s.mode !== "coop" || (quick && !s.public))
    return "version";
  if (quick && s.returned && s.phase === "lobby") return "busy";
  if (s.phase === "end") return "ended";
  if (
    s.phase === "play" &&
    (!s.late || s.time >= 270) &&
    !s.roster?.includes(r.myPlayerId)
  )
    return "busy";
  if (s.phase === "play" && r.isHost) return "expired";
}
let signingIn,
  overlay,
  menuVisible = true,
  locale,
  hostedReady;
async function identity(displayName) {
  if (!hostedReady && window.iuiu?.getSession) {
    try {
      const session = await Promise.race([
        window.iuiu.getSession(),
        new Promise((resolve) => setTimeout(resolve, 2500)),
      ]);
      if (session?.token && session.player) sdk.auth.hydrateSession(session);
    } catch {}
  }
  hostedReady = true;
  const session = await sdk.auth.ensureSession({ displayName });
  if (!overlay) {
    try {
      overlay = mountGameOverlay(sdk, {
        position: "bottom-right",
        tabs: ["profile", "friends", "leaderboard"],
        leaderboardBoard: "global",
        locale,
        visible: menuVisible,
        themeTokens: { accent: "#82ffe1" },
      });
      if (room) overlay.setRoom(room);
    } catch {}
  }
  return session;
}
export function showSocial(menu, zh) {
  // Use one SDK HUD tied to this game's lobby, outside the combat controls.
  window.iuiu?.setOverlayVisible?.(false);
  menuVisible = menu;
  locale = zh ? "zh-CN" : "en";
  if (overlay) {
    overlay.setLocale(locale);
    overlay.setVisible(menu);
    if (!menu) overlay.close();
  }
}
const motion = new Map();
let motionKey;
export function smooth(key, a, dt) {
  if (motionKey !== key) {
    motion.clear();
    motionKey = key;
  }
  let interp = motion.get(a.id);
  if (!interp) {
    interp = createInterpolator(
      { x: a.x, y: a.y },
      { smoothSpeed: 16, snapDistance: 420 },
    );
    motion.set(a.id, interp);
  }
  const prev = interp.getCurrent();
  const step = dt * (Math.hypot(prev.x - a.x, prev.y - a.y) > 80 ? 29 / 16 : 1);
  interp.push({ x: a.x, y: a.y });
  const { x, y } = interp.sample(step);
  a.rx = x;
  a.ry = y;
  return 1 - Math.exp(-16 * step);
}
export async function progress(save = false) {
  if (__DEV__ || !navigator.onLine) return;
  await guest();
  for (let attempt = 0; attempt < 2; attempt++) {
    const slot = await sdk.storage.get("evolution");
    const data = slot.data || {};
    const best = JSON.parse(localStorage.evoBest || "[0,0,0]").map((v, i) =>
      Math.max(v, Number(data.best?.[i]) || 0),
    );
    localStorage.evoBest = JSON.stringify(best);
    const genome = [
      ...new Set([
        ...JSON.parse(localStorage.evoGenome || "[]"),
        ...(Array.isArray(data.genome) ? data.genome : []),
      ]),
    ];
    localStorage.evoGenome = JSON.stringify(genome);
    if (!save) return;
    try {
      await sdk.storage.set(
        "evolution",
        { best, genome },
        { expectedVersion: slot.version || 0 },
      );
      return;
    } catch (e) {
      if (attempt) throw e;
    }
  }
}

export async function guest() {
  if (signingIn) return signingIn;
  if (!sdk) throw Error("offline");
  let nick =
    localStorage.evoNick ||
    pick(["Wobbly", "Turbo", "Tiny", "Cosmic", "Spicy", "Jolly"]) +
      pick(["Krill", "Squid", "Puff", "Blob", "Manta", "Polyp"]) +
      Math.floor(Math.random() * 100);
  return (signingIn = identity(nick).finally(() => {
    signingIn = null;
  }));
}
export async function publicRooms() {
  await guest();
  const prefix = version + " · ";
  return (await sdk.rooms.listPublic())
    .filter(
      (v) => v.isPublic && v.name?.startsWith(prefix) && v.playerCount > 0,
    )
    .map((v) => ({
      ...v,
      title: v.name.slice(prefix.length),
      full: v.playerCount >= v.maxPlayers,
    }))
    .sort(
      (a, b) =>
        Number(a.full) - Number(b.full) ||
        b.playerCount - a.playerCount ||
        a.roomCode.localeCompare(b.roomCode),
    );
}
async function find(options, signal) {
  let quick = options.quick,
    session = await guest(),
    nick = localStorage.evoNick;
  if (
    localStorage.evoNick &&
    session.player.isGuest &&
    session.player.displayName !== nick
  )
    await sdk.auth.updateProfile({ displayName: nick });
  if (signal.aborted) return;
  let params = { autoReconnect: true };
  if (options.code) return sdk.rooms.join(options.code, params);
  if (quick) {
    {
      let rooms = (await sdk.rooms.listPublic()).filter(
        (v) =>
          v.isPublic &&
          v.name.startsWith(version + " · ") &&
          v.playerCount > 0 &&
          v.playerCount < v.maxPlayers,
      );
      rooms.sort(
        (a, b) =>
          Math.abs(3 - a.playerCount) - Math.abs(3 - b.playerCount) ||
          a.roomCode.localeCompare(b.roomCode),
      );
      for (let v of rooms.slice(0, 5)) {
        if (signal.aborted) return;
        if (now() - started > 3300) break;
        try {
          let r = await sdk.rooms.join(v.roomCode, params);
          if (!valid(r, true)) return r;
          r.leave();
        } catch {}
      }
    }
  }
  if (signal.aborted) return;
  options.created = true;
  let s = {
    version,
    mode: "coop",
    phase: "lobby",
    name: options.name || "Pelagic Sea",
    public: quick || !!options.public,
    max: options.max || 6,
    auto: quick || !!options.auto,
    quick: !!quick,
    late: options.late !== false,
    time: 0,
  };
  return sdk.rooms.create(
    {
      name: version + " · " + s.name,
      isPublic: s.public,
      maxPlayers: s.max,
      metadata: { version, mode: s.mode },
      initialState: s,
    },
    params,
  );
}
function request() {
  if (!room || room.isHost || now() - requestAt < 350) return;
  requestAt = now();
  send("need", { key: settings.key }, room.hostPlayerId);
}
function reconcile() {
  if (!room?.isHost || !round || round.result || !connected) return;
  let active = members();
  for (let p of Object.values(round.p))
    if (!active.some((v) => v.playerId === p.id) && !p.off) {
      p.off = Date.now();
      p.input = {};
      force = true;
    }
  for (let v of active) {
    let p = round.p[v.playerId];
    if (p) {
      if (p.off) {
        p.off = 0;
        p.input = {};
        force = true;
      }
      continue;
    }
    if (!settings.late || round.t >= 270 || round.boss) {
      send("denied", "busy", v.playerId);
      continue;
    }
    admit(round, v);
    force = true;
  }
}
export async function join(options, fail, signal) {
  started = now();
  let r = await find(options, signal);
  if (signal.aborted) {
    r?.leave();
    return;
  }
  let bad = valid(r, options.quick);
  if (bad) {
    r.leave();
    throw Error(bad);
  }
  attach(r, options, fail);
  if (options.created && options.quick)
    converge(r, signal, fail).catch(() => {});
}
// Two guests can finish listing before either room is visible. Only the larger code moves.
async function converge(r, signal, fail) {
  await new Promise((f) => setTimeout(f, 300));
  let eligible = () =>
    !signal.aborted &&
    room === r &&
    r.isHost &&
    members().length === 1 &&
    (!round || (round.t < 3 && !round.p[me].o.length));
  if (!eligible()) return;
  let list = await sdk.rooms.listPublic();
  let v = list
    .filter(
      (v) =>
        v.isPublic &&
        v.name.startsWith(version + " · ") &&
        v.roomCode < r.roomCode &&
        v.playerCount === 1,
    )
    .sort((a, b) => a.roomCode.localeCompare(b.roomCode))[0];
  if (!eligible() || !v) return;
  let target = await sdk.rooms.join(v.roomCode, { autoReconnect: true });
  if (!eligible() || valid(target, true) || !target.state.quick) {
    target.leave();
    return;
  }
  quit();
  attach(target, { quick: true }, fail);
}
function attach(r, options, fail) {
  room = r;
  overlay?.setRoom(r);
  me = r.myPlayerId;
  onError = fail;
  settings = { ...r.state };
  waiting = now();
  connected = true;
  requestAt = -1000;
  history.replaceState({}, "", "?room=" + encodeURIComponent(r.roomCode));
  function listen(name, fn) {
    r.on(name, (msg, id) => {
      if (room !== r || id === me) return;
      metrics.down += JSON.stringify(msg ?? null).length + name.length;
      fn(msg, id);
    });
  }
  listen("intent", (cmd, id) => {
    if (
      !r.isHost ||
      !round ||
      cmd?.key !== round.key ||
      !round.p[id] ||
      !Number.isSafeInteger(cmd.seq) ||
      cmd.seq <= round.p[id].seq
    )
      return;
    round.p[id].seq = cmd.seq;
    act(round, round.p[id], cmd);
  });
  listen("denied", (s, id) => {
    if (id === r.hostPlayerId) fail(s);
  });
  listen("need", (_, id) => {
    if (r.isHost && round) {
      reconcile();
      force = true;
      if (round.result) sync([]);
    }
  });
  listen("echo", (t, id) => {
    if (typeof t === "number") send("pong", t, id);
  });
  listen("pong", (t) => {
    if (typeof t === "number") metrics.rtt = Math.round(now() - t);
  });
  listen("frame", (msg, id) => {
    if (
      id !== r.hostPlayerId ||
      r.isHost ||
      !msg ||
      msg.i <= latest ||
      msg.n > 80 ||
      !Number.isInteger(msg.j) ||
      msg.j < 0 ||
      msg.j >= msg.n ||
      typeof msg.d !== "string" ||
      settings.phase === "lobby"
    )
      return;
    let { i, j, n, d, full } = msg;
    if (!full && i !== latest + 1) {
      request();
      return;
    }
    if (Object.keys(parts).length > 5) {
      parts = {};
      request();
    }
    let arr = (parts[i] ??= []);
    arr[j] = d;
    if (arr.filter(Boolean).length !== n) return;
    try {
      let w = decode(arr.join(""), round);
      if (!w.p[me] || w.key !== settings.key) {
        request();
        return;
      }
      round = w;
      orders = Math.max(orders, w.p[me].seq || 0);
      latest = i;
      metrics.frames++;
      metrics.last = now();
      resumeSince = 0;
      parts = {};
      waiting = 0;
    } catch {
      request();
    }
  });
  r.onStateChange((s) => {
    if (room !== r) return;
    settings = { ...s };
    if (s.phase === "lobby") {
      round = null;
      latest = 0;
      parts = {};
    } else if (s.key !== round?.key) {
      latest = 0;
      parts = {};
      waiting = now();
      request();
    }
  });
  r.onHostChange((id, host) => {
    if (room !== r || previousHost === id) return;
    previousHost = id;
    latest = 0;
    parts = {};
    cache = {};
    force = true;
    if (host && round) {
      resumeSince = 0;
      for (let p of Object.values(round.p)) {
        p.input = {};
        p.seq = 0;
      }
      reconcile();
      sync([]);
    } else if (!host) request();
  });
  r.onPlayersChange(() => {
    if (room === r) reconcile();
  });
  r.onStatusChange((s) => {
    if (room !== r) return;
    connected = s === "connected";
    if (!connected) {
      offTime ||= now();
      if (s === "reconnecting") metrics.retries++;
    } else {
      offTime = 0;
      force = true;
      setTimeout(() => {
        if (room === r) {
          request();
          reconcile();
        }
      }, 300);
    }
  });
  r.setMyState({ ready: !!options.quick, seeking: !!options.quick, version });
  request();
}
let pingAt = 0;
export async function recover() {
  if (!room || repairing) return;
  let old = room;
  repairing = true;
  connected = false;
  offTime ||= now();
  resumeSince ||= now();
  metrics.retries++;
  old.leave();
  try {
    let r = await sdk.rooms.join(old.roomCode, { autoReconnect: true });
    if (room !== old) {
      r.leave();
      return;
    }
    if (r.state.key !== round?.key && r.state.phase === "play") {
      round = null;
    }
    previousHost = null;
    latest = 0;
    parts = {};
    metrics.last = now();
    attach(r, {}, onError);
  } catch {
    if (room === old)
      setTimeout(() => {
        if (room === old) recover();
      }, 1400);
  } finally {
    repairing = false;
  }
}

export function poll() {
  if (!room) return;
  if (!navigator.onLine) {
    connected = false;
    offTime ||= now();
  }
  if (resumeSince && now() - resumeSince > 30000) {
    onError("offline");
    return;
  }
  if (!connected) {
    if (offTime && now() - offTime > 30000) onError("offline");
    else if (
      navigator.onLine &&
      offTime &&
      now() - offTime > 5200 &&
      !repairing
    )
      recover();
    return;
  }
  if (now() > pingAt) {
    pingAt = now() + 2000;
    let target = members().find((p) => p.playerId !== me);
    if (target) send("echo", now(), target.playerId);
  }
  if (
    room.isHost &&
    round &&
    round.result &&
    now() - metrics.last > 2000 &&
    members().length > 1
  )
    sync([]);
  if (settings.phase === "lobby" && room.isHost && !round) {
    if (
      (settings.public &&
        !settings.returned &&
        members().some((p) => p.state.seeking) &&
        !settings.quick) ||
      (settings.quick && (members().length >= 4 || now() - started >= 3400)) ||
      (settings.auto && !settings.quick && members().length >= 2)
    )
      begin();
  }
  if (!round && settings.phase !== "lobby") {
    request();
    if (waiting && now() - waiting > 12000) onError("expired");
  }
  if (round && !round.result && !room.isHost && now() - metrics.last > 1500) {
    request();
    if (now() - metrics.last > 3600) recover();
  }
}
export function sync(events) {
  if (!room?.isHost || !round || !room.connected) return;
  let done = !!round.result;
  if (done || now() > phaseAt || (force && members().length > 1)) {
    phaseAt = now() + 3000;
    state({
      phase: done ? "end" : "play",
      time: Math.floor(round.t),
      roster: Object.keys(round.p),
      key: round.key,
    });
  }
  if (members().length < 2) {
    force = false;
    return;
  }
  let i = (cache.i = (cache.i || 0) + 1),
    full = force || done || i % 20 === 0;
  force = false;
  let s = encode(round, events, cache, full),
    n = Math.ceil(s.length / 6800);
  for (let j = 0; j < n; j++)
    send("frame", { i, j, n, full, d: s.slice(j * 6800, (j + 1) * 6800) });
  metrics.frames++;
  metrics.last = now();
}
