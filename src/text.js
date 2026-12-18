export let zh = localStorage.evoLang
  ? localStorage.evoLang === "zh"
  : navigator.language.startsWith("zh");
export function swap() {
  zh = !zh;
  localStorage.evoLang = zh ? "zh" : "en";
}
export const t = (x) => x.split("|")[+zh] ?? x;
const lines = (s) => s.split("\n");
export const names = lines(`Bone Spike|骨刺
Fangs|尖牙
Devouring Maw|巨颚
Tentacle|触手
Electric Organ|放电器官
Venom Gland|毒腺
Jet Organ|喷射器
Rotary Joint|旋转关节
Carapace|甲壳
Regen Tissue|再生组织
Mitosis Core|分裂核心
Brood Sac|产卵器
Gigantism|巨型化
Dwarfism|微型化
Hypermetabolism|疯狂代谢
Mirror Mutation|镜像复制`);
export const desc =
  lines(`Ram prey with a rigid spine. Dash for 2.7× damage.|用骨刺冲撞猎物，冲刺伤害 2.7 倍。
Bite enemies in a forward cone. Cuts faster with each level.|自动撕咬前方敌人，强化加快咬合。
Pull in small prey and eat them to recover health.|向内吸引并吞下小型猎物，恢复生命。
Snatch food and drag prey into biting range.|抓住营养，把猎物拖回嘴边。
Discharge a burst into nearby enemies.|周期放电，追击周围目标。
Spit venom that spreads into lingering toxic pools.|向敌人喷出毒弹，留下扩散毒雾。
Mount behind to accelerate. Angle it to spin.|装在尾部推进，偏置产生旋转。
Rotate all mounts. Slice through a swarm with spikes.|驱动挂载环旋转，配合骨刺切割。
Block 63% of damage on the covered side.|覆盖方向减伤 63%。
Regrow tissue, 2.5× faster out of combat.|持续恢复生命，脱战后效率 2.5 倍。
Bud off temporary hunters with an inherited attack.|分裂出继承一种攻击的临时分身。
Lay eggs that hatch into a hunting swarm.|产卵孵化，子代会主动捕猎。
Size +60%, health +50%, speed −15%. Replaces dwarfism.|体型 +60%，生命 +50%，速度 −15%。覆盖微型化。
Size −35%, health −20%, speed +35%. Replaces gigantism.|体型 −35%，生命 −20%，速度 +35%。覆盖巨型化。
Attack +60%. Lose 0.83 HP/s, heal 5 on a kill.|攻速 +60%，每秒失血 0.83，击杀回 5。
Copy up to three organs to the far side of your body.|在身体对侧复制至多三个器官。`);
export const combos = lines(`Biological Blender|生物绞肉机
Thunder Jellyfish|雷电水母
Abyssal Devourer|深渊吞噬者
Plague Mother|瘟疫母体`);
export const enemies = lines(`Plankton|浮游细胞
Skitter|胆小虫
Hunter|猎食虫
Charger|冲锋虫
Toxic Floater|毒囊虫
The First Predator|原初捕食者`);
export const rarity = [
  "Common|普通",
  "Rare|稀有",
  "Epic|史诗",
  "Mutation|畸变",
];
export const perk = lines(`Longer, then serrated + bleed|延长，三级锯齿流血
Faster, then tearing + bleed|加速，三级附加撕裂
Larger suction cone|扩大吸力区
Longer reach and heavier grip|延长抓取范围并增伤
+1 chained target|多连锁一个目标
Longer range and stronger venom|毒弹增伤并延长射程
Stronger thrust and torque|推力和扭矩提高
Faster rotation|提高转速
Wider arc and +8% block|扩大覆盖面，减伤再加8%
+0.7 HP/s|每秒多恢复0.7
Faster budding, stronger clones|分裂加速，分身增伤
More eggs, stronger hatchlings|产卵加速，子代增伤`);
