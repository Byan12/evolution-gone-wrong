import { createGameClient } from "@iuiu-game/sdk";
import cfg from "../iuiu.config.json";
import { world } from "./world.js";
import { choose, draft, clamp, dist } from "./genes.js";
export const sdk = createGameClient(cfg);
export let room,
  me = "self",
  round,
  connected = true;
export const members = () => room?.players.filter((p) => p.connected) || [];
let serial = 0,
  latest = 0,
  orders = 0,
  fragments = {},
  onError,
  run = null,
  lastMove = "",
  sent = 0;
export function startScore(multi) {
  if (__DEV__) return;
  const board = multi ? "coop" : "global";
  run = { board, token: sdk.leaderboards.startRun(board).catch(() => null) };
}
export async function finishScore(p, w) {
  if (__DEV__ || !run) return;
  let { board, token } = run;
  run = null;
  let data = await token;
  if (data?.token && p.age > 0)
    await sdk.leaderboards.submit(
      board,
      Math.floor(p.age * 5) +
        p.kills * 30 +
        p.l * 50 +
        (w.result === "win" ? 1500 : 0),
      { runToken: data.token },
    );
}
export function quit() {
  room?.leave();
  room = null;
  me = "self";
  round = null;
  connected = true;
  serial = latest = orders = 0;
  fragments = {};
  lastMove = "";
  run = null;
  history.replaceState({}, "", location.pathname);
}
export function begin() {
  if (!room?.isHost || members().length < 2) return;
  round = world(members().map((v) => v.playerId));
  for (let v of members()) round.p[v.playerId].name = v.displayName;
  round.key = Date.now();
  room.setRoomState({ playing: true });
  sync([]);
}
export function act(p, cmd) {
  if (!p || p.hp <= 0) return;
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
  } else if (p.choices.length) {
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
    if (cmd.type === "roll" && p.free && p.choices[0] < 24) {
      p.free--;
      draft(p);
      p.timer = timer;
    }
  }
}
export function command(w, cmd) {
  if (!room || room.isHost) act(w.p[me], cmd);
  else
    room.emit(
      "intent",
      { ...cmd, seq: ++orders, key: w.key },
      room.hostPlayerId,
    );
}
export function input(w, x, y, dash, q) {
  const sig = x + "," + y;
  if (
    !room ||
    room.isHost ||
    dash ||
    q ||
    (sig !== lastMove && performance.now() - sent > 48) ||
    performance.now() - sent > 350
  ) {
    command(w, { type: "move", x, y, dash, q });
    lastMove = sig;
    sent = performance.now();
  }
}
export async function join(code, fail, signal) {
  let r = code
    ? await sdk.rooms.join(code)
    : await sdk.rooms.create({
        name: "Evolution",
        maxPlayers: 6,
        isPublic: false,
      });
  if (signal.aborted) {
    r.leave();
    return;
  }
  if (r.state.playing) {
    r.leave();
    throw Error("busy");
  }
  room = r;
  me = r.myPlayerId;
  onError = fail;
  history.replaceState({}, "", "?room=" + r.roomCode);
  r.on("intent", (cmd, id) => {
    if (
      room !== r ||
      !r.isHost ||
      !round ||
      cmd?.key !== round.key ||
      !round.p[id] ||
      !Number.isSafeInteger(cmd.seq) ||
      cmd.seq <= round.p[id].seq
    )
      return;
    round.p[id].seq = cmd.seq;
    act(round.p[id], cmd);
  });
  r.on("snap", (v, id) => {
    if (room !== r || id !== r.hostPlayerId || r.isHost || !v || v.i <= latest)
      return;
    const parts = (fragments[v.i] ??= []);
    parts[v.j] = v.data;
    if (parts.filter(Boolean).length !== v.n) return;
    let w = JSON.parse(parts.join(""));
    latest = v.i;
    for (let key in fragments) if (+key <= latest) delete fragments[key];
    if (!w.p[me]) {
      quit();
      fail("busy");
      return;
    }
    const prev = round;
    w.food = w.food.map(([x, y, n, id]) => ({ x, y, n, id }));
    if (prev?.key === w.key) {
      for (let p of Object.values(w.p)) {
        let old = prev.p[p.id];
        if (old) {
          p.rx = old.rx ?? old.x;
          p.ry = old.ry ?? old.y;
          p.ra = old.ra ?? old.a;
          for (let organ of p.o) {
            let v = old.o.find((v) => v.id === organ.id);
            if (v) {
              Object.assign(v, organ);
              p.o[p.o.indexOf(organ)] = v;
            }
          }
        }
      }
      w.fx.push(...prev.fx);
    }
    round = w;
  });
  r.onStatusChange((s) => {
    if (room === r) connected = s === "connected";
  });
  r.onHostChange((id, isMe) => {
    if (room === r && round && !round.result && isMe && latest) {
      quit();
      fail("host");
    }
  });
  r.onPlayersChange(() => {
    if (room === r && round && r.isHost)
      for (let p of Object.values(round.p))
        if (!members().some((v) => v.playerId === p.id)) p.input = {};
  });
}
export function sync(events) {
  if (!room?.isHost || !round || !room.connected) return;
  const players = Object.values(round.p);
  let w = {
    ...round,
    fx: events.slice(-24),
    food: round.food
      .filter((v) => players.some((p) => dist(v, p) < 880))
      .map((v) => [Math.round(v.x), Math.round(v.y), v.n, v.id]),
  };
  let data = JSON.stringify(w, (k, v) =>
    [
      "locks",
      "prev",
      "input",
      "stats",
      "hits",
      "hunt",
      "flock",
      "last",
      "recorded",
      "base",
      "safe",
      "tick",
    ].includes(k)
      ? undefined
      : typeof v === "number"
        ? Math.round(v * 100) / 100
        : v,
  );
  const n = Math.ceil(data.length / 6800);
  serial++;
  for (let j = 0; j < n; j++)
    room.emit("snap", {
      i: serial,
      j,
      n,
      data: data.slice(j * 6800, (j + 1) * 6800),
    });
}
