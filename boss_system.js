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
    const v = Math.max(0, Math.round(n));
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
    telegraphs: [],
    projectiles: [],
    slashes: [],
    dmgTexts: [],
    attackCd: 0,
    comboStep: 0,
    comboResetT: 0,
    shakeT: 0,
    hooks: {}
  };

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
    state.telegraphs.length = 0;
    state.projectiles.length = 0;
    state.slashes.length = 0;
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
      const N = zone.size || 640;
      gx = Math.max(22, Math.min(N - 22, Math.round(hero.gx)));
      gy = Math.max(22, Math.min(N - 22, Math.round(hero.gy - 6)));
    }
    return spawnBoss(rk, gx, gy, floor);
  }

  function spawnBoss(rk, gx, gy, floorNum = 1) {
    const floor = Math.max(1, Math.min(3, Math.floor(Number(floorNum) || 1)));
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
    state.telegraphs.length = 0;
    state.projectiles.length = 0;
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
    const dmgMul = (opts && Number.isFinite(opts.dmgMul)) ? opts.dmgMul : 1.0;
    const step = state.comboStep;
    state.comboStep = (state.comboStep + 1) % 3;
    state.comboResetT = 1.15;
    const isSpin = (step === 2 && dmgMul >= 0.9);

    const ang = (aimAngle != null) ? aimAngle : (hero.facingAngle || 0);
    const heldId = (window.HOTBAR_SYSTEM && window.HOTBAR_SYSTEM.getActiveItemId) ? window.HOTBAR_SYSTEM.getActiveItemId() : null;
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
      singularity_edge:  { col: '#c77dff', reach: 1.4,  critAdd: 0.16, pullSpin: true, lifesteal: 0.04 }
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
      + (wp && wp.critAdd ? wp.critAdd : 0);
    const crit = Math.random() < Math.min(0.88, 0.20 + critBonus);
    const burnMul = (wp && wp.burnBonus) ? wp.burnBonus : 1.0;
    const spinMul = isSpin ? (wp && wp.aoeSpin ? wp.aoeSpin : 1.25) : 1.0;
    let dmg = Math.max(4, Math.round(dmgBase * dmgMul * relicMul * burnMul * spinMul));
    if (crit) {
      const critMul = ((isSpin && window.RELICS_SYSTEM && window.RELICS_SYSTEM.isEquipped('bramble_crown')) ? 1.85 : 1.55) + (tt ? (tt.critDmgBonus || 0) : 0);
      dmg = Math.round(dmg * critMul);
      if (window.RELICS_SYSTEM) window.RELICS_SYSTEM.triggerHitStop(35);
    }

    const slashCol = wp ? (crit ? '#ffe082' : wp.col) : (crit ? '#ffe082' : (isSpin ? '#38f8ff' : '#d8f6ff'));
    if (window.COMBAT_VFX && window.COMBAT_VFX.spawnSlash) {
      window.COMBAT_VFX.spawnSlash(hero.gx, hero.gy, ang, { isSpin, step, color: slashCol, reach: isSpin ? 54 : 44 });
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
    if (Math.hypot(b.gx - gx, b.gy - gy) <= (radius + bPad)) {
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
  // 6 UNIQUE BOSS ATTACK PATTERNS (Upgraded for Phase 2 Awakened Forms!)
  // =========================================================================
  function fireBossPattern(b, hero) {
    const p2 = b.form === 2;
    const enr = !!b.enraged;
    const pat = b.patternIdx % (p2 ? 3 : 2);
    b.patternIdx++;
    const toHero = Math.atan2(hero.gy - b.gy, hero.gx - b.gx);

    if (b.rk === 'MEADOW') {
      if (pat === 0) {
        const cnt = enr ? 12 : (p2 ? 8 : 5);
        for (let i = 0; i < cnt; i++) {
          const a = toHero + (i / cnt) * Math.PI * 2;
          state.projectiles.push({ gx: b.gx, gy: b.gy, vx: Math.cos(a) * (p2 ? 12.5 : 10.5), vy: Math.sin(a) * (p2 ? 12.5 : 10.5), r: 1.2, dmg: p2 ? 18 : 14, col: p2 ? '#00f5d4' : '#b8ff9c', life: 2.8 });
        }
      } else if (pat === 1) {
        state.telegraphs.push({ kind: 'circle', gx: b.gx, gy: b.gy, r: p2 ? 8.5 : 6.2, t: 0, maxT: p2 ? 0.78 : 0.88, dmg: p2 ? 24 : 18, col: p2 ? '#00f5d4' : '#ff5964' });
      } else {
        // P2 Stormbreaker: Tri-Tempest Lightning Strike on Hero
        for (let i = 0; i < 4; i++) {
          state.telegraphs.push({
            kind: 'circle',
            gx: hero.gx + (i === 0 ? 0 : (Math.random() - 0.5) * 6.5),
            gy: hero.gy + (i === 0 ? 0 : (Math.random() - 0.5) * 6.5),
            r: 2.8, t: -i * 0.16, maxT: 0.78, dmg: 22, col: '#00f5d4'
          });
        }
      }
    } else if (b.rk === 'WOODS') {
      if (pat === 0) {
        const n = enr ? 7 : (p2 ? 5 : 3);
        for (let i = 0; i < n; i++) {
          state.telegraphs.push({
            kind: 'circle',
            gx: hero.gx + (Math.random() - 0.5) * 5.0,
            gy: hero.gy + (Math.random() - 0.5) * 5.0,
            r: p2 ? 2.8 : 2.4, t: -i * 0.18, maxT: 0.82, dmg: p2 ? 20 : 16, col: p2 ? '#c77dff' : '#6ef28a'
          });
        }
      } else if (pat === 1) {
        const cnt = enr ? 16 : (p2 ? 12 : 8);
        for (let i = 0; i < cnt; i++) {
          const a = (i / cnt) * Math.PI * 2;
          state.projectiles.push({ gx: b.gx, gy: b.gy, vx: Math.cos(a) * 8.2, vy: Math.sin(a) * 8.2, r: 1.1, dmg: p2 ? 18 : 14, col: p2 ? '#39ff14' : '#9bffb0', life: 3.1 });
        }
      } else {
        // P2 Blightcrown: Double Spiral Toxic Nova
        for (let i = 0; i < 10; i++) {
          const a = toHero + (i / 10) * Math.PI * 2;
          state.projectiles.push({ gx: b.gx, gy: b.gy, vx: Math.cos(a) * 10.5, vy: Math.sin(a) * 10.5, r: 1.2, dmg: 19, col: '#c77dff', life: 2.5, split: true });
        }
      }
    } else if (b.rk === 'CYBER') {
      if (pat === 0) {
        b.laserT = enr ? 3.2 : (p2 ? 2.8 : 2.1);
        b.laserAng = toHero;
      } else if (pat === 1) {
        const n = enr ? 8 : (p2 ? 6 : 4);
        for (let i = 0; i < n; i++) {
          state.telegraphs.push({
            kind: 'circle',
            gx: hero.gx + (Math.random() - 0.5) * 8.5,
            gy: hero.gy + (Math.random() - 0.5) * 8.5,
            r: 2.9, t: -i * 0.13, maxT: 0.86, dmg: p2 ? 22 : 18, col: '#ff2a85'
          });
        }
      } else {
        // P2 Omega Overdrive: 6-Cannon Plasma Fan Barrage
        for (let i = -3; i <= 3; i++) {
          const a = toHero + i * 0.22;
          state.projectiles.push({ gx: b.gx, gy: b.gy, vx: Math.cos(a) * 13.5, vy: Math.sin(a) * 13.5, r: 1.2, dmg: 20, col: i % 2 === 0 ? '#38f8ff' : '#ff2a85', life: 2.5 });
        }
      }
    } else if (b.rk === 'PYRAMID') {
      if (pat === 0) {
        const n = enr ? 7 : (p2 ? 5 : 3);
        for (let i = 0; i < n; i++) {
          state.telegraphs.push({
            kind: 'circle',
            gx: hero.gx + (i === 0 ? 0 : (Math.random() - 0.5) * 9),
            gy: hero.gy + (i === 0 ? 0 : (Math.random() - 0.5) * 9),
            r: p2 ? 3.3 : 3.0, t: -i * 0.16, maxT: 0.88, dmg: p2 ? 24 : 20, col: '#ff9e00'
          });
        }
      } else if (pat === 1) {
        const cnt = enr ? 7 : (p2 ? 5 : 3);
        for (let i = 0; i < cnt; i++) {
          const a = toHero + (i - (cnt - 1) / 2) * 0.32;
          state.projectiles.push({ gx: b.gx, gy: b.gy, vx: Math.cos(a) * 9.5, vy: Math.sin(a) * 9.5, r: 1.3, dmg: p2 ? 19 : 15, col: '#ffb84d', life: 1.25, split: true });
        }
      } else {
        // P2 Eclipse Ra: Solar Ring + Cross Beams
        b.laserT = 2.2;
        b.laserAng = toHero + Math.PI / 4;
      }
    } else if (b.rk === 'FROST') {
      if (pat === 0) {
        b.dashT = 0.55;
        b.dashVx = Math.cos(toHero) * (p2 ? 23 : 17);
        b.dashVy = Math.sin(toHero) * (p2 ? 23 : 17);
      } else if (pat === 1) {
        for (let ring = 1; ring <= (p2 ? 3 : 2); ring++) {
          const cnt = p2 ? 8 : 6;
          for (let i = 0; i < cnt; i++) {
            const a = (i / cnt) * Math.PI * 2 + ring * 0.4;
            state.telegraphs.push({
              kind: 'circle',
              gx: b.gx + Math.cos(a) * ring * 3.8,
              gy: b.gy + Math.sin(a) * ring * 3.8,
              r: 2.3, t: -(ring - 1) * 0.28, maxT: 0.76, dmg: p2 ? 22 : 18, col: '#00d9ff'
            });
          }
        }
      } else {
        // P2 Absolute Zero: Dual Greatsword Frost Wave
        for (let i = 0; i < 14; i++) {
          const a = toHero + (i / 14) * Math.PI * 2;
          state.projectiles.push({ gx: b.gx, gy: b.gy, vx: Math.cos(a) * 11.5, vy: Math.sin(a) * 11.5, r: 1.2, dmg: 20, col: '#9ef5ff', life: 2.7 });
        }
      }
    } else {
      // FOUNDRY: Molten Furnace Titan -> Supernova Meltdown Titan
      if (pat === 0) {
        const rays = enr ? 7 : (p2 ? 5 : 3);
        for (let r = 0; r < rays; r++) {
          const a = toHero + (r - (rays - 1) / 2) * 0.38;
          for (let s = 1; s <= (p2 ? 5 : 4); s++) {
            state.telegraphs.push({
              kind: 'circle',
              gx: b.gx + Math.cos(a) * s * 2.8,
              gy: b.gy + Math.sin(a) * s * 2.8,
              r: p2 ? 2.4 : 2.1, t: -(s - 1) * 0.13, maxT: 0.74, dmg: p2 ? 25 : 20, col: '#ff3d00'
            });
          }
        }
      } else if (pat === 1) {
        const cnt = enr ? 22 : (p2 ? 16 : 12);
        for (let i = 0; i < cnt; i++) {
          const a = (i / cnt) * Math.PI * 2;
          state.projectiles.push({ gx: b.gx, gy: b.gy, vx: Math.cos(a) * 10.8, vy: Math.sin(a) * 10.8, r: 1.2, dmg: p2 ? 22 : 18, col: '#ff7b3b', life: 2.8 });
        }
      } else {
        // P2 Supernova: Giant Center Blast + Homing Magma Barrage
        state.telegraphs.push({ kind: 'circle', gx: b.gx, gy: b.gy, r: 9.2, t: 0, maxT: 0.92, dmg: 28, col: '#fff275' });
        for (let i = 0; i < 4; i++) {
          state.telegraphs.push({
            kind: 'circle',
            gx: hero.gx + (Math.random() - 0.5) * 7,
            gy: hero.gy + (Math.random() - 0.5) * 7,
            r: 2.8, t: -0.25 - i * 0.14, maxT: 0.80, dmg: 24, col: '#ff2a00'
          });
        }
      }
    }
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
    const maxLeash = (zone.bossArena && zone.bossArena.radius) ? Math.max(38, zone.bossArena.radius + 18) : 38;
    if (b.rk !== rk || (zone.castleFloor && b.floor !== zone.castleFloor) || Math.hypot(hero.gx - b.homeGx, hero.gy - b.homeGy) > maxLeash) {
      clearFight();
      return;
    }

    if (b.hitFlashT > 0) b.hitFlashT = Math.max(0, b.hitFlashT - dt);

    // Handle Phase 2 Awakening Cutscene Timer (boss invulnerable, refills HUD bar smoothly)
    if (b.transformT > 0) {
      b.transformT = Math.max(0, b.transformT - dt);
      refreshHud();
      return;
    }

    // Boss movement
    if (b.dashT > 0) {
      b.dashT = Math.max(0, b.dashT - dt);
      b.gx += b.dashVx * dt;
      b.gy += b.dashVy * dt;
      if (Math.hypot(hero.gx - b.gx, hero.gy - b.gy) < 2.4 && window.SURVIVAL_REBUILD) {
        window.SURVIVAL_REBUILD.damageHero(Math.round((b.form === 2 ? 22 : 18) * (b.def.dmgScale || 1)), zone, hero);
      }
    } else {
      const dx = hero.gx - b.gx, dy = hero.gy - b.gy;
      const dist = Math.hypot(dx, dy);
      if (dist > 3.5) {
        const spd = (b.enraged ? 4.4 : (b.form === 2 ? 3.7 : 2.6)) * dt;
        b.gx += (dx / dist) * spd;
        b.gy += (dy / dist) * spd;
      }
    }

    // Rotating X-Laser
    if (b.laserT > 0) {
      b.laserT = Math.max(0, b.laserT - dt);
      b.laserAng += (b.enraged ? 1.85 : (b.form === 2 ? 1.48 : 1.05)) * dt;
      const hx = hero.gx - b.gx, hy = hero.gy - b.gy;
      const hDist = Math.hypot(hx, hy);
      if (hDist > 1.2 && hDist < 15) {
        const ha = Math.atan2(hy, hx);
        for (let k = 0; k < 4; k++) {
          const rayA = b.laserAng + k * (Math.PI / 2);
          const diff = Math.abs(Math.atan2(Math.sin(ha - rayA), Math.cos(ha - rayA)));
          if (diff < 0.11 && window.SURVIVAL_REBUILD) {
            window.SURVIVAL_REBUILD.damageHero(Math.round((b.form === 2 ? 18 : 14) * (b.def.dmgScale || 1)), zone, hero);
          }
        }
      }
    }

    // Boss attack timer
    b.atkCd -= dt;
    if (b.atkCd <= 0) {
      fireBossPattern(b, hero);
      b.atkCd = b.enraged ? 1.15 : (b.form === 2 ? 1.50 : 2.15);
    }

    // Update telegraphs
    for (let i = state.telegraphs.length - 1; i >= 0; i--) {
      const tg = state.telegraphs[i];
      tg.t += dt;
      if (tg.t >= tg.maxT) {
        if (Math.hypot(hero.gx - tg.gx, hero.gy - tg.gy) <= tg.r && window.SURVIVAL_REBUILD) {
          window.SURVIVAL_REBUILD.damageHero(Math.round(tg.dmg * (b ? (b.def.dmgScale || 1) : 1)), zone, hero);
        }
        state.telegraphs.splice(i, 1);
      }
    }

    // Update projectiles
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const pr = state.projectiles[i];
      pr.gx += pr.vx * dt;
      pr.gy += pr.vy * dt;
      pr.life -= dt;
      if (Math.hypot(hero.gx - pr.gx, hero.gy - pr.gy) <= pr.r) {
        if (window.SURVIVAL_REBUILD) window.SURVIVAL_REBUILD.damageHero(Math.round(pr.dmg * (b ? (b.def.dmgScale || 1) : 1)), zone, hero);
        state.projectiles.splice(i, 1);
        continue;
      }
      if (pr.life <= 0) {
        if (pr.split) {
          for (let k = 0; k < 4; k++) {
            const a = k * (Math.PI / 2) + 0.4;
            state.projectiles.push({ gx: pr.gx, gy: pr.gy, vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, r: 0.9, dmg: 14, col: '#ffe082', life: 1.5 });
          }
        }
        state.projectiles.splice(i, 1);
      }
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
  // WORLD-SPACE RENDERING (2-Form Colossal Sprites + Awakening Cutscene VFX)
  // =========================================================================
  function renderWorld(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (!zone || (!zone.isCastleInterior && (zone.isCave || zone.isInterior))) return;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 1) Telegraphs
    for (const tg of state.telegraphs) {
      if (tg.t < 0) continue;
      const p = gridToWorld(tg.gx, tg.gy);
      const sy = getGroundScreenY(tg.gx, tg.gy, LAND_ELEV, 0);
      const ratio = Math.min(1, tg.t / tg.maxT);
      const rx = tg.r * 15, ry = tg.r * 7.5;
      ctx.fillStyle = `rgba(255, 42, 68, ${0.14 + 0.30 * ratio})`;
      ctx.beginPath(); ctx.ellipse(p.wx, sy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255, 72, 98, 0.92)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.strokeStyle = tg.col || '#ffe082';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(p.wx, sy, rx * ratio, ry * ratio, 0, 0, Math.PI * 2); ctx.stroke();
    }

    // 2) Active Boss Sprite + Magic Circle + Awakening Cutscene
    const b = state.active;
    if (b) {
      const bp = gridToWorld(b.gx, b.gy);
      const by = getGroundScreenY(b.gx, b.gy, LAND_ELEV, 0);
      const inGrandCastle = !!(zone && zone.isCastleInterior);

      // Determine whether we should display Form 2 sprite yet (swaps at mid-cutscene burst!)
      const showP2Visual = (b.form === 2) && (b.transformT <= 1.15);
      const isTransforming = b.transformT > 0;
      const tProg = isTransforming ? (1 - b.transformT / (b.transformDur || 2.0)) : 1;

      if (b.laserT > 0) {
        const laserLen = inGrandCastle ? 22 : 14;
        ctx.save();
        ctx.strokeStyle = showP2Visual ? (b.def.p2Color || '#ff2a85') : '#38f8ff';
        ctx.lineWidth = showP2Visual ? 8 : 6;
        ctx.globalAlpha = 0.85;
        for (let k = 0; k < 4; k++) {
          const a = b.laserAng + k * (Math.PI / 2);
          const ep = gridToWorld(b.gx + Math.cos(a) * laserLen, b.gy + Math.sin(a) * laserLen);
          const ey = getGroundScreenY(b.gx + Math.cos(a) * laserLen, b.gy + Math.sin(a) * laserLen, LAND_ELEV, 0);
          ctx.beginPath(); ctx.moveTo(bp.wx, by - 100); ctx.lineTo(ep.wx, ey - 14); ctx.stroke();
        }
        ctx.restore();
      }

      const scaleMult = showP2Visual ? (b.def.p2ScaleMult || 1.22) : (b.def.scaleMult || 1.05);
      const floorBaseH = b.floor === 3 ? 465 : (b.floor === 2 ? 318 : (inGrandCastle ? 222 : 200));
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

      // Outer rune ring
      ctx.save();
      ctx.rotate(now * (showP2Visual ? 0.0017 : 0.00065));
      ctx.globalAlpha = showP2Visual ? 0.90 : 0.62;
      ctx.strokeStyle = pCol1;
      ctx.lineWidth = showP2Visual ? 4.0 : 2.6;
      ctx.setLineDash(showP2Visual ? [20, 8] : [16, 10]);
      ctx.beginPath(); ctx.arc(0, 0, ringRx, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      // Cardinal ticks
      const ticks = showP2Visual ? 12 : 8;
      ctx.strokeStyle = pCol2;
      ctx.lineWidth = showP2Visual ? 2.8 : 2.2;
      for (let t = 0; t < ticks; t++) {
        const a = (t / ticks) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (ringRx * 0.80), Math.sin(a) * (ringRx * 0.80));
        ctx.lineTo(Math.cos(a) * (ringRx * 1.08), Math.sin(a) * (ringRx * 1.08));
        ctx.stroke();
      }
      ctx.restore();

      // Inner counter-rotating ring
      ctx.save();
      ctx.rotate(-now * (showP2Visual ? 0.0022 : 0.0009));
      ctx.globalAlpha = showP2Visual ? 0.82 : 0.46;
      ctx.strokeStyle = pCol2;
      ctx.lineWidth = showP2Visual ? 2.8 : 2.0;
      ctx.setLineDash([8, 12]);
      ctx.beginPath(); ctx.arc(0, 0, ringRx * 0.75, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      ctx.restore();

      // B) Crisp dark elliptical ground shadow
      ctx.save();
      ctx.fillStyle = 'rgba(10, 8, 20, 0.58)';
      ctx.beginPath();
      ctx.ellipse(bp.wx, by + 4, Math.round(ringRx * 0.72), Math.round(ringRy * 0.70), 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // C) Select Form 1 or Form 2 sprite (fallback to Form 1 with golden/fiery filter if _p2.png missing)
      const bossesMap = window.GAME_ASSETS && window.GAME_ASSETS.bosses;
      const p1Asset = bossesMap && (bossesMap[b.def.assetKey] || (b.def.fallbackKey && bossesMap[b.def.fallbackKey]));
      const p2Asset = bossesMap && (bossesMap[b.def.assetKeyP2] || p1Asset);
      const useP2Img = showP2Visual && p2Asset && p2Asset.img;
      const asset = useP2Img ? p2Asset : p1Asset;

      const isHover = showP2Visual ? !!b.def.p2Hover : !!b.def.hover;
      const hoverLift = isHover ? (-12 + Math.sin(now * 0.0046) * 8.5) : (Math.sin(now * 0.0036) * 2.5);
      const breathY = 1 + Math.sin(now * (showP2Visual ? 0.006 : 0.0045)) * 0.020;
      const breathX = 1 - Math.sin(now * (showP2Visual ? 0.006 : 0.0045)) * 0.014;
      const shakeAmp = isTransforming ? 8.5 : (b.hitFlashT > 0 ? 4.5 : 0);
      const hitShakeX = shakeAmp > 0 ? Math.sin(now * 0.11) * shakeAmp : 0;

      if (asset && asset.img) {
        // Pop-in scale burst when Form 2 emerges!
        let popMul = 1.0;
        if (isTransforming && showP2Visual) {
          const burst = Math.max(0, b.transformT / 1.15);
          popMul = 1.0 + Math.sin(burst * Math.PI) * 0.16;
        }
        const sc = (baseH / asset.img.height) * popMul;
        const dw = Math.round(asset.img.width * sc * breathX);
        const dh = Math.round(asset.img.height * sc * breathY);
        const dx = Math.round(bp.wx - dw / 2 + hitShakeX);
        const dy = Math.round(by - dh + 14 + hoverLift);

        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(asset.img, dx, dy, dw, dh);
        if ((isTransforming && b.transformT > 0.95 && b.transformT < 1.35) || b.hitFlashT > 0) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = isTransforming ? 0.85 : 0.65;
          ctx.drawImage(asset.img, dx, dy, dw, dh);
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = 1;
        }

        // Rising elemental aura embers/wisps around Boss
        const pCnt = showP2Visual ? (b.enraged ? 18 : 14) : 7;
        for (let i = 0; i < pCnt; i++) {
          const phaseT = ((now * (showP2Visual ? 0.00085 : 0.00055) + i * 0.137) % 1);
          const ang = i * 2.399 + now * (showP2Visual ? 0.0020 : 0.0012);
          const px = bp.wx + Math.cos(ang) * (dw * 0.38) * (1 - phaseT * 0.28);
          const py = by - phaseT * (dh * 0.92);
          const pAlpha = Math.sin(phaseT * Math.PI) * (showP2Visual ? 0.92 : 0.58);
          ctx.globalAlpha = pAlpha;
          ctx.fillStyle = (i % 2 === 0) ? pCol1 : pCol2;
          const sz = showP2Visual ? 4.0 : 2.6;
          ctx.fillRect(Math.round(px - sz / 2), Math.round(py - sz / 2), sz, sz);
        }
        ctx.restore();
      } else {
        const bw = Math.round(baseH * 0.65), bh = Math.round(baseH);
        ctx.fillStyle = b.hitFlashT > 0 ? '#ffffff' : pCol1;
        ctx.fillRect(Math.round(bp.wx - bw / 2), Math.round(by - bh + hoverLift), bw, bh);
      }

      // D) Dramatic Awakening Transformation Energy Pillar & Expanding Shockwaves!
      if (isTransforming) {
        ctx.save();
        // Vertical radiant energy pillar
        const pillarAlpha = Math.sin(tProg * Math.PI) * 0.65;
        const pillarW = (showP2Visual ? 96 : 54) * (1 - Math.abs(tProg - 0.5));
        ctx.globalAlpha = Math.max(0, pillarAlpha);
        ctx.fillStyle = pCol1;
        ctx.fillRect(Math.round(bp.wx - pillarW), Math.round(by - baseH * 1.45), Math.round(pillarW * 2), Math.round(baseH * 1.5));
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(bp.wx - pillarW * 0.42), Math.round(by - baseH * 1.45), Math.round(pillarW * 0.84), Math.round(baseH * 1.5));

        // 2 Expanding isometric shockwave rings on burst
        if (showP2Visual) {
          const burstP = Math.min(1, (1.15 - b.transformT) / 1.15);
          for (let rIdx = 0; rIdx < 2; rIdx++) {
            const rp = Math.min(1, Math.max(0, burstP * 1.3 - rIdx * 0.22));
            const sRx = ringRx * (0.5 + rp * 2.6);
            const sRy = sRx * 0.46;
            ctx.globalAlpha = (1 - rp) * 0.9;
            ctx.strokeStyle = rIdx === 0 ? '#ffffff' : pCol2;
            ctx.lineWidth = (1 - rp) * 7 + 1.5;
            ctx.beginPath();
            ctx.ellipse(bp.wx, by, sRx, sRy, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    }

    // 3) Projectiles
    for (const pr of state.projectiles) {
      const pp = gridToWorld(pr.gx, pr.gy);
      const py = getGroundScreenY(pr.gx, pr.gy, LAND_ELEV, 0) - 14;
      ctx.fillStyle = '#16132b';
      ctx.beginPath(); ctx.arc(pp.wx, py, 8.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pr.col || '#ffe082';
      ctx.beginPath(); ctx.arc(pp.wx, py, 6.2, 0, Math.PI * 2); ctx.fill();
    }

    // 4) Hero Slash Arcs
    for (const sl of state.slashes) {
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

    // 5) Floating Damage Numbers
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
