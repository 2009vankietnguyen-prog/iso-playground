(() => {
  'use strict';

  /**
   * SURVIVAL & TOWN RESTORATION CORE LOOP (survival_rebuild.js)
   * - Survival HUD (#1c1926 / #d6a25e): HP (Red), Stamina (Green/Gold), Energy (Amber) + Quick-Eat [1-3].
   * - Dodge Dash [Space] + gentle Town Hall rest recovery when HP reaches 0 (zero item loss).
   * - 18 Biome Facilities (3 per biome x 6 biomes) + Town Hall 0/3 -> 3/3 Restoration Progress.
   * - Restoring 3/3 unlocks Boss Beacon (screen-edge compass arrow + Full Map marker + Town Hall Boss Fast-Travel).
   * - Full localStorage persistence ('iso_survival_rebuild_v1').
   */

  const STORAGE_KEY = 'iso_survival_rebuild_v1';

  const FOOD_SLOTS = [
    { key: '1', id: 'forest_berry', icon: '🫐', vi: 'Quả mọng',    en: 'Berry',     enGain: 22, hpGain: 12 },
    { key: '2', id: 'bread',        icon: '🍞', vi: 'Bánh mì',     en: 'Bread',     enGain: 48, hpGain: 28 },
    { key: '3', id: 'herb_soup',    icon: '🍲', vi: 'Súp thảo dược',en: 'Herb Soup', enGain: 78, hpGain: 60 }
  ];

  // 3 Infrastructure Facilities per Biome (relative to center C=320, placed cleanly along town plazas)
  const FACILITIES = {
    MEADOW: [
      { id: 'm_mill',     dx: -24, dy: -16, vi: 'Cối Xay Ngũ Cốc',     en: 'Grain Mill',        req: [{ id: 'oak_wood', qty: 4 }, { id: 'stick', qty: 3 }] },
      { id: 'm_forge',    dx:  24, dy: -14, vi: 'Xưởng Rèn Trung Tâm', en: 'Central Forge',     req: [{ id: 'oak_wood', qty: 3 }, { id: 'stone', qty: 4 }] },
      { id: 'm_fountain', dx:   0, dy:  28, vi: 'Đài Phun Nước Chợ',   en: 'Market Fountain',   req: [{ id: 'stone', qty: 5 }, { id: 'stick', qty: 2 }] }
    ],
    WOODS: [
      { id: 'w_bridge',   dx:   0, dy:  36, vi: 'Cầu Gỗ Cổ',           en: 'Ancient Bridge',    req: [{ id: 'oak_wood', qty: 5 }, { id: 'stick', qty: 3 }] },
      { id: 'w_herb',     dx: -26, dy:  18, vi: 'Trạm Dược Thảo',      en: 'Herbalist Post',    req: [{ id: 'oak_wood', qty: 3 }, { id: 'glow_shroom', qty: 2 }] },
      { id: 'w_beacon',   dx:  26, dy:  16, vi: 'Đèn Hiệu Rừng Sâu',   en: 'Deepwood Beacon',   req: [{ id: 'oak_wood', qty: 4 }, { id: 'stone', qty: 3 }] }
    ],
    CYBER: [
      { id: 'c_power',    dx: -22, dy:  12, vi: 'Trạm Phát Điện',      en: 'Power Substation',  req: [{ id: 'holo_timber', qty: 4 }, { id: 'iron_ore', qty: 2 }] },
      { id: 'c_market',   dx:  22, dy:  12, vi: 'Chợ Công Nghệ',       en: 'Tech Bazaar',       req: [{ id: 'holo_timber', qty: 4 }, { id: 'scrap_wood', qty: 3 }] },
      { id: 'c_decoder',  dx:   0, dy: -22, vi: 'Tháp Giải Mã',        en: 'Decoder Tower',     req: [{ id: 'holo_timber', qty: 3 }, { id: 'stone', qty: 4 }] }
    ],
    PYRAMID: [
      { id: 'p_canal',    dx:  46, dy:  56, vi: 'Kênh Dẫn Ốc Đảo',     en: 'Oasis Aqueduct',    req: [{ id: 'palm_wood', qty: 4 }, { id: 'stone', qty: 4 }] },
      { id: 'p_caravan',  dx:  20, dy:  34, vi: 'Trạm Thương Đoàn',    en: 'Caravan Depot',     req: [{ id: 'palm_wood', qty: 4 }, { id: 'stick', qty: 3 }] },
      { id: 'p_astro',    dx: -18, dy:  16, vi: 'Đài Thiên Văn Cát',   en: 'Sand Observatory',  req: [{ id: 'stone', qty: 5 }, { id: 'desert_amber', qty: 2 }] }
    ],
    FROST: [
      { id: 'f_hearth',   dx: -14, dy:  44, vi: 'Lò Sưởi Trung Tâm',   en: 'Central Hearth',    req: [{ id: 'frost_pine', qty: 4 }, { id: 'stone', qty: 3 }] },
      { id: 'f_foundry',  dx:  14, dy:  44, vi: 'Xưởng Đúc Băng',      en: 'Frost Foundry',     req: [{ id: 'frost_pine', qty: 4 }, { id: 'iron_ore', qty: 2 }] },
      { id: 'f_light',    dx:   0, dy:  14, vi: 'Tháp Hải Đăng Tuyết', en: 'Snow Lighthouse',   req: [{ id: 'frost_pine', qty: 3 }, { id: 'stone', qty: 4 }] }
    ],
    FOUNDRY: [
      { id: 'i_smelter',  dx: -34, dy:  42, vi: 'Lò Luyện Quặng',      en: 'Ore Smelter',       req: [{ id: 'charred_wood', qty: 4 }, { id: 'iron_ore', qty: 2 }] },
      { id: 'i_rail',     dx:   0, dy:  14, vi: 'Trạm Điều Phối Ray',  en: 'Rail Dispatch',     req: [{ id: 'scrap_wood', qty: 4 }, { id: 'stone', qty: 4 }] },
      { id: 'i_steam',    dx:  30, dy: -16, vi: 'Tháp Hơi Nước',       en: 'Steam Tower',       req: [{ id: 'charred_wood', qty: 4 }, { id: 'iron_ore', qty: 2 }] }
    ]
  };

  const state = {
    hp: 100,
    stamina: 100,
    energy: 92,
    restored: {},       // { m_mill: true, ... }
    bossDiscovered: {}, // { MEADOW: true, ... }
    dashT: 0,
    dashDx: 0,
    dashDy: 0,
    invulnT: 0,
    defeatedLock: false,
    dmgFloats: [],
    fx: [],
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
      if (typeof d.hp === 'number') state.hp = Math.max(10, d.hp);
      if (typeof d.stamina === 'number') state.stamina = Math.max(0, Math.min(100, d.stamina));
      if (typeof d.energy === 'number') state.energy = Math.max(0, Math.min(100, d.energy));
      if (d.restored) state.restored = d.restored;
      if (d.bossDiscovered) state.bossDiscovered = d.bossDiscovered;
    } catch (_) {}
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        hp: Math.round(state.hp),
        stamina: Math.round(state.stamina),
        energy: Math.round(state.energy),
        restored: state.restored,
        bossDiscovered: state.bossDiscovered
      }));
    } catch (_) {}
  }

  function countRestored(rk) {
    const list = FACILITIES[rk] || [];
    let c = 0;
    for (const f of list) { if (state.restored[f.id]) c++; }
    return c;
  }

  function countTotalRestored() {
    return Object.values(state.restored).filter(Boolean).length;
  }

  function isBossBeaconActive(rk) {
    return countRestored(rk) >= 3;
  }

  function countInv(inv, id) {
    if (!inv || !Array.isArray(inv.slots)) return 0;
    let total = 0;
    for (const sl of inv.slots) { if (sl && sl.id === id) total += sl.qty || 0; }
    return total;
  }

  function consumeInv(inv, id, qty) {
    if (!inv || !Array.isArray(inv.slots) || countInv(inv, id) < qty) return false;
    let rem = qty;
    for (let i = 0; i < inv.slots.length && rem > 0; i++) {
      const sl = inv.slots[i];
      if (sl && sl.id === id) {
        const take = Math.min(sl.qty, rem);
        sl.qty -= take;
        rem -= take;
        if (sl.qty <= 0) inv.slots[i] = null;
      }
    }
    return true;
  }

  function getMaxHp() {
    let bonus = countTotalRestored() * 10;
    if (window.HERO_EQUIP && window.HERO_EQUIP.getStats) {
      bonus += window.HERO_EQUIP.getStats().hpBonus || 0;
    } else {
      const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
      if (inv) {
        if (countInv(inv, 'iron_armor') > 0) bonus += 50;
        else if (countInv(inv, 'leather_armor') > 0) bonus += 25;
      }
    }
    if (window.RELICS_SYSTEM && window.RELICS_SYSTEM.getBonusMaxHp) {
      bonus += window.RELICS_SYSTEM.getBonusMaxHp();
    }
    if (window.LEVEL_SYSTEM && window.LEVEL_SYSTEM.getBonusMaxHp) {
      bonus += window.LEVEL_SYSTEM.getBonusMaxHp();
    }
    if (window.RPG_SYSTEMS && window.RPG_SYSTEMS.getForgeArmorHpBonus) {
      bonus += window.RPG_SYSTEMS.getForgeArmorHpBonus();
    }
    if (window.TALENT_TREE && window.TALENT_TREE.getStats) {
      bonus += window.TALENT_TREE.getStats().maxHpBonus || 0;
    }
    return 100 + bonus;
  }

  function getMaxStamina() {
    const lvSta = (window.LEVEL_SYSTEM && window.LEVEL_SYSTEM.getBonusMaxStamina) ? window.LEVEL_SYSTEM.getBonusMaxStamina() : 0;
    const ttSta = (window.TALENT_TREE && window.TALENT_TREE.getStats) ? (window.TALENT_TREE.getStats().maxStaminaBonus || 0) : 0;
    return 100 + lvSta + ttSta;
  }

  function getArmorReduction() {
    const forgeDef = (window.RPG_SYSTEMS && window.RPG_SYSTEMS.getForgeArmorDefBonus) ? window.RPG_SYSTEMS.getForgeArmorDefBonus() : 0;
    const ttDef = (window.TALENT_TREE && window.TALENT_TREE.getStats) ? (window.TALENT_TREE.getStats().defReduction || 0) : 0;
    if (window.HERO_EQUIP && window.HERO_EQUIP.getStats) {
      return Math.min(0.82, (window.HERO_EQUIP.getStats().defReduction || 0) + forgeDef + ttDef);
    }
    const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
    if (!inv) return 0;
    if (countInv(inv, 'iron_armor') > 0) return 0.35;
    if (countInv(inv, 'leather_armor') > 0) return 0.18;
    return 0;
  }

  function getAttackDamage() {
    const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
    let base = 6 + countTotalRestored() * 2;
    if (window.HOTBAR_SYSTEM && window.HOTBAR_SYSTEM.getHeldWeaponBonus) {
      // Live ATK reflects the exact weapon/tool currently held in the active Hotbar slot!
      base += window.HOTBAR_SYSTEM.getHeldWeaponBonus();
    } else if (inv) {
      if (countInv(inv, 'singularity_edge') > 0) base += 260000000000000;
      else if (countInv(inv, 'neon_katana') > 0) base += 85000000000000;
      else if (countInv(inv, 'supernova_cleaver') > 0) base += 480000000000;
      else if (countInv(inv, 'magma_hammer') > 0) base += 160000000000;
      else if (countInv(inv, 'frost_battleaxe') > 0) base += 1150000000;
      else if (countInv(inv, 'crystal_sword') > 0) base += 380000000;
      else if (countInv(inv, 'eclipse_scimitar') > 0) base += 3800000;
      else if (countInv(inv, 'solar_blade') > 0) base += 1200000;
      else if (countInv(inv, 'verdant_reaper') > 0) base += 14500;
      else if (countInv(inv, 'emerald_glaive') > 0) base += 4200;
      else if (countInv(inv, 'iron_sword') > 0) base += 140;
      else if (countInv(inv, 'stone_sword') > 0) base += 55;
      else if (countInv(inv, 'wooden_sword') > 0) base += 22;
    }
    if (window.HERO_EQUIP && window.HERO_EQUIP.getStats) {
      base += window.HERO_EQUIP.getStats().atkBonus || 0;
    }
    const lv = (window.LEVEL_SYSTEM && window.LEVEL_SYSTEM.state) ? Math.max(1, window.LEVEL_SYSTEM.state.level || 1) : 1;
    const forgeAtkMul = (window.RPG_SYSTEMS && window.RPG_SYSTEMS.getForgeWeaponMul) ? window.RPG_SYSTEMS.getForgeWeaponMul() : 1.0;
    const ttAtkMul = (window.TALENT_TREE && window.TALENT_TREE.getStats) ? (window.TALENT_TREE.getStats().atkMul || 1.0) : 1.0;
    const v24Roll = (window.V24_SYSTEMS && window.V24_SYSTEMS.getActiveWeaponRollStats) ? window.V24_SYSTEMS.getActiveWeaponRollStats() : null;
    const v24Mul = (v24Roll && v24Roll.atkMul) ? v24Roll.atkMul : 1.0;
    const bestiaryMul = (window.V24_SYSTEMS && window.V24_SYSTEMS.state && window.V24_SYSTEMS.state.bestiaryBuffs) ? (1 + (window.V24_SYSTEMS.state.bestiaryBuffs.atkPct || 0) / 100) : 1.0;
    const v25Pet = (window.V25_OVERHAUL && window.V25_OVERHAUL.getPetStats) ? window.V25_OVERHAUL.getPetStats() : null;
    const v25AtkMul = (v25Pet && v25Pet.atkMul) ? v25Pet.atkMul : 1.0;
    return Math.round(base * (1 + (lv - 1) * 0.06) * forgeAtkMul * ttAtkMul * v24Mul * bestiaryMul * v25AtkMul);
  }

  function getFarmSpeedBonus() {
    return 1 + countTotalRestored() * 0.05;
  }

  // =========================================================================
  // 1. SURVIVAL HUD (HP / STAMINA / ENERGY + QUICK-EAT [1-3])
  // =========================================================================
  function ensureHud() {
    if (hudEl) return hudEl;
    hudEl = document.createElement('div');
    hudEl.id = 'survival-hud';
    hudEl.innerHTML = `
      <div class="surv-row">
        <span class="surv-ico"><img class="rpg-ui-ico" src="assets/ui/ui_hp.png?v=34" alt="HP" /></span>
        <div class="surv-bar"><div class="surv-fill hp" id="surv-hp-fill"></div><span class="surv-val" id="surv-hp-val">100/100</span></div>
      </div>
      <div class="surv-row">
        <span class="surv-ico"><img class="rpg-ui-ico" src="assets/ui/ui_mp.png?v=34" alt="MP" /></span>
        <div class="surv-bar"><div class="surv-fill mp" id="surv-mp-fill"></div><span class="surv-val" id="surv-mp-val">100/100</span></div>
      </div>
      <div class="surv-row">
        <span class="surv-ico"><img class="rpg-ui-ico" src="assets/ui/ui_sta.png?v=34" alt="STA" /></span>
        <div class="surv-bar"><div class="surv-fill sta" id="surv-sta-fill"></div><span class="surv-val" id="surv-sta-val">100</span></div>
      </div>
      <div class="surv-row">
        <span class="surv-ico"><img class="rpg-ui-ico" src="assets/ui/ui_en.png?v=34" alt="EN" /></span>
        <div class="surv-bar"><div class="surv-fill en" id="surv-en-fill"></div><span class="surv-val" id="surv-en-val">92%</span></div>
      </div>
      <div class="surv-foods" id="surv-foods"></div>
    `;
    document.body.appendChild(hudEl);
    return hudEl;
  }

  let _srRefs = null, _srFoodSig = '', _srLastDisp = '', _srLastSig = '';
  function refreshHud(inZone) {
    const el = ensureHud();
    const disp = inZone ? 'flex' : 'none';
    if (disp !== _srLastDisp) { _srLastDisp = disp; el.style.display = disp; }
    if (!inZone) return;
    if (!_srRefs) {
      _srRefs = {
        hpFill: el.querySelector('#surv-hp-fill'),
        hpVal:  el.querySelector('#surv-hp-val'),
        mpFill: el.querySelector('#surv-mp-fill'),
        mpVal:  el.querySelector('#surv-mp-val'),
        staFill:el.querySelector('#surv-sta-fill'),
        staVal: el.querySelector('#surv-sta-val'),
        enFill: el.querySelector('#surv-en-fill'),
        enVal:  el.querySelector('#surv-en-val'),
        fWrap:  el.querySelector('#surv-foods')
      };
    }

    const maxHp = getMaxHp();
    const maxSta = getMaxStamina();
    state.hp = Math.min(maxHp, state.hp);
    state.stamina = Math.min(maxSta, state.stamina);
    const hs = window.HERO_SKILLS;
    const curMp = hs ? hs.state.mana : 100;
    const maxMp = hs ? hs.getMaxMana() : 100;
    const infMp = !!(hs && hs.state.noCdInfMana);
    const hpR = Math.round(state.hp), mpR = Math.round(curMp), staR = Math.round(state.stamina), enR = Math.round(state.energy);
    const vSig = `${hpR}/${maxHp}|${infMp ? 'I' : mpR}/${maxMp}|${staR}/${maxSta}|${enR}`;
    if (vSig !== _srLastSig) {
      _srLastSig = vSig;
      _srRefs.hpFill.style.width = Math.max(0, Math.min(100, (state.hp / maxHp) * 100)).toFixed(1) + '%';
      _srRefs.hpVal.textContent = `${hpR}/${maxHp}`;
      if (_srRefs.mpFill) _srRefs.mpFill.style.width = Math.max(0, Math.min(100, (curMp / Math.max(1, maxMp)) * 100)).toFixed(1) + '%';
      if (_srRefs.mpVal) _srRefs.mpVal.textContent = infMp ? `∞/${maxMp}` : `${mpR}/${maxMp}`;
      _srRefs.staFill.style.width = Math.max(0, Math.min(100, (state.stamina / maxSta) * 100)).toFixed(1) + '%';
      _srRefs.staVal.textContent = `${staR}/${maxSta}`;
      _srRefs.enFill.style.width = Math.max(0, Math.min(100, state.energy)).toFixed(1) + '%';
      _srRefs.enVal.textContent = `${enR}%`;
      if (window.LEVEL_SYSTEM && window.LEVEL_SYSTEM.refreshHud) window.LEVEL_SYSTEM.refreshHud();
    }

    const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
    if (_srRefs.fWrap) {
      const l = lang();
      const qtys = FOOD_SLOTS.map((f) => countInv(inv, f.id));
      const fSig = `${l}|${qtys.join(',')}`;
      if (fSig !== _srFoodSig) {
        _srFoodSig = fSig;
        _srRefs.fWrap.innerHTML = FOOD_SLOTS.map((f, idx) => {
          const qty = qtys[idx];
          const name = l === 'en' ? f.en : f.vi;
          return `<button class="surv-food-btn ${qty > 0 ? 'has' : ''}" data-eat="${idx}" title="[${f.key}] ${name} (+${f.enGain} EN, +${f.hpGain} HP)">
            <span class="sf-k">${f.key}</span>${f.icon}<span class="sf-q">${qty}</span>
          </button>`;
        }).join('');
        _srRefs.fWrap.querySelectorAll('[data-eat]').forEach((b) => {
          b.onclick = (e) => { e.stopPropagation(); eatFood(Number(b.dataset.eat)); };
        });
      }
    }
  }

  function consumeHeldConsumable(itemId, stats) {
    const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
    if (!itemId || !inv) return false;
    if (!consumeInv(inv, itemId, 1)) return false;
    const maxHp = getMaxHp();
    const maxSta = getMaxStamina();
    const hpGain = (stats && stats.hp) || 15;
    const enGain = (stats && stats.en) || 20;
    const staGain = (stats && stats.sta) || 10;
    state.hp = Math.min(maxHp, state.hp + hpGain);
    state.energy = Math.min(100, state.energy + enGain);
    state.stamina = Math.min(maxSta, state.stamina + staGain);
    save();
    if (window.AudioSFX) window.AudioSFX.play('pickup');
    if (state.hooks.onInventoryChanged) state.hooks.onInventoryChanged();
    refreshHud(true);
    return true;
  }

  function eatFood(slotIdx) {
    const f = FOOD_SLOTS[slotIdx];
    const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
    if (!f || !inv) return false;
    if (!consumeInv(inv, f.id, 1)) {
      if (state.hooks.showToast) {
        const nm = lang() === 'en' ? f.en : f.vi;
        state.hooks.showToast(lang() === 'en' ? '🍖 Out of Food' : '🍖 Hết thức ăn',
          lang() === 'en' ? `No ${nm} left in bag — gather berries or craft Bread/Soup!` : `Không còn ${nm} trong túi — hãy hái Quả mọng hoặc chế tạo Bánh mì/Súp!`);
      }
      return false;
    }
    const maxHp = getMaxHp();
    state.energy = Math.min(100, state.energy + f.enGain);
    state.hp = Math.min(maxHp, state.hp + f.hpGain);
    if (window.AudioSFX) window.AudioSFX.play('pickup');
    if (state.hooks.onInventoryChanged) state.hooks.onInventoryChanged();
    save();
    refreshHud(true);
    if (state.hooks.showToast) {
      const nm = lang() === 'en' ? f.en : f.vi;
      state.hooks.showToast(`${f.icon} ${nm}`, `+${f.enGain}% Energy • +${f.hpGain} HP!`);
    }
    return true;
  }

  function triggerDodgeDash(hero, sx, sy) {
    if (state.dashT > 0 || state.stamina < 20) return false;
    state.stamina = Math.max(0, state.stamina - 22);
    state.dashT = 0.24;
    state.invulnT = 0.35;
    let dx = sx + sy, dy = sy - sx;
    if (dx === 0 && dy === 0) {
      const a = hero.facingAngle || 0;
      dx = Math.cos(a); dy = Math.sin(a);
    }
    const len = Math.hypot(dx, dy) || 1;
    state.dashDx = dx / len;
    state.dashDy = dy / len;
    if (window.AudioSFX) window.AudioSFX.play('q_wind');
    return true;
  }

  function consumeChopCost() {
    state.stamina = Math.max(0, state.stamina - 7);
    state.energy = Math.max(0, state.energy - 0.9);
  }

  function triggerHitVignette() {
    let vig = document.getElementById('hero-hit-vignette');
    if (!vig) {
      vig = document.createElement('div');
      vig.id = 'hero-hit-vignette';
      document.body.appendChild(vig);
    }
    vig.style.opacity = '1';
    clearTimeout(vig._tm);
    vig._tm = setTimeout(() => { vig.style.opacity = '0'; }, 180);
  }

  function showDefeatRecoveryOverlay(onFinish) {
    let ov = document.getElementById('hero-defeat-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'hero-defeat-overlay';
      document.body.appendChild(ov);
    }
    ov.innerHTML = `
      <div class="defeat-title">☠ ${lang() === 'en' ? 'YOU FELL IN BATTLE' : 'BẠN ĐÃ GỤC NGÃ'}</div>
      <div class="defeat-sub">${lang() === 'en' ? 'Recovering safely at Town Hall (zero items lost)...' : 'Đang đưa về Tòa Thị Chính hồi sức (không mất vật phẩm)...'}</div>
    `;
    ov.classList.add('show');
    setTimeout(() => {
      if (onFinish) onFinish();
      setTimeout(() => ov.classList.remove('show'), 220);
    }, 1350);
  }

  function damageHero(amount, zone, hero) {
    if (state.godMode) return false;
    if (state.defeatedLock) return false;
    if (window.HERO_SKILLS && window.HERO_SKILLS.isInvulnerable && window.HERO_SKILLS.isInvulnerable()) return false;
    if (state.invulnT > 0 || amount <= 0) return;
    const red = getArmorReduction();
    let dmg = Math.max(1, Math.round(amount * (1 - red)));
    if (window.TALENT_TREE && window.TALENT_TREE.tryAbsorbDamage) {
      dmg = window.TALENT_TREE.tryAbsorbDamage(dmg, state.hp, getMaxHp());
    }
    state.hp = Math.max(0, state.hp - dmg);
    state.invulnT = 0.45;
    triggerHitVignette();
    if (hero) {
      state.dmgFloats.push({ gx: hero.gx, gy: hero.gy, wyOff: -38, text: `-${dmg}`, life: 0.95 });
    }
    if (window.AudioSFX) window.AudioSFX.play('hit');
    if (window.RELICS_SYSTEM && window.RELICS_SYSTEM.onHeroDamaged) {
      window.RELICS_SYSTEM.onHeroDamaged(dmg, zone, hero);
    }
    if (state.hp <= 0) {
      state.defeatedLock = true;
      state.invulnT = 2.5;
      showDefeatRecoveryOverlay(() => {
        const maxHp = getMaxHp();
        state.hp = maxHp;
        state.stamina = getMaxStamina();
        state.energy = 85;
        if (zone && hero && zone.spawn) {
          hero.gx = zone.spawn.gx;
          hero.gy = zone.spawn.gy;
        }
        if (window.BOSS_SYSTEM && window.BOSS_SYSTEM.clearFight) {
          window.BOSS_SYSTEM.clearFight();
        }
        if (window.ATMOSPHERE && window.ATMOSPHERE.worldTime) {
          window.ATMOSPHERE.worldTime.minutes = (window.ATMOSPHERE.worldTime.minutes + 240) % 1440;
          window.ATMOSPHERE.worldTime.hour = Math.floor(window.ATMOSPHERE.worldTime.minutes / 60);
        }
        state.defeatedLock = false;
        save();
        refreshHud(true);
        if (state.hooks.showToast) {
          state.hooks.showToast(
            lang() === 'en' ? '🏥 Rested at Town Hall' : '🏥 Nghỉ phục hồi tại Tòa Thị Chính',
            lang() === 'en' ? 'HP & Energy fully restored (zero items lost)!' : 'Đã hồi đầy Máu & Năng lượng (không mất vật phẩm)!'
          );
        }
      });
    }
  }

  // =========================================================================
  // 2. UPDATE LOOP (Survival Regen + Dodge Dash + Boss Sanctum Discovery)
  // =========================================================================
  let hudTick = 0;

  function update(dt, zone, hero, input, hooks) {
    const inZone = !!(zone && !zone.isInterior);
    hudTick += dt;
    if (hudTick >= 0.20) {
      hudTick = 0;
      refreshHud(inZone);
    }
    if (!inZone || !hero) return { canSprint: true, dashOverride: false };

    if (state.invulnT > 0) state.invulnT = Math.max(0, state.invulnT - dt);

    // Update restoration FX & floating hero damage texts
    for (let i = state.fx.length - 1; i >= 0; i--) {
      const f = state.fx[i];
      f.gx += f.vx * dt; f.gy += f.vy * dt; f.life -= dt * 1.4;
      if (f.life <= 0) state.fx.splice(i, 1);
    }
    for (let i = state.dmgFloats.length - 1; i >= 0; i--) {
      const df = state.dmgFloats[i];
      df.wyOff -= 26 * dt;
      df.life -= dt;
      if (df.life <= 0) state.dmgFloats.splice(i, 1);
    }

    // Dodge dash burst
    if (state.dashT > 0) {
      state.dashT = Math.max(0, state.dashT - dt);
      const step = 22 * dt;
      if (hooks && hooks.moveHeroWithCollision && hooks.zoneWalkable) {
        hooks.moveHeroWithCollision(zone, hero, state.dashDx, state.dashDy, step, hooks.zoneWalkable);
      }
      return { canSprint: false, dashOverride: true };
    }

    // Stamina drain on sprint / fast regen otherwise
    const sprinting = !!(input && input.sprinting && hero.moving);
    if (sprinting) {
      state.stamina = Math.max(0, state.stamina - 14 * dt);
    } else {
      const staRegMul = (window.TALENT_TREE && window.TALENT_TREE.getStats) ? (window.TALENT_TREE.getStats().staminaRegenMul || 1.0) : 1.0;
      state.stamina = Math.min(getMaxStamina(), state.stamina + 28 * staRegMul * dt);
    }

    // Energy gentle passive drain + HP regen (Energy >= 60% + Bastion Talent Regen)
    if (!state.godMode) state.energy = Math.max(0, state.energy - 0.16 * dt);
    const maxHp = getMaxHp();
    const ttHpReg = (window.TALENT_TREE && window.TALENT_TREE.getStats) ? (window.TALENT_TREE.getStats().hpRegenPerSec || 0) : 0;
    const baseHpReg = (state.energy >= 60) ? 1.6 : 0;
    if (state.hp < maxHp && (baseHpReg + ttHpReg) > 0) {
      state.hp = Math.min(maxHp, state.hp + (baseHpReg + ttHpReg) * dt);
    }

    // Detect Boss Sanctum discovery when Hero reaches it!
    const rk = zone.regionKey || zone.key;
    if (zone.bossSanctum && !state.bossDiscovered[rk]) {
      if (Math.hypot(hero.gx - zone.bossSanctum.gx, hero.gy - zone.bossSanctum.gy) <= 18) {
        state.bossDiscovered[rk] = true;
        save();
        if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
        if (state.hooks.showToast) {
          const bn = lang() === 'en' ? zone.bossSanctum.en : zone.bossSanctum.vi;
          state.hooks.showToast(
            lang() === 'en' ? `⚔ Discovered ${bn}!` : `⚔ Khám phá ${bn}!`,
            lang() === 'en' ? 'Direct Boss Arena teleport unlocked at Town Hall!' : 'Đã mở cổng dịch chuyển thẳng tới Đền Boss từ Tòa Thị Chính!'
          );
        }
      }
    }

    return { canSprint: state.stamina > 4, dashOverride: false };
  }

  // =========================================================================
  // 3. FACILITY RESTORATION & TOWN HALL [F] INTERACTION
  // =========================================================================
  function getTC(zone) {
    if (zone && zone.townCenter) return zone.townCenter;
    const N = (zone && zone.size) || 1568;
    if (N >= 1400 && window.WORLD_BORDERS && window.WORLD_BORDERS.TOWN_CENTER) return window.WORLD_BORDERS.TOWN_CENTER;
    return { gx: Math.floor(N / 2), gy: Math.floor(N / 2) };
  }

  function findNearestWalkableCell(zone, gx, gy) {
    const N = zone.size;
    const b = (!zone.isCave && !zone.isInterior && zone.bounds) ? zone.bounds : { x0: 0, x1: N, y0: 0, y1: N };
    const ok = (x, y) => x >= b.x0 + 18 && y >= b.y0 + 18 && x < b.x1 - 18 && y < b.y1 - 18 && ((zone.flags[x * N + y] & 1) === 1);
    if (ok(gx, gy)) return { gx, gy };
    for (let r = 1; r <= 10; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dy = -r; dy <= r; dy++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          if (ok(gx + dx, gy + dy)) return { gx: gx + dx, gy: gy + dy };
        }
      }
    }
    return { gx, gy };
  }

  function getZoneFacilities(zone) {
    if (!zone || zone.isCave || zone.isInterior) return [];
    if (zone._resolvedFacilities) return zone._resolvedFacilities;
    const rk = zone.regionKey || zone.key;
    const tc = getTC(zone);
    const list = FACILITIES[rk] || [];
    zone._resolvedFacilities = list.map((f) => {
      const pos = findNearestWalkableCell(zone, tc.gx + f.dx, tc.gy + f.dy);
      return { ...f, gx: pos.gx, gy: pos.gy, rk };
    });
    return zone._resolvedFacilities;
  }

  function handleInteract(zone, hero, hooks) {
    if (!zone || zone.isCave || zone.isInterior || !hero) return false;
    const rk = zone.regionKey || zone.key;
    const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
    const facs = getZoneFacilities(zone);

    // 1) Check nearby Infrastructure Facility to restore
    for (const f of facs) {
      if (Math.hypot(hero.gx - f.gx, hero.gy - f.gy) <= 3.6) {
        const nm = lang() === 'en' ? f.en : f.vi;
        if (state.restored[f.id]) {
          if (hooks && hooks.showToast) {
            hooks.showToast(`✨ ${nm}`, lang() === 'en' ? 'Already restored (+10 Max HP & +5% Farm Speed active)!' : 'Đã khôi phục hoàn chỉnh (+10 Max HP & +5% Tốc độ farm)!');
          }
          return true;
        }
        // Check ingredients
        const missing = [];
        for (const r of f.req) {
          const have = countInv(inv, r.id);
          if (have < r.qty) {
            const label = window.I18N ? window.I18N.t(`item.${r.id}`) : r.id;
            missing.push(`${label} (${have}/${r.qty})`);
          }
        }
        if (missing.length) {
          if (hooks && hooks.showToast) {
            hooks.showToast(`🔨 ${nm}`, (lang() === 'en' ? 'Missing: ' : 'Còn thiếu: ') + missing.join(', '));
          }
          return true;
        }
        // Consume & Restore!
        for (const r of f.req) consumeInv(inv, r.id, r.qty);
        state.restored[f.id] = true;
        if (window.LEVEL_SYSTEM) window.LEVEL_SYSTEM.addExp(220);
        state.hp = getMaxHp();
        if (state.hooks.onInventoryChanged) state.hooks.onInventoryChanged();
        save();

        // Sparkle burst
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          state.fx.push({ gx: f.gx, gy: f.gy, vx: Math.cos(a) * 3.5, vy: Math.sin(a) * 3.5, life: 1.0 });
        }
        const done = countRestored(rk);
        if (window.AudioSFX) window.AudioSFX.play(done >= 3 ? 'shard_fanfare' : 'craft');
        if (hooks && hooks.showToast) {
          if (done >= 3) {
            hooks.showToast(
              lang() === 'en' ? `🏛 ${nm} RESTORED (3/3)!` : `🏛 ĐÃ KHÔI PHỤC ${nm} (3/3)!`,
              lang() === 'en' ? 'Town Hall shines! Boss Beacon Compass is now ACTIVE!' : 'Tòa Thị Chính bừng sáng! La Bàn Dò Đền Boss đã KÍCH HOẠT!'
            );
          } else {
            hooks.showToast(
              lang() === 'en' ? `🔨 Restored ${nm} (${done}/3)!` : `🔨 Đã khôi phục ${nm} (${done}/3)!`,
              lang() === 'en' ? '+10 Max HP permanent & unlocked new Crafting gear!' : '+10 Max HP vĩnh viễn & mở khóa thêm trang bị chế tạo!'
            );
          }
        }
        refreshHud(true);
        return true;
      }
    }

    // 2) Town Hall Boss Fast-Travel when 3/3 restored & Boss Sanctum already discovered
    const tc = getTC(zone);
    if (isBossBeaconActive(rk) && state.bossDiscovered[rk] && zone.bossSanctum) {
      if (Math.hypot(hero.gx - tc.gx, hero.gy - (tc.gy + 10)) <= 4.5) {
        hero.gx = zone.bossSanctum.gx;
        hero.gy = zone.bossSanctum.gy + 4;
        if (window.AudioSFX) window.AudioSFX.play('door');
        if (hooks && hooks.showToast) {
          const bn = lang() === 'en' ? zone.bossSanctum.en : zone.bossSanctum.vi;
          hooks.showToast(`🌀 ${bn}`, lang() === 'en' ? 'Teleported straight to the Boss Arena!' : 'Đã dịch chuyển thẳng tới Đấu Trường Boss!');
        }
        return true;
      }
    }

    return false;
  }

  // =========================================================================
  // 4. WORLD-SPACE & SCREEN-SPACE RENDERING (Facilities + Town Hall Bar + Boss Beacon)
  // =========================================================================
  function renderWorld(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (!zone || zone.isCave || zone.isInterior || !hero) return;
    const rk = zone.regionKey || zone.key;
    const facs = getZoneFacilities(zone);
    const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;

    ctx.save();
    for (const f of facs) {
      const dist = Math.hypot(hero.gx - f.gx, hero.gy - f.gy);
      if (dist > 46) continue;
      const w = gridToWorld(f.gx, f.gy);
      const sy = getGroundScreenY(f.gx, f.gy, LAND_ELEV, 0);
      const done = !!state.restored[f.id];

      // Pedestal ring + status pillar
      ctx.beginPath();
      ctx.ellipse(w.wx, sy, 18, 9, 0, 0, Math.PI * 2);
      ctx.fillStyle = done ? 'rgba(255, 214, 102, 0.28)' : 'rgba(90, 82, 108, 0.25)';
      ctx.fill();
      ctx.strokeStyle = done ? '#ffd166' : '#7a728c';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Real PNG worksite sprite (ZERO procedural vertical rectangles!)
      const facSpr = (window.GAME_ASSETS && window.GAME_ASSETS.interiorProps && window.GAME_ASSETS.interiorProps.int_brazier_pillar && window.GAME_ASSETS.interiorProps.int_brazier_pillar.img) || null;
      if (facSpr) {
        const fh = 42, fw = Math.round((facSpr.width / Math.max(1, facSpr.height)) * fh);
        ctx.save();
        if (!done) ctx.globalAlpha = 0.68;
        ctx.drawImage(facSpr, Math.round(w.wx - fw / 2), Math.round(sy - fh + 4), fw, fh);
        ctx.restore();
      }
      if (!done) {
        ctx.fillStyle = '#ff9f43';
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('🔨', Math.round(w.wx), Math.round(sy - 44 + Math.sin(now * 0.006) * 2));
      }

      // Floating prompt when Hero is close
      if (dist <= 4.2) {
        const nm = lang() === 'en' ? f.en : f.vi;
        let lbl = done
          ? `✨ ${nm} (✓)`
          : `[F] ${lang() === 'en' ? 'Restore' : 'Khôi phục'} ${nm}: ` +
            f.req.map((r) => `${window.I18N ? window.I18N.t('item.' + r.id) : r.id} ${countInv(inv, r.id)}/${r.qty}`).join(', ');
        ctx.font = 'bold 9.5px Consolas, monospace';
        const tw = Math.ceil(ctx.measureText(lbl).width) + 14;
        const bx = Math.round(w.wx - tw / 2), by = Math.round(sy - 52);
        ctx.fillStyle = 'rgba(28, 25, 38, 0.94)';
        ctx.fillRect(bx, by, tw, 18);
        ctx.strokeStyle = done ? '#6ef28a' : '#d6a25e';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(bx + 0.5, by + 0.5, tw - 1, 17);
        ctx.fillStyle = '#fff4d4';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(lbl, Math.round(w.wx), by + 9);
      }
    }

    // Town Hall 0/3 -> 3/3 progress badge near Town Center
    const tc = getTC(zone);
    if (Math.hypot(hero.gx - tc.gx, hero.gy - (tc.gy + 8)) <= 16) {
      const done = countRestored(rk);
      const w = gridToWorld(tc.gx, tc.gy + 10);
      const sy = getGroundScreenY(tc.gx, tc.gy + 10, LAND_ELEV, 0) - 42;
      const lbl = lang() === 'en'
        ? `🏛 Town Restoration: ${done}/3 ${done >= 3 ? '★ BOSS BEACON ON' : ''}`
        : `🏛 Phục Hưng Thế Giới: ${done}/3 ${done >= 3 ? '★ LA BÀN BOSS BẬT' : ''}`;
      ctx.font = 'bold 10px Consolas, monospace';
      const tw = Math.ceil(ctx.measureText(lbl).width) + 16;
      ctx.fillStyle = 'rgba(28, 25, 38, 0.92)';
      ctx.fillRect(Math.round(w.wx - tw / 2), Math.round(sy - 10), tw, 19);
      ctx.strokeStyle = done >= 3 ? '#ffe082' : '#d6a25e';
      ctx.strokeRect(Math.round(w.wx - tw / 2) + 0.5, Math.round(sy - 10) + 0.5, tw - 1, 18);
      ctx.fillStyle = done >= 3 ? '#ffe082' : '#f3ead8';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(lbl, Math.round(w.wx), Math.round(sy - 0.5));
    }

    // Restoration sparkle FX
    for (const f of state.fx) {
      const w = gridToWorld(f.gx, f.gy);
      const sy = getGroundScreenY(f.gx, f.gy, LAND_ELEV, 0) - 18;
      ctx.fillStyle = `rgba(255, 224, 130, ${Math.max(0, f.life)})`;
      ctx.fillRect(Math.round(w.wx - 3), Math.round(sy - 3), 6, 6);
    }
    if (state.dmgFloats.length) {
      ctx.font = '900 13px Consolas, monospace';
      ctx.textAlign = 'center';
      for (const df of state.dmgFloats) {
        const w = gridToWorld(df.gx, df.gy);
        const sy = getGroundScreenY(df.gx, df.gy, LAND_ELEV, 0) + df.wyOff;
        ctx.globalAlpha = Math.max(0, Math.min(1, df.life * 1.5));
        ctx.fillStyle = '#1a060b';
        ctx.fillText(df.text, Math.round(w.wx + 1), Math.round(sy + 1));
        ctx.fillStyle = '#ff4d6d';
        ctx.fillText(df.text, Math.round(w.wx), Math.round(sy));
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function renderScreen(ctx, canvas, zone, hero, now) {
    if (!zone || zone.isCave || zone.isInterior || !hero || !zone.bossSanctum) return;
    const rk = zone.regionKey || zone.key;
    if (!isBossBeaconActive(rk)) return;

    const bs = zone.bossSanctum;
    const dx = bs.gx - hero.gx;
    const dy = bs.gy - hero.gy;
    const dist = Math.round(Math.hypot(dx, dy));
    if (dist < 14) return;

    // Screen-space isometric direction angle
    const sx = dx - dy;
    const sy = (dx + dy) * 0.5;
    const ang = Math.atan2(sy, sx);
    const cx = canvas.width / 2, cy = canvas.height / 2;
    const radX = Math.min(canvas.width * 0.40, 320);
    const radY = Math.min(canvas.height * 0.36, 220);
    const px = cx + Math.cos(ang) * radX;
    const py = cy + Math.sin(ang) * radY;

    ctx.save();
    ctx.translate(px, py);
    const pulse = 0.75 + 0.25 * Math.sin(now * 0.007);
    ctx.globalAlpha = pulse;
    // Directional arrow
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = '#1c1926';
    ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(-9, -10); ctx.lineTo(-5, 0); ctx.lineTo(-9, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = bs.col || '#ffe082';
    ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-6, -7); ctx.lineTo(-3, 0); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
    ctx.restore();
    // Distance pill
    const txt = (lang() === 'en' ? '⚔ Boss' : '⚔ Đền Boss') + ` ${dist}m`;
    ctx.font = 'bold 10px Consolas, monospace';
    const tw = Math.ceil(ctx.measureText(txt).width) + 10;
    ctx.fillStyle = 'rgba(28, 25, 38, 0.90)';
    ctx.fillRect(-tw / 2, 12, tw, 16);
    ctx.strokeStyle = bs.col || '#ffe082';
    ctx.strokeRect(-tw / 2 + 0.5, 12.5, tw - 1, 15);
    ctx.fillStyle = '#fff4d4';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(txt, 0, 20);
    ctx.restore();
  }

  load();

  if (window.I18N && window.I18N.onChange) {
    window.I18N.onChange(() => refreshHud(hudEl && hudEl.style.display !== 'none'));
  }

  window.SURVIVAL_REBUILD = {
    state,
    FACILITIES,
    FOOD_SLOTS,
    load,
    save,
    countRestored,
    countTotalRestored,
    isBossBeaconActive,
    getZoneFacilities,
    getMaxHp,
    getMaxStamina,
    getArmorReduction,
    getAttackDamage,
    getFarmSpeedBonus,
    eatFood,
    consumeHeldConsumable,
    triggerDodgeDash,
    consumeChopCost,
    damageHero,
    update,
    handleInteract,
    renderWorld,
    renderScreen,
    refreshHud,
    registerHooks(h) { state.hooks = Object.assign(state.hooks, h || {}); }
  };
})();
