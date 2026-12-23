window.GoldMiner = window.GoldMiner || {};

window.GoldMiner.Config = (() => {
  const W = 900;
  const H = 600;
  const GROUND_Y = 115;
  const PIVOT_Y = 86;
  const BASE_ROPE_LEN = 42;
  const MAX_ROPE_LEN = 620;

  const BIOMES = [
    {
      name: '阳光矿洞',
      traitId: 'sun',
      traitBadge: '☀️ 阳光矿洞 · 标准平衡节奏',
      goldMult: 1.0,
      rubyMult: 1.0,
      diamondMult: 1.0,
      extendMult: 1.0,
      freezeBonus: 0,
      skyTop: '#4fc3f7',
      skyBottom: '#b3e5fc',
      hillColor: '#81c784',
      grassColor: '#558b2f',
      soilTop: '#6d4c33',
      soilMid: '#4e3422',
      soilBottom: '#2b1b11',
      strataColor: 'rgba(0,0,0,0.09)',
      celestial: 'sun',
    },
    {
      name: '熔岩峡谷',
      traitId: 'lava',
      traitBadge: '🌋 地热活跃 · 出钩+12% / 金块与红宝+10%',
      goldMult: 1.1,
      rubyMult: 1.1,
      diamondMult: 1.0,
      extendMult: 1.12,
      freezeBonus: 0,
      skyTop: '#ff7043',
      skyBottom: '#ffcc80',
      hillColor: '#5d4037',
      grassColor: '#4e342e',
      soilTop: '#5b2c24',
      soilMid: '#3d1b16',
      soilBottom: '#210b09',
      strataColor: 'rgba(255,112,67,0.08)',
      celestial: 'sunset',
    },
    {
      name: '月夜冰窟',
      traitId: 'ice',
      traitBadge: '❄️ 极寒共鸣 · 冻结+2秒 / 蓝钻与母矿+15%',
      goldMult: 1.0,
      rubyMult: 1.0,
      diamondMult: 1.15,
      extendMult: 1.0,
      freezeBonus: 2,
      skyTop: '#0d1b2a',
      skyBottom: '#1b3a5c',
      hillColor: '#2c5364',
      grassColor: '#376e85',
      soilTop: '#24475e',
      soilMid: '#183042',
      soilBottom: '#0d1b26',
      strataColor: 'rgba(128,222,234,0.08)',
      celestial: 'moon',
    },
  ];

  const LEVEL_EVENTS = [
    { id: 'normal', label: '标准矿层', desc: '风平浪静的挖矿日' },
    { id: 'gem_vein', label: '💎 宝石矿脉', desc: '额外刷新蓝钻石与红宝石！' },
    { id: 'tnt_zone', label: '💣 易爆矿区', desc: '炸药桶增多，但大金块也更多！' },
    { id: 'time_rift', label: '⏳ 时光裂隙', desc: '额外出现魔法沙漏，加时更容易！' },
    { id: 'animal_rush', label: '🐷 动物迁徙', desc: '更多金猪与钻石鼠出没！' },
    { id: 'royal_vault', label: '👑 皇家宝库', desc: '必出黄金皇冠或神秘宝箱！' },
  ];

  const LEVEL_CATALOG = [
    { level: 1, name: '入门采金', biomeClass: 'biome-sun', biomeIcon: '☀️', desc: '初入阳光矿洞，熟悉钩爪节奏' },
    { level: 2, name: '初遇钻石', biomeClass: 'biome-sun', biomeIcon: '☀️', desc: '岩石拱卫钻石阵，抓准角度下钩' },
    { level: 3, name: '爆破矿道', biomeClass: 'biome-sun', biomeIcon: '☀️', desc: '连锁炸药、硬壳岩与蝙蝠初现' },
    { level: 4, name: '水晶母矿', biomeClass: 'biome-sun', biomeIcon: '☀️', desc: '矿区Boss与传送门登场，连击3次爆宝！' },
    { level: 5, name: '赤炎表层', biomeClass: 'biome-lava', biomeIcon: '🌋', desc: '熔岩峡谷开启，运宝矿车与蜘蛛出没' },
    { level: 6, name: '火山宝库', biomeClass: 'biome-lava', biomeIcon: '🌋', desc: '双雷护卫宝箱阵，高风险高收益' },
    { level: 7, name: '地鼠巢穴', biomeClass: 'biome-lava', biomeIcon: '🌋', desc: '敏捷的钻石鼠与金猪四处穿梭' },
    { level: 8, name: '炎魔核心', biomeClass: 'biome-lava', biomeIcon: '🌋', desc: 'Boss水晶母矿与双雷阵守护深层皇冠' },
    { level: 9, name: '冰封入口', biomeClass: 'biome-ice', biomeIcon: '❄️', desc: '进入静谧的月夜冰窟矿区' },
    { level: 10, name: '极光水晶', biomeClass: 'biome-ice', biomeIcon: '❄️', desc: '对称水晶星阵，蓝钻红宝大丰收' },
    { level: 11, name: '远古遗迹', biomeClass: 'biome-ice', biomeIcon: '❄️', desc: '大量硬壳晶岩与远古化石沉睡于此' },
    { level: 12, name: '皇冠圣殿', biomeClass: 'biome-ice', biomeIcon: '❄️', desc: '终极Boss母矿圣殿，夺取皇冠通关全篇！' },
  ];

  const BOUNTY_TEMPLATES = [
    { id: 'gems_2', title: '挖到 2 颗宝石/水晶', target: 2, rewardGold: 260, rewardBomb: 0 },
    { id: 'gold_3', title: '挖到 3 块黄金', target: 3, rewardGold: 220, rewardBomb: 1 },
    { id: 'combo_4', title: '达成 4 连击', target: 4, rewardGold: 300, rewardBomb: 0 },
    { id: 'clean_4', title: '不抓石头连续挖宝 4 次', target: 4, rewardGold: 280, rewardBomb: 1 },
    { id: 'fast_400', title: '前 20 秒内进账 $400', target: 400, rewardGold: 320, rewardBomb: 0 },
  ];

  const ITEM_TYPES = {
    boss_crystal: { label: '巨型水晶母矿', radius: 38, weight: 9.0, value: 800, color: '#80deea', valuable: true, desc: '第4/8/12关矿区Boss！连续敲击3次击碎并爆出满屏宝石！' },
    crown: { label: '黄金皇冠', radius: 22, weight: 3.2, value: 1200, color: '#ffd700', valuable: true, desc: '极稀有的深层遗宝，轻且价值高达 $1,200！' },
    chest: { label: '神秘宝箱', radius: 25, weight: 4.8, value: 750, color: '#ff9800', valuable: true, desc: '蕴含海量金币（$700~$950）的古老宝箱！' },
    minecart: { label: '运宝矿车', radius: 24, weight: 3.0, value: 580, color: '#90caf9', valuable: true, desc: '在地下轨道高速来回穿梭的矿车，满载晶石！' },
    gold_large: { label: '大金块', radius: 34, weight: 7.0, value: 500, color: '#ffc107', valuable: true, desc: '沉重但价值不菲的纯金矿石。' },
    gold_medium: { label: '中金块', radius: 23, weight: 3.7, value: 250, color: '#ffca28', valuable: true, desc: '性价比很高的中等金块。' },
    gold_small: { label: '小金块', radius: 14, weight: 1.5, value: 100, color: '#ffd54f', valuable: true, desc: '轻巧易拉，适合用来叠加连击。' },
    diamond: { label: '蓝钻石', radius: 13, weight: 1.0, value: 600, color: '#4dd0e1', valuable: true, desc: '极轻极贵！宝石抛光剂可再提升 50%。' },
    ruby: { label: '红宝石', radius: 14, weight: 1.2, value: 450, color: '#ef5350', valuable: true, desc: '晶莹剔透的红宝石，轻巧高价值。' },
    clock: { label: '魔法沙漏', radius: 16, weight: 1.4, value: 80, color: '#29b6f6', valuable: true, desc: '抓到立刻延长 10 秒倒计时！' },
    bag: { label: '幸运袋', radius: 20, weight: 2.0, value: 0, color: '#ab47bc', valuable: true, desc: '随机开出炸药、力量药水或大额金币。' },
    piggy: { label: '金猪存钱罐', radius: 19, weight: 2.1, value: 360, color: '#f48fb1', valuable: true, desc: '在地下快步奔跑的招财金猪，抓到爆出金币！' },
    mole: { label: '钻石鼠', radius: 18, weight: 1.7, value: 480, color: '#8d6e63', valuable: true, desc: '头顶钻石巡逻的小地鼠，速度较快。' },
    hard_rock: { label: '硬壳晶岩', radius: 27, weight: 6.0, value: 0, color: '#546e7a', valuable: false, desc: '坚硬的封印矿石！勾中一次会敲碎外壳，爆出内藏宝物！' },
    rock_large: { label: '大石头', radius: 32, weight: 8.5, value: 20, color: '#78909c', valuable: false, desc: '又重又便宜，抓到会中断连击，建议炸掉。' },
    rock_small: { label: '小石头', radius: 19, weight: 4.5, value: 11, color: '#90a4ae', valuable: false, desc: '普通碎石，搭配收藏图鉴价值翻 3 倍。' },
    fossil: { label: '远古化石', radius: 20, weight: 3.4, value: 35, color: '#d7ccc8', valuable: false, desc: '古老骨骸（采用长条精准碰撞），收藏图鉴可卖 $105。' },
    tnt: { label: '炸药桶', radius: 21, weight: 1.0, value: 2, color: '#e53935', valuable: false, desc: '碰到引爆周围物品，还能连锁引爆附近炸药桶！' },
    bat: { label: '偷金蝙蝠', radius: 17, weight: 1.0, value: 0, color: '#5e35b1', valuable: false, desc: '在矿洞穿梭的捣蛋蝙蝠！勾中会偷走 $80 并打断连击！' },
    spider: { label: '吐丝蜘蛛', radius: 17, weight: 2.5, value: 0, color: '#37474f', valuable: false, desc: '吐丝干扰的矿洞蜘蛛！勾中会缠住钩爪使其大幅减速 2.2 秒！' },
  };

  const ACHIEVEMENTS = [
    { id: 'score_1000', icon: '🪙', title: '初露锋芒', desc: '单局累积金币达到 $1,000' },
    { id: 'score_5000', icon: '💰', title: '挖矿大亨', desc: '单局累积金币达到 $5,000' },
    { id: 'combo_5', icon: '🔥', title: '连击大师', desc: '连续 5 次成功抓到高价值宝物' },
    { id: 'bomber_5', icon: '💥', title: '爆破专家', desc: '累计使用 5 次炸药或引爆 5 个炸药桶' },
    { id: 'clock_3', icon: '⏳', title: '时间旅者', desc: '累计抓取 3 次魔法沙漏' },
    { id: 'crown_hunter', icon: '👑', title: '皇家寻宝人', desc: '成功挖出一顶黄金皇冠' },
    { id: 'clear_mine', icon: '🌟', title: '寸草不生', desc: '在单关中清空矿洞内所有物品' },
    { id: 'endless_3', icon: '⚡', title: '狂潮老手', desc: '在「淘金狂潮」模式到达第 3 波' },
    { id: 'pk_winner', icon: '⚔️', title: '抢金霸主', desc: '在「双人抢金 PK」模式取得 1 场胜利' },
    { id: 'boss_slayer', icon: '💎', title: '母矿终结者', desc: '成功击碎 1 座巨型水晶母矿' },
    { id: 'portal_grab', icon: '🌀', title: '空间大师', desc: '穿过传送门成功抓回 1 件宝物' },
    { id: 'bounty_5', icon: '📜', title: '赏金猎人', desc: '累计完成 5 次关卡悬赏任务' },
  ];

  const TECH_UPGRADES = [
    { id: 'winch_speed', icon: '⚙️', name: '强力绞盘', maxLevel: 5, baseCost: 600, stepCost: 500, desc: '永久提升基础拉绳与回收速度 +8%/级' },
    { id: 'shop_discount', icon: '🏷️', name: '集市会员', maxLevel: 4, baseCost: 800, stepCost: 700, desc: '补给集市全部商品永久享额外 5% 折扣/级' },
    { id: 'start_bomb', icon: '💣', name: '爆破背包', maxLevel: 3, baseCost: 1000, stepCost: 900, desc: '单局开局额外携带炸药 +1/级' },
    { id: 'lucky_bag', icon: '🍀', name: '鉴宝直觉', maxLevel: 4, baseCost: 700, stepCost: 600, desc: '幸运袋开出的金币金额永久提升 +15%/级' },
  ];

  const RUN_TALENTS = [
    { id: 'blast_salvage', icon: '💥', name: '爆破回收', desc: '炸药或炸药桶炸毁的宝物按 50% 折算金币入账' },
    { id: 'gold_magnet', icon: '🧲', name: '黄金微磁', desc: '金块、皇冠与宝箱的抓取判定半径额外 +14px' },
    { id: 'combo_master', icon: '🔥', name: '连击宗师', desc: '狂热连击收益加成上限由 +50% 提升至 +80%' },
    { id: 'quick_return', icon: '⚡', name: '空钩急收', desc: '空钩回收速度永久提升 +45%' },
    { id: 'bomb_refund', icon: '💣', name: '爆破补给', desc: '每次进入新关卡额外免费补充 +1 颗炸药' },
    { id: 'gem_resonance', icon: '💎', name: '晶石共鸣', desc: '所有蓝钻、红宝石与水晶母矿收益 +25%' },
    { id: 'heavy_lifter', icon: '💪', name: '重物克星', desc: '拉取重量 ≥ 4 的重型矿石速度 +35%' },
    { id: 'time_alchemist', icon: '⏳', name: '时光炼金', desc: '每关起始时间 +5 秒，魔法沙漏额外多加 3 秒' },
  ];

  const HAT_SKINS = [
    { id: 'classic', icon: '⛑️', name: '经典矿工帽', req: 0, hatColor: '#ffb300', trimColor: '#f57f17', lampColor: '#fff59d', outfitColor: null, accentColor: '#ffca28', auraColor: null, desc: '经典安全帽与标准矿工背带装' },
    { id: 'golden', icon: '🌟', name: '黄金安全帽', req: 2000, hatColor: '#ffd700', trimColor: '#ff8f00', lampColor: '#ffffff', outfitColor: '#b87600', accentColor: '#fff59d', auraColor: 'rgba(255, 215, 0, 0.32)', desc: '鎏金羽翼安全帽 + 皇家金甲礼服 + 星芒光环' },
    { id: 'lava', icon: '🔥', name: '熔岩护目盔', req: 6000, hatColor: '#d84315', trimColor: '#ffab40', lampColor: '#ff6d00', outfitColor: '#3b1e1c', accentColor: '#ff5722', auraColor: 'rgba(255, 87, 34, 0.34)', desc: '炎魔犄角护目盔 + 黑曜熔岩甲 + 炽焰火星' },
    { id: 'royal', icon: '👑', name: '冰晶皇冠帽', req: 12000, hatColor: '#00bcd4', trimColor: '#e0f7fa', lampColor: '#ffffff', outfitColor: '#0d47a1', accentColor: '#80deea', auraColor: 'rgba(128, 222, 234, 0.38)', desc: '五尖冰晶王冠 + 极寒披风礼服 + 霜雪结界' },
    { id: 'abyss_lord', icon: '😈', name: '深渊领主甲', req: 0, unlockType: 'clear_12', unlockLabel: '通关第 12 关解锁', hatColor: '#7b1fa2', trimColor: '#e040fb', lampColor: '#ff4081', outfitColor: '#260e3a', accentColor: '#ea80fc', auraColor: 'rgba(171, 71, 188, 0.36)', desc: '通关限定：深渊双角紫冠 + 暗紫披风战甲 + 漂浮符文球' },
    { id: 'mecha_pilot', icon: '🤖', name: '机甲先锋盔', req: 0, unlockType: 'ach', unlockAch: 'pk_winner', unlockLabel: '赢得 1 场双人 PK 解锁', hatColor: '#cfd8dc', trimColor: '#00e5ff', lampColor: '#00e5ff', outfitColor: '#263238', accentColor: '#00e5ff', auraColor: 'rgba(0, 229, 255, 0.28)', desc: 'PK 限定：未来赛博全盔 + 激光护目条 + 钛金外骨骼' },
  ];

  const CLAW_SKINS = [
    { id: 'steel', icon: '🪝', name: '精钢钩爪', req: 0, ropeColor: '#d7ccc8', ropeAccent: '#6d4c41', clawColor: '#cfd8dc', clawStroke: '#455a64', hubColor: '#90a4ae', desc: '扎实麻绳配精钢双爪' },
    { id: 'gold_claw', icon: '✨', name: '纯金抓钩', req: 3500, ropeColor: '#ffd54f', ropeAccent: '#b26a00', clawColor: '#ffe082', clawStroke: '#8d5000', hubColor: '#ffca28', desc: '黄金锁链 + 华丽金刃巨爪 + 闪耀金芒' },
    { id: 'neon_claw', icon: '⚡', name: '极光脉冲爪', req: 9000, ropeColor: '#00e5ff', ropeAccent: '#e040fb', clawColor: '#80deea', clawStroke: '#0091ea', hubColor: '#e040fb', desc: '极光能量光束索 + 霓虹脉冲双刃' },
    { id: 'prism_claw', icon: '💠', name: '棱镜水晶爪', req: 0, unlockType: 'ach', unlockAch: 'boss_slayer', unlockLabel: '击碎 1 座水晶母矿解锁', ropeColor: '#80deea', ropeAccent: '#e040fb', clawColor: '#b2ebf2', clawStroke: '#7c4dff', hubColor: '#ffd54f', desc: 'Boss 限定：虹彩棱镜光束 + 多面水晶利爪 + 彩虹星芒' },
  ];

  const DEFAULT_KEY_BINDINGS = {
    p1Hook: 'KeyS',
    p1Bomb: 'KeyW',
    p2Hook: 'ArrowDown',
    p2Bomb: 'ArrowUp',
    freeze: 'KeyF',
    pause: 'KeyP',
  };

  function formatKeyCode(code) {
    if (!code) return '-';
    if (code === 'Space') return '空格';
    if (code === 'ArrowDown') return '↓';
    if (code === 'ArrowUp') return '↑';
    if (code === 'ArrowLeft') return '←';
    if (code === 'ArrowRight') return '→';
    if (code === 'Enter') return '回车';
    if (code === 'Escape') return 'ESC';
    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    return code;
  }

  function getTodayDateKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function createSeededRng(seedStr) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    let a = h >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const SHOPKEEPER_QUOTES = {
    open: [
      '“嘿！挑点趁手的家伙，下一关的石头可硬得很！”',
      '“刚到货的强力磁铁和时间冻结，要不要试试手气？”',
      '“记住，红宝石配抛光剂，石头配图鉴，稳赚不赔！”',
      '“完成每关悬赏任务还能白拿额外赏金和炸药哦！”',
    ],
    buy: [
      '“眼光真毒！这件宝贝绝对物超所值！”',
      '“成交！祝你下关一钩拉回大皇冠！”',
      '“谢谢惠顾！小心矿洞里的蝙蝠和蜘蛛哦！”',
    ],
    refresh: [
      '“行吧，我再去仓库给你翻翻压箱底的存货！”',
      '“新一批货架刚摆好，看看有没有合心意的？”',
    ],
    broke: [
      '“哎呀，金币差一点呢，再去多挖几块金子吧！”',
    ],
  };

  const SHOPKEEPER_SVG = `
    <svg viewBox="0 0 64 64" width="52" height="52">
      <circle cx="32" cy="34" r="18" fill="#ffcc80"/>
      <path d="M12 25 Q32 10 52 25 Z" fill="#8d5524" stroke="#5d3a1a" stroke-width="2"/>
      <rect x="8" y="23" width="48" height="6" rx="3" fill="#a66a38" stroke="#5d3a1a" stroke-width="1.5"/>
      <circle cx="25" cy="33" r="2.6" fill="#3e2723"/>
      <circle cx="39" cy="33" r="2.6" fill="#3e2723"/>
      <path d="M21 40 Q32 36 43 40 Q39 46 32 43 Q25 46 21 40 Z" fill="#fff3e0" stroke="#a1887f" stroke-width="1"/>
      <path d="M27 42 Q32 48 37 42" fill="none" stroke="#bf360c" stroke-width="2.2" stroke-linecap="round"/>
      <rect x="17" y="49" width="30" height="15" rx="6" fill="#1565c0"/>
    </svg>`;

  const SHOP_ITEM_SVGS = {
    dynamite: `<svg viewBox="0 0 64 56" width="58" height="50">
      <rect x="16" y="16" width="10" height="32" rx="3" fill="#e53935" stroke="#7f0000" stroke-width="2"/>
      <rect x="27" y="14" width="10" height="34" rx="3" fill="#f44336" stroke="#7f0000" stroke-width="2"/>
      <rect x="38" y="16" width="10" height="32" rx="3" fill="#d32f2f" stroke="#7f0000" stroke-width="2"/>
      <rect x="14" y="27" width="36" height="7" rx="2" fill="#424242"/>
      <path d="M32 14 Q36 6 44 7" fill="none" stroke="#d7ccc8" stroke-width="2.5"/>
      <circle cx="46" cy="7" r="4.5" fill="#ffeb3b"/>
      <circle cx="46" cy="7" r="2.5" fill="#ff5722"/>
    </svg>`,
    freeze: `<svg viewBox="0 0 64 56" width="58" height="50">
      <line x1="32" y1="8" x2="32" y2="48" stroke="#80deea" stroke-width="4" stroke-linecap="round"/>
      <line x1="12" y1="28" x2="52" y2="28" stroke="#80deea" stroke-width="4" stroke-linecap="round"/>
      <line x1="18" y1="14" x2="46" y2="42" stroke="#4dd0e1" stroke-width="3" stroke-linecap="round"/>
      <line x1="46" y1="14" x2="18" y2="42" stroke="#4dd0e1" stroke-width="3" stroke-linecap="round"/>
      <circle cx="32" cy="28" r="7" fill="#e0f7fa" stroke="#00acc1" stroke-width="2"/>
    </svg>`,
    strength: `<svg viewBox="0 0 64 56" width="58" height="50">
      <rect x="26" y="7" width="12" height="7" rx="2" fill="#8d6e63"/>
      <rect x="24" y="13" width="16" height="6" rx="2" fill="#b2ebf2"/>
      <path d="M24 19 L14 36 Q12 46 22 48 L42 48 Q52 46 50 36 L40 19 Z" fill="#43a047" stroke="#c8e6c9" stroke-width="2.5"/>
      <path d="M20 35 Q32 30 44 35 L46 43 Q32 46 18 43 Z" fill="#76ff03" opacity="0.65"/>
      <text x="32" y="40" text-anchor="middle" font-size="14" font-weight="900" fill="#fff">⚡</text>
    </svg>`,
    turbo: `<svg viewBox="0 0 64 56" width="58" height="50">
      <circle cx="32" cy="29" r="16" fill="#ffb300" stroke="#ffe082" stroke-width="3" stroke-dasharray="6 4"/>
      <circle cx="32" cy="29" r="9" fill="#3e2723"/>
      <polygon points="35,11 23,31 31,31 28,47 42,27 33,27" fill="#fff176" stroke="#e65100" stroke-width="1.5"/>
    </svg>`,
    magnet: `<svg viewBox="0 0 64 56" width="58" height="50">
      <path d="M18 14 L18 31 A14 14 0 0 0 46 31 L46 14" fill="none" stroke="#e53935" stroke-width="10" stroke-linecap="butt"/>
      <rect x="13" y="10" width="10" height="8" rx="1" fill="#cfd8dc"/>
      <rect x="41" y="10" width="10" height="8" rx="1" fill="#cfd8dc"/>
      <path d="M10 22 Q6 28 10 34 M54 22 Q58 28 54 34" fill="none" stroke="#4fc3f7" stroke-width="2.5" stroke-linecap="round"/>
    </svg>`,
    aimGuide: `<svg viewBox="0 0 64 56" width="58" height="50">
      <circle cx="32" cy="28" r="18" fill="none" stroke="#ff5252" stroke-width="3"/>
      <circle cx="32" cy="28" r="10" fill="none" stroke="#ff8a80" stroke-width="2"/>
      <circle cx="32" cy="28" r="4" fill="#ffeb3b"/>
      <line x1="8" y1="28" x2="22" y2="28" stroke="#ff5252" stroke-width="2.5"/>
      <line x1="42" y1="28" x2="56" y2="28" stroke="#ff5252" stroke-width="2.5"/>
      <line x1="32" y1="6" x2="32" y2="18" stroke="#ff5252" stroke-width="2.5"/>
      <line x1="32" y1="38" x2="32" y2="50" stroke="#ff5252" stroke-width="2.5"/>
    </svg>`,
    extraTime: `<svg viewBox="0 0 64 56" width="58" height="50">
      <rect x="18" y="8" width="28" height="5" rx="2" fill="#ffb300"/>
      <rect x="18" y="43" width="28" height="5" rx="2" fill="#ffb300"/>
      <path d="M21 13 L43 13 L35 28 L43 43 L21 43 L29 28 Z" fill="#b3e5fc" stroke="#0288d1" stroke-width="2"/>
      <path d="M25 40 L39 40 L32 32 Z" fill="#ffd54f"/>
    </svg>`,
    clover: `<svg viewBox="0 0 64 56" width="58" height="50">
      <circle cx="24" cy="20" r="10" fill="#43a047" stroke="#a5d6a7" stroke-width="1.5"/>
      <circle cx="40" cy="20" r="10" fill="#43a047" stroke="#a5d6a7" stroke-width="1.5"/>
      <circle cx="24" cy="34" r="10" fill="#2e7d32" stroke="#a5d6a7" stroke-width="1.5"/>
      <circle cx="40" cy="34" r="10" fill="#2e7d32" stroke="#a5d6a7" stroke-width="1.5"/>
      <path d="M32 34 Q32 45 26 50" fill="none" stroke="#81c784" stroke-width="3.5" stroke-linecap="round"/>
      <circle cx="32" cy="27" r="4" fill="#fff59d"/>
    </svg>`,
    diamondPolish: `<svg viewBox="0 0 64 56" width="58" height="50">
      <polygon points="32,8 50,22 32,48 14,22" fill="#26c6da" stroke="#e0f7fa" stroke-width="2.5"/>
      <polygon points="32,8 40,22 32,33 24,22" fill="#b2ebf2"/>
      <path d="M50 10 L52 15 L57 17 L52 19 L50 24 L48 19 L43 17 L48 15 Z" fill="#fff59d"/>
    </svg>`,
    rockBook: `<svg viewBox="0 0 64 56" width="58" height="50">
      <rect x="14" y="10" width="36" height="38" rx="4" fill="#6d4c41" stroke="#ffd54f" stroke-width="2.5"/>
      <rect x="14" y="10" width="8" height="38" rx="2" fill="#4e342e"/>
      <polygon points="36,20 43,26 41,35 31,36 27,27" fill="#b0bec5" stroke="#eceff1" stroke-width="1.5"/>
      <text x="35" y="44" text-anchor="middle" font-size="10" font-weight="800" fill="#ffd54f">3X</text>
    </svg>`,
  };

  const SHOP_CATALOG = [
    {
      id: 'dynamite',
      name: '💣 炸药',
      desc: '拉到不想要的石头时炸毁它（双人模式每人+1）。',
      basePrice: 140,
      canBuy: () => true,
      apply: (state) => {
        state.miners.forEach((m) => { m.dynamite += 1; });
      },
    },
    {
      id: 'freeze',
      name: '❄️ 时间冻结',
      desc: '主动技能：按 F 键冻结倒计时与移动物 8 秒！',
      basePrice: 210,
      canBuy: () => true,
      apply: (state) => {
        state.freezes += 1;
      },
    },
    {
      id: 'strength',
      name: '💪 力量药水',
      desc: '下一关拉取重物的速度大幅提升。',
      basePrice: 190,
      canBuy: (state) => !state.buffs.strength,
      apply: (state) => { state.buffs.strength = true; },
    },
    {
      id: 'turbo',
      name: '⚡ 极速马达',
      desc: '下一关钩爪发射与空钩收回速度提升 40%。',
      basePrice: 180,
      canBuy: (state) => !state.buffs.turbo,
      apply: (state) => { state.buffs.turbo = true; },
    },
    {
      id: 'magnet',
      name: '🧲 强力磁铁',
      desc: '下一关钩爪附带磁力光环，大幅扩大抓取判定范围！',
      basePrice: 240,
      canBuy: (state) => !state.buffs.magnet,
      apply: (state) => { state.buffs.magnet = true; },
    },
    {
      id: 'aimGuide',
      name: '🎯 激光瞄准器',
      desc: '下一关钩爪发射前会显示辅助虚线瞄准线。',
      basePrice: 150,
      canBuy: (state) => !state.buffs.aimGuide,
      apply: (state) => { state.buffs.aimGuide = true; },
    },
    {
      id: 'extraTime',
      name: '⏱️ 充裕沙漏',
      desc: '下一关初始倒计时提升至 75 秒！',
      basePrice: 210,
      canBuy: (state) => !state.buffs.extraTime,
      apply: (state) => { state.buffs.extraTime = true; },
    },
    {
      id: 'clover',
      name: '🍀 幸运草',
      desc: '下一关幸运袋开出高额金币的概率提高。',
      basePrice: 165,
      canBuy: (state) => !state.buffs.clover,
      apply: (state) => { state.buffs.clover = true; },
    },
    {
      id: 'diamondPolish',
      name: '💎 宝石抛光剂',
      desc: '下一关所有蓝钻石与红宝石价值提升 50%。',
      basePrice: 250,
      canBuy: (state) => !state.buffs.diamondPolish,
      apply: (state) => { state.buffs.diamondPolish = true; },
    },
    {
      id: 'rockBook',
      name: '📖 收藏图鉴',
      desc: '下一关石头与远古化石的回收价值翻 3 倍。',
      basePrice: 120,
      canBuy: (state) => !state.buffs.rockBook,
      apply: (state) => { state.buffs.rockBook = true; },
    },
  ];

  function getBiome(lvl) {
    const idx = Math.floor((lvl - 1) / 4) % BIOMES.length;
    return BIOMES[idx];
  }

  function getTargetForLevel(lvl, mode) {
    const base = lvl === 1 ? 650 : 650 + (lvl - 1) * 600 + Math.floor((lvl - 1) * (lvl - 1) * 90);
    return mode === 'coop' ? Math.round(base * 1.45) : base;
  }

  function getStarThresholds(target) {
    return {
      s1: target,
      s2: Math.ceil(target * 1.2),
      s3: Math.ceil(target * 1.5),
    };
  }

  return {
    W,
    H,
    GROUND_Y,
    PIVOT_Y,
    BASE_ROPE_LEN,
    MAX_ROPE_LEN,
    BIOMES,
    LEVEL_EVENTS,
    LEVEL_CATALOG,
    BOUNTY_TEMPLATES,
    ITEM_TYPES,
    ACHIEVEMENTS,
    TECH_UPGRADES,
    RUN_TALENTS,
    HAT_SKINS,
    CLAW_SKINS,
    DEFAULT_KEY_BINDINGS,
    formatKeyCode,
    getTodayDateKey,
    createSeededRng,
    SHOPKEEPER_QUOTES,
    SHOPKEEPER_SVG,
    SHOP_ITEM_SVGS,
    SHOP_CATALOG,
    getBiome,
    getTargetForLevel,
    getStarThresholds,
  };
})();
