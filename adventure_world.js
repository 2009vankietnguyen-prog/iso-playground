(() => {
  'use strict';

  /**
   * ADVENTURE WORLD SYSTEM v6 (adventure_world.js)
   * - 24 Biome-specific Wild Monsters (4 per biome: 12 original PNGs + 12 NEW Hi-Bit 48x48 pixel-art models!)
   *   including Tanky Bruisers, Dash Assassins, Multi-Shot Rangers & Crowned Biome Elites (680 HP -> 26,000 HP).
   * - Dense Living Wilderness: 10 Lairs (4 guards + Elite), 48 Roaming Pack Monsters, 4 Field Elites + Auto-Respawner.
   * - Night Hunt (20:00 - 05:00): heightened aggro, Starlight Dust drops & 1.8x Gold; Campfire safe zone repels monsters.
   * - 4 Teleport Waystones, 6 Shimmering Dig Spots, 2 Ancient Trial Statues, Wandering Merchant + Dev Pack Spawner.
   */

  const STORAGE_KEY = 'iso_adventure_world_v1';

  // Town Ring Road radius per biome (daytime center safe zone; night rim spawns weak tier-1 mobs)
  const TOWN_RING_RADIUS = {
    MEADOW: 86, WOODS: 84, PYRAMID: 84, FROST: 84, FOUNDRY: 84, CYBER: 84
  };

  // Multi-Level & Dynamic Size Scaling per Monster Model (Hero height = 39px):
  // e.g. Grass Slime Lv.1 = 21px (~0.54x Hero) -> Lv.10-12 = 60px (~1.54x Hero)
  const MONSTER_DEFS = {
    // TIER 1 — Central Meadow (Rim Lv.1-6 -> Mid Lv.5-14 -> Deep Lv.10-22)
    MEADOW: [
      { id: 'grass_slime',  lv: 3,   lvMin: 1,   lvMax: 12,  sizeMin: 21, sizeMax: 60, exp: 48,     spriteKey: 'mob_meadow_slime',     size: 38, hover: false, vi: 'Slime Cỏ',              en: 'Grass Slime',       kind: 'melee',  hp: 420,                 dmg: 14,  spd: 4.0, gold: 24,    drop: 'forest_berry', c1: '#52d669', c2: '#2c8a43' },
      { id: 'forest_imp',   lv: 6,   lvMin: 3,   lvMax: 15,  sizeMin: 29, sizeMax: 58, exp: 68,     spriteKey: 'mob_meadow_goblin',    size: 42, hover: false, vi: 'Yêu Tinh Rừng',         en: 'Forest Imp',        kind: 'ranged', hp: 580,                 dmg: 17,  spd: 3.8, gold: 32,    drop: 'stick',        c1: '#86e35b', c2: '#3f6b2c' },
      { id: 'meadow_boar',  lv: 10,  lvMin: 6,   lvMax: 19,  sizeMin: 38, sizeMax: 68, exp: 115,    spriteKey: 'mob_meadow_boar', model: 'boar',  size: 54, hover: false, vi: 'Heo Rừng Giáp Gai',     en: 'Armored Wild Boar', kind: 'charge', hp: 980,                 dmg: 22,  spd: 4.8, gold: 56,    drop: 'oak_wood',     c1: '#8c5a3c', c2: '#52301e', accent: '#f5d08a' },
      { id: 'sun_golem',    lv: 16,  lvMin: 12,  lvMax: 24,  sizeMin: 56, sizeMax: 84, exp: 260,    spriteKey: 'mob_meadow_golem', model: 'golem', isElite: true,     size: 66, hover: false, vi: 'Vệ Binh Đá Thảo Nguyên',en: 'Sunstone Sentinel', kind: 'slam',   hp: 3200,                dmg: 28,  spd: 3.5, gold: 135,   drop: 'stone',        c1: '#b8c4d4', c2: '#637185', accent: '#ffe066' },
      { id: 'meadow_hornet',     lv: 5,  lvMin: 2,  lvMax: 14, sizeMin: 30, sizeMax: 56, exp: 62,  spriteKey: 'mob_meadow_hornet',     size: 44, hover: true,  vi: 'Ong Bắp Cày Khổng Lồ', en: 'Giant Hornet',     kind: 'charge', hp: 520,  dmg: 16, spd: 5.1, gold: 30, drop: 'forest_berry', c1: '#ffd166', c2: '#9c5a14' },
      { id: 'meadow_flytrap',    lv: 8,  lvMin: 4,  lvMax: 16, sizeMin: 36, sizeMax: 64, exp: 88,  spriteKey: 'mob_meadow_flytrap',    size: 50, hover: false, vi: 'Hoa Ăn Thịt',          en: 'Venom Flytrap',    kind: 'ranged', hp: 780,  dmg: 20, spd: 2.6, gold: 44, drop: 'fiber',        c1: '#ef476f', c2: '#2c8a43' },
      { id: 'meadow_scarecrow',  lv: 11, lvMin: 7,  lvMax: 19, sizeMin: 38, sizeMax: 66, exp: 120, spriteKey: 'mob_meadow_scarecrow',  size: 52, hover: false, vi: 'Bù Nhìn Ma',           en: 'Cursed Scarecrow', kind: 'melee',  hp: 1150, dmg: 23, spd: 4.1, gold: 60, drop: 'stick',        c1: '#d6a25e', c2: '#5c3c24' },
      { id: 'meadow_rustknight', lv: 14, lvMin: 10, lvMax: 22, sizeMin: 44, sizeMax: 74, exp: 180, spriteKey: 'mob_meadow_rustknight', size: 58, hover: false, vi: 'Hiệp Sĩ Rỉ Sét',       en: 'Rusted Knight',    kind: 'slam',   hp: 2100, dmg: 26, spd: 3.4, gold: 95, drop: 'iron_ore',     c1: '#9aa5b1', c2: '#4b5563' },
      { id: 'meadow_ram',        lv: 12, lvMin: 8,  lvMax: 20, sizeMin: 40, sizeMax: 68, exp: 145, spriteKey: 'mob_meadow_ram',        size: 54, hover: false, vi: 'Dê Núi Sừng Đá',       en: 'Stonehorn Ram',    kind: 'charge', hp: 1450, dmg: 24, spd: 5.0, gold: 72, drop: 'stone',        c1: '#c8b89a', c2: '#6e5f4b' },
      { id: 'meadow_windmage',   lv: 15, lvMin: 11, lvMax: 23, sizeMin: 42, sizeMax: 70, exp: 210, spriteKey: 'mob_meadow_windmage',   size: 56, hover: true,  vi: 'Pháp Sư Cối Xay',      en: 'Windmill Mage',    kind: 'burst',  hp: 1900, dmg: 27, spd: 4.0, gold: 110,drop: 'starlight_dust',c1: '#5ef2ff', c2: '#1f7a8c' }
    ],
    // TIER 2 — Emerald Woods (Rim Lv.18-28 -> Mid Lv.25-38 -> Deep Lv.34-52)
    WOODS: [
      { id: 'moss_wolf',    lv: 22,  lvMin: 18,  lvMax: 34,  sizeMin: 27, sizeMax: 60, exp: 310,    spriteKey: 'mob_woods_wolf',       size: 44, hover: false, vi: 'Sói Rêu',               en: 'Moss Wolf',         kind: 'melee',  hp: 52000,               dmg: 26,  spd: 5.2, gold: 130,   drop: 'oak_wood',     c1: '#3fa362', c2: '#1f5436' },
      { id: 'spore_shroom', lv: 26,  lvMin: 22,  lvMax: 38,  sizeMin: 24, sizeMax: 58, exp: 380,    spriteKey: 'mob_woods_mushroom',   size: 42, hover: false, vi: 'Nấm Bào Tử',            en: 'Spore Shroom',      kind: 'ranged', hp: 74000,               dmg: 30,  spd: 3.4, gold: 155,   drop: 'glow_shroom',  c1: '#a864ff', c2: '#5a2e99' },
      { id: 'shadow_owl',   lv: 34,  lvMin: 28,  lvMax: 44,  sizeMin: 38, sizeMax: 68, exp: 520,    spriteKey: 'mob_woods_owl', model: 'owl',     size: 54, hover: true,  vi: 'Cú Bóng Đêm',           en: 'Phantom Night-Owl', kind: 'burst',  hp: 115000,              dmg: 36,  spd: 4.7, gold: 230,   drop: 'resin',        c1: '#4c3a75', c2: '#261b42', accent: '#7cf7ff' },
      { id: 'treant_brute', lv: 42,  lvMin: 36,  lvMax: 52,  sizeMin: 58, sizeMax: 88, exp: 960,    spriteKey: 'mob_woods_treant', model: 'treant', isElite: true,    size: 70, hover: false, vi: 'Mộc Tinh Khổng Lồ',     en: 'Ancient Treant',    kind: 'slam',   hp: 420000,              dmg: 46,  spd: 3.4, gold: 480,   drop: 'ancient_leaf', c1: '#5c3c24', c2: '#2b6b38', accent: '#9eff66' },
      { id: 'woods_spider',      lv: 24, lvMin: 19, lvMax: 36, sizeMin: 34, sizeMax: 62, exp: 340, spriteKey: 'mob_woods_spider',      size: 48, hover: false, vi: 'Nhện Tinh Rừng Sâu',   en: 'Deepwood Spider',  kind: 'melee',  hp: 62000,  dmg: 28, spd: 5.3, gold: 145, drop: 'fiber',        c1: '#38b000', c2: '#1b4332' },
      { id: 'woods_toad',        lv: 28, lvMin: 23, lvMax: 40, sizeMin: 36, sizeMax: 64, exp: 410, spriteKey: 'mob_woods_toad',        size: 50, hover: false, vi: 'Ếch Độc Ngọc Lục',     en: 'Emerald Venomtoad',kind: 'ranged', hp: 86000,  dmg: 32, spd: 3.6, gold: 170, drop: 'glow_shroom',  c1: '#52b788', c2: '#7209b7' },
      { id: 'woods_wisp',        lv: 31, lvMin: 26, lvMax: 42, sizeMin: 34, sizeMax: 60, exp: 470, spriteKey: 'mob_woods_wisp',        size: 48, hover: true,  vi: 'Ma Trơi Lập Lòe',      en: 'Lantern Wisp',     kind: 'burst',  hp: 98000,  dmg: 35, spd: 4.8, gold: 200, drop: 'starlight_dust',c1: '#48bfe3', c2: '#184e77' },
      { id: 'woods_assassin',    lv: 36, lvMin: 30, lvMax: 46, sizeMin: 38, sizeMax: 66, exp: 610, spriteKey: 'mob_woods_assassin',    size: 52, hover: false, vi: 'Sát Thủ Dây Leo',      en: 'Vine Assassin',    kind: 'charge', hp: 145000, dmg: 40, spd: 5.8, gold: 280, drop: 'resin',        c1: '#40916c', c2: '#081c15' },
      { id: 'woods_mossbear',    lv: 40, lvMin: 34, lvMax: 50, sizeMin: 52, sizeMax: 82, exp: 840, spriteKey: 'mob_woods_mossbear',    size: 66, hover: false, vi: 'Gấu Rêu Cổ Đại',       en: 'Ancient Mossbear', kind: 'slam',   hp: 310000, dmg: 44, spd: 3.8, gold: 390, drop: 'oak_wood',     c1: '#6c584c', c2: '#386641' },
      { id: 'woods_shroomwitch', lv: 38, lvMin: 32, lvMax: 48, sizeMin: 40, sizeMax: 68, exp: 720, spriteKey: 'mob_woods_shroomwitch', size: 54, hover: false, vi: 'Phù Thủy Nấm',         en: 'Shroom Witch',     kind: 'burst',  hp: 210000, dmg: 41, spd: 3.9, gold: 330, drop: 'glow_shroom',  c1: '#9d4edd', c2: '#3c096c' }
    ],
    // TIER 3 — Sunken Pyramid (Rim Lv.45-60 -> Mid Lv.56-74 -> Deep Lv.68-90)
    PYRAMID: [
      { id: 'sand_scorp',   lv: 52,  lvMin: 45,  lvMax: 64,  sizeMin: 24, sizeMax: 58, exp: 1350,   spriteKey: 'mob_desert_scorpion',  size: 42, hover: false, vi: 'Bọ Cạp Cát',            en: 'Sand Scorpion',     kind: 'melee',  hp: 12000000,            dmg: 42,  spd: 5.1, gold: 370,   drop: 'desert_amber', c1: '#e89d3c', c2: '#8a4f1b' },
      { id: 'tomb_mummy',   lv: 58,  lvMin: 52,  lvMax: 72,  sizeMin: 34, sizeMax: 62, exp: 1650,   spriteKey: 'mob_desert_mummy',     size: 46, hover: false, vi: 'Xác Ướp Canh Mộ',       en: 'Tomb Mummy',        kind: 'ranged', hp: 18000000,            dmg: 48,  spd: 3.7, gold: 430,   drop: 'stone',        c1: '#e0d3b8', c2: '#8f7d60' },
      { id: 'sand_djinn',   lv: 68,  lvMin: 60,  lvMax: 80,  sizeMin: 42, sizeMax: 72, exp: 2350,   spriteKey: 'mob_desert_djinn', model: 'djinn', size: 58, hover: true, vi: 'Tinh Linh Bão Cát',     en: 'Dune Tempest Djinn',kind: 'burst',  hp: 28000000,            dmg: 58,  spd: 4.8, gold: 650,   drop: 'desert_amber', c1: '#d99a42', c2: '#8f4f1c', accent: '#5ef2ff' },
      { id: 'anubis_guard', lv: 78,  lvMin: 70,  lvMax: 92,  sizeMin: 60, sizeMax: 90, exp: 3900,   spriteKey: 'mob_desert_anubis', model: 'anubis', isElite: true,    size: 72, hover: false, vi: 'Chiến Binh Anubis',     en: 'Anubis Halberdier', kind: 'slam',   hp: 95000000,            dmg: 72,  spd: 4.2, gold: 1250,  drop: 'ancient_relic',c1: '#2b2738', c2: '#d9a438', accent: '#5ef2ff' },
      { id: 'desert_scarab',    lv: 54, lvMin: 46, lvMax: 66, sizeMin: 32, sizeMax: 58, exp: 1450, spriteKey: 'mob_desert_scarab',    size: 46, hover: false, vi: 'Bọ Hung Vàng Nổ',      en: 'Blast Scarab',     kind: 'charge', hp: 14000000, dmg: 46, spd: 5.4, gold: 400, drop: 'desert_amber', c1: '#ffb703', c2: '#d62828' },
      { id: 'desert_cobra',     lv: 60, lvMin: 52, lvMax: 72, sizeMin: 36, sizeMax: 64, exp: 1800, spriteKey: 'mob_desert_cobra',     size: 50, hover: false, vi: 'Rắn Hổ Mang Sa Mạc',   en: 'Dune King Cobra',  kind: 'ranged', hp: 20000000, dmg: 52, spd: 4.6, gold: 480, drop: 'desert_amber', c1: '#e9c46a', c2: '#2a9d8f' },
      { id: 'desert_skeleton',  lv: 64, lvMin: 56, lvMax: 76, sizeMin: 38, sizeMax: 66, exp: 2100, spriteKey: 'mob_desert_skeleton',  size: 52, hover: false, vi: 'Kỵ Sĩ Xương Khô',      en: 'Tomb Skeleton',    kind: 'melee',  hp: 25000000, dmg: 56, spd: 5.0, gold: 560, drop: 'stone',        c1: '#e0d3b8', c2: '#6c757d' },
      { id: 'desert_sphinx',    lv: 74, lvMin: 66, lvMax: 86, sizeMin: 54, sizeMax: 84, exp: 3400, spriteKey: 'mob_desert_sphinx',    size: 68, hover: false, vi: 'Tượng Nhân Sư Đá',     en: 'Stone Sphinx',     kind: 'slam',   hp: 68000000, dmg: 68, spd: 3.6, gold: 980, drop: 'ancient_relic',c1: '#d4a373', c2: '#38f8ff' },
      { id: 'desert_sunpriest', lv: 70, lvMin: 62, lvMax: 82, sizeMin: 40, sizeMax: 68, exp: 2800, spriteKey: 'mob_desert_sunpriest', size: 54, hover: true,  vi: 'Tế Tự Mặt Trời',       en: 'Solar Priest',     kind: 'burst',  hp: 36000000, dmg: 62, spd: 4.3, gold: 780, drop: 'starlight_dust',c1: '#ffd166', c2: '#f77f00' },
      { id: 'desert_sandfiend', lv: 76, lvMin: 68, lvMax: 88, sizeMin: 48, sizeMax: 78, exp: 3600, spriteKey: 'mob_desert_sandfiend', size: 62, hover: true,  vi: 'Quái Vật Cát Lún',     en: 'Quicksand Fiend',  kind: 'slam',   hp: 76000000, dmg: 70, spd: 4.5, gold: 1100,drop: 'desert_amber', c1: '#e9c46a', c2: '#9c6644' }
    ],
    // TIER 4 — Frost Citadel (Sealed Coming Soon — scales ready)
    FROST: [
      { id: 'frost_wolf',   lv: 95,  lvMin: 85,  lvMax: 115, sizeMin: 28, sizeMax: 60, exp: 4800,   spriteKey: 'mob_frost_wolf',       size: 46, hover: false, vi: 'Sói Tuyết',             en: 'Frost Wolf',        kind: 'melee',  hp: 3600000000,          dmg: 62,  spd: 5.4, gold: 820,   drop: 'frost_pine',   c1: '#b8f0ff', c2: '#4d8fb8' },
      { id: 'ice_wisp',     lv: 105, lvMin: 95,  lvMax: 125, sizeMin: 24, sizeMax: 56, exp: 5600,   spriteKey: 'mob_frost_wisp',       size: 42, hover: true,  vi: 'Tinh Linh Băng',        en: 'Ice Wisp',          kind: 'ranged', hp: 5200000000,          dmg: 70,  spd: 4.2, gold: 920,   drop: 'ice_shard',    c1: '#6be3ff', c2: '#2d6ea3' },
      { id: 'valkyrie',     lv: 120, lvMin: 110, lvMax: 140, sizeMin: 40, sizeMax: 68, exp: 7800,   spriteKey: 'mob_frost_valkyrie', model: 'valkyrie',                 size: 56, hover: true,  vi: 'Nữ Chiến Binh Pha Lê',  en: 'Frost Valkyrie',    kind: 'charge', hp: 8200000000,          dmg: 82,  spd: 5.4, gold: 1400,  drop: 'ice_shard',    c1: '#d6f6ff', c2: '#3f84bd', accent: '#7ce8ff' },
      { id: 'frost_yeti',   lv: 135, lvMin: 125, lvMax: 160, sizeMin: 60, sizeMax: 90, exp: 13000,  spriteKey: 'mob_frost_yeti', model: 'yeti', isElite: true, size: 74, hover: false, vi: 'Người Tuyết Cuồng Nộ', en: 'Glacier Yeti', kind: 'slam', hp: 28000000000,         dmg: 98,  spd: 3.9, gold: 2700,  drop: 'ice_shard',    c1: '#eaf7ff', c2: '#7cb5db', accent: '#38f8ff' }
    ],
    // TIER 5 — Iron Foundry (Sealed Coming Soon)
    FOUNDRY: [
      { id: 'rust_beetle',  lv: 170, lvMin: 155, lvMax: 210, sizeMin: 26, sizeMax: 58, exp: 16000,  spriteKey: 'mob_foundry_beetle',   size: 44, hover: false, vi: 'Bọ Sắt Rỉ',             en: 'Rust Beetle',       kind: 'melee',  hp: 1500000000000,       dmg: 86,  spd: 4.8, gold: 1850,  drop: 'iron_ore',     c1: '#b85c38', c2: '#5c2a1b' },
      { id: 'magma_imp',    lv: 190, lvMin: 170, lvMax: 230, sizeMin: 26, sizeMax: 58, exp: 19500,  spriteKey: 'mob_foundry_lava_imp', size: 42, hover: true,  vi: 'Quái Dung Nham',        en: 'Magma Imp',         kind: 'ranged', hp: 2200000000000,       dmg: 95,  spd: 4.2, gold: 2150,  drop: 'charred_wood', c1: '#ff6b2b', c2: '#8c2210' },
      { id: 'slag_wyrm',    lv: 220, lvMin: 200, lvMax: 265, sizeMin: 42, sizeMax: 72, exp: 28000,  spriteKey: 'mob_foundry_drake', model: 'drake',                    size: 58, hover: true,  vi: 'Rồng Xỉ Hỏa Ngục',      en: 'Slag Hell-Drake',   kind: 'burst',  hp: 3400000000000,       dmg: 112, spd: 5.0, gold: 3200,  drop: 'iron_ore',     c1: '#4d2b2b', c2: '#ff591c', accent: '#ffe066' },
      { id: 'iron_jugger',  lv: 260, lvMin: 240, lvMax: 300, sizeMin: 60, sizeMax: 92, exp: 48000,  spriteKey: 'mob_foundry_juggernaut', model: 'juggernaut', isElite: true,size: 74, hover: false, vi: 'Khổng Lồ Thép Nung',    en: 'Iron Juggernaut',   kind: 'slam',   hp: 12000000000000,      dmg: 132, spd: 3.6, gold: 6400,  drop: 'iron_ore',     c1: '#5c6170', c2: '#2e313b', accent: '#ff7b2b' }
    ],
    // TIER 6 — Neon Metropolis (Sealed Coming Soon)
    CYBER: [
      { id: 'sec_drone',    lv: 320, lvMin: 300, lvMax: 380, sizeMin: 28, sizeMax: 58, exp: 56000,  spriteKey: 'mob_neon_drone',       size: 44, hover: true,  vi: 'Drone Bảo Vệ',          en: 'Security Drone',    kind: 'ranged', hp: 750000000000000,     dmg: 118, spd: 4.9, gold: 4200,  drop: 'neon_core',    c1: '#38f8ff', c2: '#1a6885' },
      { id: 'glitch_bot',   lv: 360, lvMin: 330, lvMax: 420, sizeMin: 34, sizeMax: 64, exp: 70000,  spriteKey: 'mob_neon_trooper',     size: 48, hover: false, vi: 'Lính Cyber Lỗi',        en: 'Glitch Trooper',    kind: 'melee',  hp: 1100000000000000,    dmg: 132, spd: 5.2, gold: 5200,  drop: 'scrap_wood',   c1: '#ff4fd8', c2: '#6b1d66' },
      { id: 'neon_blade',   lv: 420, lvMin: 380, lvMax: 465, sizeMin: 44, sizeMax: 72, exp: 105000, spriteKey: 'mob_neon_wraith', model: 'wraith', size: 60, hover: true, vi: 'Sát Thủ Quang Kiếm', en: 'Neon Katana Wraith', kind: 'charge', hp: 1650000000000000, dmg: 155, spd: 6.0, gold: 8000,  drop: 'holo_timber',  c1: '#2a2252', c2: '#ff4fd8', accent: '#38f8ff' },
      { id: 'cyber_mech',   lv: 470, lvMin: 440, lvMax: 500, sizeMin: 62, sizeMax: 94, exp: 195000, spriteKey: 'mob_neon_mech', model: 'mech', isElite: true,      size: 76, hover: false, vi: 'Cơ Giáp Xung Kích',     en: 'Assault Mech',      kind: 'burst',  hp: 6000000000000000,    dmg: 185, spd: 3.9, gold: 15500, drop: 'neon_core',    c1: '#424b73', c2: '#212640', accent: '#ff5ee2' }
    ]
  };

  const state = {
    waystonesLit: {},
    lairsOpened: {},
    digsOpened: {},
    trialsCleared: {},
    treasureMapOwned: {},
    activeTrial: null,
    zones: {},
    dmgTexts: [],
    respawnTick: 0,
    nightRimTick: 0,
    freezeMobs: false,
    hooks: {}
  };

  let merchantModalEl = null;
  let spriteCache = {};

  function lang() {
    return (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
  }
  function getGameHour() {
    const wt = window.ATMOSPHERE && window.ATMOSPHERE.worldTime;
    if (!wt) return 12;
    if (typeof wt.minutes === 'number') {
      return Math.floor((((wt.minutes % 1440) + 1440) % 1440) / 60);
    }
    return typeof wt.hour === 'number' ? wt.hour : 12;
  }
  function isNight() {
    const h = getGameHour();
    return h >= 20 || h < 5;
  }
  function isTutorialActive() {
    return !!(window.TUTORIAL_SYSTEM && window.TUTORIAL_SYSTEM.isActive && window.TUTORIAL_SYSTEM.isActive());
  }
  function getTownRingRadius(rk) {
    return TOWN_RING_RADIUS[rk] || 84;
  }
  function getTownCenter(zone) {
    if (zone && zone.townCenter) return zone.townCenter;
    const N = (zone && zone.size) || 1568;
    if (N >= 1400 && window.WORLD_BORDERS && window.WORLD_BORDERS.TOWN_CENTER) return window.WORLD_BORDERS.TOWN_CENTER;
    return { gx: Math.floor(N / 2), gy: Math.floor(N / 2) };
  }

  function getZoneBounds(zone) {
    if (zone && !zone.isCave && !zone.isInterior && zone.bounds) return zone.bounds;
    if (zone && !zone.isCave && !zone.isInterior && window.WORLD_BORDERS && window.WORLD_BORDERS.getBounds) {
      return window.WORLD_BORDERS.getBounds(zone);
    }
    const N = (zone && zone.size) || 1568;
    return { x0: 0, x1: N, y0: 0, y1: N };
  }

  function isMobSuppressedByTutorial(zone, hero, m) {
    if (!zone || zone.isCave || zone.isInterior || !isTutorialActive()) return false;
    const tc = getTownCenter(zone);
    const rRing = getTownRingRadius(zone.regionKey || zone.key);
    const dCenter = Math.hypot(m.gx - tc.gx, m.gy - tc.gy);
    if (dCenter < rRing + 42) return true;
    if (hero && Math.hypot(m.gx - hero.gx, m.gy - hero.gy) < 72) return true;
    return false;
  }
  function formatCompact(n) {
    const v = Math.max(0, Math.round(n));
    if (v >= 1e18) return (v / 1e18).toFixed(2).replace(/\.00$/, '') + 'Qi';
    if (v >= 1e15) return (v / 1e15).toFixed(2).replace(/\.00$/, '') + 'Qa';
    if (v >= 1e12) return (v / 1e12).toFixed(2).replace(/\.00$/, '') + 'T';
    if (v >= 1e9)  return (v / 1e9).toFixed(2).replace(/\.00$/, '') + 'B';
    if (v >= 1e6)  return (v / 1e6).toFixed(2).replace(/\.00$/, '') + 'M';
    if (v >= 1e4)  return (v / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    if (v >= 1e3)  return (v / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return String(v);
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.waystonesLit) state.waystonesLit = d.waystonesLit;
      if (d.lairsOpened) state.lairsOpened = d.lairsOpened;
      if (d.digsOpened) state.digsOpened = d.digsOpened;
      if (d.trialsCleared) state.trialsCleared = d.trialsCleared;
      if (d.treasureMapOwned) state.treasureMapOwned = d.treasureMapOwned;
    } catch (_) {}
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        waystonesLit: state.waystonesLit,
        lairsOpened: state.lairsOpened,
        digsOpened: state.digsOpened,
        trialsCleared: state.trialsCleared,
        treasureMapOwned: state.treasureMapOwned
      }));
    } catch (_) {}
  }

  // =========================================================================
  // HI-BIT 48x48 PIXEL ART MONSTER MODEL BAKER (12 BESPOKE NEW MODELS!)
  // =========================================================================
  function outlineCanvas(c, hex = '#16132b') {
    const w = c.width, h = c.height;
    const g = c.getContext('2d', { willReadFrequently: true });
    const img = g.getImageData(0, 0, w, h);
    const d = img.data;
    const out = new Uint8ClampedArray(d);
    const rO = parseInt(hex.slice(1, 3), 16);
    const gO = parseInt(hex.slice(3, 5), 16);
    const bO = parseInt(hex.slice(5, 7), 16);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = (y * w + x) * 4;
        if (d[idx + 3] === 0) {
          if (
            d[((y - 1) * w + x) * 4 + 3] > 20 ||
            d[((y + 1) * w + x) * 4 + 3] > 20 ||
            d[(y * w + (x - 1)) * 4 + 3] > 20 ||
            d[(y * w + (x + 1)) * 4 + 3] > 20
          ) {
            out[idx] = rO; out[idx + 1] = gO; out[idx + 2] = bO; out[idx + 3] = 255;
          }
        }
      }
    }
    g.putImageData(new ImageData(out, w, h), 0, 0);
    return c;
  }

  function bakeCustomMonsterSprite(def) {
    const c = document.createElement('canvas');
    c.width = 48; c.height = 48;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.imageSmoothingEnabled = false;
    const r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    const m = def.model || 'golem';
    const c1 = def.c1 || '#7b8a9e';
    const c2 = def.c2 || '#3c4554';
    const ac = def.accent || '#ffe066';

    if (m === 'boar') {
      // Armored Wild Boar with tusks, spiked spine & muscular body
      r(11, 33, 5, 9, c2); r(20, 34, 5, 8, c2); r(29, 33, 5, 9, c2); // hooves
      r(9, 20, 27, 15, c1); r(11, 18, 22, 6, '#a6704c'); // barrel body
      r(28, 21, 10, 12, c1); r(33, 25, 7, 7, '#cfa082'); // snout
      r(14, 15, 4, 4, '#6e7a8c'); r(20, 14, 4, 5, '#8c99ad'); r(26, 16, 4, 4, '#6e7a8c'); // dorsal spikes
      r(35, 29, 6, 3, '#fff7e0'); r(39, 26, 3, 4, '#ffffff'); // curved tusk
      r(31, 23, 3, 3, '#ff4d6d'); r(32, 23, 1, 1, '#ffffff'); // fierce red eye
      r(15, 22, 11, 8, '#5a6375'); r(17, 24, 7, 3, ac); // iron saddle plate
    } else if (m === 'golem') {
      // Sunstone Sentinel: massive floating-shoulder stone golem with glowing sun core
      r(14, 34, 7, 10, c2); r(27, 34, 7, 10, c2); // pillar legs
      r(12, 16, 24, 19, c1); r(15, 18, 18, 15, c2); // torso
      r(18, 21, 12, 9, '#1b162e'); r(20, 23, 8, 5, ac); r(22, 24, 4, 3, '#ffffff'); // radiant sun core
      r(17, 7, 14, 10, c1); r(19, 10, 10, 4, '#1b162e'); r(20, 11, 3, 2, ac); r(25, 11, 3, 2, ac); // head
      r(4, 15, 9, 13, c1); r(5, 27, 7, 9, c2); // left boulder arm
      r(35, 15, 9, 13, c1); r(36, 27, 7, 9, c2); // right boulder arm
      r(13, 14, 22, 3, '#56c44c'); // mossy shoulders
    } else if (m === 'owl') {
      // Phantom Night-Owl: spread shadow wings, ear tufts, glowing cyan eyes
      r(3, 18, 13, 11, c2); r(5, 20, 9, 7, c1); r(32, 18, 13, 11, c2); r(34, 20, 9, 7, c1); // wings
      r(15, 14, 18, 20, c1); r(18, 20, 12, 12, '#69529e'); // plumed chest
      r(16, 8, 16, 11, c2); r(15, 5, 4, 5, c1); r(29, 5, 4, 5, c1); // horned ears
      r(19, 11, 4, 4, ac); r(25, 11, 4, 4, ac); r(20, 12, 2, 2, '#ffffff'); r(26, 12, 2, 2, '#ffffff'); // eyes
      r(23, 15, 2, 3, '#ffe066'); // beak
      r(18, 34, 4, 5, '#ffe066'); r(26, 34, 4, 5, '#ffe066'); // talons
    } else if (m === 'treant') {
      // Ancient Treant Brute: massive bark trunk, glowing green crown canopy & rune face
      r(12, 35, 8, 9, c1); r(28, 35, 8, 9, c1); // root legs
      r(13, 17, 22, 20, c1); r(16, 19, 16, 16, '#3d2414'); // gnarled trunk
      r(8, 6, 32, 13, c2); r(13, 3, 22, 8, '#3fa349'); r(17, 8, 5, 4, ac); r(27, 9, 5, 4, ac); // leafy crown
      r(18, 21, 4, 4, ac); r(26, 21, 4, 4, ac); r(20, 28, 8, 3, ac); // spirit eyes & mouth
      r(4, 18, 9, 17, c1); r(35, 18, 9, 17, c1); r(3, 31, 8, 7, c2); r(37, 31, 8, 7, c2); // branch fists
    } else if (m === 'wraith') {
      // Neon Katana Wraith: hooded cyber ninja with glowing pink/cyan energy blade
      r(16, 34, 6, 8, '#191433'); r(26, 34, 6, 8, '#191433');
      r(14, 17, 20, 18, c1); r(16, 18, 16, 4, c2); // cyber cloak
      r(17, 8, 14, 11, c1); r(18, 12, 12, 4, '#110d24'); r(19, 13, 10, 2, ac); // glowing visor
      r(30, 6, 4, 26, ac); r(31, 8, 2, 22, '#ffffff'); r(28, 26, 8, 3, c2); // neon katana
      r(8, 20, 7, 11, c1); r(6, 22, 4, 14, c2); // flowing holo scarf
    } else if (m === 'mech') {
      // Assault Mech-Walker: heavy dual-cannon walker with glowing pink cockpit
      r(12, 34, 8, 10, c2); r(28, 34, 8, 10, c2); r(10, 40, 11, 4, c1); r(27, 40, 11, 4, c1); // mech feet
      r(11, 13, 26, 21, c1); r(14, 16, 20, 14, c2); // armored chassis
      r(17, 17, 14, 7, '#110d24'); r(19, 19, 10, 3, ac); r(21, 19, 6, 2, '#ffffff'); // visor cockpit
      r(3, 15, 9, 14, c2); r(2, 23, 8, 5, '#38f8ff'); // left plasma cannon
      r(36, 15, 9, 14, c2); r(38, 23, 8, 5, '#38f8ff'); // right plasma cannon
      r(16, 7, 4, 7, ac); r(28, 7, 4, 7, '#38f8ff'); // shoulder antennas
    } else if (m === 'djinn') {
      // Dune Tempest Djinn: swirling golden-sand vortex tail + armored torso + glowing cyan eyes
      r(19, 34, 10, 9, c2); r(16, 29, 16, 7, c1); r(13, 24, 22, 7, c2); // whirlwind tail
      r(13, 13, 22, 13, c1); r(16, 15, 16, 4, '#ffe066'); // golden chest harness
      r(17, 6, 14, 9, '#f0c478'); r(15, 4, 18, 4, '#e84855'); r(22, 4, 4, 4, ac); // turban & gem
      r(19, 10, 3, 2, ac); r(26, 10, 3, 2, ac); // cyan eyes
      r(6, 14, 8, 10, c1); r(34, 14, 8, 10, c1); // floating sand gauntlets
    } else if (m === 'anubis') {
      // Anubis Halberdier: tall jackal-headed temple guardian in obsidian & gold with glowing spear
      r(15, 34, 6, 10, c1); r(27, 34, 6, 10, c1); r(14, 31, 20, 5, c2); // kilt & legs
      r(14, 16, 20, 16, c1); r(16, 17, 16, 6, c2); r(21, 23, 6, 8, ac); // gold collar & ankh
      r(17, 8, 14, 10, c1); r(16, 2, 4, 8, c1); r(28, 2, 4, 8, c1); // jackal ears
      r(19, 12, 3, 2, ac); r(26, 12, 3, 2, ac); // glowing eyes
      r(37, 4, 3, 38, c2); r(34, 5, 9, 8, ac); r(36, 7, 5, 4, '#ffffff'); // solar halberd
    } else if (m === 'valkyrie') {
      // Frost Valkyrie: crystal wings, winged helm, ice lance
      r(2, 14, 13, 15, ac); r(5, 17, 9, 9, '#ffffff'); r(33, 14, 13, 15, ac); r(34, 17, 9, 9, '#ffffff'); // ice wings
      r(16, 17, 16, 19, c2); r(18, 18, 12, 10, c1); // glacial armor dress
      r(17, 8, 14, 10, c1); r(19, 12, 10, 3, '#1e3557'); r(20, 12, 3, 2, ac); r(25, 12, 3, 2, ac); // visor
      r(14, 6, 4, 6, '#ffffff'); r(30, 6, 4, 6, '#ffffff'); // helm wings
      r(36, 6, 3, 34, '#e0fbff'); r(34, 4, 7, 7, ac); // ice spear
    } else if (m === 'yeti') {
      // Glacier Yeti: colossal shaggy white beast with blue ice horns & roaring maw
      r(11, 34, 9, 10, c2); r(28, 34, 9, 10, c2);
      r(9, 14, 30, 22, c1); r(12, 16, 24, 17, '#d4eefc'); // huge shaggy chest
      r(15, 6, 18, 12, c1); r(11, 4, 5, 7, ac); r(32, 4, 5, 7, ac); // ice horns
      r(18, 10, 4, 3, '#38f8ff'); r(26, 10, 4, 3, '#38f8ff'); // glowing frost eyes
      r(19, 14, 10, 3, '#1b2c4a'); r(20, 14, 2, 2, '#ffffff'); r(26, 14, 2, 2, '#ffffff'); // fangs
      r(2, 16, 9, 18, c1); r(37, 16, 9, 18, c1); r(2, 29, 9, 7, c2); r(37, 29, 9, 7, c2); // massive fists
    } else if (m === 'drake') {
      // Slag Hell-Drake: molten-winged wyvern breathing embers
      r(2, 12, 14, 15, c1); r(4, 15, 10, 9, c2); r(32, 12, 14, 15, c1); r(34, 15, 10, 9, c2); // lava wings
      r(15, 17, 18, 17, c1); r(18, 19, 12, 12, c2); r(20, 21, 8, 7, ac); // molten belly
      r(16, 8, 16, 11, c1); r(14, 4, 4, 6, ac); r(30, 4, 4, 6, ac); // horns
      r(19, 11, 3, 3, ac); r(26, 11, 3, 3, ac); // fiery eyes
      r(21, 33, 6, 10, c1); r(22, 36, 4, 6, c2); // drake tail
    } else {
      // Iron Juggernaut: furnace-plated titan with molten chest grate & colossal hammer
      r(11, 34, 9, 10, c2); r(28, 34, 9, 10, c2);
      r(10, 13, 28, 23, c1); r(13, 16, 22, 17, c2); // furnace body
      r(16, 19, 16, 10, '#1c1012'); r(18, 21, 12, 6, '#ff591c'); r(20, 22, 8, 4, ac); // blazing core
      r(17, 6, 14, 9, c1); r(19, 9, 10, 3, '#ff591c'); r(21, 9, 6, 2, '#ffffff'); // visor slit
      r(3, 15, 8, 16, c1); r(37, 15, 8, 16, c1); // armored arms
      r(37, 5, 4, 34, '#7d4d2c'); r(32, 4, 14, 9, '#3d414f'); r(34, 6, 10, 5, ac); // molten sledgehammer
    }
    outlineCanvas(c, '#16132b');
    const gpuC = document.createElement('canvas'); gpuC.width = 48; gpuC.height = 48;
    const gg = gpuC.getContext('2d'); gg.imageSmoothingEnabled = false; gg.drawImage(c, 0, 0);
    return gpuC;
  }

  function getMonsterSprite(def) {
    if (def.spriteKey) {
      const ext = window.GAME_ASSETS && window.GAME_ASSETS.monsters
        ? window.GAME_ASSETS.monsters[def.spriteKey]
        : null;
      if (ext && ext.img && ext.img.width > 0) return ext.img;
    }
    if (spriteCache[def.id]) return spriteCache[def.id];
    const baked = bakeCustomMonsterSprite(def);
    spriteCache[def.id] = baked;
    return baked;
  }

  function snapWalkable(zone, gx, gy) {
    const N = zone.size;
    const b = getZoneBounds(zone);
    const pad = zone.isCave ? 6 : 20;
    const ok = (x, y) => x >= b.x0 + pad && y >= b.y0 + pad && x < b.x1 - pad && y < b.y1 - pad && ((zone.flags[x * N + y] & 1) === 1);
    if (ok(gx, gy)) return { gx, gy };
    for (let r = 1; r <= 14; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dy = -r; dy <= r; dy++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          if (ok(gx + dx, gy + dy)) return { gx: gx + dx, gy: gy + dy };
        }
      }
    }
    return { gx, gy };
  }

  function getZoneKey(zone) {
    if (!zone) return null;
    if (zone.isCave && !zone.isInterior) return (zone.caveMeta && zone.caveMeta.id) || `CAVE_${zone.regionKey || zone.key}`;
    return zone.regionKey || zone.key;
  }

  function canMobWalk(zone, gx, gy) {
    if (!zone || !zone.flags) return true;
    const N = zone.size || 1568;
    const b = getZoneBounds(zone);
    const rx = Math.round(gx), ry = Math.round(gy);
    const pad = zone.isCave ? 5 : 17;
    if (rx < b.x0 + pad || ry < b.y0 + pad || rx >= b.x1 - pad || ry >= b.y1 - pad) return false;
    return (zone.flags[rx * N + ry] & 1) === 1;
  }

  // Smooth collision-aware monster movement (slides around trees, rocks, buildings & cave walls!)
  function tryMoveMonster(zone, m, dx, dy) {
    const nx = m.gx + dx, ny = m.gy + dy;
    if (canMobWalk(zone, nx, ny)) {
      m.gx = nx; m.gy = ny;
      return true;
    }
    if (Math.abs(dx) > 1e-4 && canMobWalk(zone, nx, m.gy)) {
      m.gx = nx;
      return true;
    }
    if (Math.abs(dy) > 1e-4 && canMobWalk(zone, m.gx, ny)) {
      m.gy = ny;
      return true;
    }
    // Perpendicular steering slide around a tree trunk
    const len = Math.hypot(dx, dy) || 1;
    const px = (-dy / len) * len * 0.85 * (m.flankSign || 1);
    const py = (dx / len) * len * 0.85 * (m.flankSign || 1);
    if (canMobWalk(zone, m.gx + px, m.gy + py)) {
      m.gx += px; m.gy += py;
      return true;
    }
    if (canMobWalk(zone, m.gx - px, m.gy - py)) {
      m.gx -= px; m.gy -= py;
      return true;
    }
    return false;
  }

  function alertNearbyPack(data, sourceMob, radius = 9.5) {
    if (!data || !sourceMob) return;
    for (const o of data.monsters) {
      if (o === sourceMob || o.hp <= 0) continue;
      if (Math.hypot(o.gx - sourceMob.gx, o.gy - sourceMob.gy) <= radius) {
        if (!o.aggroLock || o.aggroLock < 3.0) {
          o.alertT = 0.85;
        }
        o.aggroLock = Math.max(o.aggroLock || 0, 6.5);
      }
    }
  }

  function pickDepthMonsterDef(defs, distFromCenter, rRing) {
    const depth = Math.max(0, (distFromCenter - (rRing + 8)) / 185);
    const roll = Math.random();
    if (depth < 0.28) {
      // Rim / outer edge of town ring: almost entirely weak tier-1 mobs (e.g. Slimes!)
      return roll < 0.84 ? defs[0] : defs[1];
    }
    if (depth < 0.62) {
      // Mid Forest: stronger tier-1 + ranged + charger bruisers
      if (roll < 0.34) return defs[0];
      if (roll < 0.70) return defs[1];
      return defs[2];
    }
    // Deep Forest & Expanded v24 Roster:
    if (defs.length > 4) return defs[Math.floor(Math.random() * defs.length)];
    if (roll < 0.16) return defs[0];
    if (roll < 0.46) return defs[1];
    if (roll < 0.80) return defs[2];
    return defs[3];
  }

  function createMonsterObj(def, gx, gy, extra = {}) {
    const lvMin = def.lvMin != null ? def.lvMin : Math.max(1, (def.lv || 1) - 2);
    const lvMax = def.lvMax != null ? def.lvMax : ((def.lv || 1) + 6);
    const span = Math.max(1, lvMax - lvMin);

    let lv;
    if (extra.forcedLv != null) {
      lv = Math.max(lvMin, Math.min(lvMax, Math.round(extra.forcedLv)));
    } else if (extra.depthRatio != null) {
      const dr = Math.max(0, Math.min(1, extra.depthRatio));
      const jitter = (Math.random() - 0.5) * 0.18;
      const frac = Math.max(0, Math.min(1, dr + jitter));
      lv = Math.round(lvMin + span * frac);
    } else {
      lv = Math.round(lvMin + span * (0.2 + Math.random() * 0.5));
    }

    const lvFrac = Math.max(0, Math.min(1, (lv - lvMin) / span));
    const sizeMin = def.sizeMin != null ? def.sizeMin : Math.round((def.size || 42) * 0.72);
    const sizeMax = def.sizeMax != null ? def.sizeMax : Math.round((def.size || 42) * 1.28);
    // Smooth proportional growth per level (capped sensibly per creature)
    const dynSize = Math.round(sizeMin + (sizeMax - sizeMin) * lvFrac);

    const baseLv = def.lv || lvMin;
    const lvDelta = lv - baseLv;
    const hpMul = Math.max(0.42, Math.min(4.8, Math.pow(1.15, lvDelta)));
    const dmgMul = Math.max(0.62, Math.min(2.35, 1 + lvDelta * 0.085));
    const rewMul = Math.max(0.58, Math.min(3.4, 1 + lvDelta * 0.14));

    const maxHp = Math.max(40, Math.round(def.hp * hpMul));
    const dmg = Math.max(4, Math.round(def.dmg * dmgMul));
    const exp = Math.max(10, Math.round((def.exp || 40) * rewMul));
    const gold = Math.max(6, Math.round((def.gold || 20) * rewMul));

    const obj = {
      def, gx, gy, homeX: gx, homeY: gy,
      lv, size: dynSize,
      hp: maxHp, maxHp, dmg, exp, gold,
      vx: 0, vy: 0, kbX: 0, kbY: 0,
      atkCd: 0.45 + Math.random() * 0.65,
      teleT: 0, teleMax: def.isElite ? 0.52 : 0.36,
      hitFlash: 0, patrolT: 1 + Math.random() * 2,
      flankSign: Math.random() < 0.5 ? -1 : 1,
      alertT: 0, aggroLock: 0, enraged: false,
      ...extra
    };
    if (window.V24_SYSTEMS && window.V24_SYSTEMS.maybeMutateMonster) window.V24_SYSTEMS.maybeMutateMonster(obj, extra.depthRatio || 0);
    return obj;
  }

  // =========================================================================
  // 1. INITIALIZE BIOME ADVENTURE POIs & DENSE WILD MONSTERS
  // =========================================================================
  function ensureZoneAdventure(zone) {
    if (!zone || zone.isInterior) return null;
    const zKey = getZoneKey(zone);
    if (state.zones[zKey]) return state.zones[zKey];
    const rk = zone.regionKey || zone.key || 'MEADOW';
    if (zone.isCave) {
      const defs = MONSTER_DEFS[rk] || MONSTER_DEFS.MEADOW;
      const monsters = [];
      const rooms = zone.caveRooms || [];
      for (let ri = 1; ri < rooms.length; ri++) {
        const r = rooms[ri];
        const count = r.role === 'deep_vault' ? 3 : (r.role === 'grand_hall' ? 4 : 2);
        for (let k = 0; k < count; k++) {
          const a = (k / Math.max(1, count)) * Math.PI * 2 + ri;
          const mx = Math.round(r.cx + Math.cos(a) * Math.min(4.5, r.rx * 0.55));
          const my = Math.round(r.cy + Math.sin(a) * Math.min(4.5, r.ry * 0.55));
          if (!canMobWalk(zone, mx, my)) continue;
          const def = (r.role === 'deep_vault' && k === 0) ? defs[3] : defs[(ri + k) % 3];
          monsters.push(createMonsterObj(def, mx, my, { roaming: true, isCaveMob: true }));
        }
      }
      const caveData = { rk, isCave: true, monsters, projectiles: [], lairs: [], waystones: [], digs: [], trials: [], merchant: null };
      state.zones[zKey] = caveData;
      return caveData;
    }

    const tc = getTownCenter(zone);
    const CX = tc.gx, CY = tc.gy;
    const rectB = getZoneBounds(zone);
    const isCorridor = (zone.size >= 1400);
    const defs = MONSTER_DEFS[rk] || MONSTER_DEFS.MEADOW;
    const rc = (window.WORLD_BORDERS && window.WORLD_BORDERS.ROYAL_CITADEL_POS && window.WORLD_BORDERS.ROYAL_CITADEL_POS[rk]) || { gx: CX, gy: 92 };
    const isSafeSpot = (gx, gy) => !!(window.WORLD_EVENTS && window.WORLD_EVENTS.isInSafeOutpost && window.WORLD_EVENTS.isInSafeOutpost(zone, gx, gy, 4));

    // 1) Fixed Teleport Waystones (4 in town + 2 along 20k×50k corridor = 6!)
    const wsKeyMap = { MEADOW: 'waystone_meadow', WOODS: 'waystone_woods', CYBER: 'waystone_neon', PYRAMID: 'waystone_desert', FROST: 'waystone_frost', FOUNDRY: 'waystone_foundry' };
    const wsSpriteKey = wsKeyMap[rk] || 'waystone_meadow';
    const wsRaw = (Array.isArray(zone._fixedWaystones) && zone._fixedWaystones.length >= 4)
      ? zone._fixedWaystones
      : [
          { id: `${rk}_ws_0`, vi: 'Waystone Quảng Trường',       en: 'Town Square Waystone',   gx: CX - 9,       gy: CY + 18,      defaultLit: true },
          { id: `${rk}_ws_1`, vi: 'Waystone Rừng Tây',           en: 'West Forest Waystone',   gx: CX - 108,     gy: CY - 7,       defaultLit: false },
          { id: `${rk}_ws_2`, vi: 'Waystone Rừng Đông',          en: 'East Forest Waystone',   gx: CX + 108,     gy: CY - 7,       defaultLit: false },
          { id: `${rk}_ws_3`, vi: 'Waystone Cổng Pháo Đài Boss', en: 'Boss Fortress Waystone', gx: rc.gx - 10,   gy: rc.gy + 34,   defaultLit: false }
        ];
    const waystones = wsRaw.map((w) => {
      if (w.defaultLit && state.waystonesLit[w.id] == null) state.waystonesLit[w.id] = true;
      return { ...w, spriteKey: wsSpriteKey, ...snapWalkable(zone, w.gx, w.gy) };
    });

    const rRing = getTownRingRadius(rk);
    const maxForestDist = isCorridor ? 240 : Math.min(255, Math.floor(zone.size * 0.42));

    // 2) 10 Monster Lairs — spread along the 1,100-tile Expedition Corridor & outer town woods!
    const lairs = [];
    const monsters = [];
    for (let i = 0; i < 10; i++) {
      let rawX, rawY, dRatio;
      if (isCorridor) {
        const prog = (i + 0.5) / 10;
        rawY = Math.round(1210 - prog * 960);
        const side = (i % 2 === 0) ? -1 : 1;
        rawX = Math.round(CX + side * (110 + ((i * 47) % 130)));
        dRatio = Math.max(0.08, Math.min(0.95, prog));
      } else {
        const ang = (i / 10) * Math.PI * 2 + 0.25;
        const dist = Math.min(maxForestDist - 12, rRing + 46 + (i % 3) * 44);
        rawX = Math.round(CX + Math.cos(ang) * dist);
        rawY = Math.round(CY + Math.sin(ang) * dist);
        dRatio = Math.max(0, Math.min(1, (dist - (rRing + 10)) / Math.max(40, maxForestDist - (rRing + 10))));
      }
      const pos = snapWalkable(zone, rawX, rawY);
      if (isSafeSpot(pos.gx, pos.gy) || Math.hypot(pos.gx - rc.gx, pos.gy - rc.gy) < 64) continue;
      const lid = `${rk}_lair_${i}`;
      lairs.push({ id: lid, gx: pos.gx, gy: pos.gy });
      if (!state.lairsOpened[lid]) {
        for (let m = 0; m < 4; m++) {
          const ma = (m / 4) * Math.PI * 2;
          const mp = snapWalkable(zone, Math.round(pos.gx + Math.cos(ma) * 4.5), Math.round(pos.gy + Math.sin(ma) * 4.5));
          const def = (m === 3) ? defs[3] : pickDepthMonsterDef(defs, rRing + 20 + dRatio * 180, rRing);
          monsters.push(createMonsterObj(def, mp.gx, mp.gy, { lairId: lid, depthRatio: Math.min(1, dRatio + (m === 3 ? 0.15 : 0)) }));
        }
      }
    }

    // 3) 28 Depth-Graded Wilderness Packs — Town outskirts + full 20k×50k Expedition Corridor!
    const packCount = isCorridor ? 28 : 22;
    for (let p = 0; p < packCount; p++) {
      let center, dRatio, band;
      if (isCorridor && p >= 6) {
        const idxC = p - 6;
        const prog = (idxC + 0.4) / (packCount - 6);
        const py = Math.round(1230 - prog * 1010);
        const px = Math.round(rectB.x0 + 52 + (((idxC * 137) % 100) / 100) * (rectB.x1 - rectB.x0 - 104));
        center = snapWalkable(zone, px, py);
        dRatio = Math.max(0.05, Math.min(0.96, prog));
        band = Math.min(4, Math.floor(dRatio * 5));
      } else {
        const ang = (p / 6) * Math.PI * 2 + 0.14;
        band = p % 3;
        const dist = Math.min(maxForestDist, rRing + 22 + band * 34 + ((p * 7) % 11));
        dRatio = Math.max(0, Math.min(1, (dist - (rRing + 10)) / Math.max(40, maxForestDist - (rRing + 10))));
        center = snapWalkable(zone, Math.round(CX + Math.cos(ang) * dist), Math.round(CY + Math.sin(ang) * dist));
      }
      if (Math.hypot(center.gx - CX, center.gy - CY) < rRing + 10) continue;
      if (isSafeSpot(center.gx, center.gy) || Math.hypot(center.gx - rc.gx, center.gy - rc.gy) < 62) continue;
      const packSz = (band === 0) ? 2 : ((p % 3 === 0) ? 3 : 2);
      for (let j = 0; j < packSz; j++) {
        const jAng = (j / packSz) * Math.PI * 2 + p;
        const mp = snapWalkable(zone, Math.round(center.gx + Math.cos(jAng) * 3.8), Math.round(center.gy + Math.sin(jAng) * 3.8));
        if (Math.hypot(mp.gx - CX, mp.gy - CY) < rRing + 8 || isSafeSpot(mp.gx, mp.gy)) continue;
        const def = pickDepthMonsterDef(defs, rRing + 15 + dRatio * 185, rRing);
        monsters.push(createMonsterObj(def, mp.gx, mp.gy, { roaming: true, depthRatio: dRatio }));
      }
    }
    // 4 Patrol Field Elites along the upper Corridor & Deep Forest!
    for (let e = 0; e < 4; e++) {
      const ep = isCorridor
        ? snapWalkable(zone, CX + (e % 2 === 0 ? -135 : 135), 980 - e * 215)
        : snapWalkable(zone, Math.round(CX + Math.cos(e * (Math.PI / 2) + 0.78) * Math.min(maxForestDist - 8, rRing + 112)), Math.round(CY + Math.sin(e * (Math.PI / 2) + 0.78) * Math.min(maxForestDist - 8, rRing + 112)));
      if (!isSafeSpot(ep.gx, ep.gy)) {
        monsters.push(createMonsterObj(defs[3], ep.gx, ep.gy, { roaming: true, depthRatio: 0.75 + e * 0.06 }));
      }
    }

    // 4) 6 Shimmering Dig Spots (3 near town + 3 along corridor)
    const digs = [];
    for (let i = 0; i < 6; i++) {
      let dp;
      if (isCorridor && i >= 3) {
        dp = snapWalkable(zone, CX + (i % 2 === 0 ? -120 : 120), 1080 - (i - 3) * 280);
      } else {
        const ang = (i / 6) * Math.PI * 2 + 0.52;
        const dist = 68 + (i % 2) * 48;
        dp = snapWalkable(zone, Math.round(CX + Math.cos(ang) * dist), Math.round(CY + Math.sin(ang) * dist));
      }
      digs.push({ id: `${rk}_dig_${i}`, gx: dp.gx, gy: dp.gy });
    }

    // 5) 2 Ancient Trial Statues
    const trials = [
      { id: `${rk}_trial_0`, vi: 'Tượng Thử Thách Tây Bắc', en: 'NW Trial Statue', ...snapWalkable(zone, CX - 82, CY - 76) },
      { id: `${rk}_trial_1`, vi: 'Tượng Thử Thách Đông Nam',en: 'SE Trial Statue', ...snapWalkable(zone, CX + 86, CY + 74) }
    ];

    // 6) Wandering Merchant
    const mPos = snapWalkable(zone, CX + 36, CY + 26);
    const merchant = { gx: mPos.gx, gy: mPos.gy, rk };

    const data = { rk, monsters, projectiles: [], lairs, waystones, digs, trials, merchant };
    state.zones[zKey] = data;
    return data;
  }

  function spawnMobPackNearHero(zone, hero, count = 8) {
    if (!zone || zone.isCave || zone.isInterior || !hero) return 0;
    const data = ensureZoneAdventure(zone);
    if (!data) return 0;
    const defs = MONSTER_DEFS[data.rk] || MONSTER_DEFS.MEADOW;
    let added = 0;
    const tc = getTownCenter(zone);
    const rRing = getTownRingRadius(data.rk);
    const hDist = zone.size >= 1400 ? Math.max(0, tc.gy - hero.gy) * 0.25 : Math.hypot(hero.gx - tc.gx, hero.gy - tc.gy);
    const baseDepth = Math.max(0, Math.min(1, (hDist - rRing) / 170));
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const r = 7 + Math.random() * 5;
      const sp = snapWalkable(zone, Math.round(hero.gx + Math.cos(a) * r), Math.round(hero.gy + Math.sin(a) * r));
      const def = (i === count - 1) ? defs[3] : defs[i % 3];
      data.monsters.push(createMonsterObj(def, sp.gx, sp.gy, { roaming: true, depthRatio: Math.min(1, baseDepth + (i / count) * 0.35), isDevSpawn: true }));
      added++;
    }
    return added;
  }

  function isLairCleared(data, lairId) {
    return !data.monsters.some((m) => m.lairId === lairId && m.hp > 0);
  }

  function handleMonsterKill(data, m, zone, hero, night) {
    if (window.COMBAT_VFX && window.COMBAT_VFX.onKill) {
      window.COMBAT_VFX.onKill(m.gx, m.gy, {
        mobId: m.def.id,
        isElite: !!m.def.isElite,
        col1: m.def.c1 || '#ffe066',
        col2: m.def.accent || m.def.c2 || '#5ef2ff'
      });
    }
    const goldMul = (window.RELICS_SYSTEM && window.RELICS_SYSTEM.getGoldMultiplier) ? window.RELICS_SYSTEM.getGoldMultiplier() : 1.0;
    const ttStats = (window.TALENT_TREE && window.TALENT_TREE.getStats) ? window.TALENT_TREE.getStats() : null;
    const ttGoldMul = ttStats ? (ttStats.goldExpMul || 1.0) : 1.0;
    const ttRareAdd = ttStats ? (ttStats.rareDropBonus || 0) : 0;
    const gold = Math.round((m.gold || m.def.gold) * (night ? 1.8 : 1.0) * goldMul * ttGoldMul);
    if (window.RPG_SYSTEMS) window.RPG_SYSTEMS.addGold(gold);
    if (window.RELICS_SYSTEM) window.RELICS_SYSTEM.onMonsterKilled(zone, hero, m.gx, m.gy);
    if (state.hooks.addItem) {
      if (Math.random() < Math.min(1.0, (m.def.isElite ? 0.95 : 0.60) + ttRareAdd)) state.hooks.addItem(m.def.drop, m.def.isElite ? 2 : 1);
      if (night && Math.random() < (m.def.isElite ? 0.95 : 0.65)) {
        state.hooks.addItem('starlight_dust', m.def.isElite ? 2 : 1);
        state.dmgTexts.push({ gx: m.gx, gy: m.gy, wyOff: -38, text: '✨ +Starlight', col: '#c792ff', life: 1.0 });
      }
    }
    if (window.AudioSFX) window.AudioSFX.play('pickup');
    if (window.LEVEL_SYSTEM) {
      const baseExp = m.exp || m.def.exp || 40;
      const xpGain = Math.round(baseExp * (night ? 1.4 : 1.0));
      window.LEVEL_SYSTEM.addExp(xpGain, { gx: m.gx, gy: m.gy });
    }
    if (window.QUEST_SYSTEM) window.QUEST_SYSTEM.onMonsterKilled();
    if (window.V24_SYSTEMS && window.V24_SYSTEMS.onMutantKilled) window.V24_SYSTEMS.onMutantKilled(m, state.hooks);
    if (window.V25_OVERHAUL && window.V25_OVERHAUL.onMonsterKilled) window.V25_OVERHAUL.onMonsterKilled(m);

    if (m.trialId && state.activeTrial && state.activeTrial.id === m.trialId) {
      state.activeTrial.remaining--;
      if (state.activeTrial.remaining <= 0) {
        const tid = state.activeTrial.id;
        state.trialsCleared[tid] = true;
        state.activeTrial = null;
        save();
        if (window.RPG_SYSTEMS) window.RPG_SYSTEMS.addGold(260);
        if (window.LEVEL_SYSTEM) window.LEVEL_SYSTEM.addExp(240, { gx: m.gx, gy: m.gy });
        if (state.hooks.addItem) {
          state.hooks.addItem('starlight_dust', 3);
          state.hooks.addItem('ancient_relic', 1);
        }
        if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
        if (state.hooks.showToast) {
          state.hooks.showToast(
            lang() === 'en' ? '🏆 Trial Completed!' : '🏆 Hoàn Thành Thử Thách Tượng Cổ!',
            lang() === 'en' ? 'Reward: +260 Gold, 3× Starlight Dust & 1× Ancient Relic!' : 'Thưởng: +260 Gold, 3× Mảnh Ánh Sao & 1× Di Vật Cổ!'
          );
        }
      }
    }
  }

  // =========================================================================
  // 2. HERO COMBAT HOOKS
  // =========================================================================
  function damageMonstersInArc(zone, hero, aimAngle, dmg, crit) {
    if (!zone || zone.isInterior || !hero) return 0;
    const data = ensureZoneAdventure(zone);
    if (!data) return 0;
    const night = isNight();
    let hits = 0;

    for (let i = data.monsters.length - 1; i >= 0; i--) {
      const m = data.monsters[i];
      if (!m.isDevSpawn && isMobSuppressedByTutorial(zone, hero, m)) continue;
      const dx = m.gx - hero.gx, dy = m.gy - hero.gy;
      const dist = Math.hypot(dx, dy);
      if (dist > 4.8) continue;
      if (dist > 1.8 && aimAngle != null) {
        const ma = Math.atan2(dy, dx);
        const diff = Math.abs(Math.atan2(Math.sin(ma - aimAngle), Math.cos(ma - aimAngle)));
        if (diff > 1.45) continue;
      }

      hits++;
      const scaledMelee = Math.max(1, Math.round(dmg));
      m.hp -= scaledMelee;
      if (window.V25_OVERHAUL && window.V25_OVERHAUL.onDealDamage) window.V25_OVERHAUL.onDealDamage(scaledMelee);
      m.hitFlash = 0.16;
      const len = dist || 1;
      const kbScale = m.def.isElite ? 4.2 : 9.0;
      m.kbX = (dx / len) * kbScale;
      m.kbY = (dy / len) * kbScale;
      m.aggroLock = Math.max(m.aggroLock || 0, 7.5);
      alertNearbyPack(data, m, 9.5);

      if (window.COMBAT_VFX && window.COMBAT_VFX.spawnDmg) {
        window.COMBAT_VFX.spawnDmg(m.gx, m.gy, scaledMelee, { crit });
      } else {
        const dStr = formatCompact(scaledMelee);
        state.dmgTexts.push({ gx: m.gx, gy: m.gy, wyOff: -24, text: crit ? `💥${dStr}!` : `-${dStr}`, col: crit ? '#ffe082' : '#ffffff', life: 0.75 });
      }

      if (m.hp <= 0) {
        handleMonsterKill(data, m, zone, hero, night);
        data.monsters.splice(i, 1);
      }
    }
    return hits;
  }

  function damageMonstersInRadius(zone, hero, cx, cy, radius, dmg, opts = {}) {
    if (!zone || zone.isInterior || !hero) return 0;
    const data = ensureZoneAdventure(zone);
    if (!data) return 0;
    const night = isNight();
    const crit = !!opts.crit;
    const kbForce = opts.knockback != null ? opts.knockback : 5.5;
    const srcGx = opts.sourceGx != null ? opts.sourceGx : cx;
    const srcGy = opts.sourceGy != null ? opts.sourceGy : cy;
    let hits = 0;

    for (let i = data.monsters.length - 1; i >= 0; i--) {
      const m = data.monsters[i];
      if (!m.isDevSpawn && isMobSuppressedByTutorial(zone, hero, m)) continue;
      if (opts.singleTarget && m !== opts.singleTarget) continue;
      const dx = m.gx - cx, dy = m.gy - cy;
      const dist = Math.hypot(dx, dy);
      if (!opts.singleTarget && dist > radius) continue;

      hits++;
      m.hp -= dmg;
      if (window.V25_OVERHAUL && window.V25_OVERHAUL.onDealDamage) window.V25_OVERHAUL.onDealDamage(dmg);
      m.hitFlash = 0.16;
      m.aggroLock = Math.max(m.aggroLock || 0, 7.5);
      alertNearbyPack(data, m, 9.5);
      if (kbForce > 0) {
        const kdx = m.gx - srcGx, kdy = m.gy - srcGy;
        const klen = Math.hypot(kdx, kdy) || 1;
        const resist = m.def.isElite ? 0.42 : 1.0;
        m.kbX = (kdx / klen) * kbForce * resist;
        m.kbY = (kdy / klen) * kbForce * resist;
      }
      if (opts.status === 'freeze') m.freezeT = Math.max(m.freezeT || 0, (opts.statusDur || 2.5) * (m.def.isElite ? 0.55 : 1));
      else if (opts.status === 'burn') { m.burnT = Math.max(m.burnT || 0, opts.statusDur || 3.0); m.burnTick = 0.45; }
      else if (opts.status === 'shock') m.shockT = Math.max(m.shockT || 0, opts.statusDur || 2.0);

      if (window.COMBAT_VFX && window.COMBAT_VFX.spawnDmg) {
        window.COMBAT_VFX.spawnDmg(m.gx, m.gy, dmg, { crit, color: opts.color, rainbow: !!opts.rainbow });
      } else {
        const dStr = formatCompact(dmg);
        state.dmgTexts.push({ gx: m.gx, gy: m.gy, wyOff: -24, text: crit ? `💥${dStr}!` : `-${dStr}`, col: opts.color || (crit ? '#ffe082' : '#ffffff'), life: 0.78 });
      }

      if (m.hp <= 0) {
        handleMonsterKill(data, m, zone, hero, night);
        data.monsters.splice(i, 1);
      }
    }
    return hits;
  }

  function applyBlackHolePull(zone, cx, cy, radius, dt, strength = 1.0) {
    if (!zone || zone.isInterior) return;
    const data = ensureZoneAdventure(zone);
    if (!data) return;
    const N = zone.size || 640;
    for (const m of data.monsters) {
      const dx = cx - m.gx, dy = cy - m.gy;
      const d = Math.hypot(dx, dy);
      if (d > radius || d < 0.05) continue;
      const resist = m.def.isElite ? 0.55 : 1.0;
      const pull = (4.8 + (1 - d / radius) * 6.5) * strength * resist;
      const swirl = 3.2 * strength * resist;
      const nx = dx / d, ny = dy / d;
      tryMoveMonster(zone, m, (nx * pull - ny * swirl) * dt, (ny * pull + nx * swirl) * dt);
      m.bhStretchT = 0.14;
    }
  }

  function findMonsterAtWorld(zone, wx, wy, gridToWorld, getGroundScreenY, LAND_ELEV) {
    if (!zone || zone.isInterior) return null;
    const data = state.zones[getZoneKey(zone)];
    if (!data) return null;
    for (const m of data.monsters) {
      const p = gridToWorld(m.gx, m.gy);
      const sy = getGroundScreenY(m.gx, m.gy, LAND_ELEV, 0);
      const mSz = m.size || m.def.size || 42;
      const rad = Math.max(16, Math.round(mSz * 0.45));
      if (Math.abs(wx - p.wx) <= rad && wy >= sy - mSz && wy <= sy + 8) return m;
    }
    return null;
  }

  // =========================================================================
  // 3. WANDERING MERCHANT MODAL
  // =========================================================================
  function openWanderingMerchant(rk) {
    if (!merchantModalEl) {
      merchantModalEl = document.createElement('div');
      merchantModalEl.id = 'rpg-modal-overlay';
      merchantModalEl.style.zIndex = '510';
      document.body.appendChild(merchantModalEl);
    }
    const isEn = lang() === 'en';
    const gold = window.RPG_SYSTEMS ? window.RPG_SYSTEMS.state.gold : 0;
    const hasMap = !!state.treasureMapOwned[rk];

    const goods = [
      { id: 'tmap',           ico: '🗺', name: isEn ? 'Biome Treasure Map' : 'Bản Đồ Kho Báu Đảo',  price: 90,  owned: hasMap, desc: isEn ? 'Reveals all Dig Spots & Lairs on Full Map!' : 'Đánh dấu toàn bộ Điểm Đào & Ổ Quái lên Full Map!' },
      { id: 'starlight_dust', ico: '✨', name: isEn ? 'Starlight Dust ×2'  : 'Mảnh Ánh Sao ×2',     price: 110, owned: false,  desc: isEn ? 'Rare nocturnal crafting essence.' : 'Bụi sao hiếm rơi trong đêm Săn Đêm.' },
      { id: 'ancient_relic',  ico: '🏺', name: isEn ? 'Ancient Relic'      : 'Di Vật Cổ Đại',       price: 150, owned: false,  desc: isEn ? 'Priceless artifact from ancient ruins.' : 'Cổ vật quý giá từ tàn tích cổ.' },
      { id: 'herb_soup',      ico: '🍲', name: isEn ? 'Herb Soup ×2'       : 'Súp Thảo Dược ×2',    price: 55,  owned: false,  desc: isEn ? 'Restores +78% Energy & +60 HP [3].' : 'Hồi +78% Năng lượng & +60 HP [3].' }
    ];

    const rows = goods.map((g) => {
      const can = !g.owned && gold >= g.price;
      return `<div class="rpg-row">
        <div><b>${g.ico} ${g.name}</b><div class="rpg-sub">${g.desc}</div></div>
        <button class="rpg-act-btn ${g.owned ? 'done' : (can ? '' : 'dim')}" data-wm="${g.id}" ${!can ? 'disabled' : ''}>
          ${g.owned ? '✓' : `${g.price} G`}
        </button>
      </div>`;
    }).join('');

    merchantModalEl.innerHTML = `<div class="rpg-modal-card">
      <div class="rpg-m-head"><span>🟣 ${isEn ? 'WANDERING MERCHANT' : 'THƯƠNG NHÂN DU HÀNH'} • 🪙 ${gold} G</span><button class="rpg-m-x" id="wm-close">✕</button></div>
      <div class="rpg-m-body">${rows}</div>
    </div>`;
    merchantModalEl.classList.add('open');
    if (window.AudioSFX) window.AudioSFX.play('ui_open');

    const closeWm = () => { merchantModalEl.classList.remove('open'); };
    merchantModalEl.onclick = (e) => { if (e.target === merchantModalEl) closeWm(); };
    merchantModalEl.querySelector('#wm-close').onclick = closeWm;

    merchantModalEl.querySelectorAll('[data-wm]').forEach((btn) => {
      btn.onclick = () => {
        const g = goods.find((x) => x.id === btn.dataset.wm);
        if (!g || !window.RPG_SYSTEMS || window.RPG_SYSTEMS.state.gold < g.price) return;
        window.RPG_SYSTEMS.state.gold -= g.price;
        window.RPG_SYSTEMS.save();
        if (g.id === 'tmap') {
          state.treasureMapOwned[rk] = true;
          save();
        } else if (state.hooks.addItem) {
          state.hooks.addItem(g.id, g.id === 'ancient_relic' ? 1 : 2);
        }
        if (window.AudioSFX) window.AudioSFX.play('buy');
        openWanderingMerchant(rk);
      };
    });
  }

  // =========================================================================
  // 4. [F] INTERACTION FOR WAYSTONES, LAIR CHESTS, DIG SPOTS, TRIALS, MERCHANT
  // =========================================================================
  function handleInteract(zone, hero, hooks) {
    if (!zone || zone.isCave || zone.isInterior || !hero) return false;
    const data = ensureZoneAdventure(zone);
    if (!data) return false;
    const isEn = lang() === 'en';

    for (const ws of data.waystones) {
      if (Math.hypot(hero.gx - ws.gx, hero.gy - ws.gy) <= 3.6) {
        const wasLit = !!state.waystonesLit[ws.id];
        state.waystonesLit[ws.id] = true;
        save();
        if (window.SURVIVAL_REBUILD) {
          window.SURVIVAL_REBUILD.state.hp = window.SURVIVAL_REBUILD.getMaxHp();
          window.SURVIVAL_REBUILD.state.stamina = window.SURVIVAL_REBUILD.getMaxStamina ? window.SURVIVAL_REBUILD.getMaxStamina() : 100;
          window.SURVIVAL_REBUILD.save();
        }
        if (window.AudioSFX) window.AudioSFX.play(wasLit ? 'pickup' : 'shard_fanfare');
        if (hooks && hooks.showToast) {
          hooks.showToast(
            `❖ ${isEn ? ws.en : ws.vi}`,
            wasLit
              ? (isEn ? 'HP & Stamina restored! Open Full Map [Tab] to Fast Travel.' : 'Đã hồi đầy HP & Stamina! Mở Bản Đồ [Tab] để Dịch chuyển nhanh.')
              : (isEn ? 'Waystone Lit! Fast Travel unlocked on Full Map [Tab]!' : 'Đã thắp sáng Cột Dịch Chuyển! Mở khóa Dịch chuyển nhanh trên Full Map [Tab]!')
          );
        }
        return true;
      }
    }

    for (const l of data.lairs) {
      if (Math.hypot(hero.gx - l.gx, hero.gy - l.gy) <= 3.4) {
        if (state.lairsOpened[l.id]) {
          if (hooks && hooks.showToast) hooks.showToast('📦 ' + (isEn ? 'Empty Chest' : 'Rương đã mở'), isEn ? 'You already claimed this lair treasure.' : 'Bạn đã lấy kho báu của ổ quái này rồi.');
          return true;
        }
        if (!isLairCleared(data, l.id)) {
          if (hooks && hooks.showToast) hooks.showToast('⛓ ' + (isEn ? 'Chained Chest Locked!' : 'Rương Khóa Xích!'), isEn ? 'Defeat all guarding monsters around this chest first!' : 'Hãy tiêu diệt hết quái canh gác quanh rương trước!');
          return true;
        }
        state.lairsOpened[l.id] = true;
        save();
        const gold = 140 + Math.floor(Math.random() * 70);
        if (window.RPG_SYSTEMS) window.RPG_SYSTEMS.addGold(gold);
        if (window.LEVEL_SYSTEM) window.LEVEL_SYSTEM.addExp(210, { gx: l.gx, gy: l.gy });
        if (hooks && hooks.addItem) {
          hooks.addItem('ancient_relic', 1);
          hooks.addItem('starlight_dust', 2);
        }
        if (window.RELICS_SYSTEM && window.RELICS_SYSTEM.grantRandomRelic) {
          window.RELICS_SYSTEM.grantRandomRelic('adventure');
        }
        if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
        if (hooks && hooks.showToast) {
          hooks.showToast(
            isEn ? '🎁 Unchained Lair Chest!' : '🎁 Mở Rương Ổ Quái!',
            isEn ? `+${gold} Gold, 1× Ancient Relic & 2× Starlight Dust!` : `Nhận +${gold} Gold, 1× Di Vật Cổ & 2× Mảnh Ánh Sao!`
          );
        }
        return true;
      }
    }

    for (const d of data.digs) {
      if (!state.digsOpened[d.id] && Math.hypot(hero.gx - d.gx, hero.gy - d.gy) <= 3.2) {
        state.digsOpened[d.id] = true;
        save();
        const gold = 55 + Math.floor(Math.random() * 45);
        if (window.RPG_SYSTEMS) window.RPG_SYSTEMS.addGold(gold);
        if (window.LEVEL_SYSTEM) window.LEVEL_SYSTEM.addExp(18, { gx: d.gx, gy: d.gy });
        if (hooks && hooks.addItem) hooks.addItem(Math.random() < 0.4 ? 'ancient_relic' : 'starlight_dust', 1);
        if (window.AudioSFX) window.AudioSFX.play('mine');
        if (hooks && hooks.showToast) {
          hooks.showToast(isEn ? '⛏ Dug Up Buried Treasure!' : '⛏ Đào Trúng Kho Báu!', `+${gold} Gold & ` + (isEn ? 'rare artifact!' : 'bảo vật hiếm!'));
        }
        return true;
      }
    }

    for (const tr of data.trials) {
      if (Math.hypot(hero.gx - tr.gx, hero.gy - tr.gy) <= 3.6) {
        if (state.trialsCleared[tr.id]) {
          if (hooks && hooks.showToast) hooks.showToast(`🗿 ${isEn ? tr.en : tr.vi}`, isEn ? 'Trial already conquered!' : 'Bạn đã chinh phục Tượng Thử Thách này!');
          return true;
        }
        if (state.activeTrial) return true;
        state.activeTrial = { id: tr.id, rk: data.rk, gx: tr.gx, gy: tr.gy, timeLeft: 35, remaining: 6 };
        const defs = MONSTER_DEFS[data.rk] || MONSTER_DEFS.MEADOW;
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const sp = snapWalkable(zone, Math.round(tr.gx + Math.cos(a) * 6.5), Math.round(tr.gy + Math.sin(a) * 6.5));
          const def = i === 5 ? defs[3] : defs[i % 3];
          data.monsters.push(createMonsterObj(def, sp.gx, sp.gy, { homeX: tr.gx, homeY: tr.gy, trialId: tr.id }));
        }
        if (window.AudioSFX) window.AudioSFX.play('q_steam');
        if (hooks && hooks.showToast) {
          hooks.showToast(
            `🗿 ${isEn ? tr.en : tr.vi}`,
            isEn ? 'Defeat 6 monsters (including 1 Elite) within 35s!' : 'Hạ gục 6 quái (gồm 1 Tinh Anh) trong 35 giây!'
          );
        }
        return true;
      }
    }

    if (window.V24_SYSTEMS && window.V24_SYSTEMS.handleInteract && window.V24_SYSTEMS.handleInteract(zone, hero)) return true;
    if (data.merchant && Math.hypot(hero.gx - data.merchant.gx, hero.gy - data.merchant.gy) <= 3.6) {
      openWanderingMerchant(data.rk);
      return true;
    }
    return false;
  }

  // =========================================================================
  // 5. UPDATE LOOP (Enhanced Monster Archetype AI + Dynamic Population Respawner)
  // =========================================================================
  let _lastHeroGx = null, _lastHeroGy = null, _heroVx = 0, _heroVy = 0;

  function update(dt, zone, hero) {
    if (!zone || zone.isInterior || !hero) return;
    if (window.V24_SYSTEMS && window.V24_SYSTEMS.update) window.V24_SYSTEMS.update(dt, zone, hero);
    const data = ensureZoneAdventure(zone);
    if (!data) return;
    if (_lastHeroGx != null && dt > 0.001) {
      const nvx = (hero.gx - _lastHeroGx) / dt;
      const nvy = (hero.gy - _lastHeroGy) / dt;
      _heroVx = _heroVx * 0.65 + nvx * 0.35;
      _heroVy = _heroVy * 0.65 + nvy * 0.35;
    }
    _lastHeroGx = hero.gx; _lastHeroGy = hero.gy;
    const tc = getTownCenter(zone);
    const CX = tc.gx, CY = tc.gy;
    const rectB = getZoneBounds(zone);
    const isCorridor = (zone.size >= 1400);
    const fireGx = zone.isCave ? -9999 : (CX + 5);
    const fireGy = zone.isCave ? -9999 : (CY + 7);
    const night = zone.isCave ? true : isNight();

    const rRing = getTownRingRadius(data.rk);
    const maxForestDist = Math.min(255, Math.floor((zone.size || 640) * 0.42));
    const tutActive = isTutorialActive();

    // Night Rim Patrol Spawner (20:00-05:00):
    // Daytime = center ring completely clear! Nighttime = a few small weak tier-1 mobs (e.g. Slimes Lv.1-3) prowl right along the ring border!
    if (!zone.isCave) {
      if (!night) {
        for (let i = data.monsters.length - 1; i >= 0; i--) {
          if (data.monsters[i].isNightRim) data.monsters.splice(i, 1);
        }
      } else if (!tutActive) {
        state.nightRimTick += dt;
        if (state.nightRimTick >= 4.0) {
          state.nightRimTick = 0;
          const rimCnt = data.monsters.filter((m) => m.isNightRim).length;
          if (rimCnt < 6) {
            const defs = MONSTER_DEFS[data.rk] || MONSTER_DEFS.MEADOW;
            const weakDef = defs[0];
            const toSpawn = Math.min(2, 6 - rimCnt);
            for (let k = 0; k < toSpawn; k++) {
              const ang = Math.random() * Math.PI * 2;
              const rimDist = rRing + 2 + Math.random() * 8;
              const sp = snapWalkable(zone, Math.round(CX + Math.cos(ang) * rimDist), Math.round(CY + Math.sin(ang) * rimDist));
              if (Math.hypot(sp.gx - hero.gx, sp.gy - hero.gy) > 10) {
                const lowLv = (weakDef.lvMin || 1) + Math.floor(Math.random() * 3);
                data.monsters.push(createMonsterObj(weakDef, sp.gx, sp.gy, {
                  roaming: true,
                  isNightRim: true,
                  forcedLv: lowLv
                }));
              }
            }
          }
        }
      }
    }

    // Auto-respawn wilderness packs strictly OUTSIDE Town Ring with radial depth scaling
    state.respawnTick += dt;
    if (!zone.isCave && !tutActive && state.respawnTick >= 12.0) {
      state.respawnTick = 0;
      const roamingCount = data.monsters.filter((m) => m.roaming && !m.isNightRim).length;
      if (roamingCount < 44) {
        const defs = MONSTER_DEFS[data.rk] || MONSTER_DEFS.MEADOW;
        const ang = Math.random() * Math.PI * 2;
        const dist = 36 + Math.random() * 48;
        const rx = Math.round(hero.gx + Math.cos(ang) * dist);
        const ry = Math.round(hero.gy + Math.sin(ang) * dist);
        const dCenter = Math.hypot(rx - CX, ry - CY);
        const inPlayableRect = rx >= rectB.x0 + 24 && rx < rectB.x1 - 24 && ry >= rectB.y0 + 24 && ry < rectB.y1 - 24;
        const inSafeOutpost = !!(window.WORLD_EVENTS && window.WORLD_EVENTS.isInSafeOutpost && window.WORLD_EVENTS.isInSafeOutpost(zone, rx, ry, 5));
        const okRange = isCorridor ? (inPlayableRect && dCenter > rRing + 14 && !inSafeOutpost && ry > 155) : (dCenter > rRing + 14 && dCenter < maxForestDist + 8);
        if (okRange) {
          const sp = snapWalkable(zone, rx, ry);
          const dRatio = isCorridor
            ? Math.max(0.05, Math.min(0.95, (CY - sp.gy) / Math.max(1, CY - 140)))
            : Math.max(0, Math.min(1, (dCenter - (rRing + 10)) / Math.max(40, maxForestDist - (rRing + 10))));
          for (let j = 0; j < 3; j++) {
            const mp = snapWalkable(zone, sp.gx + (j - 1) * 2, sp.gy + (j % 2) * 2);
            if (Math.hypot(mp.gx - CX, mp.gy - CY) < rRing + 10) continue;
            if (window.WORLD_EVENTS && window.WORLD_EVENTS.isInSafeOutpost && window.WORLD_EVENTS.isInSafeOutpost(zone, mp.gx, mp.gy, 2)) continue;
            const def = pickDepthMonsterDef(defs, rRing + 15 + dRatio * 185, rRing);
            data.monsters.push(createMonsterObj(def, mp.gx, mp.gy, { roaming: true, depthRatio: dRatio }));
          }
        }
      }
    }

    for (let i = state.dmgTexts.length - 1; i >= 0; i--) {
      state.dmgTexts[i].life -= dt;
      state.dmgTexts[i].wyOff -= 22 * dt;
      if (state.dmgTexts[i].life <= 0) state.dmgTexts.splice(i, 1);
    }

    if (state.activeTrial && state.activeTrial.rk === data.rk) {
      state.activeTrial.timeLeft -= dt;
      if (state.activeTrial.timeLeft <= 0) {
        const tid = state.activeTrial.id;
        state.activeTrial = null;
        data.monsters = data.monsters.filter((m) => m.trialId !== tid);
        if (state.hooks.showToast) {
          state.hooks.showToast(
            lang() === 'en' ? '⏳ Trial Timed Out' : '⏳ Hết giờ Thử Thách',
            lang() === 'en' ? 'Interact with the statue again to retry!' : 'Tương tác lại Tượng Cổ để thử lại!'
          );
        }
      }
    }

    const aggroR = night ? 19 : 14;
    const spdMul = night ? 1.22 : 1.0;

    for (let i = 0; i < data.monsters.length; i++) {
      const m = data.monsters[i];
      if (state.freezeMobs) continue;
      if (!m.isDevSpawn && isMobSuppressedByTutorial(zone, hero, m)) continue;
      const distH = Math.hypot(hero.gx - m.gx, hero.gy - m.gy);
      if (distH > 54) continue;

      if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
      if (m.bhStretchT > 0) m.bhStretchT = Math.max(0, m.bhStretchT - dt);
      if (m.shockT > 0) m.shockT = Math.max(0, m.shockT - dt);
      if (m.burnT > 0) {
        m.burnT = Math.max(0, m.burnT - dt);
        m.burnTick = (m.burnTick || 0) - dt;
        if (m.burnTick <= 0 && m.hp > 1) {
          m.burnTick = 0.55;
          const bDmg = Math.max(24, Math.round(m.maxHp * 0.015));
          m.hp = Math.max(1, m.hp - bDmg);
          if (window.COMBAT_VFX) window.COMBAT_VFX.spawnDmg(m.gx, m.gy, bDmg, { color: '#ff8533', prefix: '🔥' }); else state.dmgTexts.push({ gx: m.gx, gy: m.gy, wyOff: -24, text: `🔥-${formatCompact(bDmg)}`, col: '#ff8a47', life: 0.55 });
        }
      }
      if (m.freezeT > 0) {
        m.freezeT = Math.max(0, m.freezeT - dt);
        continue;
      }
      if (m.atkCd > 0) m.atkCd = Math.max(0, m.atkCd - dt);
      if (m.alertT > 0) m.alertT = Math.max(0, m.alertT - dt);
      if (m.aggroLock > 0) m.aggroLock = Math.max(0, m.aggroLock - dt);
      if (m.def.isElite && !m.enraged && m.hp < m.maxHp * 0.40) {
        m.enraged = true;
        m.alertT = 1.0;
        if (window.COMBAT_VFX) window.COMBAT_VFX.spawnDmg(m.gx, m.gy, 0, { rawText: '🔥 CUỒNG NỘ!', color: '#ff4d6d', statusTag: true });
      }
      const enrageSpd = m.enraged ? 1.28 : 1.0;
      const enrageCd = m.enraged ? 0.72 : 1.0;

      if (Math.hypot(m.kbX, m.kbY) > 0.2) {
        tryMoveMonster(zone, m, m.kbX * dt, m.kbY * dt);
        m.kbX *= Math.pow(0.04, dt);
        m.kbY *= Math.pow(0.04, dt);
        continue;
      }

      const distFire = Math.hypot(m.gx - fireGx, m.gy - fireGy);
      if (!zone.isCave && distFire < 14) {
        const a = Math.atan2(m.gy - fireGy, m.gx - fireGx);
        tryMoveMonster(zone, m, Math.cos(a) * 4 * dt, Math.sin(a) * 4 * dt);
        continue;
      }
      if (!zone.isCave && !m.isDevSpawn) {
        const distRing = Math.hypot(m.gx - CX, m.gy - CY);
        const safeLimit = m.isNightRim ? (rRing - 3) : (rRing + (night ? 1 : 7));
        if (distRing < safeLimit) {
          const outA = Math.atan2(m.gy - CY, m.gx - CX);
          tryMoveMonster(zone, m, Math.cos(outA) * 4.5 * dt, Math.sin(outA) * 4.5 * dt);
          m.aggroLock = 0;
          continue;
        }
        if (window.WORLD_EVENTS && window.WORLD_EVENTS.isInSafeOutpost && window.WORLD_EVENTS.isInSafeOutpost(zone, m.gx, m.gy, 2)) {
          const op = window.WORLD_EVENTS.BASE_EVENTS[5];
          const outA = Math.atan2(m.gy - op.gy, m.gx - op.gx);
          tryMoveMonster(zone, m, Math.cos(outA) * 5.0 * dt, Math.sin(outA) * 5.0 * dt);
          m.aggroLock = 0;
          continue;
        }
      }

      // Active charge dash burst for 'charge' archetype (checks collision so boar never climbs trees!)
      if (m.chargeT > 0) {
        m.chargeT -= dt;
        if (!tryMoveMonster(zone, m, m.chargeVx * dt, m.chargeVy * dt)) {
          m.chargeT = 0; // bonked into tree/wall!
        }
        if (Math.hypot(hero.gx - m.gx, hero.gy - m.gy) <= 2.0 && window.SURVIVAL_REBUILD) {
          window.SURVIVAL_REBUILD.damageHero(Math.round((m.dmg || m.def.dmg) * (m.enraged ? 1.25 : 1.0)), zone, hero);
          m.chargeT = 0;
        }
        continue;
      }

      // Telegraph windup -> Smart Archetype Strike (with predictive lead aiming!)
      if (m.teleT > 0) {
        m.teleT -= dt;
        if (m.teleT <= 0) {
          const k = m.def.kind;
          const strikeDmg = Math.round((m.dmg || m.def.dmg) * (m.enraged ? 1.25 : 1.0));
          const leadT = Math.min(0.45, distH / 11.5);
          const predGx = hero.gx + _heroVx * leadT * 0.65;
          const predGy = hero.gy + _heroVy * leadT * 0.65;
          if (k === 'melee') {
            // Short lunge step on melee strike
            const la = Math.atan2(hero.gy - m.gy, hero.gx - m.gx);
            tryMoveMonster(zone, m, Math.cos(la) * 0.65, Math.sin(la) * 0.65);
            if (Math.hypot(hero.gx - m.gx, hero.gy - m.gy) <= 2.75 && window.SURVIVAL_REBUILD) {
              window.SURVIVAL_REBUILD.damageHero(strikeDmg, zone, hero);
            }
            m.atkCd = 0.95 * enrageCd;
          } else if (k === 'slam') {
            if (distH <= 4.7 && window.SURVIVAL_REBUILD) window.SURVIVAL_REBUILD.damageHero(strikeDmg, zone, hero);
            const shardCnt = m.enraged ? 8 : 6;
            for (let s = 0; s < shardCnt; s++) {
              const a = (s / shardCnt) * Math.PI * 2;
              data.projectiles.push({ gx: m.gx, gy: m.gy, vx: Math.cos(a) * 9.5, vy: Math.sin(a) * 9.5, dmg: Math.round(strikeDmg * 0.72), col: m.def.accent || m.def.c1, life: 1.7 });
            }
            m.atkCd = 1.9 * enrageCd;
          } else if (k === 'charge') {
            const a = Math.atan2(predGy - m.gy, predGx - m.gx);
            m.chargeT = 0.38;
            m.chargeVx = Math.cos(a) * 16.8 * enrageSpd;
            m.chargeVy = Math.sin(a) * 16.8 * enrageSpd;
            m.atkCd = 1.65 * enrageCd;
          } else if (k === 'burst') {
            const baseA = Math.atan2(predGy - m.gy, predGx - m.gx);
            for (const spread of [-0.26, 0, 0.26]) {
              const a = baseA + spread;
              data.projectiles.push({ gx: m.gx, gy: m.gy, vx: Math.cos(a) * 11.2, vy: Math.sin(a) * 11.2, dmg: strikeDmg, col: m.def.accent || m.def.c1, life: 2.1 });
            }
            m.atkCd = 1.85 * enrageCd;
          } else {
            const a = Math.atan2(predGy - m.gy, predGx - m.gx);
            data.projectiles.push({ gx: m.gx, gy: m.gy, vx: Math.cos(a) * 10.6, vy: Math.sin(a) * 10.6, dmg: strikeDmg, col: m.def.c1, life: 2.3 });
            m.atkCd = 1.55 * enrageCd;
          }
        }
        continue;
      }

      const heroInSafe = !zone.isCave && !m.isDevSpawn && (Math.hypot(hero.gx - fireGx, hero.gy - fireGy) < 12 || Math.hypot(hero.gx - CX, hero.gy - CY) < (night ? (rRing - 8) : (rRing - 2)));
      const isAggro = (distH <= aggroR || (m.aggroLock > 0 && distH <= aggroR + 12)) && !heroInSafe;
      if (isAggro) {
        if (!m.aggroLock) {
          m.alertT = 0.75;
          m.aggroLock = 5.0;
          alertNearbyPack(data, m, 8.5);
        }
        const atkRange = m.def.kind === 'melee' ? 2.25 : (m.def.kind === 'slam' ? 4.0 : (m.def.kind === 'charge' ? 7.2 : 9.8));
        const isRanged = m.def.kind === 'ranged' || m.def.kind === 'burst';
        if (distH <= atkRange && m.atkCd <= 0) {
          m.teleT = m.teleMax * enrageCd;
        } else if (isRanged && distH < 4.4) {
          // Tactical Kiting: ranged monsters retreat & strafe when Hero closes in!
          const awayA = Math.atan2(m.gy - hero.gy, m.gx - hero.gx) + (m.flankSign || 1) * 0.35;
          const spd = m.def.spd * spdMul * enrageSpd * 0.85 * dt;
          const mvx = Math.cos(awayA) * spd, mvy = Math.sin(awayA) * spd;
          tryMoveMonster(zone, m, mvx, mvy);
          const isoDx = mvx - mvy;
          if (Math.abs(isoDx) > 0.002) m.facingLeft = isoDx < 0;
        } else if (distH > atkRange * 0.78) {
          // Smart Flanking Approach: surround Hero instead of stacking on 1 tile!
          const toHeroA = Math.atan2(hero.gy - m.gy, hero.gx - m.gx);
          const flankOff = (distH > 3.2 && distH < 10) ? ((m.flankSign || 1) * 0.28) : 0;
          const moveA = toHeroA + flankOff;
          const chillMul = (m.chillT > 0) ? 0.65 : 1.0;
          const mvx = Math.cos(moveA) * m.def.spd * spdMul * enrageSpd * chillMul * dt;
          const mvy = Math.sin(moveA) * m.def.spd * spdMul * enrageSpd * chillMul * dt;
          tryMoveMonster(zone, m, mvx, mvy);
          const isoDx = mvx - mvy;
          if (Math.abs(isoDx) > 0.002) m.facingLeft = isoDx < 0;
          m.moving = true;
        }
      } else {
        m.patrolT -= dt;
        if (m.patrolT <= 0) {
          const a = Math.random() * Math.PI * 2;
          m.vx = Math.cos(a) * 1.7; m.vy = Math.sin(a) * 1.7;
          m.patrolT = 1.4 + Math.random() * 2.2;
        }
        if (Math.hypot(m.gx + m.vx * dt - m.homeX, m.gy + m.vy * dt - m.homeY) < 7) {
          tryMoveMonster(zone, m, m.vx * dt, m.vy * dt);
        }
      }
    }

    for (let i = data.projectiles.length - 1; i >= 0; i--) {
      const pr = data.projectiles[i];
      pr.gx += pr.vx * dt; pr.gy += pr.vy * dt; pr.life -= dt;
      if (Math.hypot(hero.gx - pr.gx, hero.gy - pr.gy) <= 1.2) {
        if (window.SURVIVAL_REBUILD) window.SURVIVAL_REBUILD.damageHero(pr.dmg, zone, hero);
        data.projectiles.splice(i, 1);
        continue;
      }
      if (pr.life <= 0) data.projectiles.splice(i, 1);
    }
  }

  // =========================================================================
  // 6. WORLD-SPACE RENDERING
  // =========================================================================
  function drawSingleMonster(ctx, m, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    const mElev = window.WORLD_EXT ? window.WORLD_EXT.getElev(zone, Math.round(m.gx), Math.round(m.gy)) : 0;
    const w = gridToWorld(m.gx, m.gy), sy = getGroundScreenY(m.gx, m.gy, LAND_ELEV, mElev);
    if (m.teleT > 0) {
      const tr = m.def.kind === 'slam' ? 46 : 24;
      ctx.strokeStyle = 'rgba(255, 58, 86, 0.92)';
      ctx.lineWidth = m.def.kind === 'slam' ? 2.4 : 1.7;
      ctx.beginPath(); ctx.ellipse(w.wx, sy, tr, tr * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
    }
    const spr = getMonsterSprite(m.def);
    const sz = m.size || m.def.size || 42;
    const isHover = !!m.def.hover;
    const phase = now * (isHover ? 0.0055 : 0.012) + m.homeX;
    const bob = isHover ? (-5 + Math.sin(phase) * 3.5) : (-Math.abs(Math.sin(phase)) * 2.6);

    if (m.mutantType) {
      const mp = 0.6 + 0.4 * Math.sin(now * 0.01 + m.homeX);
      ctx.strokeStyle = m.mutantType === 'golden' ? `rgba(255, 215, 64, ${mp.toFixed(2)})` : `rgba(180, 70, 255, ${mp.toFixed(2)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(Math.round(w.wx), Math.round(sy + 1), Math.round(sz * 0.46), Math.round(sz * 0.21), 0, 0, Math.PI * 2); ctx.stroke();
    }
    if (m.def.isElite) {
      const ep = 0.55 + 0.45 * Math.sin(now * 0.008 + m.homeY);
      ctx.strokeStyle = m.enraged
        ? `rgba(255, 64, 92, ${(0.82 * ep).toFixed(2)})`
        : `rgba(255, 209, 102, ${(0.55 * ep).toFixed(2)})`;
      ctx.lineWidth = m.enraged ? 2.4 : 1.8;
      ctx.beginPath(); ctx.ellipse(Math.round(w.wx), Math.round(sy + 1), Math.round(sz * 0.40), Math.round(sz * 0.18), 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(14, 12, 26, 0.38)';
    ctx.beginPath();
    ctx.ellipse(Math.round(w.wx), Math.round(sy + 1), Math.round(sz * 0.28), Math.round(sz * 0.11), 0, 0, Math.PI * 2);
    ctx.fill();

    const sqWave = Math.sin(phase);
    const hitSquash = m.hitFlash > 0 ? (m.hitFlash / 0.16) : 0;
    const sxMul = (m.facingLeft ? -1 : 1) * (1 - sqWave * 0.045 + hitSquash * 0.16);
    const syMul = 1 + sqWave * 0.045 - hitSquash * 0.12;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(w.wx + (hitSquash > 0 ? Math.sin(now * 0.12) * 3 : 0)), Math.round(sy + bob));
    if (hitSquash > 0) ctx.rotate((m.facingLeft ? -1 : 1) * hitSquash * 0.14);
    ctx.scale(sxMul, syMul);
    ctx.drawImage(spr, -Math.round(sz / 2), -sz + 3, sz, sz);
    if (hitSquash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(0.75, hitSquash * 0.85);
      ctx.drawImage(spr, -Math.round(sz / 2), -sz + 3, sz, sz);
    }
    ctx.restore();

    if (m.freezeT > 0) {
      ctx.strokeStyle = '#7ce8ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(Math.round(w.wx), Math.round(sy + 1), Math.round(sz * 0.34), Math.round(sz * 0.15), 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(124, 232, 255, 0.22)';
      ctx.fillRect(Math.round(w.wx - sz * 0.28), Math.round(sy - sz * 0.72), Math.round(sz * 0.56), Math.round(sz * 0.72));
    } else if (m.burnT > 0) {
      const bOff = ((now * 0.04 + m.homeX) % 16);
      ctx.fillStyle = '#ff7b2b'; ctx.fillRect(Math.round(w.wx - 8), Math.round(sy - 14 - bOff), 4, 4);
      ctx.fillStyle = '#ffe066'; ctx.fillRect(Math.round(w.wx + 5), Math.round(sy - 20 - ((bOff + 8) % 16)), 3, 3);
    } else if (m.shockT > 0) {
      ctx.strokeStyle = '#5ef2ff'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(w.wx - 10, sy - sz * 0.65); ctx.lineTo(w.wx + 2, sy - sz * 0.42); ctx.lineTo(w.wx - 3, sy - sz * 0.35); ctx.lineTo(w.wx + 9, sy - sz * 0.14); ctx.stroke();
    }

    const showBar = m.def.isElite || m.hp < m.maxHp;
    if (showBar) {
      const bw = m.def.isElite ? 44 : 32;
      const bx = Math.round(w.wx - bw / 2), by = Math.round(sy - sz - 7);
      ctx.fillStyle = '#16132b'; ctx.fillRect(bx, by, bw, 5);
      ctx.fillStyle = m.enraged ? '#ff2a55' : (m.def.isElite ? '#ff9f1c' : '#ef476f');
      ctx.fillRect(bx + 1, by + 1, Math.max(0, Math.round((bw - 2) * (m.hp / m.maxHp))), 3);
    }
    if (Math.hypot(hero.gx - m.gx, hero.gy - m.gy) <= 22 || showBar) {
      const crown = m.def.isElite ? (m.enraged ? '🔥👑 ' : '👑 ') : '';
      const hpTag = ` [${formatCompact(m.hp)}]`;
      const mLbl = `${crown}LV.${m.lv || m.def.lv || 1} ${lang() === 'en' ? m.def.en : m.def.vi}${hpTag}`;
      ctx.font = m.def.isElite ? '900 9.5px Consolas, monospace' : 'bold 9px Consolas, monospace';
      ctx.textAlign = 'center';
      const ly = Math.round(sy - sz - (showBar ? 11 : 4));
      ctx.fillStyle = '#141024'; ctx.fillText(mLbl, Math.round(w.wx + 1), ly + 1);
      ctx.fillStyle = m.enraged ? '#ff7b8a' : (m.def.isElite ? '#ffe066' : '#f6e7c8'); ctx.fillText(mLbl, Math.round(w.wx), ly);
    }
    // Crisp Alert '!' badge when pack spots Hero or rallies!
    if (m.alertT > 0) {
      ctx.save();
      ctx.font = '900 14px Consolas, sans-serif';
      ctx.textAlign = 'center';
      const ay = Math.round(sy - sz - 22 - (1 - m.alertT) * 6);
      ctx.fillStyle = '#160812'; ctx.fillText('!', Math.round(w.wx + 1), ay + 1);
      ctx.fillStyle = '#ff4d6d'; ctx.fillText('!', Math.round(w.wx), ay);
      ctx.restore();
    }
  }

  // Push all nearby monsters into ISO_playground's main Y-depth drawList so they NEVER clip over trees!
  function collectMonsterDrawables(drawList, ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (!zone || zone.isInterior || !hero) return;
    const data = state.zones[getZoneKey(zone)];
    if (!data || !data.monsters) return;
    for (let i = 0; i < data.monsters.length; i++) {
      const m = data.monsters[i];
      if (!m.isDevSpawn && isMobSuppressedByTutorial(zone, hero, m)) continue;
      if (Math.hypot(hero.gx - m.gx, hero.gy - m.gy) > 48) continue;
      const mElev = window.WORLD_EXT ? window.WORLD_EXT.getElev(zone, Math.round(m.gx), Math.round(m.gy)) : 0;
      const depth = (m.gx + m.gy) * 8 + 1.8 + mElev * 0.5;
      drawList.push({
        depth,
        draw: () => drawSingleMonster(ctx, m, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now)
      });
    }
  }

  function renderWorld(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now, skipMonsters = false) {
    if (!zone || zone.isInterior || !hero) return;
    const data = state.zones[getZoneKey(zone)];
    if (!data) return;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 1) Waystones
    for (const ws of data.waystones) {
      if (Math.hypot(hero.gx - ws.gx, hero.gy - ws.gy) > 52) continue;
      const w = gridToWorld(ws.gx, ws.gy), sy = getGroundScreenY(ws.gx, ws.gy, LAND_ELEV, 0);
      const lit = !!state.waystonesLit[ws.id];
      const pulse = 0.65 + 0.35 * Math.sin(now * 0.005 + ws.gx);
      ctx.save();
      if (lit) {
        ctx.fillStyle = `rgba(56, 248, 255, ${(0.18 * pulse).toFixed(3)})`;
        ctx.beginPath(); ctx.ellipse(Math.round(w.wx), Math.round(sy + 1), 24, 12, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(116, 250, 255, ${(0.55 * pulse).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.ellipse(Math.round(w.wx), Math.round(sy + 1), 19, 9.5, 0, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.fillStyle = 'rgba(14, 12, 26, 0.32)';
        ctx.beginPath(); ctx.ellipse(Math.round(w.wx), Math.round(sy + 2), 18, 8, 0, 0, Math.PI * 2); ctx.fill();
      }
      const wsEntry = window.GAME_ASSETS && window.GAME_ASSETS.waystones && ws.spriteKey
        ? window.GAME_ASSETS.waystones[ws.spriteKey] : null;
      const drawSz = 78;
      if (wsEntry && wsEntry.img && wsEntry.img.width > 0) {
        if (!lit) ctx.globalAlpha = 0.68;
        ctx.drawImage(wsEntry.img, Math.round(w.wx - drawSz / 2), Math.round(sy - drawSz + 6), drawSz, drawSz);
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = '#16132b'; ctx.fillRect(Math.round(w.wx - 10), Math.round(sy - 56), 20, 56);
        ctx.fillStyle = lit ? '#4b6c9e' : '#4a4459'; ctx.fillRect(Math.round(w.wx - 8), Math.round(sy - 54), 16, 52);
        ctx.fillStyle = lit ? '#38f8ff' : '#7b738f'; ctx.fillRect(Math.round(w.wx - 4), Math.round(sy - 44), 8, 18);
      }
      ctx.restore();
      if (Math.hypot(hero.gx - ws.gx, hero.gy - ws.gy) <= 5.2) {
        ctx.font = 'bold 9.5px Consolas, monospace'; ctx.textAlign = 'center';
        const lbl = `[F] ❖ ${lang() === 'en' ? ws.en : ws.vi}${lit ? '' : (lang() === 'en' ? ' (Light)' : ' (Thắp)')}`;
        ctx.fillStyle = '#141024'; ctx.fillText(lbl, Math.round(w.wx + 1), Math.round(sy - drawSz - 3));
        ctx.fillStyle = lit ? '#38f8ff' : '#ffe082'; ctx.fillText(lbl, Math.round(w.wx), Math.round(sy - drawSz - 4));
      }
    }

    // 2) Lair Chests
    const chestSpr = (window.GAME_ASSETS && window.GAME_ASSETS.interiorProps && window.GAME_ASSETS.interiorProps.int_treasure_chest && window.GAME_ASSETS.interiorProps.int_treasure_chest.img)
      || (window.GAME_ASSETS && window.GAME_ASSETS.items && window.GAME_ASSETS.items.chest_icon && window.GAME_ASSETS.items.chest_icon.img) || null;
    for (const l of data.lairs) {
      if (Math.hypot(hero.gx - l.gx, hero.gy - l.gy) > 48) continue;
      const w = gridToWorld(l.gx, l.gy), sy = getGroundScreenY(l.gx, l.gy, LAND_ELEV, 0);
      const opened = !!state.lairsOpened[l.id];
      const cleared = isLairCleared(data, l.id);
      if (chestSpr) {
        ctx.save();
        if (opened) ctx.globalAlpha = 0.50; else if (!cleared) ctx.globalAlpha = 0.82;
        ctx.drawImage(chestSpr, Math.round(w.wx - 16), Math.round(sy - 28), 32, 32);
        ctx.restore();
      }
      if (!opened && Math.hypot(hero.gx - l.gx, hero.gy - l.gy) <= 4.0) {
        ctx.font = 'bold 9.5px Consolas, monospace'; ctx.textAlign = 'center';
        ctx.fillStyle = cleared ? '#ffe082' : '#ff7b89';
        ctx.fillText(cleared ? '[F] 🎁 Mở Rương Ổ Quái' : '⛓ Hạ hết quái để mở', Math.round(w.wx), Math.round(sy - 32));
      }
    }

    // 3) Dig Spots
    for (const d of data.digs) {
      if (state.digsOpened[d.id] || Math.hypot(hero.gx - d.gx, hero.gy - d.gy) > 42) continue;
      const w = gridToWorld(d.gx, d.gy), sy = getGroundScreenY(d.gx, d.gy, LAND_ELEV, 0);
      const p = 0.5 + 0.5 * Math.sin(now * 0.008 + d.gx);
      ctx.fillStyle = `rgba(255, 224, 130, ${0.4 + 0.5 * p})`;
      ctx.beginPath(); ctx.arc(Math.round(w.wx), Math.round(sy - 2), 3 + p * 1.5, 0, Math.PI * 2); ctx.fill();
    }

    // 4) Trial Statues
    const trialSpr = (window.GAME_ASSETS && window.GAME_ASSETS.interiorProps && window.GAME_ASSETS.interiorProps.int_astrolabe_altar && window.GAME_ASSETS.interiorProps.int_astrolabe_altar.img) || null;
    for (const tr of data.trials) {
      if (Math.hypot(hero.gx - tr.gx, hero.gy - tr.gy) > 48) continue;
      const w = gridToWorld(tr.gx, tr.gy), sy = getGroundScreenY(tr.gx, tr.gy, LAND_ELEV, 0);
      const done = !!state.trialsCleared[tr.id];
      if (trialSpr) {
        ctx.save();
        if (done) ctx.globalAlpha = 0.72;
        else if (window.ATMOSPHERE && window.ATMOSPHERE.GLOW_SPRITES) {
          ctx.drawImage(window.ATMOSPHERE.GLOW_SPRITES.purple, Math.round(w.wx - 34), Math.round(sy - 56), 68, 68);
        }
        ctx.drawImage(trialSpr, Math.round(w.wx - 22), Math.round(sy - 46), 44, 48);
        ctx.restore();
      }
      if (Math.hypot(hero.gx - tr.gx, hero.gy - tr.gy) <= 4.2) {
        ctx.font = 'bold 9.5px Consolas, monospace'; ctx.textAlign = 'center';
        ctx.fillStyle = '#ffe082';
        ctx.fillText(done ? '🗿 ✓' : `[F] 🗿 ${lang() === 'en' ? tr.en : tr.vi}`, Math.round(w.wx), Math.round(sy - 52));
      }
    }

    // 5) Wandering Merchant
    if (data.merchant && Math.hypot(hero.gx - data.merchant.gx, hero.gy - data.merchant.gy) < 52) {
      const m = data.merchant;
      const w = gridToWorld(m.gx, m.gy), sy = getGroundScreenY(m.gx, m.gy, LAND_ELEV, 0);
      const p = 0.65 + 0.35 * Math.sin(now * 0.006);
      ctx.fillStyle = `rgba(184, 108, 255, ${0.22 * p})`;
      ctx.beginPath(); ctx.ellipse(w.wx, sy, 20, 10, 0, 0, Math.PI * 2); ctx.fill();
      const npcMap = window.GAME_ASSETS && window.GAME_ASSETS.npcs;
      const mSpr = npcMap && (npcMap.desert || npcMap.meadow) && (npcMap.desert || npcMap.meadow).img;
      if (mSpr) {
        const mh = 44, mw = Math.round((mSpr.width / Math.max(1, mSpr.height)) * mh);
        ctx.drawImage(mSpr, Math.round(w.wx - mw / 2), Math.round(sy - mh + 2), mw, mh);
      }
      if (Math.hypot(hero.gx - m.gx, hero.gy - m.gy) <= 4.5) {
        ctx.font = 'bold 9.5px Consolas, monospace'; ctx.textAlign = 'center';
        ctx.fillStyle = '#e08cff';
        ctx.fillText(lang() === 'en' ? '[F] 🟣 Wandering Merchant' : '[F] 🟣 Thương Nhân Du Hành', Math.round(w.wx), Math.round(sy - 48));
      }
    }

    // 6) Wild Monsters (fallback if not already depth-sorted into main drawList)
    if (!skipMonsters) {
      for (const m of data.monsters) {
        if (!m.isDevSpawn && isMobSuppressedByTutorial(zone, hero, m)) continue;
        if (Math.hypot(hero.gx - m.gx, hero.gy - m.gy) > 48) continue;
        drawSingleMonster(ctx, m, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now);
      }
    }

    if (window.V24_SYSTEMS && window.V24_SYSTEMS.renderWorldOverlay) window.V24_SYSTEMS.renderWorldOverlay(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now);

    // 7) Projectiles & Damage Numbers
    for (const pr of data.projectiles) {
      const p = gridToWorld(pr.gx, pr.gy), py = getGroundScreenY(pr.gx, pr.gy, LAND_ELEV, 0) - 10;
      ctx.fillStyle = '#16132b'; ctx.beginPath(); ctx.arc(p.wx, py, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pr.col; ctx.beginPath(); ctx.arc(p.wx, py, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.font = '900 12px Consolas, monospace'; ctx.textAlign = 'center';
    for (const dtObj of state.dmgTexts) {
      const p = gridToWorld(dtObj.gx, dtObj.gy), dy = getGroundScreenY(dtObj.gx, dtObj.gy, LAND_ELEV, 0) + dtObj.wyOff;
      ctx.globalAlpha = Math.max(0, Math.min(1, dtObj.life * 1.4));
      ctx.fillStyle = '#16132b'; ctx.fillText(dtObj.text, Math.round(p.wx + 1), Math.round(dy + 1));
      ctx.fillStyle = dtObj.col; ctx.fillText(dtObj.text, Math.round(p.wx), Math.round(dy));
    }

    ctx.restore();
  }

  load();

  function clearMonsters(zone) {
    const zKey = getZoneKey(zone);
    if (!zKey || !state.zones[zKey]) return 0;
    const n = state.zones[zKey].monsters.length;
    state.zones[zKey].monsters = [];
    state.zones[zKey].projectiles = [];
    return n;
  }

  function resetZoneMonsters(zone) {
    const zKey = getZoneKey(zone);
    if (zKey && state.zones[zKey]) delete state.zones[zKey];
    return ensureZoneAdventure(zone);
  }

  function toggleFreezeMonsters() {
    state.freezeMobs = !state.freezeMobs;
    return state.freezeMobs;
  }

  function lightAllWaystones(zone) {
    const data = ensureZoneAdventure(zone);
    if (!data || !data.waystones) return 0;
    for (const ws of data.waystones) state.waystonesLit[ws.id] = true;
    save();
    return data.waystones.length;
  }

  window.ADVENTURE_WORLD = {
    MONSTER_DEFS,
    TOWN_RING_RADIUS,
    state,
    load,
    save,
    ensureZoneAdventure,
    spawnMobPackNearHero,
    clearMonsters,
    resetZoneMonsters,
    toggleFreezeMonsters,
    lightAllWaystones,
    damageMonstersInArc,
    damageMonstersInRadius,
    applyBlackHolePull,
    findMonsterAtWorld,
    openWanderingMerchant,
    handleInteract,
    update,
    collectMonsterDrawables,
    renderWorld,
    getZoneData: (zone) => ensureZoneAdventure(zone),
    registerHooks(h) { state.hooks = Object.assign(state.hooks, h || {}); }
  };
})();
