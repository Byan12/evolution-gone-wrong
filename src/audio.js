let ctx,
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
export function save() {
  localStorage.evoOpt = JSON.stringify(opt);
  if (ctx) {
    music.gain.value = opt.music;
    water.gain.value = opt.water;
    fx.gain.value = opt.fx;
  }
}
function tone(hz, end, len, wave, gain, offset = 0, out = fx) {
  if (!ctx) return;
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
  o.start(a);
  o.stop(a + len);
}
export function unlock() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return;
  }
  ctx = new AudioContext();
  buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = buffer.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const channel = () => {
    let g = ctx.createGain();
    g.connect(ctx.destination);
    return g;
  };
  music = channel();
  fx = channel();
  water = channel();
  save();
  setInterval(() => {
    if (ctx.state !== "running") return;
    let f = [110, 165, 220, 277, 196, 147, 123, 185][beat++ % 8];
    tone(f, f * 0.991, 4, "sine", 0.24, 0, music);
    tone(90, 320, 3, "water", 0.49, 0, water);
    tone(51, 46, 4, "sine", 0.25, 0, water);
  }, 1550);
}
const table = {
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
  if (!ctx || !table[k] || ctx.currentTime - played[k] < 0.09) return;
  streak[k] =
    ctx.currentTime - played[k] < 0.65 ? Math.min(7, (streak[k] || 0) + 1) : 0;
  played[k] = ctx.currentTime;
  let [a, b, d] = table[k];
  if (k === "eat" || k === "burst") {
    a *= 1 + streak[k] * 0.12;
    b *= 1 + streak[k] * 0.12;
  }
  tone(a, b, d, k === "arc" ? "sawtooth" : "sine", 0.19);
  tone(a * 3, b * 1.6, d * 0.92, "water", k === "dash" ? 0.84 : 0.31);
  if (d > 0.42)
    for (let i = 1; i < 4; i++)
      tone(a * (1 + i * 0.25), b * (1 + i * 0.25), d, "sine", 0.12, i * 0.1);
}
