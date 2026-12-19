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
Bone Blade|骨刃
Needle Launcher|骨针发射器
Acid Sac|酸液囊
Spore Launcher|孢子发射器
Leech|吸血口器
Thorn Tissue|荆棘组织
Slime Gland|黏液腺
Photosynthetic Organ|光合作用器官
Parasite Injector|寄生器
Burst Spore|爆裂孢子
Branching Tissue|分支组织
Gravity Organ|引力器官
Gigantism|巨型化
Dwarfism|微型化
Hypermetabolism|疯狂代谢
Mirror Mutation|镜像复制
Dual Core|双核生命
Overbreeding|过度繁殖
Unstable Genome|不稳定基因
Endless Growth|无尽生长`);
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
Sweep across an arc, hitting multiple prey.|弧形挥斩，同时切割多个敌人。
Fire a rapid volley of aimed needles.|自动瞄准，快速发射骨针。
Melt frontal armor with corrosive pools.|喷射酸液，腐蚀区域内的护甲。
Homing spores detonate on contact.|追踪孢子，命中时范围爆炸。
Drain a nearby target to heal.|吸取附近敌人的生命。
Fire spines when hit. Fits armor.|受击发射骨刺，可装在甲壳上。
Leave a trail that slows movement and turns.|移动留下黏液，减速并限制转向。
Heal and earn XP in green light. Stay still for more.|绿光区回血并获得有限经验，静止更快。
Marked prey may return as allies.|标记普通敌人，死亡时有概率转化为友军。
Explode on damage or offspring death.|受伤或子代死亡时爆炸。
Grow two swaying attachment points.|长出两个可继续挂载的分支。
Pull prey and food into a focal point.|定向吸引猎物和营养。
Size +60%, health +50%, speed −15%. Replaces dwarfism.|体型 +60%，生命 +50%，速度 −15%。覆盖微型化。
Size −35%, health −20%, speed +35%. Replaces gigantism.|体型 −35%，生命 −20%，速度 +35%。覆盖巨型化。
Attack +60%. Lose 0.83 HP/s, heal 5 on a kill.|攻速 +60%，每秒失血 0.83，击杀回 5。
Copy up to three organs to the far side of your body.|在身体对侧复制至多三个器官。
Revive once at 40% health. Mass +20%.|首次死亡恢复40%生命，质量+20%。
Double brood cap, faster hatching. Damage −20%.|孵化加速，上限翻倍，本体伤害−20%。
A different temporary organ every 20s.|每20秒替换一个临时器官。
Grow with each kill. Lose agility.|击杀增长生命和体型，灵活性下降。`);
export const combos = lines(`Biological Blender|生物绞肉机
Thunder Jellyfish|雷电水母
Abyssal Devourer|深渊吞噬者
Plague Mother|瘟疫母体
Flesh Reaper|血肉收割者
Thorn Fortress|荆棘堡垒
Volatile Swarm|自爆虫群
Supersonic Hunter|超音速猎手
Walking Forest|移动森林
Singularity Beast|黑洞巨兽
Alien Matriarch|异形寄生母体
Electromagnetic Marsh|电磁沼泽
ELDRITCH OVERLORD|远古支配者
PERPETUAL ORGANISM|永动生命
WORLD EATER|世界吞噬者`);
export const enemies = lines(`Plankton|浮游细胞
Skitter|胆小虫
Hunter|猎食虫
Charger|冲锋虫
Toxic Floater|毒囊虫
THE FIRST ONE|原初生命
Armored Crawler|装甲虫
Splitter|分裂虫
Clinger|寄生虫
Shock Jelly|电击水母
Mimic|模仿者`);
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
More eggs, stronger hatchlings|产卵加速，子代增伤
Wider sweep|扩大挥砍扇区
Pierce → triple shot|穿透 → 三连射
Stronger acid|强化腐蚀
Faster blooms|加速发射
Heal more|提高吸血
More spines|强化反击
Wider trail|拓宽轨迹
Faster growth|提高光合效率
Better conversion|提高转化率
Wider blast|扩大爆炸
Longer branches|延长分支
Larger field|扩大引力场`);
export const paths = {
  0: ["Lance|穿刺长矛", "Shrapnel|爆裂骨刺"],
  3: ["Predator|捕食触手", "Twin tips|多头触手"],
  4: ["Chain lightning|连锁闪电", "EMP|电磁脉冲"],
  2: ["Abyss|深渊巨口", "Multi-bite|多重颚骨"],
  6: ["Overdrive|超频推进", "Fire trail|燃烧尾流"],
  10: ["Elite clone|精英分身", "Endless swarm|无限虫群"],
  5: ["Neurotoxin|神经毒液", "Corrosive|腐蚀剧毒"],
  8: ["Heavy armor|重型装甲", "Reflect|反射甲壳"],
};
export const events = [
  "Nutrient surplus|营养过剩",
  "Age of giants|巨兽时代",
  "Cambrian bloom|生物大爆发",
  "Radiation|辐射突变",
  "Current ↗|洋流涌动 ↗",
  "Abyssal night|深海黑暗",
  "Breeding frenzy|疯狂繁殖",
  "Gravity shift|重力异常",
];
export const phases = [
  "First life|原始生命",
  "Predation|捕食竞争",
  "Speciation|物种分化",
  "Competition|生态竞争",
  "Unstable genome|基因失控",
  "Collapse|生态崩溃",
  "Extinction|灭绝倒计时",
];
