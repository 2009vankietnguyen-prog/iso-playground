(() => {
  'use strict';

  /**
   * MINECRAFT-INSPIRED HI-BIT RPG INVENTORY & EQUIPMENT UI (inventory_relics_ui.js v6)
   * - Exposes window.HERO_EQUIP (helmet, chest, legs, boots, offhand) persisted to localStorage ('iso_hero_equip_v1').
   * - Top Zone: Paper-Doll Character Sheet (4 Armor slots on left + Hero Doll + Main Hand / Off-Hand on right
   *   + 3 Equipped Relics + HP/MP/Stamina bars & ATK/DEF/CRIT/SPD pills).
   * - Bottom Zone: Full-Width Tabs (BAG 8x2 + aligned Hotbar 1-8 | RELICS | SKILLS | KEY ITEMS)
   *   + 1 Unified Clean Inspector Strip with quick Equip / Use / Skill Bind buttons.
   * - Drag & Drop between Bag <-> Armor/Offhand <-> Hotbar 1-8 <-> Relics, plus Right-Click / Shift-Click auto-equip!
   */

  const EQUIP_STORAGE_KEY = 'iso_hero_equip_v1';

  const EQUIP_META = {
    leather_helmet:   { slot: 'helmet',  hp: 18, def: 0.06, atk: 0,  crit: 0,    spd: 0 },
    iron_helmet:      { slot: 'helmet',  hp: 40, def: 0.12, atk: 0,  crit: 0,    spd: 0 },
    boss_crown:       { slot: 'helmet',  hp: 85, def: 0.15, atk: 12, crit: 0.08, spd: 0.06 },
    leather_armor:    { slot: 'chest',   hp: 25, def: 0.18, atk: 0,  crit: 0,    spd: 0 },
    iron_armor:       { slot: 'chest',   hp: 55, def: 0.28, atk: 0,  crit: 0,    spd: 0 },
    leather_leggings: { slot: 'legs',    hp: 20, def: 0.07, atk: 0,  crit: 0,    spd: 0 },
    iron_leggings:    { slot: 'legs',    hp: 45, def: 0.14, atk: 0,  crit: 0,    spd: 0 },
    swift_boots:      { slot: 'boots',   hp: 15, def: 0.06, atk: 0,  crit: 0,    spd: 0.14 },
    hunter_boots:     { slot: 'boots',   hp: 30, def: 0.10, atk: 0,  crit: 0.03, spd: 0.20 },
    crystal_shield:   { slot: 'offhand', hp: 60, def: 0.18, atk: 0,  crit: 0.05, spd: 0 },
    brass_lantern:    { slot: 'offhand', hp: 10, def: 0.02, atk: 0,  crit: 0.05, spd: 0 },
    torch:            { slot: 'offhand', hp: 5,  def: 0.00, atk: 2,  crit: 0.02, spd: 0 }
  };

  const ARMOR_SLOTS_DEF = [
    { key: 'helmet', ico: '🪖', vi: 'Mũ',   en: 'Helm'  },
    { key: 'chest',  ico: '🦺', vi: 'Giáp', en: 'Chest' },
    { key: 'legs',   ico: '👖', vi: 'Quần', en: 'Legs'  },
    { key: 'boots',  ico: '🥾', vi: 'Giày', en: 'Boots' }
  ];

  const RELIC_ACCENT = {
    wind_claw:       { slot: 'accent-emerald',   text: 'col-emerald' },
    hunter_boots:    { slot: 'accent-emerald',   text: 'col-emerald' },
    golem_heart:     { slot: 'accent-emerald',   text: 'col-emerald' },
    bramble_crown:   { slot: 'accent-emerald',   text: 'col-emerald' },
    storm_stone:     { slot: 'accent-lightning', text: 'col-lightning' },
    cyber_prism:     { slot: 'accent-lightning', text: 'col-lightning' },
    glacial_sigil:   { slot: 'accent-lightning', text: 'col-lightning' },
    soul_ring:       { slot: 'accent-crimson',   text: 'col-crimson' },
    ember_charm:     { slot: 'accent-crimson',   text: 'col-crimson' },
    thorn_plate:     { slot: 'accent-crimson',   text: 'col-crimson' },
    firefly_lantern: { slot: 'accent-amber',     text: 'col-amber' },
    rogue_band:      { slot: 'accent-amber',     text: 'col-amber' }
  };

  const CONSUMABLES = {
    forest_berry:   { hp: 14, en: 22, sta: 12, mp: 0 },
    berries:        { hp: 14, en: 22, sta: 12, mp: 0 },
    bread:          { hp: 30, en: 48, sta: 20, mp: 0 },
    apple_pie:      { hp: 45, en: 65, sta: 30, mp: 10 },
    koi_fish:       { hp: 20, en: 30, sta: 15, mp: 5 },
    roasted_fish:   { hp: 52, en: 70, sta: 32, mp: 10 },
    herb_soup:      { hp: 60, en: 78, sta: 35, mp: 15 },
    herbal_soup:    { hp: 60, en: 78, sta: 35, mp: 15 },
    hp_potion:      { hp: 65, en: 10, sta: 10, mp: 0 },
    mana_potion:    { hp: 15, en: 45, sta: 20, mp: 65 },
    stamina_potion: { hp: 10, en: 35, sta: 85, mp: 10 }
  };

  const GEM_SVG = `<svg viewBox="0 0 18 18" width="18" height="18" shape-rendering="crispEdges">
    <polygon points="9,0 18,9 9,18 0,9" fill="#110e1c"/>
    <polygon points="9,2 16,9 9,16 2,9" fill="#d6a25e"/>
    <polygon points="9,4 14,9 9,14 4,9" fill="#2c7a78"/>
    <polygon points="9,4 14,9 9,9 4,9" fill="#5cd6c8"/>
    <rect x="7" y="6" width="2" height="2" fill="#d2fff9"/>
  </svg>`;

  // =========================================================================
  // HERO EQUIPMENT STATE (window.HERO_EQUIP)
  // =========================================================================
  const equipState = {
    slots: { helmet: null, chest: null, legs: null, boots: null, offhand: null }
  };

  function loadEquip() {
    try {
      const raw = localStorage.getItem(EQUIP_STORAGE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        for (const k of Object.keys(equipState.slots)) {
          if (typeof d[k] === 'string' && EQUIP_META[d[k]]) equipState.slots[k] = d[k];
        }
      }
    } catch (_) {}
  }

  function saveEquip() {
    try {
      localStorage.setItem(EQUIP_STORAGE_KEY, JSON.stringify(equipState.slots));
    } catch (_) {}
  }

  function getEquipStats() {
    let hpBonus = 0, defReduction = 0, atkBonus = 0, critBonus = 0, speedBonus = 0;
    for (const k of Object.keys(equipState.slots)) {
      const id = equipState.slots[k];
      const m = id && EQUIP_META[id];
      if (!m) continue;
      hpBonus += m.hp || 0;
      defReduction += m.def || 0;
      atkBonus += m.atk || 0;
      critBonus += m.crit || 0;
      speedBonus += m.spd || 0;
    }
    return {
      hpBonus,
      defReduction: Math.min(0.75, defReduction),
      atkBonus,
      critBonus,
      speedBonus
    };
  }

  loadEquip();
  window.HERO_EQUIP = {
    META: EQUIP_META,
    slots: equipState.slots,
    load: loadEquip,
    save: saveEquip,
    getStats: getEquipStats,
    getSlotForItem: (id) => (EQUIP_META[id] ? EQUIP_META[id].slot : null)
  };

  // =========================================================================
  // MODAL STATE
  // =========================================================================
  const state = {
    mounted: false,
    open: false,
    activeTab: 'bag',          // 'bag' | 'relics' | 'skills' | 'key'
    selectedKind: 'bag',       // 'bag' | 'equip' | 'mainhand' | 'relic_eq' | 'relic' | 'skill' | 'key'
    selectedIdx: 0,
    selectedKey: null,         // slotKey or relicId
    targetSkillSlot: 0,
    deleteArmKey: null,
    deleteArmTimer: null,
    hooks: {}
  };

  function getUnlockedBagSlots() {
    if (window.RPG_SYSTEMS && window.RPG_SYSTEMS.getMaxBagSlots) {
      return window.RPG_SYSTEMS.getMaxBagSlots();
    }
    return 24;
  }

  function isValuableItem(id) {
    if (!id) return false;
    if (EQUIP_META[id]) return true;
    const defs = getItemDefs();
    const cat = defs[id] ? defs[id].category : '';
    if (cat === 'Weapon' || cat === 'Armor' || cat === 'Rare' || cat === 'Tool') return true;
    if (window.HOTBAR_SYSTEM && window.HOTBAR_SYSTEM.classifyItem(id) === 'weapon') return true;
    return false;
  }

  function deleteBagSlot(bagIdx, deleteAll = false, skipConfirm = false) {
    const inv = getInv();
    if (!inv || !Array.isArray(inv.slots)) return false;
    const sl = inv.slots[bagIdx];
    if (!sl) return false;

    const armKey = `${bagIdx}:${deleteAll ? 'all' : '1'}:${sl.id}`;
    if (!skipConfirm && isValuableItem(sl.id) && state.deleteArmKey !== armKey) {
      state.deleteArmKey = armKey;
      clearTimeout(state.deleteArmTimer);
      state.deleteArmTimer = setTimeout(() => { state.deleteArmKey = null; if (state.open) renderInspector(); }, 3500);
      if (state.hooks.showToast) {
        state.hooks.showToast(
          isEnLang() ? '⚠ Confirm Delete' : '⚠ Xác Nhận Xóa Đồ Quý',
          isEnLang() ? 'Click Delete again within 3.5s to confirm!' : 'Bấm Xóa thêm 1 lần nữa trong 3.5s để xác nhận!'
        );
      }
      renderInspector();
      return false;
    }

    state.deleteArmKey = null;
    clearTimeout(state.deleteArmTimer);
    const defs = getItemDefs();
    const nm = getItemDisplayName(sl.id, defs[sl.id]);
    const removedQty = deleteAll ? sl.qty : 1;

    if (deleteAll || sl.qty <= 1) {
      inv.slots[bagIdx] = null;
    } else {
      sl.qty -= 1;
    }
    if (state.hooks.onInventoryChanged) state.hooks.onInventoryChanged();
    if (window.HOTBAR_SYSTEM && window.HOTBAR_SYSTEM.renderDockHotbar) window.HOTBAR_SYSTEM.renderDockHotbar(true);
    if (window.AudioSFX) window.AudioSFX.play('ui_close');
    if (state.hooks.showToast) {
      state.hooks.showToast(
        isEnLang() ? `🗑 Deleted ${nm}` : `🗑 Đã xóa ${nm}`,
        `-${removedQty} ${nm}`
      );
    }
    render();
    return true;
  }

  let modalEl = null;

  function fmtStat(n) {
    const v = Math.max(0, Math.round(n || 0));
    if (v >= 1e15) return (v / 1e15).toFixed(2).replace(/\.00$/, '') + 'Qa';
    if (v >= 1e12) return (v / 1e12).toFixed(1).replace(/\.0$/, '') + 'T';
    if (v >= 1e9)  return (v / 1e9).toFixed(2).replace(/\.00$/, '') + 'B';
    if (v >= 1e6)  return (v / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    if (v >= 1e4)  return (v / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    return String(v);
  }

  function lang() {
    return (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
  }
  function isEnLang() { return lang() === 'en'; }
  function tr(key, params) {
    if (window.I18N && window.I18N.t) return window.I18N.t(key, params);
    return key;
  }
  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getInv() { return state.hooks.getInventory ? state.hooks.getInventory() : null; }
  function getItemDefs() { return state.hooks.getItemDefs ? state.hooks.getItemDefs() : {}; }
  function getItemIcons() { return state.hooks.getItemIcons ? state.hooks.getItemIcons() : {}; }

  function countItem(id) {
    const inv = getInv();
    if (!inv || !Array.isArray(inv.slots)) return 0;
    let total = 0;
    for (const s of inv.slots) { if (s && s.id === id) total += s.qty || 0; }
    return total;
  }

  function addItemBackToBag(itemId, qty = 1, preferredIdx = -1) {
    const inv = getInv();
    if (!inv || !Array.isArray(inv.slots) || !itemId) return false;
    if (preferredIdx >= 0 && preferredIdx < inv.slots.length && !inv.slots[preferredIdx]) {
      inv.slots[preferredIdx] = { id: itemId, qty };
      return true;
    }
    for (let i = 0; i < inv.slots.length; i++) {
      if (inv.slots[i] && inv.slots[i].id === itemId) {
        inv.slots[i].qty += qty;
        return true;
      }
    }
    for (let i = 0; i < inv.slots.length; i++) {
      if (!inv.slots[i]) {
        inv.slots[i] = { id: itemId, qty };
        return true;
      }
    }
    return false;
  }

  function consumeOne(slotIdx) {
    const inv = getInv();
    if (!inv || !Array.isArray(inv.slots)) return false;
    const sl = inv.slots[slotIdx];
    if (!sl || sl.qty <= 0) return false;
    sl.qty -= 1;
    if (sl.qty <= 0) inv.slots[slotIdx] = null;
    if (state.hooks.onInventoryChanged) state.hooks.onInventoryChanged();
    return true;
  }

  function equipFromBagSlot(bagIdx, forcedSlotKey = null) {
    const inv = getInv();
    if (!inv || !Array.isArray(inv.slots)) return false;
    const sl = inv.slots[bagIdx];
    if (!sl) return false;
    const meta = EQUIP_META[sl.id];
    if (!meta) return false;
    const targetSlot = forcedSlotKey || meta.slot;
    if (targetSlot !== meta.slot) {
      if (state.hooks.showToast) {
        state.hooks.showToast(
          isEnLang() ? 'Wrong Equipment Slot' : 'Sai ô trang bị!',
          isEnLang() ? `This item belongs in the ${meta.slot.toUpperCase()} slot.` : `Món này chỉ lắp được vào ô ${meta.slot.toUpperCase()}.`
        );
      }
      return false;
    }
    const prevId = equipState.slots[targetSlot];
    const itemId = sl.id;
    sl.qty -= 1;
    if (sl.qty <= 0) inv.slots[bagIdx] = null;
    equipState.slots[targetSlot] = itemId;
    if (prevId) addItemBackToBag(prevId, 1, bagIdx);
    saveEquip();
    if (state.hooks.onInventoryChanged) state.hooks.onInventoryChanged();
    if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.refreshHud) window.SURVIVAL_REBUILD.refreshHud(true);
    if (window.AudioSFX) window.AudioSFX.play('pickup');
    if (state.hooks.showToast) {
      const defs = getItemDefs();
      const nm = getItemDisplayName(itemId, defs[itemId]);
      state.hooks.showToast(isEnLang() ? `🛡 Equipped ${nm}` : `🛡 Đã mặc ${nm}`, '');
    }
    return true;
  }

  function unequipBodySlot(slotKey, targetBagIdx = -1) {
    const id = equipState.slots[slotKey];
    if (!id) return false;
    if (!addItemBackToBag(id, 1, targetBagIdx)) {
      if (state.hooks.showToast) {
        state.hooks.showToast(isEnLang() ? '🎒 Bag is Full!' : '🎒 Túi đồ đã đầy!', isEnLang() ? 'Free 1 slot to unequip.' : 'Cần trống 1 ô túi để tháo đồ.');
      }
      return false;
    }
    equipState.slots[slotKey] = null;
    saveEquip();
    if (state.hooks.onInventoryChanged) state.hooks.onInventoryChanged();
    if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.refreshHud) window.SURVIVAL_REBUILD.refreshHud(true);
    if (window.AudioSFX) window.AudioSFX.play('ui_close');
    return true;
  }

  function getItemDisplayName(id, def) {
    const k = `item.${id}`;
    const translated = tr(k);
    if (translated !== k) return translated;
    return (def && def.name) ? def.name : id;
  }

  function getItemSpriteSrc(itemId) {
    const assets = window.GAME_ASSETS;
    if (assets && assets.getItemSprite) {
      const sp = assets.getItemSprite(itemId);
      if (sp && sp.file) return sp.file;
    }
    return null;
  }

  function getRelicSpriteSrc(relicId) {
    const assets = window.GAME_ASSETS;
    if (assets && assets.getRelicSprite) {
      const sp = assets.getRelicSprite(relicId);
      if (sp && sp.file) return sp.file;
    }
    return null;
  }

  function renderIconInto(container, itemId, isRelic = false) {
    container.innerHTML = '';
    const src = isRelic ? getRelicSpriteSrc(itemId) : getItemSpriteSrc(itemId);
    if (src) {
      const img = document.createElement('img');
      img.src = src;
      img.alt = itemId || '';
      container.appendChild(img);
      return;
    }
    const icons = getItemIcons();
    if (!isRelic && icons[itemId]) {
      const c = document.createElement('canvas');
      c.width = 48; c.height = 48;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(icons[itemId], 0, 0, 48, 48);
      container.appendChild(c);
    }
  }

  function computeHeroStats() {
    const surv = window.SURVIVAL_REBUILD;
    const rpg = window.RPG_SYSTEMS;
    const rel = window.RELICS_SYSTEM;
    const lvSys = window.LEVEL_SYSTEM;
    const hs = window.HERO_SKILLS;
    const eqSt = getEquipStats();

    const maxHp = surv && surv.getMaxHp ? surv.getMaxHp() : 100;
    const hp = surv && surv.state ? Math.min(maxHp, Math.round(surv.state.hp)) : maxHp;
    const maxMp = hs && hs.getMaxMana ? hs.getMaxMana() : 100;
    const mp = hs && hs.state ? Math.min(maxMp, Math.round(hs.state.mana)) : maxMp;
    const maxSta = surv && surv.getMaxStamina ? surv.getMaxStamina() : 100;
    const stamina = surv && surv.state ? Math.min(maxSta, Math.round(surv.state.stamina)) : maxSta;

    const level = (lvSys && lvSys.state) ? lvSys.state.level : 1;
    const totalAtk = surv && surv.getAttackDamage ? surv.getAttackDamage() : 10;
    const defPct = Math.round((surv && surv.getArmorReduction ? surv.getArmorReduction() : eqSt.defReduction) * 100);

    const baseCrit = 10;
    const relCrit = rel && rel.getCritChanceBonus ? rel.getCritChanceBonus() : 0;
    const lvCrit = lvSys && lvSys.getBonusCrit ? lvSys.getBonusCrit() : 0;
    const totalCrit = baseCrit + Math.round((relCrit + lvCrit + eqSt.critBonus) * 100);

    const shopSpd = rpg && rpg.getSpeedMul ? rpg.getSpeedMul() : 1.0;
    const relSpd = rel && rel.getSpeedMultiplier ? rel.getSpeedMultiplier() : 1.0;
    const lvSpd = lvSys && lvSys.getSpeedMul ? lvSys.getSpeedMul() : 1.0;
    const totalSpdPct = Math.round(shopSpd * relSpd * lvSpd * (1 + eqSt.speedBonus) * 100);

    const gold = rpg && rpg.state ? (rpg.state.gold || 0) : 0;
    const dust = countItem('starlight_dust') + countItem('neon_core') + countItem('ice_shard');

    return { hp, maxHp, mp, maxMp, stamina, maxSta, level, totalAtk, defPct, totalCrit, totalSpdPct, gold, dust };
  }

  function buildKeyItemsList() {
    const items = [];
    const rpg = window.RPG_SYSTEMS;
    const isEn = isEnLang();
    const biomes = ['MEADOW', 'WOODS', 'CYBER', 'PYRAMID', 'FROST', 'FOUNDRY'];
    if (rpg && rpg.state && rpg.state.shards) {
      for (const bk of biomes) {
        if (rpg.state.shards[bk]) {
          items.push({
            id: `shard_${bk}`, name: tr(`shard.${bk}`), cat: 'Key', qty: 1, rarity: 'epic',
            sprite: 'assets/items/astrolabe_shard.png', desc: tr('inv.key_shard_desc')
          });
        }
      }
    }
    const inv = getInv();
    const defs = getItemDefs();
    const keyIds = new Set(['dungeon_key', 'ancient_key', 'ancient_relic', 'ancient_leaf']);
    if (inv && Array.isArray(inv.slots)) {
      for (const sl of inv.slots) {
        if (sl && keyIds.has(sl.id)) {
          const def = defs[sl.id];
          items.push({
            id: sl.id, name: getItemDisplayName(sl.id, def), cat: 'Key', qty: sl.qty,
            rarity: 'rare', sprite: getItemSpriteSrc(sl.id),
            desc: (def && def.desc) ? def.desc : (isEn ? 'Special progression artifact.' : 'Vật phẩm đặc biệt.')
          });
        }
      }
    }
    return items.slice(0, 16);
  }

  // =========================================================================
  // MOUNT DOM (CLEAN MINECRAFT PAPER-DOLL TOP + FULL-WIDTH STORAGE BOTTOM)
  // =========================================================================
  function ensureMounted() {
    modalEl = document.getElementById('inventory-modal');
    if (!modalEl) return false;
    if (state.mounted && modalEl.querySelector('.ir-mc-top')) return true;

    modalEl.className = 'ir-modal';
    modalEl.innerHTML = `
      <div class="ir-window" role="dialog" aria-modal="true">
        <div class="ir-gem ir-gem-tl">${GEM_SVG}</div>
        <div class="ir-gem ir-gem-tr">${GEM_SVG}</div>
        <div class="ir-gem ir-gem-bl">${GEM_SVG}</div>
        <div class="ir-gem ir-gem-br">${GEM_SVG}</div>

        <div class="ir-ribbon-wrap">
          <div class="ir-ribbon-outer">
            <div class="ir-ribbon-inner">
              <span class="ir-ribbon-diamond">◆</span>
              <span class="ir-ribbon-title" id="ir-ribbon-title">TÚI ĐỒ &amp; TRANG BỊ</span>
              <span class="ir-ribbon-diamond">◆</span>
            </div>
          </div>
        </div>

        <div class="ir-top-bar">
          <span class="ir-top-title-hint" id="ir-top-hint">✦ TRANG BỊ TRÊN NGƯỜI &amp; CHỈ SỐ HERO</span>
          <div class="ir-top-right">
            <div class="ir-curr-pill gold"><img src="assets/items/gold_pouch.png" alt="G" /><span id="ir-gold-val">0 G</span></div>
            <div class="ir-curr-pill dust"><img src="assets/items/starlight_dust.png" alt="★" /><span id="ir-dust-val">0 ★</span></div>
            <button type="button" class="ir-close-btn" id="ir-close-btn">[ESC] ĐÓNG</button>
          </div>
        </div>

        <!-- TOP ZONE: MINECRAFT PAPER-DOLL + RELICS + LIVE STATS -->
        <div class="ir-mc-top">
          <div class="ir-mc-doll-cluster">
            <div class="ir-armor-col" id="ir-armor-col"></div>
            <div class="ir-hero-doll-box">
              <div class="ir-hero-doll-stage">
                <img class="ir-hero-doll-img" id="ir-portrait-img" src="assets/characters/hero_sw_0.png" alt="Hero" />
                <div class="ir-hero-pedestal"></div>
                <div class="ir-hero-gear-pips" id="ir-gear-pips"></div>
              </div>
              <div class="ir-hero-lv-tag" id="ir-hero-lv">HERO · CẤP 1</div>
              <div class="ir-hero-hold-tag" id="ir-holding-label">Tay Không</div>
            </div>
            <div class="ir-hand-col" id="ir-hand-col"></div>
          </div>

          <div class="ir-mc-right-info">
            <div>
              <div class="ir-mini-sec-head">
                <span id="ir-lbl-eq-relics">✦ DI VẬT TRANG BỊ (0/3)</span>
                <span style="font-size:9px;color:#9e91ba;" id="ir-lbl-relic-tip">Click để tháo</span>
              </div>
              <div class="ir-relic-row-3" id="ir-equipped-grid"></div>
            </div>

            <div class="ir-bars-compact">
              <div class="ir-bar-row">
                <span class="ir-bar-lbl">❤ HP</span>
                <div class="ir-bar-track"><div class="ir-bar-fill hp" id="ir-hp-fill"></div><span class="ir-bar-val" id="ir-hp-val">100/100</span></div>
              </div>
              <div class="ir-bar-row">
                <span class="ir-bar-lbl">💧 MP</span>
                <div class="ir-bar-track"><div class="ir-bar-fill mp" id="ir-mp-fill"></div><span class="ir-bar-val" id="ir-mp-val">100/100</span></div>
              </div>
              <div class="ir-bar-row">
                <span class="ir-bar-lbl">⚡ STA</span>
                <div class="ir-bar-track"><div class="ir-bar-fill sta" id="ir-sta-fill"></div><span class="ir-bar-val" id="ir-sta-val">100/100</span></div>
              </div>
            </div>

            <div class="ir-stat-chips">
              <div class="ir-stat-chip"><span class="ir-stat-chip-k">⚔ CÔNG</span><span class="ir-stat-chip-v" id="ir-val-atk">10</span></div>
              <div class="ir-stat-chip"><span class="ir-stat-chip-k">🛡 GIÁP</span><span class="ir-stat-chip-v" id="ir-val-def">0%</span></div>
              <div class="ir-stat-chip"><span class="ir-stat-chip-k">✦ CHÍ MẠNG</span><span class="ir-stat-chip-v" id="ir-val-crit">10%</span></div>
              <div class="ir-stat-chip"><span class="ir-stat-chip-k">» TỐC ĐỘ</span><span class="ir-stat-chip-v" id="ir-val-spd">100%</span></div>
            </div>
          </div>
        </div>

        <!-- BOTTOM ZONE: TABS + FULL-WIDTH STORAGE + HOTBAR 1-8 + INSPECTOR -->
        <div class="ir-mc-bottom">
          <div class="ir-tabs-bar">
            <div class="ir-tabs" id="ir-tabs">
              <button type="button" class="ir-tab active" data-tab="bag" id="ir-tab-bag">🎒 TÚI ĐỒ</button>
              <button type="button" class="ir-tab" data-tab="relics" id="ir-tab-relics">✦ DI VẬT</button>
              <button type="button" class="ir-tab" data-tab="skills" id="ir-tab-skills">⚡ KỸ NĂNG</button>
              <button type="button" class="ir-tab" data-tab="key" id="ir-tab-key">🗝 VẬT PHẨM KHÓA</button>
            </div>
            <div class="ir-bag-tools" id="ir-bag-tools">
              <button type="button" class="ir-stash-btn" id="ir-stash-btn" title="Mở Rương Kho Cất Đồ 24 Ô">📦 Kho Đồ</button>
              <div class="ir-trash-zone" id="ir-trash-zone" data-trash-zone="1" title="Kéo thả vật phẩm vào đây để xóa nhanh">🗑 Kéo Xóa</div>
              <button type="button" class="ir-sort-btn" id="ir-sort-btn">⇅ Sắp xếp gọn</button>
            </div>
          </div>

          <div class="ir-storage-box" id="ir-storage-box"></div>

          <div class="ir-inspector" id="ir-inspector">
            <div class="ir-insp-left">
              <div class="ir-insp-icon" id="ir-insp-icon"></div>
              <div class="ir-insp-body">
                <div class="ir-insp-head">
                  <span class="ir-detail-name" id="ir-item-name">—</span>
                  <span class="ir-cat-pill" id="ir-item-cat">—</span>
                  <span class="ir-qty-pill" id="ir-item-qty"></span>
                </div>
                <div class="ir-detail-desc" id="ir-item-desc"></div>
              </div>
            </div>
            <div class="ir-insp-actions" id="ir-insp-actions"></div>
          </div>
        </div>

        <div class="ir-footer-bar" id="ir-footer-bar"></div>
      </div>
    `;

    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl) {
        if (state.hooks.onClose) state.hooks.onClose();
        else close();
      }
    });
    modalEl.addEventListener('contextmenu', (e) => e.preventDefault());
    modalEl.querySelector('#ir-close-btn').onclick = () => {
      if (state.hooks.onClose) state.hooks.onClose();
      else close();
    };
    modalEl.querySelector('#ir-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.ir-tab');
      if (!btn) return;
      const tab = btn.dataset.tab;
      if (tab && tab !== state.activeTab) {
        state.activeTab = tab;
        state.selectedKind = tab === 'bag' ? 'bag' : (tab === 'relics' ? 'relic' : (tab === 'skills' ? 'skill' : 'key'));
        state.selectedIdx = 0;
        if (window.AudioSFX) window.AudioSFX.play('ui_open');
        render();
      }
    });
    modalEl.querySelector('#ir-sort-btn').onclick = () => sortBagInventory();
    const stashBtn = modalEl.querySelector('#ir-stash-btn');
    if (stashBtn) stashBtn.onclick = () => {
      close();
      if (window.RPG_SYSTEMS && window.RPG_SYSTEMS.openStashModal) window.RPG_SYSTEMS.openStashModal();
    };
    const trashBtn = modalEl.querySelector('#ir-trash-zone');
    if (trashBtn) trashBtn.onclick = () => {
      if (state.selectedKind === 'bag') deleteBagSlot(state.selectedIdx, false, false);
    };

    state.mounted = true;
    return true;
  }

  // =========================================================================
  // SMART BAG SORT & DRAG-AND-DROP ENGINE
  // =========================================================================
  function getSortRank(id, defs) {
    if (EQUIP_META[id]) return 1;
    const hb = window.HOTBAR_SYSTEM;
    const k = hb ? hb.classifyItem(id) : 'material';
    if (k === 'weapon') return 2;
    if (k === 'axe' || k === 'pickaxe') return 3;
    if (k === 'consumable') return 4;
    if (id && (id.startsWith('relic_') || (defs[id] && defs[id].category === 'Rare'))) return 5;
    return 6;
  }

  function sortBagInventory() {
    const inv = getInv();
    if (!inv || !Array.isArray(inv.slots)) return;
    const defs = getItemDefs();
    const merged = new Map();
    for (const sl of inv.slots) {
      if (!sl || !sl.id || !(sl.qty > 0)) continue;
      merged.set(sl.id, (merged.get(sl.id) || 0) + sl.qty);
    }
    const sorted = Array.from(merged.entries())
      .map(([id, qty]) => ({ id, qty }))
      .sort((a, b) => {
        const ra = getSortRank(a.id, defs), rb = getSortRank(b.id, defs);
        return ra !== rb ? ra - rb : a.id.localeCompare(b.id);
      });
    const cap = Math.min(inv.slots.length || 32, getUnlockedBagSlots());
    for (let i = 0; i < cap; i++) inv.slots[i] = sorted[i] || null;
    if (state.hooks.onInventoryChanged) state.hooks.onInventoryChanged();
    if (window.AudioSFX) window.AudioSFX.play('pickup');
    render();
  }

  let dragCtx = null;

  function beginDrag(e, payload, spriteSrc) {
    if (e.button !== 0 || e.shiftKey) return;
    dragCtx = { ...payload, spriteSrc, startX: e.clientX, startY: e.clientY, active: false, ghostEl: null };
  }

  window.addEventListener('mousemove', (e) => {
    if (!dragCtx) return;
    if (!dragCtx.active) {
      if (Math.hypot(e.clientX - dragCtx.startX, e.clientY - dragCtx.startY) < 6) return;
      dragCtx.active = true;
      const g = document.createElement('div');
      g.className = 'ir-drag-ghost';
      g.innerHTML = dragCtx.spriteSrc ? `<img src="${dragCtx.spriteSrc}" alt="" />` : `<span>◆</span>`;
      document.body.appendChild(g);
      dragCtx.ghostEl = g;
    }
    if (dragCtx.ghostEl) {
      dragCtx.ghostEl.style.left = `${e.clientX}px`;
      dragCtx.ghostEl.style.top = `${e.clientY}px`;
    }
  });

  window.addEventListener('mouseup', (e) => {
    if (!dragCtx) return;
    const d = dragCtx;
    dragCtx = null;
    if (d.ghostEl) d.ghostEl.remove();
    if (!d.active) return;

    const target = document.elementFromPoint(e.clientX, e.clientY);
    if (!target) return;
    const trashEl = target.closest('[data-trash-zone]');
    const hbEl = target.closest('[data-modal-hb]');
    const bagEl = target.closest('[data-bag-idx]');
    if (d.kind === 'bag' && trashEl) {
      deleteBagSlot(d.idx, true, false);
      return;
    }
    const eqBodyEl = target.closest('[data-body-slot]');
    const mainHandEl = target.closest('[data-mainhand-slot]');
    const relEqEl = target.closest('[data-eq-relic-slot]');
    const inv = getInv();
    const hb = window.HOTBAR_SYSTEM;

    if (d.kind === 'bag' && eqBodyEl) {
      equipFromBagSlot(d.idx, eqBodyEl.dataset.bodySlot);
      render();
    } else if (d.kind === 'equip' && bagEl) {
      unequipBodySlot(d.slotKey, Number(bagEl.dataset.bagIdx));
      render();
    } else if (d.kind === 'bag' && mainHandEl && hb) {
      hb.setSlotItem(hb.state.activeIndex, d.itemId);
      if (window.AudioSFX) window.AudioSFX.play('pickup');
      render();
    } else if (d.kind === 'bag' && hbEl && hb) {
      hb.setSlotItem(Number(hbEl.dataset.modalHb), d.itemId);
      if (window.AudioSFX) window.AudioSFX.play('pickup');
      render();
    } else if (d.kind === 'hotbar' && hbEl && hb) {
      hb.swapSlots(d.idx, Number(hbEl.dataset.modalHb));
      if (window.AudioSFX) window.AudioSFX.play('pickup');
      render();
    } else if (d.kind === 'hotbar' && bagEl && hb) {
      hb.clearSlot(d.idx);
      if (window.AudioSFX) window.AudioSFX.play('ui_close');
      render();
    } else if (d.kind === 'bag' && bagEl && inv && Array.isArray(inv.slots)) {
      const bIdx = Number(bagEl.dataset.bagIdx);
      if (bIdx !== d.idx) {
        const tmp = inv.slots[bIdx];
        inv.slots[bIdx] = inv.slots[d.idx];
        inv.slots[d.idx] = tmp;
        if (state.hooks.onInventoryChanged) state.hooks.onInventoryChanged();
        if (window.AudioSFX) window.AudioSFX.play('pickup');
        render();
      }
    } else if (d.kind === 'relic' && relEqEl && window.RELICS_SYSTEM) {
      const rel = window.RELICS_SYSTEM;
      if (rel.state && rel.state.owned && rel.state.owned[d.itemId]) {
        const rSlot = Number(relEqEl.dataset.eqRelicSlot);
        const eq = rel.state.equipped;
        const prev = eq.indexOf(d.itemId);
        if (prev !== -1) eq[prev] = null;
        eq[rSlot] = d.itemId;
        if (rel.save) rel.save();
        if (window.AudioSFX) window.AudioSFX.play('pickup');
        render();
      }
    }
  });

  // =========================================================================
  // RENDER TOP PAPER-DOLL + RELICS + STATS
  // =========================================================================
  function renderTopCharacterSheet() {
    const isEn = isEnLang();
    const defs = getItemDefs();
    const st = computeHeroStats();

    // Header & currency
    modalEl.querySelector('#ir-ribbon-title').textContent = isEn ? 'INVENTORY & EQUIPMENT' : 'TÚI ĐỒ & TRANG BỊ';
    modalEl.querySelector('#ir-top-hint').textContent = isEn ? '✦ CHARACTER PAPER-DOLL & LIVE STATS' : '✦ TRANG BỊ TRÊN NGƯỜI & CHỈ SỐ HERO';
    modalEl.querySelector('#ir-close-btn').textContent = isEn ? '[ESC] CLOSE' : '[ESC] ĐÓNG';
    modalEl.querySelector('#ir-gold-val').textContent = `${st.gold} G`;
    modalEl.querySelector('#ir-dust-val').textContent = `${st.dust} ★`;

    // Portrait & holding
    const portraitEl = modalEl.querySelector('#ir-portrait-img');
    if (portraitEl && window.GAME_ASSETS && window.GAME_ASSETS.getHeroPortraitFile) {
      const pFile = window.GAME_ASSETS.getHeroPortraitFile();
      if (portraitEl.getAttribute('src') !== pFile) portraitEl.setAttribute('src', pFile);
    }
    modalEl.querySelector('#ir-hero-lv').textContent = isEn ? `HERO · LV. ${st.level}` : `HERO · CẤP ${st.level}`;
    const activeItem = window.HOTBAR_SYSTEM ? window.HOTBAR_SYSTEM.getActiveItem() : null;
    modalEl.querySelector('#ir-holding-label').textContent = activeItem ? activeItem.name : (isEn ? 'Bare Hand' : 'Tay Không');

    // Gear pips under hero (5 pips: Helmet, Chest, Legs, Boots, Off-hand)
    const pipsEl = modalEl.querySelector('#ir-gear-pips');
    pipsEl.innerHTML = ['helmet', 'chest', 'legs', 'boots', 'offhand']
      .map((k) => `<span class="ir-gear-pip ${equipState.slots[k] ? 'on' : ''}"></span>`).join('');

    // 4 Vertical Minecraft Armor Slots
    const armorCol = modalEl.querySelector('#ir-armor-col');
    armorCol.innerHTML = '';
    for (const as of ARMOR_SLOTS_DEF) {
      const eqId = equipState.slots[as.key];
      const slotEl = document.createElement('div');
      slotEl.className = 'ir-eq-slot-mc' + (eqId ? ' filled' : '') + (state.selectedKind === 'equip' && state.selectedKey === as.key ? ' selected' : '');
      slotEl.dataset.bodySlot = as.key;
      slotEl.title = eqId
        ? `${getItemDisplayName(eqId, defs[eqId])} (${isEn ? 'Right-click to unequip' : 'Chuột phải để tháo'})`
        : `${isEn ? as.en : as.vi} (${isEn ? 'Drag or Right-click gear to equip' : 'Kéo hoặc Chuột phải giáp để mặc'})`;

      if (eqId) {
        renderIconInto(slotEl, eqId, false);
        const tag = document.createElement('span');
        tag.className = 'ir-eq-corner-tag';
        tag.textContent = isEn ? as.en.slice(0, 2).toUpperCase() : as.vi;
        slotEl.appendChild(tag);
        slotEl.onmousedown = (e) => beginDrag(e, { kind: 'equip', slotKey: as.key, itemId: eqId }, getItemSpriteSrc(eqId));
      } else {
        slotEl.innerHTML = `<div class="ir-eq-ghost"><span class="ir-eq-ghost-ico">${as.ico}</span><span class="ir-eq-ghost-txt">${isEn ? as.en : as.vi}</span></div>`;
      }

      slotEl.onclick = () => {
        state.selectedKind = 'equip';
        state.selectedKey = as.key;
        renderInspector();
        renderTopCharacterSheet();
      };
      slotEl.oncontextmenu = (e) => {
        e.preventDefault();
        if (eqId) { unequipBodySlot(as.key); render(); }
      };
      armorCol.appendChild(slotEl);
    }

    // 2 Hand Slots right beside Hero Doll: Main Hand (Hotbar Active) + Off-Hand (Shield/Lantern)
    const handCol = modalEl.querySelector('#ir-hand-col');
    handCol.innerHTML = '';

    // Main Hand
    const mhEl = document.createElement('div');
    mhEl.className = 'ir-eq-slot-mc mainhand' + (activeItem ? ' filled' : '') + (state.selectedKind === 'mainhand' ? ' selected' : '');
    mhEl.dataset.mainhandSlot = '1';
    mhEl.title = isEn ? 'Main Hand (mirrors active Hotbar slot 1-8)' : 'Tay Chính (đồng bộ ô Hotbar đang chọn 1–8)';
    if (activeItem) {
      renderIconInto(mhEl, activeItem.id, false);
      const tag = document.createElement('span');
      tag.className = 'ir-eq-corner-tag';
      tag.textContent = `⚔#${(window.HOTBAR_SYSTEM ? window.HOTBAR_SYSTEM.state.activeIndex : 0) + 1}`;
      mhEl.appendChild(tag);
    } else {
      mhEl.innerHTML = `<div class="ir-eq-ghost"><span class="ir-eq-ghost-ico">⚔</span><span class="ir-eq-ghost-txt">${isEn ? 'Main' : 'Tay'}</span></div>`;
    }
    mhEl.onclick = () => { state.selectedKind = 'mainhand'; state.selectedKey = 'mainhand'; renderInspector(); renderTopCharacterSheet(); };
    handCol.appendChild(mhEl);

    // Off-Hand (Shield / Lantern)
    const ohId = equipState.slots.offhand;
    const ohEl = document.createElement('div');
    ohEl.className = 'ir-eq-slot-mc' + (ohId ? ' filled' : '') + (state.selectedKind === 'equip' && state.selectedKey === 'offhand' ? ' selected' : '');
    ohEl.dataset.bodySlot = 'offhand';
    ohEl.title = ohId
      ? `${getItemDisplayName(ohId, defs[ohId])} (${isEn ? 'Right-click to unequip' : 'Chuột phải để tháo'})`
      : (isEn ? 'Off-Hand (Shield / Lantern)' : 'Tay Phụ (Khiên / Đèn lồng)');
    if (ohId) {
      renderIconInto(ohEl, ohId, false);
      const tag = document.createElement('span');
      tag.className = 'ir-eq-corner-tag';
      tag.textContent = isEn ? 'OFF' : 'PHỤ';
      ohEl.appendChild(tag);
      ohEl.onmousedown = (e) => beginDrag(e, { kind: 'equip', slotKey: 'offhand', itemId: ohId }, getItemSpriteSrc(ohId));
    } else {
      ohEl.innerHTML = `<div class="ir-eq-ghost"><span class="ir-eq-ghost-ico">🛡</span><span class="ir-eq-ghost-txt">${isEn ? 'Off' : 'Khiên'}</span></div>`;
    }
    ohEl.onclick = () => { state.selectedKind = 'equip'; state.selectedKey = 'offhand'; renderInspector(); renderTopCharacterSheet(); };
    ohEl.oncontextmenu = (e) => { e.preventDefault(); if (ohId) { unequipBodySlot('offhand'); render(); } };
    handCol.appendChild(ohEl);

    // 3 Equipped Relics Horizontal Strip
    const rel = window.RELICS_SYSTEM;
    const eqRelics = (rel && rel.state && Array.isArray(rel.state.equipped)) ? rel.state.equipped : [null, null, null];
    const eqCount = eqRelics.filter(Boolean).length;
    modalEl.querySelector('#ir-lbl-eq-relics').textContent = isEn ? `✦ EQUIPPED RELICS (${eqCount}/3)` : `✦ DI VẬT TRANG BỊ (${eqCount}/3)`;
    modalEl.querySelector('#ir-lbl-relic-tip').textContent = isEn ? 'Click to unequip' : 'Click để tháo';

    const relGrid = modalEl.querySelector('#ir-equipped-grid');
    relGrid.innerHTML = '';
    eqRelics.forEach((rid, idx) => {
      const rObj = (rid && rel && rel.RELIC_MAP) ? rel.RELIC_MAP[rid] : null;
      const acc = rObj ? (RELIC_ACCENT[rObj.id] || { slot: 'accent-amber' }) : null;
      const pill = document.createElement('div');
      pill.className = 'ir-relic-pill-slot' + (rObj ? ` filled ${acc.slot}` : '');
      pill.dataset.eqRelicSlot = String(idx);
      if (rObj) {
        const sp = getRelicSpriteSrc(rObj.id);
        pill.innerHTML = `
          ${sp ? `<img src="${sp}" alt="" />` : `<span class="ir-relic-pill-empty">${rObj.ico || '✦'}</span>`}
          <div class="ir-relic-pill-meta">
            <span class="ir-relic-pill-nm">${escHtml(isEn ? rObj.en : rObj.vi)}</span>
            <span class="ir-relic-pill-sub">[E] ${isEn ? 'Active' : 'Đang đeo'}</span>
          </div>
        `;
      } else {
        pill.innerHTML = `
          <span class="ir-relic-pill-empty">✦</span>
          <div class="ir-relic-pill-meta">
            <span class="ir-relic-pill-nm" style="color:#7e7299;">${isEn ? 'Empty Relic' : 'Ô Di Vật'}</span>
            <span class="ir-relic-pill-sub">${isEn ? 'Tab Relics' : 'Vào tab Di Vật'}</span>
          </div>
        `;
      }
      pill.onmouseenter = () => {
        if (rObj) {
          state.selectedKind = 'relic_eq';
          state.selectedKey = rObj.id;
          renderInspector();
        }
      };
      const doUnequip = (e) => {
        e.preventDefault();
        if (rObj && rel) { rel.unequipSlot(idx); render(); }
      };
      pill.onclick = doUnequip;
      pill.oncontextmenu = doUnequip;
      relGrid.appendChild(pill);
    });

    // Bars & Stat Chips
    const hpPct = Math.max(0, Math.min(100, (st.hp / Math.max(1, st.maxHp)) * 100));
    const mpPct = Math.max(0, Math.min(100, (st.mp / Math.max(1, st.maxMp)) * 100));
    const staPct = Math.max(0, Math.min(100, (st.stamina / Math.max(1, st.maxSta)) * 100));
    modalEl.querySelector('#ir-hp-fill').style.width = `${hpPct.toFixed(1)}%`;
    modalEl.querySelector('#ir-hp-val').textContent = `${st.hp}/${st.maxHp}`;
    modalEl.querySelector('#ir-mp-fill').style.width = `${mpPct.toFixed(1)}%`;
    modalEl.querySelector('#ir-mp-val').textContent = (window.HERO_SKILLS && window.HERO_SKILLS.state.noCdInfMana) ? `∞/${st.maxMp}` : `${st.mp}/${st.maxMp}`;
    modalEl.querySelector('#ir-sta-fill').style.width = `${staPct.toFixed(1)}%`;
    modalEl.querySelector('#ir-sta-val').textContent = `${st.stamina}/${st.maxSta}`;

    modalEl.querySelector('#ir-val-atk').textContent = fmtStat(st.totalAtk);
    modalEl.querySelector('#ir-val-def').textContent = `${st.defPct}%`;
    modalEl.querySelector('#ir-val-crit').textContent = `${st.totalCrit}%`;
    modalEl.querySelector('#ir-val-spd').textContent = `${st.totalSpdPct}%`;
  }

  // =========================================================================
  // RIGHT-CLICK SMART ACTION ON BAG SLOT (Auto-Equip Armor/Shield/Relic/Weapon or Eat!)
  // =========================================================================
  function handleRightClickBagSlot(slotIdx) {
    const inv = getInv();
    if (!inv || !Array.isArray(inv.slots)) return;
    const slot = inv.slots[slotIdx];
    if (!slot) return;
    const defs = getItemDefs();
    const def = defs[slot.id];
    const name = getItemDisplayName(slot.id, def);

    // 1) Wearable Helmet / Chest / Legs / Boots / Off-hand Shield -> Equip straight to Paper-Doll!
    if (EQUIP_META[slot.id]) {
      equipFromBagSlot(slotIdx);
      render();
      return;
    }

    // 2) Consumable Food / Potion
    const cons = CONSUMABLES[slot.id];
    if (cons) {
      const surv = window.SURVIVAL_REBUILD;
      if (consumeOne(slotIdx)) {
        if (surv && surv.state) {
          const maxHp = surv.getMaxHp ? surv.getMaxHp() : 100;
          const maxSta = surv.getMaxStamina ? surv.getMaxStamina() : 100;
          surv.state.hp = Math.min(maxHp, surv.state.hp + (cons.hp || 0));
          surv.state.energy = Math.min(100, surv.state.energy + (cons.en || 0));
          surv.state.stamina = Math.min(maxSta, surv.state.stamina + (cons.sta || 0));
          if (cons.mp && window.HERO_SKILLS && window.HERO_SKILLS.state) {
            const maxMp = window.HERO_SKILLS.getMaxMana ? window.HERO_SKILLS.getMaxMana() : 100;
            window.HERO_SKILLS.state.mana = Math.min(maxMp, window.HERO_SKILLS.state.mana + cons.mp);
          }
          if (surv.save) surv.save();
          if (surv.refreshHud) surv.refreshHud(true);
        }
        if (window.AudioSFX) window.AudioSFX.play('pickup');
        if (state.hooks.showToast) state.hooks.showToast(`✨ ${name}`, `+${cons.hp || 0} HP`);
        render();
      }
      return;
    }

    // 3) Relic stored in bag
    const rel = window.RELICS_SYSTEM;
    if (rel && slot.id.startsWith('relic_')) {
      const bareId = slot.id.replace(/^relic_/, '');
      if (rel.RELIC_MAP && rel.RELIC_MAP[bareId]) {
        rel.state.owned[bareId] = true;
        rel.equipRelic(bareId);
        render();
        return;
      }
    }

    // 4) Weapon / Tool -> Assign to Hotbar & hold in Main Hand
    if (window.HOTBAR_SYSTEM) {
      const k = window.HOTBAR_SYSTEM.classifyItem(slot.id);
      if (k === 'weapon' || k === 'axe' || k === 'pickaxe') {
        const assigned = window.HOTBAR_SYSTEM.assignToFirstEmpty(slot.id, true);
        if (assigned === -1) window.HOTBAR_SYSTEM.setSlotItem(window.HOTBAR_SYSTEM.state.activeIndex, slot.id);
        if (window.AudioSFX) window.AudioSFX.play('pickup');
        render();
        return;
      }
    }
  }

  // =========================================================================
  // RENDER BOTTOM STORAGE TABS (BAG 8x2 + HOTBAR 1-8 | RELICS | SKILLS | KEY)
  // =========================================================================
  function renderBottomStorage() {
    const isEn = isEnLang();
    modalEl.querySelector('#ir-tab-bag').textContent = isEn ? '🎒 BAG' : '🎒 TÚI ĐỒ';
    modalEl.querySelector('#ir-tab-relics').textContent = isEn ? '✦ RELICS' : '✦ DI VẬT';
    modalEl.querySelector('#ir-tab-skills').textContent = isEn ? '⚡ SKILLS' : '⚡ KỸ NĂNG';
    modalEl.querySelector('#ir-tab-key').textContent = isEn ? '🗝 KEY ITEMS' : '🗝 VẬT PHẨM KHÓA';
    modalEl.querySelector('#ir-sort-btn').textContent = isEn ? '⇅ Auto Sort' : '⇅ Sắp xếp gọn';
    const bagTools = modalEl.querySelector('#ir-bag-tools');
    if (bagTools) bagTools.style.display = state.activeTab === 'bag' ? 'flex' : 'none';

    modalEl.querySelectorAll('#ir-tabs .ir-tab').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === state.activeTab);
    });

    const box = modalEl.querySelector('#ir-storage-box');
    box.innerHTML = '';

    const inv = getInv();
    const defs = getItemDefs();
    const rel = window.RELICS_SYSTEM;

    if (state.activeTab === 'bag') {
      // 8x2 Minecraft Backpack Grid
      const grid = document.createElement('div');
      grid.className = 'ir-grid-8col';
      const slots = (inv && Array.isArray(inv.slots)) ? inv.slots : [];
      const unlockedCap = getUnlockedBagSlots();
      const totalGridSlots = Math.max(24, Math.min(32, slots.length || 32));
      for (let i = 0; i < totalGridSlots; i++) {
        const isLockedSlot = i >= unlockedCap;
        const sl = isLockedSlot ? null : (slots[i] || null);
        const cell = document.createElement('div');
        cell.className = 'ir-slot' + (isLockedSlot ? ' locked-slot' : '');
        if (!isLockedSlot && state.selectedKind === 'bag' && state.selectedIdx === i) cell.classList.add('selected');
        if (!isLockedSlot) cell.dataset.bagIdx = String(i);
        if (isLockedSlot) {
          cell.innerHTML = `<span style="font-size:14px;opacity:0.7;">🔒</span>`;
          cell.title = isEn ? 'Buy Bag Expansion (+8 Slots) in Shop!' : 'Mua Mở Rộng Túi Đồ (+8 Ô) trong Cửa Hàng!';
          grid.appendChild(cell);
          continue;
        }

        if (sl) {
          const def = defs[sl.id];
          const cat = def ? def.category : 'Material';
          if (['crystal_sword','crystal_shield','boss_crown','singularity_edge','neon_katana','supernova_cleaver','magma_hammer','frost_battleaxe','eclipse_scimitar','solar_blade','verdant_reaper','emerald_glaive'].includes(sl.id)) cell.classList.add('rarity-epic');
          else if (EQUIP_META[sl.id] || cat === 'Rare') cell.classList.add('rarity-rare');
          else if (cat === 'Tool' || cat === 'Weapon') cell.classList.add('rarity-tool');

          renderIconInto(cell, sl.id, false);
          if (sl.qty > 1) {
            const q = document.createElement('span');
            q.className = 'ir-slot-qty';
            q.textContent = sl.qty;
            cell.appendChild(q);
          }
          if (EQUIP_META[sl.id]) {
            const eqTag = document.createElement('span');
            eqTag.className = 'ir-slot-eq-tag';
            eqTag.textContent = isEn ? 'EQ' : 'MẶC';
            cell.appendChild(eqTag);
          }
          cell.onmousedown = (e) => beginDrag(e, { kind: 'bag', idx: i, itemId: sl.id }, getItemSpriteSrc(sl.id));
        }

        cell.onclick = (e) => {
          if (e.shiftKey && sl) {
            if (EQUIP_META[sl.id]) { equipFromBagSlot(i); render(); return; }
            if (window.HOTBAR_SYSTEM) { window.HOTBAR_SYSTEM.assignToFirstEmpty(sl.id, false); render(); return; }
          }
          state.selectedKind = 'bag';
          state.selectedIdx = i;
          if (inv) inv.selectedIdx = i;
          renderBottomStorage();
          renderInspector();
        };
        cell.oncontextmenu = (e) => {
          e.preventDefault();
          state.selectedKind = 'bag';
          state.selectedIdx = i;
          handleRightClickBagSlot(i);
        };
        grid.appendChild(cell);
      }
      box.appendChild(grid);

      // Separated Minecraft Hotbar 1-8 Row directly aligned beneath the 8 Bag columns!
      const div = document.createElement('div');
      div.className = 'ir-hb-divider';
      div.innerHTML = `<span>${isEn ? 'HOTBAR QUICK-SLOTS (1–8)' : 'THANH PHÍM NHANH — HOTBAR (1–8)'}</span>`;
      box.appendChild(div);

      const hbRow = document.createElement('div');
      hbRow.className = 'ir-modal-hotbar';
      const hb = window.HOTBAR_SYSTEM;
      if (hb) {
        hb.getActiveItem(inv);
        for (let i = 0; i < hb.SLOT_COUNT; i++) {
          const id = hb.state.slots[i];
          const qty = id ? countItem(id) : 0;
          const active = (i === hb.state.activeIndex);
          const cell = document.createElement('div');
          cell.className = `ir-mhb-slot${active ? ' active' : ''}`;
          cell.dataset.modalHb = String(i);
          cell.innerHTML = `<span class="ir-mhb-num">${i + 1}</span>${active ? '<span class="ir-mhb-star">★</span>' : ''}`;
          if (id && qty > 0) {
            const sp = hb.getItemSpriteInfo(id);
            if (sp && sp.file) {
              const img = document.createElement('img');
              img.src = sp.file;
              img.alt = id;
              cell.appendChild(img);
            }
            if (qty > 1) {
              const qEl = document.createElement('span');
              qEl.className = 'ir-mhb-qty';
              qEl.textContent = String(qty);
              cell.appendChild(qEl);
            }
            cell.onmousedown = (e) => beginDrag(e, { kind: 'hotbar', idx: i, itemId: id }, sp ? sp.file : null);
          }
          cell.onclick = (e) => {
            if (e.shiftKey && id) { hb.clearSlot(i); render(); return; }
            hb.selectSlot(i);
            render();
          };
          cell.oncontextmenu = (e) => {
            e.preventDefault();
            if (id) { hb.clearSlot(i); render(); }
          };
          hbRow.appendChild(cell);
        }
      }
      box.appendChild(hbRow);
    } else if (state.activeTab === 'relics') {
      const grid = document.createElement('div');
      grid.className = 'ir-grid-6col';
      const list = (rel && Array.isArray(rel.RELICS)) ? rel.RELICS : [];
      list.forEach((rObj, i) => {
        const owned = !!(rel && rel.state && rel.state.owned && rel.state.owned[rObj.id]);
        const equipped = !!(rel && rel.isEquipped && rel.isEquipped(rObj.id));
        const cell = document.createElement('div');
        cell.className = 'ir-slot'
          + (state.selectedKind === 'relic' && state.selectedIdx === i ? ' selected' : '')
          + (!owned ? ' locked' : '')
          + (equipped ? ' equipped-mark' : '')
          + (rObj.src === 'boss' ? ' rarity-epic' : ' rarity-rare');
        renderIconInto(cell, rObj.id, true);
        if (equipped) {
          const eqTag = document.createElement('span');
          eqTag.className = 'ir-slot-eq-tag';
          eqTag.textContent = 'E';
          cell.appendChild(eqTag);
        }
        if (owned) cell.onmousedown = (e) => beginDrag(e, { kind: 'relic', idx: i, itemId: rObj.id }, getRelicSpriteSrc(rObj.id));
        cell.onclick = (e) => {
          if (e.shiftKey && owned && rel && rel.equipRelic) { rel.equipRelic(rObj.id); render(); return; }
          state.selectedKind = 'relic';
          state.selectedIdx = i;
          renderBottomStorage();
          renderInspector();
        };
        cell.oncontextmenu = (e) => {
          e.preventDefault();
          state.selectedKind = 'relic';
          state.selectedIdx = i;
          if (owned && rel && rel.equipRelic) { rel.equipRelic(rObj.id); render(); }
        };
        grid.appendChild(cell);
      });
      box.appendChild(grid);
    } else if (state.activeTab === 'skills') {
      const hs = window.HERO_SKILLS;
      const skills = hs ? hs.SKILLS : [];
      const wrap = document.createElement('div');
      wrap.className = 'ir-skills-wrap';

      const devBadgeCls = (hs && hs.state.devUnlockAll) ? 'ir-sk-dev-badge' : 'ir-sk-dev-badge locked';
      const devBadgeTxt = (hs && hs.state.devUnlockAll)
        ? (isEn ? '🔓 DEV_UNLOCK_ALL: ON (10/10)' : '🔓 DEV_UNLOCK_ALL: BẬT (10/10)')
        : (isEn ? '🔒 Level/Boss Mode (F4 to toggle)' : '🔒 Mở theo Cấp/Boss (F4 để bật)');

      const topBar = document.createElement('div');
      topBar.className = 'ir-sk-top-bar';
      topBar.innerHTML = `<span>${isEn ? 'ACTIVE 5-SLOT SKILL BAR (Pick key slot → Double-click / Right-click skill)' : 'THANH 5 KỸ NĂNG (Chọn ô phím Z–R → Click đúp hoặc Chuột phải chiêu để gắn)'}</span><span class="${devBadgeCls}">${devBadgeTxt}</span>`;
      wrap.appendChild(topBar);

      const loadoutEl = document.createElement('div');
      loadoutEl.className = 'ir-sk-loadout';
      for (let sIdx = 0; sIdx < 5; sIdx++) {
        const sid = hs ? hs.state.loadout[sIdx] : null;
        const sk = (hs && sid) ? hs.SKILL_MAP[sid] : null;
        const keyLbl = hs ? hs.getSlotKeyLabel(sIdx) : ['Z', 'X', 'C', 'V', 'R'][sIdx];
        const eq = document.createElement('button');
        eq.type = 'button';
        eq.className = 'ir-sk-eq-slot' + (state.targetSkillSlot === sIdx ? ' target' : '');
        eq.innerHTML = `
          <span class="ir-sk-eq-key">${keyLbl}</span>
          ${sk ? `<img src="${hs.getSkillIconSrc(sk)}" alt="${sk.en}" />` : ''}
          <span class="ir-sk-eq-nm">${sk ? escHtml(isEn ? sk.en : sk.vi) : '—'}</span>
        `;
        eq.onclick = () => {
          state.targetSkillSlot = sIdx;
          if (sk) {
            const idx = skills.findIndex((x) => x.id === sk.id);
            if (idx >= 0) { state.selectedKind = 'skill'; state.selectedIdx = idx; }
          }
          renderBottomStorage();
          renderInspector();
        };
        loadoutEl.appendChild(eq);
      }
      wrap.appendChild(loadoutEl);

      const poolEl = document.createElement('div');
      poolEl.className = 'ir-sk-pool';
      skills.forEach((sk, idx) => {
        const unlocked = hs ? hs.isSkillUnlocked(sk.id) : true;
        const eqIdx = hs ? hs.state.loadout.indexOf(sk.id) : -1;
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'ir-sk-card' + (state.selectedKind === 'skill' && state.selectedIdx === idx ? ' selected' : '') + (!unlocked ? ' locked' : '');
        card.style.setProperty('--sk-col', sk.color);
        card.innerHTML = `
          ${!unlocked ? '<span class="ir-sk-lock">🔒</span>' : ''}
          ${eqIdx >= 0 ? `<span class="ir-sk-badge">${hs.getSlotKeyLabel(eqIdx)}</span>` : ''}
          <img src="${hs.getSkillIconSrc(sk)}" alt="${sk.en}" />
          <span class="ir-sk-card-nm">${escHtml(isEn ? sk.en : sk.vi)}</span>
        `;
        card.onclick = () => {
          state.selectedKind = 'skill';
          state.selectedIdx = idx;
          renderBottomStorage();
          renderInspector();
        };
        card.ondblclick = () => { if (hs) { hs.equipSkill(state.targetSkillSlot, sk.id); render(); } };
        card.oncontextmenu = (ev) => { ev.preventDefault(); if (hs) { hs.equipSkill(state.targetSkillSlot, sk.id); render(); } };
        poolEl.appendChild(card);
      });
      wrap.appendChild(poolEl);
      box.appendChild(wrap);
    } else {
      const grid = document.createElement('div');
      grid.className = 'ir-grid-8col';
      const keyItems = buildKeyItemsList();
      for (let i = 0; i < 16; i++) {
        const ki = keyItems[i] || null;
        const cell = document.createElement('div');
        cell.className = 'ir-slot' + (state.selectedKind === 'key' && state.selectedIdx === i ? ' selected' : '');
        if (ki) {
          cell.classList.add(ki.rarity === 'epic' ? 'rarity-epic' : 'rarity-rare');
          if (ki.sprite) cell.innerHTML = `<img src="${ki.sprite}" alt="${escHtml(ki.name)}" />`;
          if (ki.qty > 1) cell.innerHTML += `<span class="ir-slot-qty">${ki.qty}</span>`;
        }
        cell.onclick = () => { state.selectedKind = 'key'; state.selectedIdx = i; renderBottomStorage(); renderInspector(); };
        grid.appendChild(cell);
      }
      box.appendChild(grid);
    }
  }

  // =========================================================================
  // UNIFIED BOTTOM INSPECTOR STRIP
  // =========================================================================
  function renderInspector() {
    const isEn = isEnLang();
    const inv = getInv();
    const defs = getItemDefs();
    const rel = window.RELICS_SYSTEM;
    const hs = window.HERO_SKILLS;

    const iconBox = modalEl.querySelector('#ir-insp-icon');
    const nameEl = modalEl.querySelector('#ir-item-name');
    const catEl = modalEl.querySelector('#ir-item-cat');
    const qtyEl = modalEl.querySelector('#ir-item-qty');
    const descEl = modalEl.querySelector('#ir-item-desc');
    const actBox = modalEl.querySelector('#ir-insp-actions');
    iconBox.innerHTML = '';
    actBox.innerHTML = '';

    const setInfo = (name, cls, cat, qty, desc) => {
      nameEl.className = `ir-detail-name ${cls || ''}`;
      nameEl.textContent = name;
      catEl.textContent = cat;
      qtyEl.textContent = qty || '';
      descEl.textContent = desc || '';
    };

    if (state.selectedKind === 'equip' && state.selectedKey) {
      const eqId = equipState.slots[state.selectedKey];
      const slotInfo = ARMOR_SLOTS_DEF.find((x) => x.key === state.selectedKey) || { vi: 'Tay Phụ', en: 'Off-Hand', ico: '🛡' };
      if (eqId) {
        renderIconInto(iconBox, eqId, false);
        const def = defs[eqId];
        setInfo(getItemDisplayName(eqId, def), 'col-amber', isEn ? slotInfo.en : slotInfo.vi, isEn ? 'Equipped' : 'Đang mặc', def ? def.desc : '');
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ir-act-btn danger';
        b.textContent = isEn ? 'Unequip' : 'Tháo ra';
        b.onclick = () => { unequipBodySlot(state.selectedKey); render(); };
        actBox.appendChild(b);
      } else {
        iconBox.innerHTML = `<span style="font-size:20px;opacity:0.45">${slotInfo.ico}</span>`;
        setInfo(isEn ? `Empty ${slotInfo.en} Slot` : `Ô ${slotInfo.vi} (Trống)`, '', isEn ? 'EQUIPMENT' : 'TRANG BỊ', '', isEn ? 'Right-click or drag matching armor/gear from Bag to equip here.' : 'Chuột phải hoặc kéo trang bị phù hợp từ Túi Đồ thả vào ô này.');
      }
      return;
    }

    if (state.selectedKind === 'mainhand') {
      const act = window.HOTBAR_SYSTEM ? window.HOTBAR_SYSTEM.getActiveItem() : null;
      if (act) {
        renderIconInto(iconBox, act.id, false);
        const def = defs[act.id];
        setInfo(act.name, 'col-lightning', isEn ? 'MAIN HAND' : 'TAY CHÍNH', '', def ? def.desc : '');
      } else {
        iconBox.innerHTML = `<span style="font-size:20px;opacity:0.45">⚔</span>`;
        setInfo(isEn ? 'Bare Hand' : 'Tay Không', '', isEn ? 'MAIN HAND' : 'TAY CHÍNH', '', isEn ? 'Select a weapon or tool on Hotbar 1–8 to hold it.' : 'Chọn vũ khí/công cụ trên Hotbar 1–8 để cầm trên tay.');
      }
      return;
    }

    if (state.selectedKind === 'relic_eq' && state.selectedKey && rel && rel.RELIC_MAP && rel.RELIC_MAP[state.selectedKey]) {
      const rObj = rel.RELIC_MAP[state.selectedKey];
      renderIconInto(iconBox, rObj.id, true);
      const acc = RELIC_ACCENT[rObj.id] || { text: 'col-amber' };
      setInfo(isEn ? rObj.en : rObj.vi, acc.text, isEn ? 'EQUIPPED RELIC' : 'DI VẬT ĐANG ĐEO', '[E]', isEn ? rObj.dEn : rObj.dVi);
      return;
    }

    if (state.selectedKind === 'skill' && hs) {
      const sk = hs.SKILLS[state.selectedIdx] || hs.SKILLS[0];
      if (sk) {
        iconBox.innerHTML = `<img src="${hs.getSkillIconSrc(sk)}" alt="${sk.en}" />`;
        const unlocked = hs.isSkillUnlocked(sk.id);
        setInfo(
          isEn ? sk.en : sk.vi, 'col-epic',
          isEn ? sk.tagEn : sk.tagVi,
          `💧${sk.mana} MP • ⏱${sk.cd.toFixed(1)}s`,
          `${isEn ? sk.descEn : sk.descVi} | ⚔ ${isEn ? sk.dmgTextEn : sk.dmgTextVi}` + (!unlocked ? ` [🔒 ${isEn ? sk.unlockEn : sk.unlockVi}]` : '')
        );
        for (let sIdx = 0; sIdx < 5; sIdx++) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'ir-sk-bind-btn' + (hs.state.loadout[sIdx] === sk.id ? ' active' : '');
          b.textContent = `[${hs.getSlotKeyLabel(sIdx)}]`;
          b.onclick = () => { state.targetSkillSlot = sIdx; hs.equipSkill(sIdx, sk.id); render(); };
          actBox.appendChild(b);
        }
      }
      return;
    }

    if (state.selectedKind === 'relic' && rel) {
      const rObj = rel.RELICS[state.selectedIdx];
      if (rObj) {
        renderIconInto(iconBox, rObj.id, true);
        const owned = !!(rel.state && rel.state.owned && rel.state.owned[rObj.id]);
        const equipped = !!(rel.isEquipped && rel.isEquipped(rObj.id));
        const acc = RELIC_ACCENT[rObj.id] || { text: 'col-amber' };
        setInfo(isEn ? rObj.en : rObj.vi, acc.text, rObj.src === 'boss' ? 'BOSS RELIC' : 'RELIC', equipped ? '[E]' : (owned ? '✓' : '🔒'), isEn ? rObj.dEn : rObj.dVi);
        if (owned) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'ir-act-btn' + (equipped ? ' danger' : '');
          b.textContent = equipped ? (isEn ? 'Unequip' : 'Tháo') : (isEn ? 'Equip' : 'Đeo Di Vật');
          b.onclick = () => { rel.equipRelic(rObj.id); render(); };
          actBox.appendChild(b);
        }
      }
      return;
    }

    if (state.selectedKind === 'key') {
      const ki = buildKeyItemsList()[state.selectedIdx];
      if (ki) {
        if (ki.sprite) iconBox.innerHTML = `<img src="${ki.sprite}" alt="" />`;
        setInfo(ki.name, ki.rarity === 'epic' ? 'col-epic' : 'col-amber', 'KEY ITEM', ki.qty > 1 ? `×${ki.qty}` : '', ki.desc);
      } else {
        setInfo(isEn ? 'Empty Slot' : 'Ô trống', '', 'KEY', '', isEn ? 'Collect Core Shards & Keys across all 6 islands.' : 'Thu thập Mảnh Lõi Thiên Cầu và Chìa Khóa trên 6 hòn đảo.');
      }
      return;
    }

    // Default: BAG slot
    const sl = inv && inv.slots ? inv.slots[state.selectedIdx] : null;
    if (sl) {
      renderIconInto(iconBox, sl.id, false);
      const def = defs[sl.id];
      const cat = def ? def.category : 'Material';
      setInfo(getItemDisplayName(sl.id, def), EQUIP_META[sl.id] ? 'col-amber' : '', cat, `×${sl.qty}`, def ? def.desc : '');
      if (EQUIP_META[sl.id]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ir-act-btn';
        b.textContent = isEn ? '🛡 Equip' : '🛡 Mặc lên người';
        b.onclick = () => { equipFromBagSlot(state.selectedIdx); render(); };
        actBox.appendChild(b);
      } else if (CONSUMABLES[sl.id]) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ir-act-btn';
        b.textContent = isEn ? '🍖 Use' : '🍖 Sử dụng';
        b.onclick = () => handleRightClickBagSlot(state.selectedIdx);
        actBox.appendChild(b);
      } else if (window.HOTBAR_SYSTEM && ['weapon', 'axe', 'pickaxe'].includes(window.HOTBAR_SYSTEM.classifyItem(sl.id))) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ir-act-btn';
        b.textContent = isEn ? '⚔ Hold' : '⚔ Cầm tay';
        b.onclick = () => handleRightClickBagSlot(state.selectedIdx);
        actBox.appendChild(b);
      }
      // #4 Item Deletion Buttons (-1 & Delete All with 2-click safety confirm for rare/gear!)
      const arm1 = state.deleteArmKey === `${state.selectedIdx}:1:${sl.id}`;
      const del1 = document.createElement('button');
      del1.type = 'button';
      del1.className = 'ir-act-btn ' + (arm1 ? 'warn-arm' : 'warn');
      del1.textContent = arm1 ? (isEn ? '⚠ Confirm' : '⚠ Xác nhận?') : (sl.qty > 1 ? (isEn ? '🗑 -1' : '🗑 Xóa 1') : (isEn ? '🗑 Delete' : '🗑 Xóa'));
      del1.onclick = () => deleteBagSlot(state.selectedIdx, false, false);
      actBox.appendChild(del1);

      if (sl.qty > 1) {
        const armAll = state.deleteArmKey === `${state.selectedIdx}:all:${sl.id}`;
        const delAll = document.createElement('button');
        delAll.type = 'button';
        delAll.className = 'ir-act-btn ' + (armAll ? 'warn-arm' : 'danger');
        delAll.textContent = armAll ? (isEn ? '⚠ Wipe All?' : '⚠ Xóa hết?') : (isEn ? `🗑 All (${sl.qty})` : `🗑 Hết (${sl.qty})`);
        delAll.onclick = () => deleteBagSlot(state.selectedIdx, true, false);
        actBox.appendChild(delAll);
      }
    } else {
      setInfo(isEn ? 'Empty Backpack Slot' : 'Ô Túi Đồ Trống', '', 'BAG', '', isEn ? 'Chop trees, mine ores, or loot monster chests to fill your bag.' : 'Chặt cây, đào quặng hoặc mở rương ổ quái để thu thập vật phẩm.');
    }
  }

  function renderFooterHint() {
    const isEn = isEnLang();
    const hint = isEn
      ? '[L-CLICK] Select • [R-CLICK / SHIFT] Equip Armor / Use • [DRAG] Move Bag ↔ Armor ↔ Hotbar • [ESC] Close'
      : '[CLICK TRÁI] Chọn • [CHUỘT PHẢI / SHIFT] Mặc giáp / Dùng • [KÉO-THẢ] Túi ↔ Giáp ↔ Hotbar • [ESC] Đóng';
    modalEl.querySelector('#ir-footer-bar').innerHTML = escHtml(hint).replace(/(\[[^\]]+\])/g, '<span class="ir-k">$1</span>');
  }

  function render() {
    if (!ensureMounted()) return;
    renderTopCharacterSheet();
    renderBottomStorage();
    renderInspector();
    renderFooterHint();
  }

  function open() {
    if (!ensureMounted()) return;
    if (state.hooks.clearKeys) state.hooks.clearKeys();
    state.open = true;
    render();
    modalEl.classList.add('show');
  }

  function close() {
    if (state.hooks.clearKeys) state.hooks.clearKeys();
    state.open = false;
    if (modalEl) modalEl.classList.remove('show');
  }

  function init(hooks) {
    state.hooks = Object.assign(state.hooks, hooks || {});
    ensureMounted();
    if (window.RELICS_SYSTEM) {
      window.RELICS_SYSTEM.renderInventoryPanel = () => { if (state.open) render(); };
    }
    if (window.I18N && window.I18N.onChange) {
      window.I18N.onChange(() => { if (state.mounted) render(); });
    }
  }

  window.INVENTORY_RELICS_UI = {
    init,
    open,
    close,
    render,
    sortBagInventory,
    get isOpen() { return state.open; }
  };
})();
