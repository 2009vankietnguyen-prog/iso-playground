(() => {
  'use strict';

  /**
   * 6-BOSS 2-FORM RAID COMBAT ENGINE v8 (boss_system.js)
   * - True 2-Form Bosses: When Phase 1 (1.5B - 10B HP) hits 0, the Boss does NOT die!
   *   It triggers a 2.0s Awakening Transformation (invulnerable shockwaves + flash),
   *   swaps to its Phase 2 Awakened Form sprite (boss_*_p2.png), refills a massive
   *   Phase 2 Health Bar (3B - 20B HP) with Damage Reduction armor, and unleashes lethal P2 attacks!
   * - Enrage sub-phase at <= 25% of Phase 2 HP.
   */

  const STORAGE_KEY = 'iso_boss_state_v1';

  const BOSS_DEFS = {
    MEADOW: {
      lv: 10,
      assetKey: 'boss_meadow', assetKeyP2: 'boss_meadow_p2',
      maxHp: 8000, p2MaxHp: 16000, p2DR: 0.18,
      color: '#4cf3e8', color2: '#7cff8a',
      p2Color: '#00f5d4', p2Color2: '#b8ff66',
      scaleMult: 1.04, p2ScaleMult: 1.18,
      hover: false, p2Hover: true,
      gold: 800, bossExp: 2200, dmgScale: 1.0, lootId: 'boss_crown', lootQty: 1,
      vi: 'Galewind Golem',          titleVi: 'Vệ Thần Phong Cối • Dạng 1 (8K HP)',
      en: 'Galewind Golem',          titleEn: 'Guardian of the Windmills • Form 1 (8K HP)',
      p2Vi: 'Stormbreaker Colossus', p2TitleVi: '⚡ Phong Lôi Cự Thần • Thức Tỉnh (16K HP)',
      p2En: 'Stormbreaker Colossus', p2TitleEn: '⚡ Tempest Awakened • Form 2 (16K HP)'
    },
    WOODS: {
      lv: 25,
      assetKey: 'boss_woods', assetKeyP2: 'boss_woods_p2',
      maxHp: 1600000, p2MaxHp: 3200000, p2DR: 0.20,
      color: '#4ee88a', color2: '#b366ff',
      p2Color: '#39ff14', p2Color2: '#c77dff',
      scaleMult: 1.08, p2ScaleMult: 1.22,
      hover: false, p2Hover: false,
      gold: 2400, bossExp: 12000, dmgScale: 1.65, lootId: 'ancient_leaf', lootQty: 3,
      vi: 'Elder Bramblehorn',       titleVi: 'Cổ Thụ Gai Thần • Dạng 1 (1.6M HP)',
      en: 'Elder Bramblehorn',       titleEn: 'Ancient Root Sovereign • Form 1 (1.6M HP)',
      p2Vi: 'Blightcrown Sovereign', p2TitleVi: '☠ Ác Thụ U Minh • Thức Tỉnh (3.2M HP)',
      p2En: 'Blightcrown Sovereign', p2TitleEn: '☠ Abyssal Blightheart • Form 2 (3.2M HP)'
    },
    PYRAMID: {
      lv: 45,
      assetKey: 'boss_desert', assetKeyP2: 'boss_desert_p2',
      maxHp: 400000000, p2MaxHp: 800000000, p2DR: 0.22,
      color: '#ffd166', color2: '#38f8ff',
      p2Color: '#ff9e00', p2Color2: '#fff3b0',
      scaleMult: 1.08, p2ScaleMult: 1.24,
      hover: true, p2Hover: true,
      gold: 6500, bossExp: 48000, dmgScale: 2.45, lootId: 'desert_amber', lootQty: 6, bonusLootId: 'ancient_relic', bonusLootQty: 3,
      vi: 'Solar Pharaoh',           titleVi: 'Pharaoh Mặt Trời • Dạng 1 (400M HP)',
      en: 'Solar Pharaoh',           titleEn: 'Eternal Sun Monarch • Form 1 (400M HP)',
      p2Vi: 'Eclipse Sun-God Ra',    p2TitleVi: '☀ Nhật Thực Thần Vương • Thức Tỉnh (800M HP)',
      p2En: 'Eclipse Sun-God Ra',    p2TitleEn: '☀ Ascended Eclipse Deity • Form 2 (800M HP)'
    },
    FROST: {
      lv: 65,
      assetKey: 'boss_frost', assetKeyP2: 'boss_frost_p2',
      maxHp: 120000000000, p2MaxHp: 240000000000, p2DR: 0.24,
      color: '#7ce8ff', color2: '#4d9bff',
      p2Color: '#00d9ff', p2Color2: '#c8f4ff',
      scaleMult: 1.10, p2ScaleMult: 1.26,
      hover: false, p2Hover: true,
      gold: 14000, bossExp: 160000, dmgScale: 3.4, lootId: 'crystal_shield', lootQty: 1, bonusLootId: 'ice_shard', bonusLootQty: 6,
      vi: 'Glacial Dreadknight',     titleVi: 'Kỵ Sĩ Băng Diệt • Dạng 1 (120B HP)',
      en: 'Glacial Dreadknight',     titleEn: 'Lord of Permafrost • Form 1 (120B HP)',
      p2Vi: 'Absolute Zero Dreadlord',p2TitleVi: '❄ Tuyệt Đối Độ Không Ma Vương • Thức Tỉnh (240B HP)',
      p2En: 'Absolute Zero Dreadlord',p2TitleEn: '❄ Sovereign of Absolute Zero • Form 2 (240B HP)'
    },
    FOUNDRY: {
      lv: 85,
      assetKey: 'boss_foundry', assetKeyP2: 'boss_foundry_p2',
      maxHp: 48000000000000, p2MaxHp: 96000000000000, p2DR: 0.26,
      color: '#ff6b35', color2: '#ffcc33',
      p2Color: '#ff2a00', p2Color2: '#fff275',
      scaleMult: 1.14, p2ScaleMult: 1.32,
      hover: false, p2Hover: false,
      gold: 28000, bossExp: 450000, dmgScale: 4.5, lootId: 'magma_hammer', lootQty: 1, bonusLootId: 'upgrade_stone', bonusLootQty: 3,
      vi: 'Molten Furnace Titan',    titleVi: 'Khổng Lồ Lò Dung Nham • Dạng 1 (48T HP)',
      en: 'Molten Furnace Titan',    titleEn: 'Colossus of the Caldera • Form 1 (48T HP)',
      p2Vi: 'Supernova Meltdown Titan',p2TitleVi: '🌋 Siêu Tân Tinh Hủy Diệt • Thức Tỉnh (96T HP)',
      p2En: 'Supernova Meltdown Titan',p2TitleEn: '🌋 Core Meltdown Supernova • Form 2 (96T HP)'
    },
    CYBER: {
      lv: 120,
      assetKey: 'boss_neon', assetKeyP2: 'boss_neon_p2',
      maxHp: 25000000000000000, p2MaxHp: 50000000000000000, p2DR: 0.28,
      color: '#38f8ff', color2: '#ff4fd8',
      p2Color: '#ff2a85', p2Color2: '#ffe066',
      scaleMult: 1.16, p2ScaleMult: 1.32,
      hover: true, p2Hover: true,
      gold: 60000, bossExp: 1200000, dmgScale: 5.8, lootId: 'neon_core', lootQty: 10, bonusLootId: 'boss_crown', bonusLootQty: 1,
      vi: 'Cyber Seraph MK-IX',      titleVi: 'Thiên Thần Cơ Khí MK-IX • Dạng 1 (25Qa HP)',
      en: 'Cyber Seraph MK-IX',      titleEn: 'Grid Overlord Seraph • Form 1 (25Qa HP)',
      p2Vi: 'Omega Overdrive Seraph',p2TitleVi: '⚠ Thiên Thần Quá Tải Omega • Thức Tỉnh (50Qa HP)',
      p2En: 'Omega Overdrive Seraph',p2TitleEn: '⚠ System Meltdown Omega • Form 2 (50Qa HP)'
    },
    SECRET_VOID: {
      lv: 999, floor: 4,
      assetKey: 'boss_secret_void', assetKeyP2: 'boss_secret_void_p2', fallbackKey: 'boss_secret_void',
      maxHp: 999e21, p2MaxHp: 999e21, p2DR: 0.35,
      color: '#8cd8ff', color2: '#ffd875',
      p2Color: '#c084ff', p2Color2: '#ffd875',
      scaleMult: 1.08, p2ScaleMult: 1.22,
      hover: true, p2Hover: true,
      gold: 1000000, bossExp: 500000, dmgScale: 3.4,
      lootId: 'void_core', lootQty: 10, bonusLootId: 'boss_crown', bonusLootQty: 1,
      vi: '🌌 AETERNUS — KẺ QUAN SÁT VÔ DIỆN', titleVi: 'Boss Bí Mật Tối Thượng • Dạng 1 (999Sx HP)',
      en: '🌌 AETERNUS — THE SILENT COSMOS',    titleEn: 'Apex Secret Boss • Form 1 (999Sx HP)',
      p2Vi: '✦ AETERNUS — KỲ DỊ THIÊN HÀ',      p2TitleVi: '✦ Siêu Việt Vô Diện • Thức Tỉnh (999Sx HP)',
      p2En: '✦ AETERNUS — ASTRAL SINGULARITY',  p2TitleEn: '✦ Transcendent Cosmos • Form 2 (999Sx HP)'
    }
  };


  // Dedicated Floor 2 (Grand) & Floor 3 (COLOSSAL APEX) Bosses per Biome (each with 2 Forms!)
  const FLOOR_BOSS_DEFS = {
    MEADOW_F2: {
      lv: 22, floor: 2,
      assetKey: 'boss_meadow_f2', assetKeyP2: 'boss_meadow_f2_p2', fallbackKey: 'boss_meadow',
      maxHp: 32000, p2MaxHp: 64000, p2DR: 0.22,
      color: '#5ef2ff', color2: '#ffe066',
      p2Color: '#00f5d4', p2Color2: '#ffd166',
      scaleMult: 1.08, p2ScaleMult: 1.20,
      hover: false, p2Hover: true,
      gold: 2200, bossExp: 6800, dmgScale: 1.45, lootId: 'boss_crown', lootQty: 1, bonusLootId: 'upgrade_stone', bonusLootQty: 2,
      vi: 'Bão Cự Thần Zephyros',         titleVi: 'Tầng 2 • Phong Thần Đại Điện (32K HP)',
      en: 'Gale Archon Zephyros',         titleEn: 'Floor 2 • Sky-Wind Archon (32K HP)',
      p2Vi: 'Cuồng Phong Thần Vương',     p2TitleVi: '⚡ Tầng 2 Thức Tỉnh • Dạng 2 (64K HP)',
      p2En: 'Tempest Sovereign Zephyros', p2TitleEn: '⚡ Floor 2 Awakened • Form 2 (64K HP)'
    },
    MEADOW_F3: {
      lv: 40, floor: 3,
      assetKey: 'boss_meadow_f3', assetKeyP2: 'boss_meadow_f3_p2', fallbackKey: 'boss_meadow',
      maxHp: 140000, p2MaxHp: 280000, p2DR: 0.28,
      color: '#ffe066', color2: '#5ef2ff',
      p2Color: '#ffffff', p2Color2: '#00f5d4',
      scaleMult: 1.12, p2ScaleMult: 1.24,
      hover: true, p2Hover: true,
      gold: 6500, bossExp: 22000, dmgScale: 2.1, lootId: 'boss_crown', lootQty: 2, bonusLootId: 'upgrade_stone', bonusLootQty: 4,
      vi: 'Thiên Đế Cuồng Phong Aetherion',   titleVi: '👑 Tầng 3 • Đỉnh Thiên Bão Tố (140K HP)',
      en: 'Sky-Emperor Colossus Aetherion',   titleEn: '👑 Floor 3 • Celestial Tempest God (140K HP)',
      p2Vi: 'Vĩnh Hằng Thiên Đế Aetherion',   p2TitleVi: '⚡ Tầng 3 TỐI THƯỢNG • Dạng 2 (280K HP)',
      p2En: 'Eternal Sky-Emperor Aetherion',  p2TitleEn: '⚡ Floor 3 APEX AWAKENED • Form 2 (280K HP)'
    },
    WOODS_F2: {
      lv: 48, floor: 2,
      assetKey: 'boss_woods_f2', assetKeyP2: 'boss_woods_f2_p2', fallbackKey: 'boss_woods',
      maxHp: 6500000, p2MaxHp: 13000000, p2DR: 0.24,
      color: '#4ef59b', color2: '#c77dff',
      p2Color: '#39ff14', p2Color2: '#ff4fd8',
      scaleMult: 1.10, p2ScaleMult: 1.22,
      hover: false, p2Hover: false,
      gold: 6500, bossExp: 36000, dmgScale: 2.15, lootId: 'ancient_leaf', lootQty: 5, bonusLootId: 'upgrade_stone', bonusLootQty: 3,
      vi: 'Cổ Thụ Huyết Ma Sylvakor',     titleVi: 'Tầng 2 • Chúa Tể Tâm Mộc (6.5M HP)',
      en: 'Bramblefang Sovereign Sylvakor', titleEn: 'Floor 2 • Heartwood Overlord (6.5M HP)',
      p2Vi: 'Huyết Thụ Ma Vương Sylvakor', p2TitleVi: '☠ Tầng 2 Thức Tỉnh • Dạng 2 (13M HP)',
      p2En: 'Bloodroot Warlord Sylvakor',  p2TitleEn: '☠ Floor 2 Awakened • Form 2 (13M HP)'
    },
    WOODS_F3: {
      lv: 70, floor: 3,
      assetKey: 'boss_woods_f3', assetKeyP2: 'boss_woods_f3_p2', fallbackKey: 'boss_woods',
      maxHp: 28000000, p2MaxHp: 56000000, p2DR: 0.30,
      color: '#52ff9a', color2: '#ffe066',
      p2Color: '#39ff14', p2Color2: '#c77dff',
      scaleMult: 1.14, p2ScaleMult: 1.26,
      hover: false, p2Hover: true,
      gold: 18000, bossExp: 110000, dmgScale: 2.95, lootId: 'ancient_leaf', lootQty: 10, bonusLootId: 'upgrade_stone', bonusLootQty: 5,
      vi: 'Thần Rừng Nguyên Thủy Yggdrathor', titleVi: '👑 Tầng 3 • Vương Đình Nguyên Sơ (28M HP)',
      en: 'Primeval Behemoth Yggdrathor',     titleEn: '👑 Floor 3 • World-Tree Elder God (28M HP)',
      p2Vi: 'Vạn Cổ Thần Thụ Yggdrathor',     p2TitleVi: '🌌 Tầng 3 TỐI THƯỢNG • Dạng 2 (56M HP)',
      p2En: 'Eternal World-God Yggdrathor',   p2TitleEn: '🌌 Floor 3 APEX AWAKENED • Form 2 (56M HP)'
    },
    PYRAMID_F2: {
      lv: 78, floor: 2,
      assetKey: 'boss_desert_f2', assetKeyP2: 'boss_desert_f2_p2', fallbackKey: 'boss_desert',
      maxHp: 1600000000, p2MaxHp: 3200000000, p2DR: 0.26,
      color: '#ffd166', color2: '#38f8ff',
      p2Color: '#ff9e00', p2Color2: '#5ef2ff',
      scaleMult: 1.10, p2ScaleMult: 1.22,
      hover: false, p2Hover: true,
      gold: 18000, bossExp: 150000, dmgScale: 3.1, lootId: 'ancient_relic', lootQty: 5, bonusLootId: 'upgrade_stone', bonusLootQty: 4,
      vi: 'Chiến Thần Anubis Khafre',     titleVi: 'Tầng 2 • Điện Vàng Nhật Quang (1.6B HP)',
      en: 'Anubis Warlord Khafre',        titleEn: 'Floor 2 • Obsidian Jackal Lord (1.6B HP)',
      p2Vi: 'Hắc Thần Minh Giới Khafre',  p2TitleVi: '☀ Tầng 2 Thức Tỉnh • Dạng 2 (3.2B HP)',
      p2En: 'Underworld Avatar Khafre',   p2TitleEn: '☀ Floor 2 Awakened • Form 2 (3.2B HP)'
    },
    PYRAMID_F3: {
      lv: 105, floor: 3,
      assetKey: 'boss_desert_f3', assetKeyP2: 'boss_desert_f3_p2', fallbackKey: 'boss_desert',
      maxHp: 7500000000, p2MaxHp: 15000000000, p2DR: 0.32,
      color: '#ff9e00', color2: '#ffe680',
      p2Color: '#ff3d00', p2Color2: '#fff3b0',
      scaleMult: 1.15, p2ScaleMult: 1.26,
      hover: true, p2Hover: true,
      gold: 48000, bossExp: 420000, dmgScale: 4.1, lootId: 'boss_crown', lootQty: 3, bonusLootId: 'upgrade_stone', bonusLootQty: 6,
      vi: 'Thái Dương Thần Đế Ra-Amon',   titleVi: '👑 Tầng 3 • Thánh Đỉnh Nhật Thực (7.5B HP)',
      en: 'Eclipse Sun-God Ra-Amon',      titleEn: '👑 Floor 3 • Solar Eclipse Titan (7.5B HP)',
      p2Vi: 'Nhật Thực Chí Tôn Ra-Amon',  p2TitleVi: '🔥 Tầng 3 TỐI THƯỢNG • Dạng 2 (15B HP)',
      p2En: 'Supreme Eclipse Ra-Amon',    p2TitleEn: '🔥 Floor 3 APEX AWAKENED • Form 2 (15B HP)'
    }
  };

  function defeatKey(rk, floor = 1) {
    const f = Math.max(1, Math.min(3, Math.floor(Number(floor) || 1)));
    return f <= 1 ? rk : `${rk}_F${f}`;
  }

  function isFloorDefeated(rk, floor = 1) {
    return !!state.defeated[defeatKey(rk, floor)];
  }

  function getBossDef(rk, floor = 1) {
    if (rk === 'SECRET_VOID') return { ...BOSS_DEFS.SECRET_VOID, floor: 4 };
    const f = Math.max(1, Math.min(3, Math.floor(Number(floor) || 1)));
    if (f >= 2) {
      const custom = FLOOR_BOSS_DEFS[`${rk}_F${f}`];
      if (custom) return custom;
      const base = BOSS_DEFS[rk] || BOSS_DEFS.MEADOW;
      const hpMul = f === 3 ? 16 : 4;
      return {
        ...base,
        floor: f,
        lv: (base.lv || 20) + (f === 3 ? 35 : 15),
        assetKey: `${base.assetKey}_f${f}`,
        assetKeyP2: `${base.assetKey}_f${f}_p2`,
        fallbackKey: base.assetKey,
        maxHp: Math.round(base.maxHp * hpMul),
        p2MaxHp: Math.round(base.p2MaxHp * hpMul),
        p2DR: Math.min(0.35, (base.p2DR || 0.2) + (f === 3 ? 0.08 : 0.04)),
        gold: Math.round(base.gold * (f === 3 ? 5 : 2.5)),
        bossExp: Math.round((base.bossExp || 2000) * (f === 3 ? 6 : 2.8)),
        dmgScale: (base.dmgScale || 1) * (f === 3 ? 1.8 : 1.35),
        vi: `${base.vi} [Tầng ${f}]`,
        en: `${base.en} [Floor ${f}]`
      };
    }
    return { ...(BOSS_DEFS[rk] || BOSS_DEFS.MEADOW), floor: 1 };
  }

  function formatCompact(n) {
    const v = Math.max(0, Number(n) || 0);
    if (v >= 1e27) return (v / 1e27).toFixed(2).replace(/\.00$/, '') + 'Oc';
    if (v >= 1e24) return (v / 1e24).toFixed(2).replace(/\.00$/, '') + 'Sp';
    if (v >= 1e21) return (v / 1e21).toFixed(2).replace(/\.00$/, '') + 'Sx';
    if (v >= 1e18) return (v / 1e18).toFixed(2).replace(/\.00$/, '') + 'Qi';
    if (v >= 1e15) return (v / 1e15).toFixed(2).replace(/\.00$/, '') + 'Qa';
    if (v >= 1e12) return (v / 1e12).toFixed(2).replace(/\.00$/, '') + 'T';
    if (v >= 1e9)  return (v / 1e9).toFixed(2).replace(/\.00$/, '') + 'B';
    if (v >= 1e6)  return (v / 1e6).toFixed(2).replace(/\.00$/, '') + 'M';
    if (v >= 1e4)  return (v / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    if (v >= 1e3)  return (v / 1e3).toFixed(2).replace(/\.00$/, '') + 'K';
    return String(v);
  }

  const state = {
    defeated: {},
    active: null,
    sequences: [],
    telegraphs: [],
    projectiles: [],
    meteors: [],
    pillars: [],
    beams: [],
    lightnings: [],
    shockwaves: [],
    hazards: [],
    slashes: [],
    particles: [],
    dmgTexts: [],
    callout: null,   // { text, col, t, dur }
    attackCd: 0,
    comboStep: 0,
    comboResetT: 0,
    shakeT: 0,
    hooks: {}
  };

  // Pre-baked 128x128 radial glow sprite cache (ZERO per-frame gradients -> 60+ FPS!)
  const _glowCache = Object.create(null);
  function getGlowTex(key, stops) {
    if (_glowCache[key]) return _glowCache[key];
    const sz = 128;
    const c = document.createElement('canvas');
    c.width = sz; c.height = sz;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(sz / 2, sz / 2, 2, sz / 2, sz / 2, sz / 2);
    for (const [pos, col] of stops) gr.addColorStop(pos, col);
    g.fillStyle = gr;
    g.fillRect(0, 0, sz, sz);
    _glowCache[key] = c;
    return c;
  }

  function addBossSeq(steps) {
    if (!Array.isArray(steps) || !steps.length) return;
    if (state.sequences.length >= 10) state.sequences.shift();
    state.sequences.push({ t: 0, steps: steps.map((s) => ({ at: s.at || 0, fn: s.fn, done: false })) });
  }

  function addBossShockwave(gx, gy, maxR, col, dur = 0.40, lw = 4.2, inward = false) {
    if (state.shockwaves.length >= 24) state.shockwaves.shift();
    state.shockwaves.push({ gx, gy, maxR, col, t: 0, dur, lw, inward });
  }

  function addBossPillar(gx, gy, opts = {}) {
    if (state.pillars.length >= 24) state.pillars.shift();
    state.pillars.push({
      kind: opts.kind || 'holy',
      gx, gy,
      col: opts.col || '#ffe066',
      col2: opts.col2 || '#ffffff',
      width: opts.width || 30,
      height: opts.height || 240,
      t: 0, dur: opts.dur || 0.48
    });
  }

  function addBossParticles(gx, gy, z, count, col, speed = 150, life = 0.42, size = 3.2) {
    const cap = 120;
    for (let i = 0; i < count; i++) {
      if (state.particles.length >= cap) state.particles.shift();
      const a = Math.random() * Math.PI * 2;
      const spd = speed * (0.35 + Math.random() * 0.85);
      state.particles.push({
        gx, gy,
        ox: (Math.random() - 0.5) * 8,
        oy: -z + (Math.random() - 0.5) * 8,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.65 - (25 + Math.random() * 55),
        gravity: 210,
        col,
        size: size * (0.75 + Math.random() * 0.55),
        life: life * (0.75 + Math.random() * 0.45),
        maxLife: life
      });
    }
  }

  function showBossCallout(text, col = '#ffe082', dur = 1.35) {
    state.callout = { text, col, t: 0, dur };
  }

  function enforceBossVfxCaps() {
    while (state.telegraphs.length > 26) state.telegraphs.shift();
    while (state.projectiles.length > 48) state.projectiles.shift();
    while (state.meteors.length > 16) state.meteors.shift();
    while (state.pillars.length > 24) state.pillars.shift();
    while (state.beams.length > 16) state.beams.shift();
    while (state.lightnings.length > 24) state.lightnings.shift();
    while (state.shockwaves.length > 24) state.shockwaves.shift();
    while (state.hazards.length > 14) state.hazards.shift();
    while (state.particles.length > 120) state.particles.shift();
  }

  let hudEl = null;

  function lang() {
    return (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d && d.defeated) state.defeated = d.defeated;
    } catch (_) {}
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ defeated: state.defeated }));
    } catch (_) {}
  }

  function ensureHud() {
    if (hudEl) return hudEl;
    hudEl = document.createElement('div');
    hudEl.id = 'boss-hp-hud';
    hudEl.innerHTML = `
      <div class="bh-head">
        <span class="bh-name" id="bh-name">BOSS</span>
        <span class="bh-phase" id="bh-phase">PHASE 1</span>
      </div>
      <div class="bh-title" id="bh-title">Title</div>
      <div class="bh-bar"><div class="bh-fill" id="bh-fill"></div><span class="bh-val" id="bh-val">1.5B / 1.5B</span></div>
    `;
    document.body.appendChild(hudEl);
    return hudEl;
  }

  function refreshHud() {
    const el = ensureHud();
    const b = state.active;
    if (!b) {
      el.style.display = 'none';
      return;
    }
    el.style.display = 'block';
    const isEn = lang() === 'en';
    const isP2 = b.form === 2;
    const bossName = isP2 ? (isEn ? b.def.p2En : b.def.p2Vi) : (isEn ? b.def.en : b.def.vi);
    const bossTitle = isP2 ? (isEn ? b.def.p2TitleEn : b.def.p2TitleVi) : (isEn ? b.def.titleEn : b.def.titleVi);

    el.querySelector('#bh-name').textContent = `${isP2 ? '👑' : '⚔'} LV. ${b.def.lv || 25} ${bossName}`;
    el.querySelector('#bh-title').textContent = bossTitle;

    const phEl = el.querySelector('#bh-phase');
    if (b.transformT > 0) {
      phEl.textContent = isEn ? '⚡ AWAKENING...' : '⚡ ĐANG BIẾN HÌNH...';
      phEl.classList.add('p2');
    } else if (b.enraged) {
      phEl.textContent = isEn ? '💀 P2 ENRAGE' : '💀 CUỒNG NỘ P2';
      phEl.classList.add('p2');
    } else if (isP2) {
      phEl.textContent = isEn ? '🔥 PHASE 2 • FORM 2' : '🔥 PHASE 2 • DẠNG 2';
      phEl.classList.add('p2');
    } else {
      phEl.textContent = isEn ? 'PHASE 1 • FORM 1' : 'PHASE 1 • DẠNG 1';
      phEl.classList.remove('p2');
    }

    const displayHp = b.transformT > 0
      ? Math.round(b.maxHp * Math.min(1, Math.max(0, (1.25 - b.transformT) / 1.15)))
      : b.hp;
    const pct = Math.max(0, Math.min(100, (displayHp / b.maxHp) * 100));
    const fillEl = el.querySelector('#bh-fill');
    fillEl.style.width = pct.toFixed(2) + '%';
    fillEl.style.background = b.enraged
      ? 'linear-gradient(90deg, #590d22 0%, #ff0054 48%, #ffd166 100%)'
      : (isP2
        ? `linear-gradient(90deg, #9b1d45 0%, ${b.def.p2Color} 55%, ${b.def.p2Color2} 100%)`
        : `linear-gradient(90deg, #b8293d 0%, ${b.def.color} 100%)`);

    const drTag = isP2 ? ` • 🛡-${Math.round((b.def.p2DR || 0.2) * 100)}%` : '';
    el.querySelector('#bh-val').textContent = `${formatCompact(displayHp)} / ${formatCompact(b.maxHp)} (${pct.toFixed(1)}%)${drTag}`;
  }

  function clearFight() {
    state.active = null;
    state.sequences.length = 0;
    state.telegraphs.length = 0;
    state.projectiles.length = 0;
    state.meteors.length = 0;
    state.pillars.length = 0;
    state.beams.length = 0;
    state.lightnings.length = 0;
    state.shockwaves.length = 0;
    state.hazards.length = 0;
    state.slashes.length = 0;
    state.particles.length = 0;
    state.callout = null;
    if (window.SECRET_BOSS && window.SECRET_BOSS.clearFightVfx) window.SECRET_BOSS.clearFightVfx();
    refreshHud();
  }

  function respawnBoss(zone, hero, rkOverride, floorOverride) {
    if (!zone || !hero) return null;
    const rk = rkOverride || zone.regionKey || zone.key || 'MEADOW';
    const floor = floorOverride || (zone && zone.castleFloor) || 1;
    state.defeated[defeatKey(rk, floor)] = false;
    save();
    let gx, gy;
    if (zone.isCastleInterior && zone.bossArena) {
      gx = zone.bossArena.gx;
      gy = zone.bossArena.gy - (floor === 3 ? 6 : 3);
    } else {
      const N = zone.size || 1568;
      const b = (!zone.isCave && !zone.isInterior && zone.bounds) ? zone.bounds : { x0: 0, x1: N, y0: 0, y1: N };
      gx = Math.max(b.x0 + 22, Math.min(b.x1 - 22, Math.round(hero.gx)));
      gy = Math.max(b.y0 + 22, Math.min(b.y1 - 22, Math.round(hero.gy - 6)));
    }
    return spawnBoss(rk, gx, gy, floor);
  }

  function spawnBoss(rk, gx, gy, floorNum = 1) {
    const floor = (rk === 'SECRET_VOID') ? 4 : Math.max(1, Math.min(3, Math.floor(Number(floorNum) || 1)));
    const def = getBossDef(rk, floor);
    state.telegraphs.length = 0;
    state.projectiles.length = 0;
    state.active = {
      rk, floor, def,
      gx, gy,
      homeGx: gx, homeGy: gy,
      hp: def.maxHp, maxHp: def.maxHp,
      form: 1,
      phase: 1,
      enraged: false,
      transformT: 0,
      transformDur: 2.0,
      atkCd: 1.4,
      patternIdx: 0,
      hitFlashT: 0,
      castT: 0,
      roarT: 0,
      laserT: 0,
      laserAng: 0,
      dashT: 0,
      dashVx: 0,
      dashVy: 0
    };
    if (window.AudioSFX) window.AudioSFX.play('q_steam');
    refreshHud();
    if (state.hooks.showToast) {
      const nm = lang() === 'en' ? def.en : def.vi;
      state.hooks.showToast(
        `⚔ ${nm} (${formatCompact(def.maxHp)} HP)`,
        lang() === 'en'
          ? 'Phase 1 Boss awakened! Defeat Form 1 to face its Awakened Phase 2!'
          : 'Boss Dạng 1 đã thức tỉnh! Hạ hết thanh máu 1 để bước vào Dạng 2 Thức Tỉnh!'
      );
    }
    return state.active;
  }

  // Trigger dramatic Phase 1 Death -> Phase 2 Form 2 Awakening!
  function triggerPhase2Transform(b) {
    if (!b || b.form === 2) return;
    b.form = 2;
    b.phase = 2;
    b.enraged = false;
    b.maxHp = b.def.p2MaxHp || Math.round(b.def.maxHp * 2);
    b.hp = b.maxHp;
    b.transformT = b.transformDur || 2.0;
    b.atkCd = 0.9;
    b.laserT = 0;
    b.dashT = 0;
    state.sequences.length = 0;
    state.telegraphs.length = 0;
    state.projectiles.length = 0;
    state.meteors.length = 0;
    state.beams.length = 0;
    state.hazards.length = 0;
    if (window.SECRET_BOSS && window.SECRET_BOSS.clearFightVfx) window.SECRET_BOSS.clearFightVfx();
    b.roarT = 1.6;
    state.shakeT = 0.85;

    if (window.AudioSFX) {
      window.AudioSFX.play('q_cyber');
      setTimeout(() => { if (window.AudioSFX) window.AudioSFX.play('q_steam'); }, 420);
    }
    state.dmgTexts.push({
      gx: b.gx,
      gy: b.gy,
      wyOff: -175,
      text: lang() === 'en' ? '🔥 PHASE 2 AWAKENED!' : '🔥 THỨC TỈNH DẠNG 2!',
      col: '#ffd166',
      life: 1.85
    });
    if (state.hooks.showToast) {
      const nm2 = lang() === 'en' ? b.def.p2En : b.def.p2Vi;
      state.hooks.showToast(
        `👑 PHASE 2 — ${nm2}!`,
        lang() === 'en'
          ? `Phase 1 shattered! Awakened Form 2 rises with ${formatCompact(b.maxHp)} HP & armored aura!`
          : `Dạng 1 gục ngã! Dạng 2 Thức Tỉnh hồi sinh với ${formatCompact(b.maxHp)} HP & giáp giảm sát thương!`
      );
    }
    refreshHud();
  }

  function forcePhase2(zone, hero) {
    let b = state.active;
    if (!b && zone && hero) {
      b = respawnBoss(zone, hero);
    }
    if (!b) return null;
    if (b.form === 1) {
      triggerPhase2Transform(b);
    } else {
      b.hp = b.maxHp;
      b.transformT = 1.6;
      refreshHud();
    }
    return b;
  }

  // =========================================================================
  // HERO SLASH ATTACK
  // =========================================================================
  function performAttack(zone, hero, aimAngle, opts) {
    if (!zone || !hero || state.attackCd > 0) return false;
    state.attackCd = 0.24;
    const activeObj = (window.HOTBAR_SYSTEM && window.HOTBAR_SYSTEM.getActiveItem) ? window.HOTBAR_SYSTEM.getActiveItem() : null;
    const heldId = (opts && 'weaponId' in opts) ? opts.weaponId : (activeObj ? activeObj.id : null);
    const attackKind = (opts && opts.attackKind) ? opts.attackKind : (activeObj ? (activeObj.kind === 'material' ? 'bare' : activeObj.kind) : (heldId ? 'weapon' : 'bare'));
    const isBare = (attackKind === 'bare' || !heldId);
    const dmgMul = (opts && Number.isFinite(opts.dmgMul)) ? opts.dmgMul : (isBare ? 0.55 : 1.0);
    const step = state.comboStep;
    state.comboStep = (state.comboStep + 1) % 3;
    state.comboResetT = 1.15;
    const isSpin = (!isBare && attackKind === 'weapon' && step === 2 && dmgMul >= 0.9);

    const ang = (aimAngle != null) ? aimAngle : (hero.facingAngle || 0);
    const WEAPON_PASSIVES = {
      emerald_glaive:    { col: '#4ef59b', reach: 1.0,  critAdd: 0.04, status: null },
      verdant_reaper:    { col: '#6eff5e', reach: 0.8,  critAdd: 0.06, lifesteal: 0.045 },
      solar_blade:       { col: '#ffae38', reach: 0.4,  critAdd: 0.05, burnBonus: 1.15, status: 'burn' },
      eclipse_scimitar:  { col: '#ffd166', reach: 0.8,  critAdd: 0.08, burnBonus: 1.22, status: 'burn' },
      crystal_sword:     { col: '#66e8ff', reach: 0.4,  critAdd: 0.05, status: 'freeze' },
      frost_battleaxe:   { col: '#9ef6ff', reach: 0.9,  critAdd: 0.08, status: 'freeze' },
      magma_hammer:      { col: '#ff6b2b', reach: 0.7,  critAdd: 0.06, aoeSpin: 1.25, status: 'burn' },
      supernova_cleaver: { col: '#ff8533', reach: 1.1,  critAdd: 0.10, aoeSpin: 1.35, status: 'burn' },
      neon_katana:       { col: '#38f8ff', reach: 0.7,  critAdd: 0.15, status: 'shock' },
      singularity_edge:     { col: '#c77dff', reach: 1.4,  critAdd: 0.16, pullSpin: true, lifesteal: 0.04 },
      wind_twinblades:      { col: '#7ce8ff', reach: 0.6,  critAdd: 0.12 },
      moss_greatmaul:       { col: '#80ed99', reach: 0.9,  aoeSpin: 1.35 },
      elder_vinebow:        { col: '#52d669', reach: 3.2,  critAdd: 0.08 },
      spore_staff:          { col: '#c77dff', reach: 2.6,  status: 'burn', lifesteal: 0.03 },
      anubis_spear:         { col: '#ffd166', reach: 2.4,  critAdd: 0.10, burnBonus: 1.2 },
      desert_chakram:       { col: '#ff8533', reach: 2.8,  status: 'burn', aoeSpin: 1.4 },
      aetherion_blades:     { col: '#5ef2ff', reach: 1.2,  critAdd: 0.14, status: 'shock' },
      yggdrathor_scepter:   { col: '#6eff5e', reach: 2.5,  lifesteal: 0.07 },
      ra_amon_scythe:       { col: '#ffae38', reach: 1.6,  critAdd: 0.12, status: 'burn', burnBonus: 1.3 },
      starlight_greatsword: { col: '#8ecae6', reach: 2.0,  critAdd: 0.16, aoeSpin: 1.45 },
      nebula_scythe:        { col: '#c77dff', reach: 2.2,  critAdd: 0.18, lifesteal: 0.06 },
      blackhole_lance:      { col: '#9d4edd', reach: 2.8,  critAdd: 0.20, pullSpin: true },
      celestial_claymore:   { col: '#ffd166', reach: 2.4,  critAdd: 0.22, aoeSpin: 1.6, status: 'burn' },
      aeternus_eclipse:     { col: '#ff5d8f', reach: 3.0,  critAdd: 0.28, pullSpin: true, lifesteal: 0.08, aoeSpin: 1.8 }
    };
    const wp = (heldId && WEAPON_PASSIVES[heldId]) ? WEAPON_PASSIVES[heldId] : null;

    const dmgBase = (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.getAttackDamage)
      ? window.SURVIVAL_REBUILD.getAttackDamage() : 14;
    const relicMul = (window.RELICS_SYSTEM && window.RELICS_SYSTEM.getDamageMultiplier) ? window.RELICS_SYSTEM.getDamageMultiplier() : 1.0;
    const tt = (window.TALENT_TREE && window.TALENT_TREE.getStats) ? window.TALENT_TREE.getStats() : null;
    const critBonus = ((window.RELICS_SYSTEM && window.RELICS_SYSTEM.getCritChanceBonus) ? window.RELICS_SYSTEM.getCritChanceBonus() : 0)
      + ((window.LEVEL_SYSTEM && window.LEVEL_SYSTEM.getBonusCrit) ? window.LEVEL_SYSTEM.getBonusCrit() : 0)
      + ((window.HERO_EQUIP && window.HERO_EQUIP.getStats) ? (window.HERO_EQUIP.getStats().critBonus || 0) : 0)
      + (tt ? (tt.critChance || 0) : 0)
      + (wp && wp.critAdd ? wp.critAdd : 0)

    const crit = Math.random() < Math.min(0.88, 0.20 + critBonus);
    const burnMul = (wp && wp.burnBonus) ? wp.burnBonus : 1.0;
    const spinMul = isSpin ? (wp && wp.aoeSpin ? wp.aoeSpin : 1.25) : 1.0;
    let dmg = Math.max(4, Math.round(dmgBase * dmgMul * relicMul * burnMul * spinMul));
    if (crit) {
      const critMul = ((isSpin && window.RELICS_SYSTEM && window.RELICS_SYSTEM.isEquipped('bramble_crown')) ? 1.85 : 1.55) + (tt ? (tt.critDmgBonus || 0) : 0);
      dmg = Math.round(dmg * critMul);
      if (window.RELICS_SYSTEM) window.RELICS_SYSTEM.triggerHitStop(35);
    }

    const slashCol = isBare ? '#e8f1fa' : (wp ? (crit ? '#ffe082' : wp.col) : (crit ? '#ffe082' : (isSpin ? '#38f8ff' : '#d8f6ff')));
    if (window.COMBAT_VFX && window.COMBAT_VFX.spawnSlash) {
      window.COMBAT_VFX.spawnSlash(hero.gx, hero.gy, ang, {
        isSpin, step, crit,
        weaponId: heldId,
        attackKind,
        color: slashCol,
        reach: isBare ? 26 : (isSpin ? 54 : 44)
      });
    } else {
      state.slashes.push({ gx: hero.gx, gy: hero.gy, ang, isSpin, step, life: isSpin ? 0.28 : 0.21, maxLife: isSpin ? 0.28 : 0.21, col: slashCol });
    }
    if (window.AudioSFX) window.AudioSFX.play('chop');
    if (window.SURVIVAL_REBUILD) window.SURVIVAL_REBUILD.consumeChopCost();

    const fReach = (zone && zone.castleFloor === 3) ? 4.4 : ((zone && zone.castleFloor === 2) ? 2.6 : 1.6);
    const castleReachBonus = (zone && zone.isCastleInterior) ? fReach : 0;
    const reach = (isSpin ? 8.2 : 7.0) + castleReachBonus + (wp && wp.reach ? wp.reach : 0);
    let anyHit = false;
    const b = state.active;
    if (b) {
      const dist = Math.hypot(b.gx - hero.gx, b.gy - hero.gy);
      if (dist <= reach) {
        const bossMul = (tt && tt.bossDmgMul) ? tt.bossDmgMul : 1.0;
        damageBoss(Math.round(dmg * bossMul), crit, zone);
        anyHit = true;
      }
    }
    if (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.damageMonstersInArc) {
      const hitCnt = window.ADVENTURE_WORLD.damageMonstersInArc(zone, hero, isSpin ? null : ang, dmg, crit);
      if (hitCnt > 0) {
        anyHit = true;
        if (window.RELICS_SYSTEM) window.RELICS_SYSTEM.onHeroAttackHit(zone, hero);
      }
      if (isSpin && wp && wp.pullSpin && window.ADVENTURE_WORLD.applyBlackHolePull) {
        window.ADVENTURE_WORLD.applyBlackHolePull(zone, hero.gx + Math.cos(ang) * 2.5, hero.gy + Math.sin(ang) * 2.5, 6.2, 0.22, 1.35);
      }
      if (wp && wp.status && window.ADVENTURE_WORLD.damageMonstersInRadius && isSpin) {
        window.ADVENTURE_WORLD.damageMonstersInRadius(zone, hero, hero.gx, hero.gy, reach * 0.72, Math.round(dmg * 0.25), {
          crit: false, color: wp.col, status: wp.status, statusDur: 2.0
        });
      }
    }
    if (anyHit) {
      if (window.TALENT_TREE && window.TALENT_TREE.onBasicHit) window.TALENT_TREE.onBasicHit();
      if (tt && tt.manaOnHit > 0 && window.HERO_SKILLS && window.HERO_SKILLS.state) {
        const mxMp = window.HERO_SKILLS.getMaxMana ? window.HERO_SKILLS.getMaxMana() : 100;
        window.HERO_SKILLS.state.mana = Math.min(mxMp, (window.HERO_SKILLS.state.mana || 0) + tt.manaOnHit);
      }
      if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.state) {
        const mxHp = window.SURVIVAL_REBUILD.getMaxHp();
        if (wp && wp.lifesteal) {
          window.SURVIVAL_REBUILD.state.hp = Math.min(mxHp, window.SURVIVAL_REBUILD.state.hp + Math.max(4, Math.round(mxHp * wp.lifesteal)));
        }
        if (tt && tt.lifesteal > 0) {
          const heal = Math.min(Math.round(mxHp * 0.08), Math.max(2, Math.round(dmg * tt.lifesteal)));
          window.SURVIVAL_REBUILD.state.hp = Math.min(mxHp, window.SURVIVAL_REBUILD.state.hp + heal);
        }
      }
    }
    if (window.TRAINING_DUMMY && window.TRAINING_DUMMY.damageInArc) {
      const dummyHit = window.TRAINING_DUMMY.damageInArc(zone, hero, isSpin ? null : ang, dmg, crit, reach);
      if (dummyHit > 0 && window.RELICS_SYSTEM) window.RELICS_SYSTEM.onHeroAttackHit(zone, hero);
    }
    return true;
  }

  function damageBossAt(zone, gx, gy, radius, dmg, crit) {
    const b = state.active;
    if (!b) return false;
    const bPad = (b.floor === 3) ? 4.8 : (b.floor === 2 ? 3.2 : 2.0);
    if (b.transformT > 0) {
      if (Math.hypot(b.gx - gx, b.gy - gy) <= (radius + bPad)) {
        if (Math.random() < 0.35) {
          state.dmgTexts.push({
            gx: b.gx + (Math.random() - 0.5) * 1.4,
            gy: b.gy,
            wyOff: -145,
            text: '✨ IMMUNE',
            col: '#ffe082',
            life: 0.6
          });
        }
        return true;
      }
      return false;
    }
    if (b.hp <= 0) return false;
    const hitPad = (b.rk === 'SECRET_VOID') ? 5.6 : bPad;
    if (Math.hypot(b.gx - gx, b.gy - gy) <= (radius + hitPad)) {
      damageBoss(dmg, crit, zone);
      return true;
    }
    return false;
  }

  function damageBoss(dmg, crit, zone) {
    const b = state.active;
    if (!b || b.hp <= 0) return;
    if (b.transformT > 0) return; // Invulnerable during Phase 2 Awakening!

    // Phase 2 Awakened Bosses have Damage Reduction armor!
    let finalDmg = Math.max(1, Math.round(dmg));
    if (b.form === 2) {
      const dr = b.def.p2DR || 0.20;
      finalDmg = Math.max(1, Math.round(finalDmg * (1 - dr)));
    }

    b.hp = Math.max(0, b.hp - finalDmg);
    if (window.V25_OVERHAUL && window.V25_OVERHAUL.onDealDamage) window.V25_OVERHAUL.onDealDamage(finalDmg);
    b.hitFlashT = 0.14;
    state.shakeT = crit ? 0.16 : 0.08;
    if (window.COMBAT_VFX && window.COMBAT_VFX.spawnDmg) {
      window.COMBAT_VFX.spawnDmg(b.gx, b.gy, finalDmg, { crit, yOff: b.form === 2 ? -150 : -130 });
    } else {
      const dmgStr = formatCompact(finalDmg);
      state.dmgTexts.push({ gx: b.gx, gy: b.gy, wyOff: -140, text: crit ? `💥 ${dmgStr}!` : `-${dmgStr}`, col: crit ? '#ffe082' : '#ffffff', life: 0.88 });
    }

    // PHASE 1 DEATH -> AWAKEN PHASE 2 FORM 2!
    if (b.form === 1 && b.hp <= 0) {
      triggerPhase2Transform(b);
      return;
    }

    // Phase 2 Enrage at <= 25% of Phase 2 HP!
    if (b.form === 2 && !b.enraged && b.hp > 0 && b.hp <= b.maxHp * 0.25) {
      b.enraged = true;
      b.phase = 3;
      b.atkCd = 0.45;
      state.shakeT = 0.45;
      if (window.AudioSFX) window.AudioSFX.play('q_steam');
      if (state.hooks.showToast) {
        const nm2 = lang() === 'en' ? b.def.p2En : b.def.p2Vi;
        state.hooks.showToast(
          `💀 ${nm2} — ENRAGE!`,
          lang() === 'en' ? 'Desperation mode under 25% HP — dodge carefully!' : 'Cuồng sát dưới 25% máu — né chiêu hết sức cẩn thận!'
        );
      }
    }

    // TRUE VICTORY: Only when Phase 2 Form 2 HP hits 0!
    if (b.form === 2 && b.hp <= 0) {
      onBossDefeated(b, zone);
    }
    refreshHud();
  }

  function onBossDefeated(b) {
    const rk = b.rk;
    const fl = b.floor || 1;
    const dKey = defeatKey(rk, fl);
    const firstTime = !state.defeated[dKey];
    state.defeated[dKey] = true;
    save();

    if (window.COMBAT_VFX && window.COMBAT_VFX.onKill) {
      window.COMBAT_VFX.onKill(b.gx, b.gy, { isElite: true, col1: b.def.p2Color || '#ffe066', col2: b.def.p2Color2 || '#5ef2ff' });
    }
    if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
    if (window.BIOME_MECHANICS && window.BIOME_MECHANICS.prog) {
      window.BIOME_MECHANICS.prog.collected[rk] = true;
    }
    if (window.RPG_SYSTEMS) {
      window.RPG_SYSTEMS.addGold(firstTime ? b.def.gold : Math.round(b.def.gold * 0.45));
      window.RPG_SYSTEMS.checkAchievements();
    }
    const expAward = b.def.bossExp || 2200;
    if (window.LEVEL_SYSTEM) {
      window.LEVEL_SYSTEM.addExp(expAward, { gx: b.gx, gy: b.gy });
    }
    if (state.hooks.addItem) {
      state.hooks.addItem(b.def.lootId, b.def.lootQty);
      if (b.def.bonusLootId) state.hooks.addItem(b.def.bonusLootId, b.def.bonusLootQty || 1);
    }
    if (window.RELICS_SYSTEM && window.RELICS_SYSTEM.grantRandomRelic) {
      window.RELICS_SYSTEM.grantRandomRelic('boss');
    }
    if (state.hooks.showToast) {
      const nm = lang() === 'en' ? b.def.p2En : b.def.p2Vi;
      const expStr = formatCompact(expAward);
      const nextHint = fl < 3
        ? (lang() === 'en' ? ` • Floor ${fl + 1} Stairway UNLOCKED!` : ` • Đã MỞ CỔNG LÊN TẦNG ${fl + 1}!`)
        : (lang() === 'en' ? ' • APEX CLEARED & World Portal UNLOCKED!' : ' • CHINH PHỤC ĐỈNH THÁP & Mở Cổng Thế Giới!');
      state.hooks.showToast(
        lang() === 'en' ? `🏆 SLAIN ${nm}!` : `🏆 HẠ GỤC ${nm}!`,
        `+${b.def.gold}G + ${expStr} EXP${nextHint}`
      );
    }
    clearFight();
  }

  // =========================================================================
  // AAA RAID BOSS SKILL ENGINE v19 (CHOREOGRAPHED MULTI-STAGE PATTERNS!)
  // =========================================================================
  function makeSecretApi() {
    return {
      addSeq: addBossSeq,
      addShockwave: addBossShockwave,
      addPillar: addBossPillar,
      addParticles: addBossParticles,
      showCallout: showBossCallout,
      pushProjectile: (p) => state.projectiles.push(p),
      pushMeteor: (m) => state.meteors.push(m),
      pushBeam: (bm) => state.beams.push(bm),
      pushTelegraph: (tg) => state.telegraphs.push(tg),
      pushLightning: (lt) => state.lightnings.push(lt),
      shake: (t) => { state.shakeT = Math.max(state.shakeT, t); }
    };
  }

  function fireBossPattern(b, hero, zone) {
    if (b.rk === 'SECRET_VOID' && window.SECRET_BOSS && window.SECRET_BOSS.fireSecretPattern) {
      window.SECRET_BOSS.fireSecretPattern(b, hero, zone, makeSecretApi());
      enforceBossVfxCaps();
      return;
    }
    const p2 = b.form === 2;
    const enr = !!b.enraged;
    const fl = b.floor || 1;
    // Escalate available signature skills by Floor & Phase!
    const poolSize = (fl >= 3 || p2) ? 4 : (fl >= 2 ? 3 : 2);
    const pat = b.patternIdx % poolSize;
    b.patternIdx++;
    const toHero = Math.atan2(hero.gy - b.gy, hero.gx - b.gx);
    const isEn = lang() === 'en';
    const baseDmg = (fl === 3 ? 24 : (fl === 2 ? 19 : 14)) * (p2 ? 1.25 : 1.0);
    const pCol = p2 ? (b.def.p2Color || b.def.color) : b.def.color;
    const pCol2 = p2 ? (b.def.p2Color2 || b.def.color2) : b.def.color2;

    // Dramatic Cast Windup + Expanding Boss Aura Ring
    b.castT = 0.55;
    addBossShockwave(b.gx, b.gy, fl === 3 ? 185 : 125, pCol, 0.36, 4.2, true);
    addBossParticles(b.gx, b.gy, 38, 12, pCol, 150, 0.42, 3.4);

    // -----------------------------------------------------------------------
    // 1) MEADOW — Wind / Tempest / Celestial Sky-Emperor
    // -----------------------------------------------------------------------
    if (b.rk === 'MEADOW') {
      if (pat === 0) {
        // Skill 0: Twin Wave Cyclone Crescent Blades!
        showBossCallout(isEn ? '🌪 CYCLONE CRESCENT BARRAGE!' : '🌪 PHONG NGUYỆT LIÊN TRẢM!', pCol);
        if (window.AudioSFX) window.AudioSFX.play('skill_gale');
        const waves = (fl >= 2 || p2) ? 2 : 1;
        const cnt = enr ? 9 : (fl === 3 ? 7 : 5);
        const steps = [];
        for (let w = 0; w < waves; w++) {
          steps.push({
            at: w * 0.36,
            fn: (z, h, boss) => {
              const ang0 = Math.atan2(h.gy - boss.gy, h.gx - boss.gx);
              addBossShockwave(boss.gx, boss.gy, 130, pCol, 0.30, 3.6);
              for (let i = 0; i < cnt; i++) {
                const spread = (i - (cnt - 1) / 2) * 0.28 + (w % 2 ? 0.14 : 0);
                const a = ang0 + spread;
                state.projectiles.push({
                  kind: 'crescent',
                  gx: boss.gx + Math.cos(a) * 1.4, gy: boss.gy + Math.sin(a) * 1.4,
                  vx: Math.cos(a) * (13.5 + fl * 1.4), vy: Math.sin(a) * (13.5 + fl * 1.4),
                  r: 1.45, dmg: Math.round(baseDmg), col: pCol, col2: pCol2, life: 2.5
                });
              }
            }
          });
        }
        addBossSeq(steps);
      } else if (pat === 1) {
        // Skill 1: Chasing Sky-Thunder Lightning Chain!
        showBossCallout(isEn ? '⚡ SKY-THUNDER JUDGMENT!' : '⚡ THIÊN LÔI TRUY ĐUỔI!', '#6ecbff');
        const strikes = enr ? 7 : (fl === 3 ? 6 : (fl === 2 ? 5 : 3));
        const steps = [];
        for (let s = 0; s < strikes; s++) {
          steps.push({
            at: s * 0.24,
            fn: (z, h) => {
              const sx = h.gx + (s === 0 ? 0 : (Math.random() - 0.5) * 3.8);
              const sy = h.gy + (s === 0 ? 0 : (Math.random() - 0.5) * 3.8);
              state.telegraphs.push({
                kind: 'thunder', gx: sx, gy: sy, r: 2.8 + fl * 0.25,
                t: 0, maxT: 0.66, dmg: Math.round(baseDmg * 1.15), col: '#5ef2ff', col2: '#ffe066',
                onTrigger: (tg) => {
                  if (window.AudioSFX) window.AudioSFX.play('skill_volt');
                  state.lightnings.push({ x1: tg.gx, y1: tg.gy, z1: 420, x2: tg.gx, y2: tg.gy, z2: 8, col: '#5ef2ff', w: 7, t: 0, dur: 0.36 });
                  addBossPillar(tg.gx, tg.gy, { kind: 'holy', col: '#52b8ff', col2: '#ffffff', width: 32, height: 280, dur: 0.36 });
                  addBossShockwave(tg.gx, tg.gy, 115, '#5ef2ff', 0.32, 4.2);
                  addBossParticles(tg.gx, tg.gy, 16, 12, '#a8f4ff', 190, 0.38, 3.2);
                  state.shakeT = Math.max(state.shakeT, 0.16);
                }
              });
            }
          });
        }
        addBossSeq(steps);
      } else if (pat === 2) {
        // Skill 2: Tempest Vortex Slam + Radial Razor Ring!
        showBossCallout(isEn ? '🌀 TEMPEST OVERDRIVE SLAM!' : '🌀 CUỒNG PHONG ĐẠI CHẤN!', '#00f5d4');
        if (window.AudioSFX) window.AudioSFX.play('q_wind');
        const slamR = fl === 3 ? 11.5 : 8.8;
        state.telegraphs.push({
          kind: 'nova', gx: b.gx, gy: b.gy, r: slamR,
          t: 0, maxT: 0.85, dmg: Math.round(baseDmg * 1.35), col: '#00f5d4', col2: '#ffe066',
          onTrigger: (tg) => {
            if (window.AudioSFX) window.AudioSFX.play('skill_meteor_impact_big');
            addBossShockwave(tg.gx, tg.gy, slamR * 17, '#00f5d4', 0.45, 6.5);
            addBossShockwave(tg.gx, tg.gy, slamR * 11, '#ffe066', 0.36, 4.2);
            addBossParticles(tg.gx, tg.gy, 22, 24, '#7cf7e4', 240, 0.48, 3.8);
            state.shakeT = Math.max(state.shakeT, 0.32);
            const cnt = enr ? 14 : 10;
            for (let i = 0; i < cnt; i++) {
              const a = (i / cnt) * Math.PI * 2;
              state.projectiles.push({
                kind: 'crescent', gx: tg.gx, gy: tg.gy,
                vx: Math.cos(a) * 12.5, vy: Math.sin(a) * 12.5,
                r: 1.35, dmg: Math.round(baseDmg * 0.95), col: '#5ef2ff', col2: '#ffe066', life: 2.6
              });
            }
          }
        });
      } else {
        // Skill 3 (Floor 3 / P2 Apex): Celestial Astrolabe Cross-Beams + Thunder Ring!
        showBossCallout(isEn ? '👑 CELESTIAL ASTROLABE CATACLYSM!' : '👑 THIÊN CẦU THẦN PHẠT!', '#ffe066', 1.75);
        b.roarT = 0.85;
        if (window.AudioSFX) window.AudioSFX.play('skill_railgun_charge');
        const beamCnt = enr ? 6 : 4;
        for (let k = 0; k < beamCnt; k++) {
          const a = toHero + (k / beamCnt) * Math.PI * 2;
          state.beams.push({
            gx: b.gx, gy: b.gy, ang: a, rotSpd: (p2 ? 0.55 : 0.38) * (b.patternIdx % 2 ? 1 : -1),
            length: fl === 3 ? 28 : 20, width: 1.5,
            chargeDur: 0.72, fireDur: 1.65,
            dmg: Math.round(baseDmg * 1.1), col: '#5ef2ff', col2: '#ffe066', t: 0, fired: false
          });
        }
        addBossSeq([
          {
            at: 0.80,
            fn: (z, h, boss) => {
              for (let k = 0; k < 5; k++) {
                const a = (k / 5) * Math.PI * 2 + 0.3;
                const px = boss.gx + Math.cos(a) * 9.5, py = boss.gy + Math.sin(a) * 9.5;
                state.lightnings.push({ x1: px, y1: py, z1: 440, x2: px, y2: py, z2: 8, col: '#ffe066', w: 6, t: 0, dur: 0.42 });
                addBossPillar(px, py, { kind: 'holy', col: '#ffe066', col2: '#ffffff', width: 34, height: 300, dur: 0.44 });
                addBossShockwave(px, py, 105, '#ffe066', 0.34, 4.0);
              }
            }
          }
        ]);
      }
    }

    // -----------------------------------------------------------------------
    // 2) WOODS — Bramble / Spore / Primeval World-God
    // -----------------------------------------------------------------------
    else if (b.rk === 'WOODS') {
      if (pat === 0) {
        // Skill 0: Diverging Bramble Root-Spike Lines!
        showBossCallout(isEn ? '🌿 BRAMBLE ROOT ERUPTION!' : '🌿 ĐẠI MỘC QUẤN SÁT!', '#52ff9a');
        if (window.AudioSFX) window.AudioSFX.play('skill_magma_fissure');
        const rays = enr ? 5 : (fl >= 2 ? 3 : 2);
        const len = fl === 3 ? 6 : 4;
        for (let r = 0; r < rays; r++) {
          const a = toHero + (r - (rays - 1) / 2) * 0.42;
          for (let s = 1; s <= len; s++) {
            const gx = b.gx + Math.cos(a) * (s * 3.0);
            const gy = b.gy + Math.sin(a) * (s * 3.0);
            state.telegraphs.push({
              kind: 'root', gx, gy, r: 2.4,
              t: -(s - 1) * 0.12, maxT: 0.62, dmg: Math.round(baseDmg * 1.05), col: '#4ef59b', col2: '#c77dff',
              onTrigger: (tg) => {
                if (window.AudioSFX) window.AudioSFX.play('chop');
                addBossPillar(tg.gx, tg.gy, { kind: 'root_spike', col: '#2ec474', col2: '#b8ff7a', width: 28, height: 115, dur: 0.56 });
                addBossShockwave(tg.gx, tg.gy, 78, '#4ef59b', 0.28, 3.2);
                addBossParticles(tg.gx, tg.gy, 18, 8, '#7cff9b', 160, 0.38, 3.0);
                if (s === len) {
                  state.hazards.push({ kind: 'spore', gx: tg.gx, gy: tg.gy, r: 3.0, t: 0, dur: 3.6, tick: 0.45, dmg: Math.round(baseDmg * 0.55), col: '#9d4edd' });
                }
              }
            });
          }
        }
      } else if (pat === 1) {
        // Skill 1: Double-Helix Venomous Spore Bloom!
        showBossCallout(isEn ? '🍄 VENOMOUS SPORE SPIRAL!' : '🍄 BÀO TỬ XOẮN KÉP!', '#c77dff');
        if (window.AudioSFX) window.AudioSFX.play('skill_verdant');
        const cnt = enr ? 14 : (fl === 3 ? 12 : 8);
        addBossSeq([0, 1].map((w) => ({
          at: w * 0.32,
          fn: (z, h, boss) => {
            addBossShockwave(boss.gx, boss.gy, 120, w === 0 ? '#52ff9a' : '#c77dff', 0.32, 3.5);
            for (let i = 0; i < cnt; i++) {
              const a = toHero + (i / cnt) * Math.PI * 2 + w * 0.28;
              state.projectiles.push({
                kind: 'orb', gx: boss.gx, gy: boss.gy,
                vx: Math.cos(a) * 9.5, vy: Math.sin(a) * 9.5,
                r: 1.25, dmg: Math.round(baseDmg * 0.95),
                col: w === 0 ? '#4ef59b' : '#c77dff', col2: '#ffffff',
                life: 1.65, split: (fl >= 2 || p2) && (i % 2 === 0)
              });
            }
          }
        })));
      } else if (pat === 2) {
        // Skill 2: Hexagonal Emerald Crystal Cage + Shatter!
        showBossCallout(isEn ? '💎 EMERALD CRYSTAL PRISON!' : '💎 NGỤC PHA LÊ RỪNG SÂU!', '#39ff14');
        const hx = hero.gx, hy = hero.gy;
        const cagePts = [];
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          cagePts.push({ gx: hx + Math.cos(a) * 4.5, gy: hy + Math.sin(a) * 4.5 });
        }
        for (const pt of cagePts) {
          state.telegraphs.push({
            kind: 'crystal', gx: pt.gx, gy: pt.gy, r: 2.5, t: 0, maxT: 0.65, dmg: Math.round(baseDmg), col: '#39ff14', col2: '#c77dff',
            onTrigger: (tg) => {
              addBossPillar(tg.gx, tg.gy, { kind: 'crystal', col: '#38f594', col2: '#d6ffe8', width: 32, height: 130, dur: 0.65 });
              addBossShockwave(tg.gx, tg.gy, 82, '#39ff14', 0.30, 3.5);
            }
          });
        }
        addBossSeq([{
          at: 1.05,
          fn: (z, h) => {
            if (window.AudioSFX) window.AudioSFX.play('skill_omni_detonate');
            addBossShockwave(hx, hy, 185, '#39ff14', 0.40, 5.5);
            addBossParticles(hx, hy, 20, 22, '#9effb0', 220, 0.45, 3.6);
            state.shakeT = Math.max(state.shakeT, 0.25);
            if (Math.hypot(h.gx - hx, h.gy - hy) <= 5.2 && window.SURVIVAL_REBUILD) {
              window.SURVIVAL_REBUILD.damageHero(Math.round(baseDmg * 1.3 * (b.def.dmgScale || 1)), z, h);
            }
          }
        }]);
      } else {
        // Skill 3 (Floor 3 / P2 Apex): Primeval World-Roar Beams + Homing Forest Wisps!
        showBossCallout(isEn ? '🌌 PRIMEVAL WORLD-ROAR!' : '🌌 TIẾNG GẦM ĐẠI THỤ!', '#39ff14', 1.8);
        b.roarT = 0.95;
        if (window.AudioSFX) window.AudioSFX.play('skill_black_hole_open');
        addBossShockwave(b.gx, b.gy, 260, '#39ff14', 0.55, 6.5);
        addBossShockwave(b.gx, b.gy, 195, '#c77dff', 0.45, 4.5);
        for (let k = -1; k <= 1; k++) {
          state.beams.push({
            gx: b.gx, gy: b.gy, ang: toHero + k * 0.45, rotSpd: 0.32 * (k === 0 ? 1 : -k),
            length: 26, width: 1.65, chargeDur: 0.68, fireDur: 1.45,
            dmg: Math.round(baseDmg * 1.15), col: '#39ff14', col2: '#c77dff', t: 0, fired: false
          });
        }
        addBossSeq([{
          at: 0.65,
          fn: (z, h, boss) => {
            for (let i = 0; i < 6; i++) {
              const a = (i / 6) * Math.PI * 2;
              state.projectiles.push({
                kind: 'wisp', gx: boss.gx + Math.cos(a) * 3, gy: boss.gy + Math.sin(a) * 3,
                vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, homing: true,
                r: 1.2, dmg: Math.round(baseDmg * 0.85), col: '#9eff66', col2: '#c77dff', life: 3.4
              });
            }
          }
        }]);
      }
    }

    // -----------------------------------------------------------------------
    // 3) PYRAMID — Solar / Sand / Eclipse Sun-God
    // -----------------------------------------------------------------------
    else if (b.rk === 'PYRAMID') {
      if (pat === 0) {
        // Skill 0: Blazing Solar Meteor Cataclysm!
        showBossCallout(isEn ? '☄ SOLAR METEOR RAIN!' : '☄ THIÊN THẠCH MẶT TRỜI!', '#ffd166');
        if (window.AudioSFX) window.AudioSFX.play('skill_meteor_cast');
        const cnt = enr ? 8 : (fl === 3 ? 7 : (fl === 2 ? 5 : 4));
        for (let i = 0; i < cnt; i++) {
          const lx = hero.gx + (i === 0 ? 0 : (Math.random() - 0.5) * 11.5);
          const ly = hero.gy + (i === 0 ? 0 : (Math.random() - 0.5) * 11.5);
          state.meteors.push({
            gx: lx, gy: ly,
            t: -i * 0.16, fallDur: 0.68,
            r: i === cnt - 1 ? 4.2 : 3.0,
            big: i === cnt - 1,
            dmg: Math.round(baseDmg * (i === cnt - 1 ? 1.4 : 1.05)),
            col: '#ff9e00', col2: '#fff3b0'
          });
        }
      } else if (pat === 1) {
        // Skill 1: Khopesh Sandstorm Crescent Fan!
        showBossCallout(isEn ? '⚔ KHOPESH SOLAR STORM!' : '⚔ BÃO CÁT LOAN ĐAO!', '#ffae42');
        if (window.AudioSFX) window.AudioSFX.play('skill_solar_chakram');
        const waves = fl >= 2 ? 2 : 1;
        const cnt = enr ? 9 : 7;
        addBossSeq(Array.from({ length: waves }, (_, w) => ({
          at: w * 0.34,
          fn: (z, h, boss) => {
            const ang0 = Math.atan2(h.gy - boss.gy, h.gx - boss.gx);
            addBossShockwave(boss.gx, boss.gy, 135, '#ffd166', 0.30, 3.8);
            for (let i = 0; i < cnt; i++) {
              const a = ang0 + (i - (cnt - 1) / 2) * 0.26;
              state.projectiles.push({
                kind: 'crescent', gx: boss.gx, gy: boss.gy,
                vx: Math.cos(a) * 13.0, vy: Math.sin(a) * 13.0,
                r: 1.4, dmg: Math.round(baseDmg), col: '#ff9e00', col2: '#fff3b0', life: 2.3,
                split: w === 1 && (i % 2 === 0)
              });
            }
          }
        })));
      } else if (pat === 2) {
        // Skill 2: Anubis Solar Judgment Beams!
        showBossCallout(isEn ? '🔆 ANUBIS JUDGMENT BEAMS!' : '🔆 THẨM PHÁN ANUBIS!', '#ffe066');
        if (window.AudioSFX) window.AudioSFX.play('skill_railgun_charge');
        const cnt = fl === 3 ? 6 : 4;
        for (let k = 0; k < cnt; k++) {
          const a = toHero + (k / cnt) * Math.PI * 2;
          state.beams.push({
            gx: b.gx, gy: b.gy, ang: a, rotSpd: 0.42 * (p2 ? 1.35 : 1),
            length: fl === 3 ? 28 : 20, width: 1.55,
            chargeDur: 0.68, fireDur: 1.50,
            dmg: Math.round(baseDmg * 1.15), col: '#ff8800', col2: '#fff5b8', t: 0, fired: false
          });
        }
      } else {
        // Skill 3 (Floor 3 / P2 Apex): Black-Hole Solar Eclipse Cataclysm!
        showBossCallout(isEn ? '🔥 ECLIPSE OF RA-AMON!' : '🔥 NHẬT THỰC TẬN THẾ!', '#ff3d00', 1.85);
        b.roarT = 0.95;
        if (window.AudioSFX) window.AudioSFX.play('skill_black_hole_open');
        const ex = b.gx, ey = b.gy;
        addBossShockwave(ex, ey, 260, '#ff3d00', 0.55, 7.0, true);
        addBossShockwave(ex, ey, 190, '#ffd166', 0.44, 5.0);
        // 6 Molten Sun Pillars erupting in a huge ring + rotating eclipse beams
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + 0.25;
          const px = ex + Math.cos(a) * 10.5, py = ey + Math.sin(a) * 10.5;
          state.telegraphs.push({
            kind: 'fire', gx: px, gy: py, r: 3.4, t: -k * 0.08, maxT: 0.72,
            dmg: Math.round(baseDmg * 1.25), col: '#ff3d00', col2: '#ffe066',
            onTrigger: (tg) => {
              if (window.AudioSFX) window.AudioSFX.play('skill_meteor_impact');
              addBossPillar(tg.gx, tg.gy, { kind: 'magma', col: '#ff3d00', col2: '#fff275', width: 40, height: 290, dur: 0.52 });
              addBossShockwave(tg.gx, tg.gy, 125, '#ff6b2b', 0.36, 4.5);
              state.hazards.push({ kind: 'lava', gx: tg.gx, gy: tg.gy, r: 3.2, t: 0, dur: 3.8, tick: 0.45, dmg: Math.round(baseDmg * 0.55), col: '#ff591c' });
            }
          });
        }
        for (let k = 0; k < 4; k++) {
          state.beams.push({
            gx: ex, gy: ey, ang: toHero + k * (Math.PI / 2), rotSpd: 0.62,
            length: 28, width: 1.65, chargeDur: 0.75, fireDur: 1.75,
            dmg: Math.round(baseDmg * 1.2), col: '#ff2a00', col2: '#ffe680', t: 0, fired: false
          });
        }
      }
    }

    // -----------------------------------------------------------------------
    // 4) FROST / FOUNDRY / CYBER (Upgraded to Match v19 Quality!)
    // -----------------------------------------------------------------------
    else if (b.rk === 'FROST') {
      if (pat === 0) {
        showBossCallout(isEn ? '❄ GLACIAL CHARGE & SPIKES!' : '❄ BĂNG THƯƠNG XUNG KÍCH!', '#7ce8ff');
        b.dashT = 0.52;
        b.dashVx = Math.cos(toHero) * (p2 ? 23 : 18);
        b.dashVy = Math.sin(toHero) * (p2 ? 23 : 18);
        for (let i = 0; i < 10; i++) {
          const a = toHero + (i / 10) * Math.PI * 2;
          state.projectiles.push({ kind: 'lance', gx: b.gx, gy: b.gy, vx: Math.cos(a) * 13, vy: Math.sin(a) * 13, r: 1.2, dmg: Math.round(baseDmg), col: '#7ce8ff', col2: '#ffffff', life: 2.4 });
        }
      } else {
        showBossCallout(isEn ? '💎 ABSOLUTE ZERO SHATTER!' : '💎 TUYỆT ĐỐI ĐỘ KHÔNG!', '#00d9ff');
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          state.telegraphs.push({
            kind: 'crystal', gx: hero.gx + Math.cos(a) * 4.2, gy: hero.gy + Math.sin(a) * 4.2,
            r: 2.6, t: -i * 0.08, maxT: 0.68, dmg: Math.round(baseDmg * 1.15), col: '#7ce8ff', col2: '#ffffff',
            onTrigger: (tg) => {
              addBossPillar(tg.gx, tg.gy, { kind: 'crystal', col: '#38e8ff', col2: '#ffffff', width: 30, height: 135, dur: 0.52 });
              addBossShockwave(tg.gx, tg.gy, 95, '#9ef5ff', 0.32, 3.6);
            }
          });
        }
      }
    } else if (b.rk === 'FOUNDRY') {
      if (pat === 0) {
        showBossCallout(isEn ? '🌋 VOLCANIC FISSURE ERUPTION!' : '🌋 ĐỊA LIỆT HỎA SƠN!', '#ff591c');
        for (let r = -1; r <= 1; r++) {
          const a = toHero + r * 0.42;
          for (let s = 1; s <= 5; s++) {
            state.telegraphs.push({
              kind: 'fire', gx: b.gx + Math.cos(a) * s * 2.9, gy: b.gy + Math.sin(a) * s * 2.9,
              r: 2.5, t: -(s - 1) * 0.11, maxT: 0.65, dmg: Math.round(baseDmg * 1.15), col: '#ff3d00', col2: '#ffe066',
              onTrigger: (tg) => {
                addBossPillar(tg.gx, tg.gy, { kind: 'magma', col: '#ff4500', col2: '#ffe066', width: 32, height: 185, dur: 0.45 });
                addBossShockwave(tg.gx, tg.gy, 88, '#ff7b3b', 0.30, 3.6);
              }
            });
          }
        }
      } else {
        showBossCallout(isEn ? '☄ SUPERNOVA MOLTEN BARRAGE!' : '☄ MƯA DUNG NHAM SIÊU TÂN TINH!', '#ffe066');
        for (let i = 0; i < 6; i++) {
          state.meteors.push({
            gx: hero.gx + (Math.random() - 0.5) * 10, gy: hero.gy + (Math.random() - 0.5) * 10,
            t: -i * 0.14, fallDur: 0.62, r: 3.2, big: i === 5,
            dmg: Math.round(baseDmg * 1.25), col: '#ff4500', col2: '#ffe066'
          });
        }
      }
    } else {
      // CYBER
      if (pat === 0) {
        showBossCallout(isEn ? '⚡ OMEGA CYBER HYPERBEAMS!' : '⚡ SIÊU PHÁO QUANG TỬ OMEGA!', '#38f8ff');
        for (let k = 0; k < 4; k++) {
          state.beams.push({
            gx: b.gx, gy: b.gy, ang: toHero + k * (Math.PI / 2), rotSpd: p2 ? 0.72 : 0.48,
            length: 25, width: 1.5, chargeDur: 0.62, fireDur: 1.75,
            dmg: Math.round(baseDmg * 1.15), col: '#38f8ff', col2: '#ff4fd8', t: 0, fired: false
          });
        }
      } else {
        showBossCallout(isEn ? '⚡ NEON OVERDRIVE SALVO!' : '⚡ BÃO PLASMA NEON!', '#ff4fd8');
        for (let i = -3; i <= 3; i++) {
          const a = toHero + i * 0.22;
          state.projectiles.push({ kind: 'crescent', gx: b.gx, gy: b.gy, vx: Math.cos(a) * 14.5, vy: Math.sin(a) * 14.5, r: 1.35, dmg: Math.round(baseDmg), col: i % 2 === 0 ? '#38f8ff' : '#ff4fd8', col2: '#ffffff', life: 2.4 });
        }
      }
    }

    enforceBossVfxCaps();
  }

  // =========================================================================
  // UPDATE LOOP
  // =========================================================================
  function update(dt, zone, hero) {
    if (state.attackCd > 0) state.attackCd = Math.max(0, state.attackCd - dt);
    if (state.comboResetT > 0) {
      state.comboResetT = Math.max(0, state.comboResetT - dt);
      if (state.comboResetT === 0) state.comboStep = 0;
    }
    if (state.shakeT > 0) state.shakeT = Math.max(0, state.shakeT - dt);
    if (state.callout) {
      state.callout.t += dt;
      if (state.callout.t >= state.callout.dur) state.callout = null;
    }

    if (!zone || !hero || (!zone.isCastleInterior && (zone.isCave || zone.isInterior))) {
      if (state.active) clearFight();
      return;
    }

    const rk = zone.regionKey || zone.key;
    const fl = zone.castleFloor || 1;
    if (!state.active && zone.isCastleInterior && zone.bossArena && !isFloorDefeated(rk, fl)) {
      const arR = zone.bossArena.radius || 26;
      const gateGy = zone.bossArena.gateGy || 42;
      if (hero.gy <= gateGy - 4 && Math.hypot(hero.gx - zone.bossArena.gx, hero.gy - zone.bossArena.gy) <= arR - 1) {
        spawnBoss(rk, zone.bossArena.gx, zone.bossArena.gy - (fl === 3 ? 6 : 3), fl);
      }
    }

    for (let i = state.slashes.length - 1; i >= 0; i--) {
      state.slashes[i].life -= dt;
      if (state.slashes[i].life <= 0) state.slashes.splice(i, 1);
    }
    for (let i = state.dmgTexts.length - 1; i >= 0; i--) {
      state.dmgTexts[i].life -= dt;
      state.dmgTexts[i].wyOff -= 24 * dt;
      if (state.dmgTexts[i].life <= 0) state.dmgTexts.splice(i, 1);
    }

    const b = state.active;
    if (!b) return;
    const maxLeash = (zone.bossArena && zone.bossArena.radius) ? Math.max(40, zone.bossArena.radius + 18) : 40;
    if (b.rk !== rk || (zone.castleFloor && b.floor !== zone.castleFloor) || Math.hypot(hero.gx - b.homeGx, hero.gy - b.homeGy) > maxLeash) {
      clearFight();
      return;
    }

    if (b.hitFlashT > 0) b.hitFlashT = Math.max(0, b.hitFlashT - dt);
    if (b.castT > 0) b.castT = Math.max(0, b.castT - dt);
    if (b.roarT > 0) b.roarT = Math.max(0, b.roarT - dt);

    if (b.transformT > 0) {
      b.transformT = Math.max(0, b.transformT - dt);
      refreshHud();
      return;
    }

    // 0) Boss Choreographed Sequences
    for (let i = state.sequences.length - 1; i >= 0; i--) {
      const seq = state.sequences[i];
      seq.t += dt;
      let doneAll = true;
      for (const st of seq.steps) {
        if (!st.done) {
          if (seq.t >= st.at) { st.done = true; try { st.fn(zone, hero, b); } catch (_) {} }
          else doneAll = false;
        }
      }
      if (doneAll) state.sequences.splice(i, 1);
    }

    // 1) Boss Movement (pauses smoothly during heavy cast/roar)
    if (b.dashT > 0) {
      b.dashT = Math.max(0, b.dashT - dt);
      b.gx += b.dashVx * dt;
      b.gy += b.dashVy * dt;
      if (Math.hypot(hero.gx - b.gx, hero.gy - b.gy) < 2.8 && window.SURVIVAL_REBUILD) {
        window.SURVIVAL_REBUILD.damageHero(Math.round((b.form === 2 ? 22 : 18) * (b.def.dmgScale || 1)), zone, hero);
      }
    } else if (b.roarT <= 0) {
      const dx = hero.gx - b.gx, dy = hero.gy - b.gy;
      const dist = Math.hypot(dx, dy);
      const keepDist = b.floor === 3 ? 6.5 : (b.floor === 2 ? 4.8 : 3.6);
      if (dist > keepDist) {
        const spd = (b.enraged ? 4.2 : (b.form === 2 ? 3.5 : 2.5)) * (b.castT > 0 ? 0.45 : 1.0) * dt;
        b.gx += (dx / dist) * spd;
        b.gy += (dy / dist) * spd;
      }
    }

    // 2) Boss Attack Cadence (Secret Boss attacks MUCH faster & deadlier!)
    b.atkCd -= dt;
    if (b.atkCd <= 0) {
      fireBossPattern(b, hero, zone);
      if (b.rk === 'SECRET_VOID') {
        b.atkCd = b.enraged ? 0.90 : (b.form === 2 ? 1.10 : 1.48);
      } else {
        b.atkCd = b.enraged ? 1.45 : (b.form === 2 ? 1.85 : 2.45);
      }
    }
    if (b.rk === 'SECRET_VOID' && window.SECRET_BOSS && window.SECRET_BOSS.updateSecret) {
      window.SECRET_BOSS.updateSecret(dt, zone, hero, b, makeSecretApi());
    }

    const dmgScale = b.def.dmgScale || 1;

    // 3) Telegraphs -> Impact + Custom VFX callback
    for (let i = state.telegraphs.length - 1; i >= 0; i--) {
      const tg = state.telegraphs[i];
      tg.t += dt;
      if (tg.t >= tg.maxT) {
        if (typeof tg.onTrigger === 'function') tg.onTrigger(tg);
        else addBossShockwave(tg.gx, tg.gy, tg.r * 16, tg.col || '#ff5964', 0.32, 3.8);
        if (Math.hypot(hero.gx - tg.gx, hero.gy - tg.gy) <= tg.r && window.SURVIVAL_REBUILD) {
          window.SURVIVAL_REBUILD.damageHero(Math.round(tg.dmg * dmgScale), zone, hero);
        }
        state.telegraphs.splice(i, 1);
      }
    }

    // 4) Falling Boss Meteors
    for (let i = state.meteors.length - 1; i >= 0; i--) {
      const m = state.meteors[i];
      m.t += dt;
      if (m.t >= m.fallDur) {
        if (window.AudioSFX) window.AudioSFX.play(m.big ? 'skill_meteor_impact_big' : 'skill_meteor_impact');
        addBossShockwave(m.gx, m.gy, m.r * 22, m.col, 0.42, m.big ? 6.0 : 4.0);
        addBossShockwave(m.gx, m.gy, m.r * 14, m.col2, 0.30, 3.2);
        addBossParticles(m.gx, m.gy, 16, m.big ? 22 : 12, m.col2, 210, 0.45, 3.6);
        state.shakeT = Math.max(state.shakeT, m.big ? 0.30 : 0.14);
        if (Math.hypot(hero.gx - m.gx, hero.gy - m.gy) <= m.r && window.SURVIVAL_REBUILD) {
          window.SURVIVAL_REBUILD.damageHero(Math.round(m.dmg * dmgScale), zone, hero);
        }
        if (m.big) {
          state.hazards.push({ kind: 'lava', gx: m.gx, gy: m.gy, r: 3.4, t: 0, dur: 4.0, tick: 0.45, dmg: Math.round(m.dmg * 0.4), col: m.col });
        }
        state.meteors.splice(i, 1);
      }
    }

    // 5) Boss Multi-Layer Energy Beams (Charge Sight -> Rotating Hyperbeam!)
    for (let i = state.beams.length - 1; i >= 0; i--) {
      const bm = state.beams[i];
      bm.t += dt;
      if (!bm.fired && bm.t >= bm.chargeDur) {
        bm.fired = true;
        if (window.AudioSFX) window.AudioSFX.play('skill_railgun_fire');
        state.shakeT = Math.max(state.shakeT, 0.22);
      }
      if (bm.fired) {
        bm.ang += (bm.rotSpd || 0) * dt;
        const nx = Math.cos(bm.ang), ny = Math.sin(bm.ang);
        const rx = hero.gx - bm.gx, ry = hero.gy - bm.gy;
        const proj = rx * nx + ry * ny;
        const perp = Math.abs(rx * (-ny) + ry * nx);
        if (proj > 1.0 && proj < bm.length && perp < bm.width && window.SURVIVAL_REBUILD) {
          window.SURVIVAL_REBUILD.damageHero(Math.round(bm.dmg * dmgScale), zone, hero);
        }
      }
      if (bm.t >= bm.chargeDur + bm.fireDur) state.beams.splice(i, 1);
    }

    // 6) Ground Hazards (Toxic Spore / Molten Gold Lava Pools)
    for (let i = state.hazards.length - 1; i >= 0; i--) {
      const hz = state.hazards[i];
      hz.t += dt;
      hz.tick -= dt;
      if (hz.tick <= 0) {
        hz.tick = 0.50;
        if (Math.hypot(hero.gx - hz.gx, hero.gy - hz.gy) <= hz.r && window.SURVIVAL_REBUILD) {
          window.SURVIVAL_REBUILD.damageHero(Math.round(hz.dmg * dmgScale), zone, hero);
        }
        addBossParticles(hz.gx + (Math.random() - 0.5) * 2.2, hz.gy + (Math.random() - 0.5) * 2.2, 6, 2, hz.col, 65, 0.32, 2.5);
      }
      if (hz.t >= hz.dur) state.hazards.splice(i, 1);
    }

    // 7) Styled Projectiles (Crescent, Orb, Wisp, Lance)
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const pr = state.projectiles[i];
      if (pr.homing) {
        const dx = hero.gx - pr.gx, dy = hero.gy - pr.gy;
        const d = Math.hypot(dx, dy) || 1;
        pr.vx += ((dx / d) * 9.5 - pr.vx) * Math.min(1, dt * 3.0);
        pr.vy += ((dy / d) * 9.5 - pr.vy) * Math.min(1, dt * 3.0);
      }
      pr.gx += pr.vx * dt;
      pr.gy += pr.vy * dt;
      pr.life -= dt;
      if (Math.hypot(hero.gx - pr.gx, hero.gy - pr.gy) <= pr.r) {
        if (window.SURVIVAL_REBUILD) window.SURVIVAL_REBUILD.damageHero(Math.round(pr.dmg * dmgScale), zone, hero);
        addBossParticles(pr.gx, pr.gy, 14, 6, pr.col || '#ffe082', 130, 0.28, 2.8);
        state.projectiles.splice(i, 1);
        continue;
      }
      if (pr.life <= 0) {
        if (pr.split) {
          for (let k = 0; k < 4; k++) {
            const a = k * (Math.PI / 2) + 0.4;
            state.projectiles.push({ kind: 'lance', gx: pr.gx, gy: pr.gy, vx: Math.cos(a) * 10, vy: Math.sin(a) * 10, r: 1.0, dmg: Math.round(pr.dmg * 0.7), col: pr.col2 || '#ffe082', col2: '#ffffff', life: 1.4 });
          }
          addBossShockwave(pr.gx, pr.gy, 55, pr.col || '#ffe082', 0.24, 2.6);
        }
        state.projectiles.splice(i, 1);
      }
    }

    // 8) VFX Decay (Pillars, Lightnings, Shockwaves, Particles)
    for (let i = state.pillars.length - 1; i >= 0; i--) {
      state.pillars[i].t += dt;
      if (state.pillars[i].t >= state.pillars[i].dur) state.pillars.splice(i, 1);
    }
    for (let i = state.lightnings.length - 1; i >= 0; i--) {
      state.lightnings[i].t += dt;
      if (state.lightnings[i].t >= state.lightnings[i].dur) state.lightnings.splice(i, 1);
    }
    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      state.shockwaves[i].t += dt;
      if (state.shockwaves[i].t >= state.shockwaves[i].dur) state.shockwaves.splice(i, 1);
    }
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      pt.ox += pt.vx * dt;
      pt.oy += pt.vy * dt;
      pt.vy += pt.gravity * dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
  }

  function handleInteract(zone, hero) {
    if (!zone || !hero || (!zone.isCastleInterior && (zone.isCave || zone.isInterior))) return false;
    if (state.active) {
      return performAttack(zone, hero, hero.facingAngle);
    }
    const rk = zone.regionKey || zone.key;
    const fl = zone.castleFloor || 1;
    const arR = (zone.bossArena && zone.bossArena.radius) ? zone.bossArena.radius : 26;
    if (zone.isCastleInterior && zone.bossArena && Math.hypot(hero.gx - zone.bossArena.gx, hero.gy - zone.bossArena.gy) <= arR) {
      spawnBoss(rk, zone.bossArena.gx, zone.bossArena.gy - (fl === 3 ? 6 : 3), fl);
      return true;
    }
    return false;
  }

  // =========================================================================
  // WORLD-SPACE RENDERING (AAA Raid Boss VFX + Zero-Lag 60+ FPS!)
  // =========================================================================
  function drawBossLightning(ctx, x1, y1, x2, y2, col, width, alpha) {
    const segs = 6;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const pts = [{ x: x1, y: y1 }];
    for (let i = 1; i < segs; i++) {
      const f = i / segs;
      pts.push({ x: x1 + (x2 - x1) * f + (Math.random() - 0.5) * 18, y: y1 + (y2 - y1) * f + (Math.random() - 0.5) * 12 });
    }
    pts.push({ x: x2, y: y2 });
    ctx.strokeStyle = col;
    ctx.lineWidth = width * 2.2;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1.8, width * 0.8);
    ctx.stroke();
    ctx.restore();
  }

  function renderWorld(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (!zone || (!zone.isCastleInterior && (zone.isCave || zone.isInterior))) return;

    // Render Hidden Astral Monolith Rift at Central Meadow Far SE Edge (598, 594)!
    if (!zone.isCastleInterior && window.SECRET_BOSS && window.SECRET_BOSS.renderOverworldShrine) {
      window.SECRET_BOSS.renderOverworldShrine(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now);
    }

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 0) Ground Hazards (Toxic Spore / Molten Gold Pools — cached glow sprites!)
    for (const hz of state.hazards) {
      const p = gridToWorld(hz.gx, hz.gy);
      const sy = getGroundScreenY(hz.gx, hz.gy, LAND_ELEV, 0);
      const fade = Math.min(1, (1 - hz.t / hz.dur) * 3.0);
      const rad = hz.r * 17;
      ctx.save();
      ctx.translate(p.wx, sy);
      ctx.scale(1, 0.5);
      ctx.globalAlpha = fade * 0.78;
      const tex = hz.kind === 'spore'
        ? getGlowTex('hz_spore', [[0, 'rgba(175,90,255,0.75)'], [0.6, 'rgba(72,225,130,0.42)'], [1, 'rgba(0,0,0,0)']])
        : getGlowTex('hz_lava',  [[0, 'rgba(255,224,102,0.82)'], [0.55, 'rgba(255,75,20,0.52)'], [1, 'rgba(0,0,0,0)']]);
      ctx.drawImage(tex, -rad, -rad, rad * 2, rad * 2);
      ctx.restore();
    }

    // 1) Runic Boss Telegraphs (Outer dashed rune ring + filling danger zone + crosshair!)
    for (const tg of state.telegraphs) {
      if (tg.t < 0) continue;
      const p = gridToWorld(tg.gx, tg.gy);
      const sy = getGroundScreenY(tg.gx, tg.gy, LAND_ELEV, 0);
      const ratio = Math.min(1, tg.t / tg.maxT);
      const rad = tg.r * 16;
      ctx.save();
      ctx.translate(p.wx, sy);
      ctx.scale(1, 0.5);
      ctx.fillStyle = `rgba(255, 42, 68, ${0.12 + 0.28 * ratio})`;
      ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = tg.col || '#ff4d6d';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.stroke();
      // Expanding inner detonation ring
      ctx.strokeStyle = tg.col2 || '#ffe082';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, Math.max(2, rad * ratio), 0, Math.PI * 2); ctx.stroke();
      // Center crosshair tick
      ctx.strokeStyle = 'rgba(255,255,255,0.72)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-10, 0); ctx.lineTo(10, 0);
      ctx.moveTo(0, -10); ctx.lineTo(0, 10);
      ctx.stroke();
      ctx.restore();
    }

    // 1b) Shockwaves
    for (const sw of state.shockwaves) {
      const p = gridToWorld(sw.gx, sw.gy);
      const sy = getGroundScreenY(sw.gx, sw.gy, LAND_ELEV, 0);
      const k = sw.t / sw.dur;
      const rad = sw.inward ? sw.maxR * (1 - k * 0.88) : sw.maxR * (0.14 + k * 0.86);
      ctx.save();
      ctx.translate(p.wx, sy);
      ctx.scale(1, 0.5);
      ctx.globalAlpha = Math.max(0, 1 - k);
      ctx.strokeStyle = sw.col;
      ctx.lineWidth = sw.lw * (1 - k * 0.45);
      ctx.beginPath(); ctx.arc(0, 0, Math.max(2, rad), 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // 2) Active Boss Sprite + Runic Magic Circle + Roar/Cast Pulse + Awakening Cutscene
    const b = state.active;
    if (b) {
      const bp = gridToWorld(b.gx, b.gy);
      const by = getGroundScreenY(b.gx, b.gy, LAND_ELEV, 0);
      const inGrandCastle = !!(zone && zone.isCastleInterior);
      const showP2Visual = (b.form === 2) && (b.transformT <= 1.15);
      const isTransforming = b.transformT > 0;
      const tProg = isTransforming ? (1 - b.transformT / (b.transformDur || 2.0)) : 1;

      const scaleMult = showP2Visual ? (b.def.p2ScaleMult || 1.22) : (b.def.scaleMult || 1.05);
      const floorBaseH = b.rk === 'SECRET_VOID' ? 485 : (b.floor === 3 ? 465 : (b.floor === 2 ? 318 : (inGrandCastle ? 222 : 200)));
      const baseH = floorBaseH * scaleMult;
      const ringRx = Math.round(baseH * 0.40);
      const ringRy = Math.round(ringRx * 0.46);
      const pCol1 = b.enraged ? '#ff1e56' : (showP2Visual ? (b.def.p2Color || '#ff6b35') : (b.def.color || '#38f8ff'));
      const pCol2 = b.enraged ? '#ffd166' : (showP2Visual ? (b.def.p2Color2 || '#ffd166') : (b.def.color2 || '#ffffff'));
      const pulse = 0.5 + 0.5 * Math.sin(now * (showP2Visual ? 0.010 : 0.004));

      // A) Rotating 2-tier Elemental Runic Magic Circle
      ctx.save();
      ctx.translate(bp.wx, by + 4);
      ctx.scale(1, 0.46);
      ctx.globalAlpha = showP2Visual ? (0.24 + 0.12 * pulse) : (0.14 + 0.06 * pulse);
      ctx.fillStyle = pCol1;
      ctx.beginPath(); ctx.arc(0, 0, ringRx * (showP2Visual ? 1.14 : 1.05), 0, Math.PI * 2); ctx.fill();

      // Fast GPU solid-ring + batched radial ticks (ZERO setLineDash CPU tessellation!)
      ctx.save();
      ctx.rotate(now * (showP2Visual ? 0.0017 : 0.00065));
      ctx.globalAlpha = showP2Visual ? 0.88 : 0.60;
      ctx.strokeStyle = pCol1;
      ctx.lineWidth = showP2Visual ? 3.8 : 2.5;
      ctx.beginPath(); ctx.arc(0, 0, ringRx, 0, Math.PI * 2); ctx.stroke();
      const ticks = showP2Visual ? 12 : 8;
      ctx.strokeStyle = pCol2;
      ctx.lineWidth = showP2Visual ? 2.6 : 2.0;
      ctx.beginPath();
      for (let t = 0; t < ticks; t++) {
        const a = (t / ticks) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        ctx.moveTo(ca * (ringRx * 0.80), sa * (ringRx * 0.80));
        ctx.lineTo(ca * (ringRx * 1.08), sa * (ringRx * 1.08));
      }
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.rotate(-now * (showP2Visual ? 0.0022 : 0.0009));
      ctx.globalAlpha = showP2Visual ? 0.76 : 0.44;
      ctx.strokeStyle = pCol2;
      ctx.lineWidth = showP2Visual ? 2.4 : 1.8;
      ctx.beginPath();
      for (let s = 0; s < 4; s++) {
        const a0 = s * (Math.PI * 0.5);
        ctx.moveTo(Math.cos(a0) * (ringRx * 0.75), Math.sin(a0) * (ringRx * 0.75));
        ctx.arc(0, 0, ringRx * 0.75, a0, a0 + 0.95);
      }
      ctx.stroke();
      ctx.restore();
      ctx.restore();

      // B) Crisp dark elliptical ground shadow
      ctx.fillStyle = 'rgba(10, 8, 20, 0.58)';
      ctx.beginPath();
      ctx.ellipse(bp.wx, by + 4, Math.round(ringRx * 0.72), Math.round(ringRy * 0.70), 0, 0, Math.PI * 2);
      ctx.fill();

      // C) Boss Sprite with Roar / Cast Rear-Up & Scale Flex!
      const bossesMap = window.GAME_ASSETS && window.GAME_ASSETS.bosses;
      const p1Asset = bossesMap && (bossesMap[b.def.assetKey] || (b.def.fallbackKey && bossesMap[b.def.fallbackKey]));
      const p2Asset = bossesMap && (bossesMap[b.def.assetKeyP2] || p1Asset);
      const useP2Img = showP2Visual && p2Asset && p2Asset.img;
      const asset = useP2Img ? p2Asset : p1Asset;

      const isHover = showP2Visual ? !!b.def.p2Hover : !!b.def.hover;
      const castPop = b.roarT > 0 ? (Math.sin(now * 0.03) * 0.04 + 0.09) : (b.castT > 0 ? Math.sin((b.castT / 0.55) * Math.PI) * 0.06 : 0);
      const hoverLift = isHover ? (-12 + Math.sin(now * 0.0046) * 8.5) : (Math.sin(now * 0.0036) * 2.5);
      const breathY = 1 + Math.sin(now * (showP2Visual ? 0.006 : 0.0045)) * 0.020 + castPop;
      const breathX = 1 - Math.sin(now * (showP2Visual ? 0.006 : 0.0045)) * 0.014 + castPop * 0.6;
      const shakeAmp = isTransforming ? 8.5 : (b.roarT > 0 ? 6.0 : (b.hitFlashT > 0 ? 4.5 : 0));
      const hitShakeX = shakeAmp > 0 ? Math.sin(now * 0.11) * shakeAmp : 0;

      const isSecretBoss = (b.rk === 'SECRET_VOID');
      if (isSecretBoss && window.SECRET_BOSS && window.SECRET_BOSS.renderBossBackLayer) {
        window.SECRET_BOSS.renderBossBackLayer(ctx, b, bp, by, baseH, showP2Visual, now);
      }

      if (asset && asset.img) {
        let popMul = 1.0;
        if (isTransforming && showP2Visual) {
          const burst = Math.max(0, b.transformT / 1.15);
          popMul = 1.0 + Math.sin(burst * Math.PI) * 0.16;
        }
        const sc = baseH / asset.img.height;
        const baseW = Math.round(asset.img.width * sc);
        const baseHi = Math.round(baseH);

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(Math.round(bp.wx + hitShakeX), Math.round(by + 14 + hoverLift));
        ctx.scale(breathX * popMul, breathY * popMul);
        ctx.drawImage(asset.img, -Math.round(baseW / 2), -baseHi, baseW, baseHi);
        if ((isTransforming && b.transformT > 0.95 && b.transformT < 1.35) || b.hitFlashT > 0) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = isTransforming ? 0.78 : 0.55;
          ctx.drawImage(asset.img, -Math.round(baseW / 2), -baseHi, baseW, baseHi);
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 1;
        }
        ctx.restore();

        ctx.save();
        const pCnt = showP2Visual ? (b.enraged ? 14 : 10) : 6;
        for (let i = 0; i < pCnt; i++) {
          const phaseT = ((now * (showP2Visual ? 0.00085 : 0.00055) + i * 0.137) % 1);
          const ang = i * 2.399 + now * (showP2Visual ? 0.0020 : 0.0012);
          const px = bp.wx + Math.cos(ang) * (baseW * 0.38) * (1 - phaseT * 0.28);
          const py = by - phaseT * (baseHi * 0.92);
          ctx.globalAlpha = Math.sin(phaseT * Math.PI) * (showP2Visual ? 0.92 : 0.58);
          ctx.fillStyle = (i % 2 === 0) ? pCol1 : pCol2;
          const sz = showP2Visual ? 4.2 : 2.8;
          ctx.fillRect(Math.round(px - sz / 2), Math.round(py - sz / 2), sz, sz);
        }
        ctx.restore();
      } else if (isSecretBoss && window.SECRET_BOSS && window.SECRET_BOSS.drawProceduralSecretBody) {
        window.SECRET_BOSS.drawProceduralSecretBody(ctx, Math.round(bp.wx + hitShakeX), Math.round(by + 14 + hoverLift), baseH, showP2Visual, now);
      } else {
        const bw = Math.round(baseH * 0.65), bh = Math.round(baseH);
        ctx.fillStyle = b.hitFlashT > 0 ? '#ffffff' : pCol1;
        ctx.fillRect(Math.round(bp.wx - bw / 2), Math.round(by - bh + hoverLift), bw, bh);
      }

      if (isSecretBoss && window.SECRET_BOSS && window.SECRET_BOSS.renderBossFrontLayer) {
        window.SECRET_BOSS.renderBossFrontLayer(ctx, b, bp, by, baseH, showP2Visual, now, gridToWorld, getGroundScreenY, LAND_ELEV);
      }

      // Floating Boss Skill Cast Callout above the Boss!
      if (state.callout) {
        const ck = state.callout.t / state.callout.dur;
        const calAlpha = ck < 0.15 ? (ck / 0.15) : (ck > 0.78 ? (1 - ck) / 0.22 : 1);
        const cyCall = Math.round(by - baseH - 22 - ck * 14);
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, calAlpha));
        ctx.font = '900 13px Consolas, monospace';
        ctx.textAlign = 'center';
        const tw = Math.ceil(ctx.measureText(state.callout.text).width) + 20;
        ctx.fillStyle = 'rgba(14, 10, 26, 0.90)';
        ctx.fillRect(Math.round(bp.wx - tw / 2), cyCall - 12, tw, 22);
        ctx.strokeStyle = state.callout.col;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(Math.round(bp.wx - tw / 2) + 0.5, cyCall - 11.5, tw - 1, 21);
        ctx.fillStyle = state.callout.col;
        ctx.fillText(state.callout.text, Math.round(bp.wx), cyCall + 3);
        ctx.restore();
      }

      // D) Dramatic Awakening Transformation Pillar & Shockwaves
      if (isTransforming) {
        ctx.save();
        const pillarAlpha = Math.sin(tProg * Math.PI) * 0.65;
        const pillarW = (showP2Visual ? 96 : 54) * (1 - Math.abs(tProg - 0.5));
        ctx.globalAlpha = Math.max(0, pillarAlpha);
        ctx.fillStyle = pCol1;
        ctx.fillRect(Math.round(bp.wx - pillarW), Math.round(by - baseH * 1.45), Math.round(pillarW * 2), Math.round(baseH * 1.5));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(bp.wx - pillarW * 0.42), Math.round(by - baseH * 1.45), Math.round(pillarW * 0.84), Math.round(baseH * 1.5));
        if (showP2Visual) {
          const burstP = Math.min(1, (1.15 - b.transformT) / 1.15);
          for (let rIdx = 0; rIdx < 2; rIdx++) {
            const rp = Math.min(1, Math.max(0, burstP * 1.3 - rIdx * 0.22));
            const sRx = ringRx * (0.5 + rp * 2.6);
            ctx.globalAlpha = (1 - rp) * 0.9;
            ctx.strokeStyle = rIdx === 0 ? '#ffffff' : pCol2;
            ctx.lineWidth = (1 - rp) * 7 + 1.5;
            ctx.beginPath(); ctx.ellipse(bp.wx, by, sRx, sRx * 0.46, 0, 0, Math.PI * 2); ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    // 3) Boss Erupting Pillars (Root Spikes, Crystal Monoliths, Magma Columns, Sky-Thunder Beams)
    for (const pl of state.pillars) {
      const p = gridToWorld(pl.gx, pl.gy);
      const sy = getGroundScreenY(pl.gx, pl.gy, LAND_ELEV, 0);
      const k = pl.t / pl.dur;
      ctx.save();
      if (pl.kind === 'root_spike' || pl.kind === 'crystal') {
        const rise = Math.min(1, k * 4.5);
        const fade = k > 0.70 ? Math.max(0, 1 - (k - 0.70) / 0.30) : 1;
        const h = pl.height * rise, hw = pl.width * 0.5;
        ctx.globalAlpha = fade * 0.95;
        ctx.fillStyle = '#141024';
        ctx.beginPath(); ctx.moveTo(p.wx - hw - 2, sy + 2); ctx.lineTo(p.wx, sy - h - 3); ctx.lineTo(p.wx + hw + 2, sy + 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = pl.col;
        ctx.beginPath(); ctx.moveTo(p.wx - hw, sy); ctx.lineTo(p.wx, sy - h); ctx.lineTo(p.wx + hw, sy); ctx.closePath(); ctx.fill();
        ctx.fillStyle = pl.col2;
        ctx.beginPath(); ctx.moveTo(p.wx - hw * 0.35, sy); ctx.lineTo(p.wx, sy - h * 0.92); ctx.lineTo(p.wx + hw * 0.18, sy); ctx.closePath(); ctx.fill();
      } else {
        const fade = Math.max(0, 1 - k);
        const w = pl.width * (1 - k * 0.42);
        ctx.globalAlpha = fade * 0.88;
        ctx.fillStyle = pl.col;
        ctx.fillRect(Math.round(p.wx - w / 2), Math.round(sy - pl.height), Math.round(w), pl.height);
        ctx.fillStyle = pl.col2;
        ctx.fillRect(Math.round(p.wx - w * 0.25), Math.round(sy - pl.height), Math.round(w * 0.5), pl.height);
      }
      ctx.restore();
    }

    // 4) Boss Multi-Layer Hyperbeams (Warning Rail -> Blazing 3-Layer Beam!)
    for (const bm of state.beams) {
      const p1 = gridToWorld(bm.gx, bm.gy);
      const y1 = getGroundScreenY(bm.gx, bm.gy, LAND_ELEV, 0) - 42;
      const ex = bm.gx + Math.cos(bm.ang) * bm.length;
      const ey = bm.gy + Math.sin(bm.ang) * bm.length;
      const p2 = gridToWorld(ex, ey);
      const y2 = getGroundScreenY(ex, ey, LAND_ELEV, 0) - 18;
      ctx.save();
      ctx.lineCap = 'round';
      if (!bm.fired) {
        const k = bm.t / bm.chargeDur;
        ctx.strokeStyle = bm.col;
        ctx.globalAlpha = 0.35 + 0.6 * k;
        ctx.lineWidth = 2 + k * 5;
        ctx.beginPath(); ctx.moveTo(p1.wx, y1); ctx.lineTo(p2.wx, y2); ctx.stroke();
      } else {
        const k = (bm.t - bm.chargeDur) / bm.fireDur;
        const fade = k > 0.78 ? Math.max(0, (1 - k) / 0.22) : 1;
        const pulseW = 1 + Math.sin(now * 0.04) * 0.14;
        ctx.globalAlpha = fade * 0.92;
        ctx.strokeStyle = bm.col;
        ctx.lineWidth = 30 * pulseW;
        ctx.beginPath(); ctx.moveTo(p1.wx, y1); ctx.lineTo(p2.wx, y2); ctx.stroke();
        ctx.strokeStyle = bm.col2 || '#ffe082';
        ctx.lineWidth = 15 * pulseW;
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 6 * pulseW;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 5) Falling Boss Meteors (Comet tail + target ring!)
    const metGlow = getGlowTex('boss_met', [[0, 'rgba(255,248,220,0.95)'], [0.45, 'rgba(255,150,40,0.72)'], [1, 'rgba(0,0,0,0)']]);
    for (const m of state.meteors) {
      const lp = gridToWorld(m.gx, m.gy);
      const ly = getGroundScreenY(m.gx, m.gy, LAND_ELEV, 0);
      if (m.t > -0.25) {
        const prog = Math.max(0, Math.min(1, m.t / m.fallDur));
        const rad = m.r * 16;
        ctx.save();
        ctx.translate(lp.wx, ly);
        ctx.scale(1, 0.5);
        ctx.fillStyle = `rgba(255, 70, 20, ${0.15 + prog * 0.35})`;
        ctx.beginPath(); ctx.arc(0, 0, rad, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = m.col2; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, 0, rad * prog, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      if (m.t >= 0) {
        const prog = Math.min(1, m.t / m.fallDur);
        const zH = (1 - prog) * (m.big ? 430 : 310);
        const mx = lp.wx + (1 - prog) * 95, my = ly - zH;
        const rad = m.big ? 28 : 18;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(255, 110, 30, 0.65)';
        ctx.lineWidth = rad * 1.4;
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + 56, my - 125); ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 240, 170, 0.90)';
        ctx.lineWidth = rad * 0.6;
        ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + 30, my - 68); ctx.stroke();
        ctx.drawImage(metGlow, mx - rad * 2.2, my - rad * 2.2, rad * 4.4, rad * 4.4);
        ctx.fillStyle = m.col; ctx.beginPath(); ctx.arc(mx, my, rad, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(mx - rad * 0.2, my - rad * 0.2, rad * 0.42, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // 6) Sky Lightning Bolts
    for (const l of state.lightnings) {
      const p1 = gridToWorld(l.x1, l.y1), y1 = getGroundScreenY(l.x1, l.y1, LAND_ELEV, 0) - l.z1;
      const p2 = gridToWorld(l.x2, l.y2), y2 = getGroundScreenY(l.x2, l.y2, LAND_ELEV, 0) - l.z2;
      drawBossLightning(ctx, p1.wx, y1, p2.wx, y2, l.col, l.w || 5, Math.max(0, 1 - l.t / l.dur));
    }

    // 7) Styled Boss Projectiles (Crescent Blades, Lances, Glowing Orbs, Homing Wisps — ZERO plain boring dots!)
    const orbGlow = getGlowTex('boss_orb', [[0, 'rgba(255,255,255,0.95)'], [0.4, 'rgba(255,220,130,0.55)'], [1, 'rgba(0,0,0,0)']]);
    for (const pr of state.projectiles) {
      const pp = gridToWorld(pr.gx, pr.gy);
      const py = getGroundScreenY(pr.gx, pr.gy, LAND_ELEV, 0) - 16;
      const v1 = gridToWorld(pr.gx + pr.vx * 0.1, pr.gy + pr.vy * 0.1);
      const v1y = getGroundScreenY(pr.gx + pr.vx * 0.1, pr.gy + pr.vy * 0.1, LAND_ELEV, 0) - 16;
      const sa = Math.atan2(v1y - py, v1.wx - pp.wx);
      ctx.save();
      ctx.translate(pp.wx, py);
      if (pr.kind === 'crescent') {
        ctx.rotate(sa);
        ctx.lineCap = 'round';
        ctx.strokeStyle = pr.col || '#5ef2ff'; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.arc(-9, 0, 22, -0.95, 0.95); ctx.stroke();
        ctx.strokeStyle = pr.col2 || '#ffffff'; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.arc(-7, 0, 22, -0.82, 0.82); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(-5, 0, 22, -0.62, 0.62); ctx.stroke();
      } else if (pr.kind === 'lance') {
        ctx.rotate(sa);
        ctx.fillStyle = '#16132b';
        ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-10, -7); ctx.lineTo(-5, 0); ctx.lineTo(-10, 7); ctx.closePath(); ctx.fill();
        ctx.fillStyle = pr.col || '#7ce8ff';
        ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-8, -5); ctx.lineTo(-4, 0); ctx.lineTo(-8, 5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.fillRect(-3, -1.5, 13, 3);
      } else {
        ctx.drawImage(orbGlow, -18, -18, 36, 36);
        ctx.fillStyle = '#16132b'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pr.col || '#ffe082'; ctx.beginPath(); ctx.arc(0, 0, 7.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-2, -2, 3.2, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }

    // 7b) Secret Boss Custom Hand-Drawn Skill VFX (Matrix Lasers, 12 Spears, Gravity Wells, Donut Waves!)
    if (window.SECRET_BOSS && window.SECRET_BOSS.renderSecretVfx) {
      window.SECRET_BOSS.renderSecretVfx(ctx, zone, gridToWorld, getGroundScreenY, LAND_ELEV, now);
    }

    // 8) Boss VFX Particles
    for (const pt of state.particles) {
      const p = gridToWorld(pt.gx, pt.gy);
      const sy = getGroundScreenY(pt.gx, pt.gy, LAND_ELEV, 0);
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.col;
      ctx.fillRect(Math.round(p.wx + pt.ox), Math.round(sy + pt.oy), pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // 9) Hero Slash Arcs (disabled in v26 — rendered via 16-frame pixel sprite sheet in COMBAT_VFX!)
    if (false) for (const sl of state.slashes) {
      const sp = gridToWorld(sl.gx, sl.gy);
      const sy = getGroundScreenY(sl.gx, sl.gy, LAND_ELEV, 0) - 18;
      const alpha = Math.max(0, sl.life / sl.maxLife);
      const sx = Math.cos(sl.ang) - Math.sin(sl.ang);
      const sdy = (Math.cos(sl.ang) + Math.sin(sl.ang)) * 0.5;
      const scrAng = Math.atan2(sdy, sx);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = sl.col;
      ctx.lineWidth = sl.isSpin ? 6 : 5;
      ctx.beginPath();
      if (sl.isSpin) ctx.arc(sp.wx, sy, 42, 0, Math.PI * 2);
      else ctx.arc(sp.wx, sy, 34, scrAng - 1.05, scrAng + 1.05);
      ctx.stroke();
      ctx.restore();
    }

    // 10) Floating Damage Numbers
    ctx.font = '900 13px Consolas, monospace';
    ctx.textAlign = 'center';
    for (const dtObj of state.dmgTexts) {
      const dp = gridToWorld(dtObj.gx, dtObj.gy);
      const dy = getGroundScreenY(dtObj.gx, dtObj.gy, LAND_ELEV, 0) + dtObj.wyOff;
      ctx.globalAlpha = Math.max(0, Math.min(1, dtObj.life * 1.4));
      ctx.fillStyle = '#16132b';
      ctx.fillText(dtObj.text, Math.round(dp.wx + 1), Math.round(dy + 1));
      ctx.fillStyle = dtObj.col;
      ctx.fillText(dtObj.text, Math.round(dp.wx), Math.round(dy));
    }

    ctx.restore();
  }

  load();

  window.BOSS_SYSTEM = {
    BOSS_DEFS,
    FLOOR_BOSS_DEFS,
    defeatKey,
    isFloorDefeated,
    getBossDef,
    markAll9FloorsDefeated() {
      for (const rk of ['MEADOW', 'WOODS', 'PYRAMID']) {
        for (let fl = 1; fl <= 3; fl++) state.defeated[defeatKey(rk, fl)] = true;
      }
      save();
    },
    state,
    load,
    save,
    spawnBoss,
    respawnBoss,
    forcePhase2,
    formatCompact,
    clearFight,
    performAttack,
    damageBoss,
    damageBossAt,
    update,
    handleInteract,
    renderWorld,
    isActive: () => !!state.active,
    getActiveBoss: () => state.active,
    getShakeOffset: () => (state.shakeT > 0 ? { x: (Math.random() - 0.5) * 9, y: (Math.random() - 0.5) * 7 } : { x: 0, y: 0 }),
    registerHooks(h) { state.hooks = Object.assign(state.hooks, h || {}); }
  };
})();
