let master,
  ui,
  phase = 0,
  moving = false,
  voices = 0,
  ctx,
  fx,
  music,
  water,
  buffer,
  beat = 0;
export const opt = JSON.parse(localStorage.evoOpt || "null") || {
  music: 0.16,
  water: 0.23,
  fx: 0.5,
  numbers: false,
  shake: false,
  flash: false,
};
for (let [k, v] of Object.entries({
  master: 0.8,
  ui: 0.55,
  mute: false,
  quality: "auto",
  intensity: 0.85,
}))
  opt[k] ??= v;
let prev = "",
  last = 0;
export function score(w, p) {
  phase = !w ? 0 : w.result ? 5 : w.boss ? 4 : w.t > 250 ? 3 : w.t > 85 ? 2 : 1;
  moving = !!p && Math.hypot(p.vx, p.vy) > 70;
  let id = String(w?.key) + phase;
  if (id !== prev) {
    beat = 0;
    prev = id;
  }
  if (p && p.hp > 0 && p.hp < p.max * 0.25 && performance.now() - last > 1400) {
    sound("alarm");
    last = performance.now();
  }
}
export function save() {
  localStorage.evoOpt = JSON.stringify(opt);
  if (ctx) {
    master.gain.setTargetAtTime(
      opt.mute ? 0 : opt.master,
      ctx.currentTime,
      0.03,
    );
    for (let [bus, key] of [
      [ui, "ui"],
      [music, "music"],
      [water, "water"],
      [fx, "fx"],
    ])
      bus.gain.setTargetAtTime(opt[key], ctx.currentTime, 0.04);
  }
}
function tone(hz, end, len, wave, gain, offset = 0, out = fx) {
  if (!ctx || voices >= (out === fx ? 32 : 48)) return;
  voices++;
  let a = ctx.currentTime + offset,
    g = ctx.createGain(),
    o;
  if (wave === "water") {
    o = ctx.createBufferSource();
    o.buffer = buffer;
    o.loop = true;
    let b = ctx.createBiquadFilter();
    b.type = "bandpass";
    b.frequency.setValueAtTime(hz, a);
    b.frequency.exponentialRampToValueAtTime(end, a + len);
    o.connect(b).connect(g);
  } else {
    o = ctx.createOscillator();
    o.type = wave;
    o.frequency.setValueAtTime(hz, a);
    o.frequency.exponentialRampToValueAtTime(end, a + len);
    o.connect(g);
  }
  g.connect(out);
  g.gain.setValueAtTime(0.0001, a);
  g.gain.exponentialRampToValueAtTime(gain, a + 0.017);
  g.gain.exponentialRampToValueAtTime(0.0001, a + len);
  o.onended = () => voices--;
  o.start(a);
  o.stop(a + len);
}
export function unlock() {
  if (typeof AudioContext === "undefined") return;
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  ctx = new AudioContext();
  buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = buffer.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  master = ctx.createGain();
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -13;
  limiter.knee.value = 8;
  limiter.ratio.value = 16;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.18;
  master.connect(limiter).connect(ctx.destination);
  const channel = () => {
    let g = ctx.createGain();
    g.connect(master);
    return g;
  };
  ui = channel();
  music = channel();
  fx = channel();
  water = channel();
  save();
  setInterval(() => {
    if (ctx.state !== "running") return;
    let n = beat++,
      root = [146.83, 130.81, 110, 98, 73.42, 146.83][phase],
      step = [4, 4, 3, 2, 1, 8][phase];
    if (n % step === 0) {
      let f =
        root *
        2 **
          ([0, 7, 14, 10, 3, 12, 7, 17, 14, 7, 5, 12, 3, 10, 7, 2][
            Math.floor(n / step) % 16
          ] /
            12);
      tone(f, f * 0.997, 3.1, "sine", 0.16, 0, music);
      tone(f * 2, f * 2.003, 2, "triangle", 0.047, 0.12, music);
      if (phase >= 2 && phase < 5)
        tone(root * 1.7, root * 0.49, 0.36, "sine", 0.29, 0, music);
    }
    if (n % 8 === 0) {
      tone(root / 2, root * 0.495, 5, "sine", 0.28, 0, music);
      tone(130, 380, 4, "water", 0.4, 0, water);
    }
    if (moving) tone(310, 105, 0.64, "water", 0.26, 0, water);
  }, 340);
}
const table = {
  click: [510, 820, 0.11],
  alarm: [105, 69, 0.4],
  cut: [2350, 177, 0.24],
  jet: [740, 120, 0.3],
  join: [390, 780, 0.48],
  down: [246, 87, 0.67],
  rescue: [230, 920, 0.85],
  armor: [980, 331, 0.23],
  rare: [332, 1328, 0.89],
  hidden: [196, 1568, 1.45],
  event: [88, 660, 0.75],
  devour: [180, 510, 0.34],
  eat: [315, 810, 0.16],
  hurt: [140, 41, 0.35],
  dash: [1200, 85, 0.59],
  grow: [195, 832, 1],
  bite: [690, 92, 0.12],
  hit: [383, 66, 0.15],
  grab: [213, 70, 0.4],
  arc: [1700, 330, 0.24],
  toxin: [690, 213, 0.35],
  burst: [252, 43, 0.43],
  level: [395, 790, 0.46],
  combo: [174, 698, 1.35],
  boss: [94, 24, 2],
  win: [261, 525, 1.1],
  loss: [246, 42, 1.4],
  wave: [93, 463, 0.58],
  spawn: [163, 323, 0.36],
};
let played = {},
  streak = {};
export function sound(k) {
  if (
    !ctx ||
    !table[k] ||
    ctx.currentTime - played[k] <
      ({ eat: 0.125, hit: 0.17, burst: 0.21, cut: 0.16, arc: 0.17 }[k] || 0.09)
  )
    return;
  streak[k] =
    ctx.currentTime - played[k] < 0.65 ? Math.min(7, (streak[k] || 0) + 1) : 0;
  played[k] = ctx.currentTime;
  let [a, b, d] = table[k];
  if (k === "eat" || k === "burst") {
    a *= 1 + streak[k] * 0.056;
    b *= 1 + streak[k] * 0.056;
  }
  let detune = 0.96 + Math.random() * 0.08;
  a *= detune;
  b *= detune;
  if (k === "click") {
    tone(a, b, d, "sine", 0.15, 0, ui);
    return;
  }
  if (k === "win" || k === "loss")
    (k === "win" ? [0, 4, 7, 12, 16, 19] : [0, -2, -5, -9, -12]).forEach(
      (n, i) => {
        let f = 262 * 2 ** (n / 12);
        tone(f, f * 0.999, 1.8, "triangle", 0.28, i * 0.22, music);
      },
    );
  tone(
    a,
    b,
    d,
    k === "arc"
      ? "sawtooth"
      : ["bite", "armor", "cut"].includes(k)
        ? "triangle"
        : "sine",
    (k === "eat" ? 0.115 : k === "hit" || k === "burst" ? 0.08 : 0.14) *
      (1 + Math.random() * 0.15),
  );
  tone(a * 3, b * 1.6, d * 0.92, "water", k === "dash" ? 0.84 : 0.31);
  if (d > 0.42)
    for (let i = 1; i < 4; i++)
      tone(a * (1 + i * 0.25), b * (1 + i * 0.25), d, "sine", 0.12, i * 0.1);
}
