(() => {
  'use strict';

  /**
   * UNIFIED 8-SLOT HOTBAR SYSTEM (hotbar_system.js)
   * Inspired by Stardew Valley / Core Keeper / Minecraft / Terraria:
   * - 8 numbered Hotbar slots (1..8) embedded directly inside #rpg-action-dock.
   * - Switch via keys [1-8] or direct click (Mouse Wheel is reserved for Camera Zoom).
   * - Active slot lifted -4px with glowing 2.5px #ffd166 border + top gold pointer arrow.
   * - Held Item Banner right above the dock (bright 2.5s on switch -> soft 75% opacity).
   * - Smart Auto-Equip on pickup/craft when an empty slot is available.
   * - Full localStorage persistence (hotbar[0..7] + activeIndex) across F5.
   */

  const STORAGE_KEY = 'iso_hotbar_state_v1';
  const SLOT_COUNT = 8;

  const WEAPON_ATK = {
    // 6-Biome Balanced Weapon Ladder (Meadow -> Woods -> Pyramid -> Frost -> Foundry -> Neon)
    aeternus_eclipse:     950e21, // 950Sx
    celestial_claymore:   190e21, // 190Sx
    blackhole_lance:      28e21,  // 28Sx
    nebula_scythe:        600e18, // 600Qi
    starlight_greatsword: 15e15,  // 15Qa
    singularity_edge:     260e12, // T6 Neon Peak (260T)
    ra_amon_scythe:       12e6,
    desert_chakram:       5.2e6,
    anubis_spear:         2.6e6,
    yggdrathor_scepter:   48000,
    spore_staff:          18000,
    elder_vinebow:        9500,
    aetherion_blades:     880,
    moss_greatmaul:       340,
    wind_twinblades:      210,
    neon_katana:       85000000000000,  // T6 Neon (85T)
    supernova_cleaver: 480000000000,    // T5 Foundry Peak (480B)
    magma_hammer:      160000000000,    // T5 Foundry (160B)
    frost_battleaxe:   1150000000,      // T4 Frost Peak (1.15B)
    crystal_sword:     380000000,       // T4 Frost (380M)
    eclipse_scimitar:  3800000,         // T3 Pyramid Peak (3.8M)
    solar_blade:       1200000,         // T3 Pyramid (1.2M)
    verdant_reaper:    14500,           // T2 Woods Peak (14.5K)
    emerald_glaive:    4200,            // T2 Woods (4.2K)
    iron_sword:        140,             // T1 Meadow Peak
    stone_sword:       55,              // T1 Meadow Mid
    wooden_sword:      22,              // T1 Meadow Starter
    wood_sword:        22,
    iron_axe:          32,
    stone_axe:         18,
    wood_axe:          10,
    wooden_axe:        10,
    iron_pickaxe:      20,
    pickaxe:           20
  };

  const WEAPON_IDS = [
    'aeternus_eclipse', 'celestial_claymore', 'blackhole_lance', 'nebula_scythe', 'starlight_greatsword',
    'singularity_edge', 'neon_katana', 'ra_amon_scythe', 'desert_chakram', 'anubis_spear',
    'yggdrathor_scepter', 'spore_staff', 'elder_vinebow', 'aetherion_blades', 'moss_greatmaul', 'wind_twinblades',
    'supernova_cleaver', 'magma_hammer',
    'frost_battleaxe', 'crystal_sword',
    'eclipse_scimitar', 'solar_blade',
    'verdant_reaper', 'emerald_glaive',
    'iron_sword', 'stone_sword', 'wooden_sword', 'wood_sword'
  ];

  function fmtCompactAtk(n) {
    const v = Math.max(0, Math.round(n || 0));
    if (v >= 1e21) return (v / 1e21).toFixed(2).replace(/\.00$/, '') + 'Sx';
    if (v >= 1e18) return (v / 1e18).toFixed(2).replace(/\.00$/, '') + 'Qi';
    if (v >= 1e15) return (v / 1e15).toFixed(2).replace(/\.00$/, '') + 'Qa';
    if (v >= 1e12) return (v / 1e12).toFixed(1).replace(/\.0$/, '') + 'T';
    if (v >= 1e9)  return (v / 1e9).toFixed(2).replace(/\.00$/, '') + 'B';
    if (v >= 1e6)  return (v / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    if (v >= 1e3)  return (v / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return String(v);
  }
  const AXE_IDS    = ['iron_axe', 'stone_axe', 'wood_axe', 'wooden_axe'];
  const PICK_IDS   = ['iron_pickaxe', 'pickaxe'];
  const FOOD_META  = {
    forest_berry:   { hp: 14, en: 22, sta: 12, ico: '🍓', vi: 'Quả Mọng',       enName: 'Forest Berry' },
    berries:        { hp: 14, en: 22, sta: 12, ico: '🍓', vi: 'Quả Mọng',       enName: 'Berries' },
    bread:          { hp: 30, en: 48, sta: 20, ico: '🍞', vi: 'Bánh Mì',        enName: 'Bread' },
    apple_pie:      { hp: 45, en: 65, sta: 30, ico: '🥧', vi: 'Bánh Táo',       enName: 'Apple Pie' },
    koi_fish:       { hp: 20, en: 30, sta: 15, ico: '🐟', vi: 'Cá Koi Tươi',    enName: 'Koi Fish' },
    roasted_fish:   { hp: 52, en: 70, sta: 32, ico: '🍖', vi: 'Cá Nướng',       enName: 'Roasted Fish' },
    herb_soup:      { hp: 60, en: 78, sta: 35, ico: '🍲', vi: 'Súp Thảo Dược',  enName: 'Herb Soup' },
    herbal_soup:    { hp: 60, en: 78, sta: 35, ico: '🍲', vi: 'Súp Thảo Dược',  enName: 'Herbal Soup' },
    hp_potion:      { hp: 65, en: 10, sta: 10, ico: '🧪', vi: 'Bình Máu',       enName: 'HP Potion' },
    mana_potion:    { hp: 15, en: 45, sta: 60, ico: '💧', vi: 'Bình Năng Lượng', enName: 'Mana Potion' },
    stamina_potion: { hp: 10, en: 35, sta: 85, ico: '⚡', vi: 'Bình Thể Lực',   enName: 'Stamina Potion' }
  };

  const state = {
    slots: new Array(SLOT_COUNT).fill(null), // Each entry: itemId string or null
    activeIndex: 0,
    bannerBrightT: 2.5,
    initialized: false,
    hooks: {}
  };

  let bannerEl = null;
  let lastRenderSig = '';
  let lastBannerSig = '';

  function lang() {
    return (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
  }

  function getInv() {
    return state.hooks.getInventory ? state.hooks.getInventory() : null;
  }

  function getItemDefs() {
    return state.hooks.getItemDefs ? state.hooks.getItemDefs() : {};
  }

  function countInv(inv, id) {
    if (!inv || !Array.isArray(inv.slots) || !id) return 0;
    let total = 0;
    for (const s of inv.slots) {
      if (s && s.id === id) total += (s.qty || 0);
    }
    return total;
  }

  function classifyItem(id) {
    if (!id) return 'bare';
    if (WEAPON_IDS.includes(id)) return 'weapon';
    if (AXE_IDS.includes(id)) return 'axe';
    if (PICK_IDS.includes(id)) return 'pickaxe';
    if (FOOD_META[id]) return 'consumable';
    return 'material';
  }

  function isAutoEquippable(id) {
    const k = classifyItem(id);
    return k === 'weapon' || k === 'axe' || k === 'pickaxe' || k === 'consumable';
  }

  function getItemLabel(id) {
    if (!id) return lang() === 'en' ? 'Bare Hand' : 'Tay Không';
    if (window.I18N && window.I18N.t) {
      const k = `item.${id}`;
      const tr = window.I18N.t(k);
      if (tr !== k) return tr;
    }
    if (FOOD_META[id]) return lang() === 'en' ? FOOD_META[id].enName : FOOD_META[id].vi;
    const defs = getItemDefs();
    if (defs[id] && defs[id].name) return defs[id].name;
    return id;
  }

  function getItemSpriteInfo(id) {
    if (!id) return { file: null, img: null };
    if (window.GAME_ASSETS && window.GAME_ASSETS.getItemSprite) {
      const sp = window.GAME_ASSETS.getItemSprite(id);
      if (sp) return { file: sp.file || null, img: sp.img || null };
    }
    return { file: null, img: null };
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        slots: state.slots.slice(0, SLOT_COUNT),
        activeIndex: state.activeIndex
      }));
    } catch (_) {}
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const d = JSON.parse(raw);
      if (d && Array.isArray(d.slots)) {
        for (let i = 0; i < SLOT_COUNT; i++) {
          state.slots[i] = typeof d.slots[i] === 'string' ? d.slots[i] : null;
        }
        state.activeIndex = Math.max(0, Math.min(SLOT_COUNT - 1, Number(d.activeIndex) || 0));
        state.initialized = true;
        return true;
      }
    } catch (_) {}
    return false;
  }

  // Bootstrap default hotbar from owned weapons/tools/foods if no saved state exists yet
  function bootstrapFromInventory(inv) {
    if (state.initialized || !inv || !Array.isArray(inv.slots)) return;
    state.initialized = true;
    const priorityLists = [WEAPON_IDS, AXE_IDS, PICK_IDS, Object.keys(FOOD_META)];
    let idx = 0;
    for (const list of priorityLists) {
      for (const id of list) {
        if (idx >= SLOT_COUNT) break;
        if (countInv(inv, id) > 0 && !state.slots.includes(id)) {
          state.slots[idx++] = id;
          if (list !== Object.keys(FOOD_META)) break; // Best 1 of each weapon/tool, multiple foods
        }
      }
    }
    save();
  }

  // Clean out slots whose item quantity dropped to 0
  function pruneDepleted(inv) {
    if (!inv) return;
    let changed = false;
    for (let i = 0; i < SLOT_COUNT; i++) {
      const id = state.slots[i];
      if (id && countInv(inv, id) <= 0) {
        state.slots[i] = null;
        changed = true;
      }
    }
    if (changed) save();
  }

  function getActiveItemId() {
    const inv = getInv();
    if (!state.initialized && inv) bootstrapFromInventory(inv);
    pruneDepleted(inv);
    return state.slots[state.activeIndex] || null;
  }

  function getActiveItem(invOverride) {
    const inv = invOverride || getInv();
    if (!state.initialized && inv) bootstrapFromInventory(inv);
    pruneDepleted(inv);
    const id = state.slots[state.activeIndex] || null;
    if (!id) return { id: null, kind: 'bare', qty: 0, img: null, file: null, atk: 0, name: getItemLabel(null) };
    const qty = countInv(inv, id);
    if (qty <= 0) return { id: null, kind: 'bare', qty: 0, img: null, file: null, atk: 0, name: getItemLabel(null) };
    const sp = getItemSpriteInfo(id);
    return {
      id,
      kind: classifyItem(id),
      qty,
      img: sp.img,
      file: sp.file,
      atk: WEAPON_ATK[id] || 0,
      name: getItemLabel(id)
    };
  }

  function getHeldWeaponBonus() {
    const active = getActiveItem();
    return active && active.id ? (WEAPON_ATK[active.id] || 0) : 0;
  }

  function selectSlot(idx, silent = false) {
    const next = ((Number(idx) || 0) % SLOT_COUNT + SLOT_COUNT) % SLOT_COUNT;
    state.activeIndex = next;
    state.bannerBrightT = 2.5;
    save();
    renderDockHotbar(true);
    renderBanner(true);
    if (!silent && window.AudioSFX) window.AudioSFX.play('ui_open');
    if (state.hooks.onHotbarChanged) state.hooks.onHotbarChanged();
  }

  function cycleSlot(delta) {
    selectSlot(state.activeIndex + (delta > 0 ? 1 : -1), true);
  }

  function setSlotItem(idx, itemId) {
    if (idx < 0 || idx >= SLOT_COUNT) return false;
    if (itemId) {
      // If itemId already occupies another slot, swap cleanly!
      const prevIdx = state.slots.indexOf(itemId);
      if (prevIdx !== -1 && prevIdx !== idx) {
        state.slots[prevIdx] = state.slots[idx];
      }
    }
    state.slots[idx] = itemId || null;
    state.bannerBrightT = 2.5;
    save();
    renderDockHotbar(true);
    renderBanner(true);
    if (state.hooks.onHotbarChanged) state.hooks.onHotbarChanged();
    return true;
  }

  function swapSlots(a, b) {
    if (a < 0 || a >= SLOT_COUNT || b < 0 || b >= SLOT_COUNT || a === b) return false;
    const tmp = state.slots[a];
    state.slots[a] = state.slots[b];
    state.slots[b] = tmp;
    state.bannerBrightT = 2.5;
    save();
    renderDockHotbar(true);
    renderBanner(true);
    if (state.hooks.onHotbarChanged) state.hooks.onHotbarChanged();
    return true;
  }

  function clearSlot(idx) {
    if (idx < 0 || idx >= SLOT_COUNT) return false;
    state.slots[idx] = null;
    save();
    renderDockHotbar(true);
    renderBanner(true);
    if (state.hooks.onHotbarChanged) state.hooks.onHotbarChanged();
    return true;
  }

  function assignToFirstEmpty(itemId, selectIfAssigned = false) {
    if (!itemId) return -1;
    const existing = state.slots.indexOf(itemId);
    if (existing !== -1) {
      if (selectIfAssigned) selectSlot(existing, true);
      return existing;
    }
    const emptyIdx = state.slots.indexOf(null);
    if (emptyIdx === -1) return -1;
    state.slots[emptyIdx] = itemId;
    save();
    if (selectIfAssigned) selectSlot(emptyIdx, true);
    else {
      renderDockHotbar(true);
      renderBanner(true);
      if (state.hooks.onHotbarChanged) state.hooks.onHotbarChanged();
    }
    return emptyIdx;
  }

  function autoEquipItem(itemId) {
    if (!itemId || !isAutoEquippable(itemId)) return -1;
    return assignToFirstEmpty(itemId, false);
  }

  // =========================================================================
  // RENDER HELD-ITEM BANNER (above #rpg-action-dock)
  // =========================================================================
  function ensureBanner() {
    if (bannerEl) return bannerEl;
    if (typeof document === 'undefined') return null;
    bannerEl = document.createElement('div');
    bannerEl.id = 'held-item-banner';
    document.body.appendChild(bannerEl);
    return bannerEl;
  }

  function buildBannerParts(item) {
    const isEn = lang() === 'en';
    if (!item || !item.id) {
      return {
        ico: '✋',
        name: isEn ? 'Bare Hand' : 'Tay Không',
        stat: isEn ? 'Base Punch / Forage' : 'Phá bụi / Đấm nhẹ',
        hint: isEn ? '[Left-Click] Use' : '[Chuột Trái] Dùng'
      };
    }
    if (item.kind === 'weapon') {
      return {
        ico: '⚔️',
        name: item.name,
        stat: `ATK +${item.atk}`,
        hint: isEn ? '[Left-Click] Slash' : '[Chuột Trái] Chém'
      };
    }
    if (item.kind === 'axe') {
      return {
        ico: '🪓',
        name: item.name,
        stat: `ATK +${item.atk} • ${isEn ? 'Chop Trees' : 'Chặt cây'}`,
        hint: isEn ? '[Left-Click] Chop' : '[Chuột Trái] Bổ'
      };
    }
    if (item.kind === 'pickaxe') {
      return {
        ico: '⛏️',
        name: item.name,
        stat: `ATK +${item.atk} • ${isEn ? 'Mine Ore' : 'Đào quặng'}`,
        hint: isEn ? '[Left-Click] Mine' : '[Chuột Trái] Đào'
      };
    }
    if (item.kind === 'consumable') {
      const fm = FOOD_META[item.id] || { hp: 15, en: 20, ico: '🍓' };
      return {
        ico: fm.ico,
        name: `${item.name} (×${item.qty})`,
        stat: `+${fm.hp} HP / +${fm.en} ${isEn ? 'Energy' : 'Năng lượng'}`,
        hint: isEn ? '[Left-Click] Eat' : '[Chuột Trái] Ăn'
      };
    }
    return {
      ico: '📦',
      name: `${item.name} (×${item.qty})`,
      stat: isEn ? 'Material' : 'Nguyên liệu',
      hint: isEn ? '[E] Bag / Craft' : '[E] Túi đồ / Chế tạo'
    };
  }

  function renderBanner(force = false) {
    const el = ensureBanner();
    if (!el) return;
    const item = getActiveItem();
    const p = buildBannerParts(item);
    const sig = `${state.activeIndex}|${item.id || ''}|${item.qty}|${lang()}`;
    if (force || sig !== lastBannerSig) {
      lastBannerSig = sig;
      const icoHtml = item.file
        ? `<img class="hb-banner-img" src="${item.file}" alt="" />`
        : `<span class="hb-banner-ico">${p.ico}</span>`;
      el.innerHTML = `${icoHtml}<span class="hb-banner-name">${p.name}</span><span class="hb-banner-sep">•</span><span class="hb-banner-stat">${p.stat}</span><span class="hb-banner-sep">•</span><span class="hb-banner-hint">${p.hint}</span>`;
    }
    el.classList.toggle('dimmed', state.bannerBrightT <= 0);
  }

  // =========================================================================
  // RENDER 8-SLOT HOTBAR INSIDE #rpg-action-dock
  // =========================================================================
  function renderDockHotbar(force = false) {
    const host = (typeof document !== 'undefined') ? document.getElementById('dock-hotbar-8') : null;
    if (!host) return;
    const inv = getInv();
    if (!state.initialized && inv) bootstrapFromInventory(inv);
    pruneDepleted(inv);

    const sigParts = [state.activeIndex, lang()];
    const slotData = [];
    const assetsReady = !!(window.GAME_ASSETS && window.GAME_ASSETS.ready);
    sigParts.push(assetsReady ? '1' : '0');
    for (let i = 0; i < SLOT_COUNT; i++) {
      const id = state.slots[i];
      const qty = id ? countInv(inv, id) : 0;
      const spf = id ? (getItemSpriteInfo(id).file || '') : '';
      sigParts.push(`${id || ''}:${qty}:${spf}`);
      slotData.push({ i, id: qty > 0 ? id : null, qty });
    }
    const sig = sigParts.join('|');
    if (!force && sig === lastRenderSig) return;
    lastRenderSig = sig;

    host.innerHTML = slotData.map(({ i, id, qty }) => {
      const active = (i === state.activeIndex);
      const sp = id ? getItemSpriteInfo(id) : { file: null };
      const lbl = id ? getItemLabel(id) : (lang() === 'en' ? 'Empty' : 'Trống');
      const kbLbl = (window.KEYBINDS && window.KEYBINDS.getLabel) ? window.KEYBINDS.getLabel(`hotbar${i + 1}`) : String(i + 1);
      const imgHtml = sp.file
        ? `<img class="hb-slot-img" src="${sp.file}" alt="${lbl}" />`
        : (id ? `<span class="hb-slot-fallback">◆</span>` : '');
      const qtyHtml = (id && qty > 1) ? `<span class="hb-slot-qty">${qty}</span>` : '';
      const arrowHtml = active ? `<span class="hb-active-arrow">▼</span>` : '';
      return `<button type="button" class="hb-slot ${active ? 'active' : ''} ${id ? 'filled' : 'empty'}" data-hb-idx="${i}" title="[${kbLbl}] ${lbl}">
        ${arrowHtml}
        <span class="hb-slot-num">${kbLbl}</span>
        ${imgHtml}${qtyHtml}
      </button>`;
    }).join('');

    host.querySelectorAll('[data-hb-idx]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.hbIdx);
        const alreadyActive = (idx === state.activeIndex);
        selectSlot(idx);
        if (alreadyActive && document.body.classList.contains('is-mobile')) {
          const it = getActiveItem();
          if (it && it.kind === 'consumable' && window.__GAME_MOBILE_API) {
            window.__GAME_MOBILE_API.triggerAttack(false);
          }
        }
      };
    });
  }

  let _hbLastDisp = '', _hbPollT = 0;
  function update(dt, inZone) {
    if (state.bannerBrightT > 0) {
      state.bannerBrightT = Math.max(0, state.bannerBrightT - dt);
    }
    const el = ensureBanner();
    const disp = inZone ? 'inline-flex' : 'none';
    if (el && disp !== _hbLastDisp) { _hbLastDisp = disp; el.style.display = disp; }
    if (!inZone) return;
    _hbPollT += dt;
    if (_hbPollT >= 0.14) {
      _hbPollT = 0;
      renderDockHotbar(false);
      renderBanner(false);
    }
  }

  load();

  window.HOTBAR_SYSTEM = {
    SLOT_COUNT,
    WEAPON_ATK,
    FOOD_META,
    state,
    load,
    save,
    classifyItem,
    getItemLabel,
    getItemSpriteInfo,
    getActiveItemId,
    getActiveItem,
    getHeldWeaponBonus,
    selectSlot,
    cycleSlot,
    setSlotItem,
    swapSlots,
    clearSlot,
    assignToFirstEmpty,
    autoEquipItem,
    renderDockHotbar,
    renderBanner,
    update,
    registerHooks(h) { state.hooks = Object.assign(state.hooks, h || {}); }
  };
})();
