(() => {
  'use strict';

  /**
   * QUEST SYSTEM (quest_system.js)
   * - Active Quest Tracker HUD (top-left, max 1 Main + 1 Side, collapsible)
   * - Smooth 120ms Hover How-To Tooltip (290px, edge-safe placement, <kbd> badges, real sprites)
   * - 2-Column Hi-Bit Quest Journal Modal (Key [L] / HUD click / Dock button)
   * - 5-step Main Storyline + 4 Side Quests across all 6 islands, bilingual VI/EN via I18N
   * - Persists progress & claimed rewards in localStorage ('iso_quest_system_v1')
   */

  const STORAGE_KEY = 'iso_quest_system_v1';

  const GEM_SVG = `<svg viewBox="0 0 18 18" width="18" height="18" xmlns="http://www.w3.org/2000/svg">
    <polygon points="9,1 17,9 9,17 1,9" fill="#110e1c"/>
    <polygon points="9,2.5 15.5,9 9,15.5 2.5,9" fill="#d6a25e"/>
    <polygon points="9,4.2 13.8,9 9,13.8 4.2,9" fill="#2c7a78"/>
    <polygon points="9,5.2 12.6,9 9,12.6 5.4,9" fill="#5cd6c8"/>
    <rect x="7" y="6" width="2" height="2" fill="#d7fff9"/>
  </svg>`;

  const state = {
    open: false,
    collapsed: false,
    activeTab: 'main', // 'main' | 'side' | 'done'
    selectedId: 'm1_survival',
    trackedMainId: null,
    trackedSideId: null,
    trackedFocusId: null, // explicitly tracked quest for foot arrow & ping
    seen: {},
    claimed: {}, // questId -> true
    counters: {
      bushesChopped: 0,
      monstersKilled: 0,
      fishCaught: 0,
      qSkillByBiome: {},
      enteredCastleByBiome: {}
    },
    hooks: {}
  };

  let hudEl = null;
  let tooltipEl = null;
  let modalEl = null;
  let hoverTimer = null;
  let currentHoverAnchor = null;
  let lastHudTick = 0;

  function tr(key, vars) {
    if (window.I18N && window.I18N.t) return window.I18N.t(key, vars);
    return key;
  }

  function lang() {
    return (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d && typeof d === 'object') {
        state.collapsed = !!d.collapsed;
        if (d.trackedFocusId) state.trackedFocusId = d.trackedFocusId;
        if (d.seen && typeof d.seen === 'object') state.seen = d.seen;
        if (d.claimed && typeof d.claimed === 'object') state.claimed = d.claimed;
        if (d.counters && typeof d.counters === 'object') {
          state.counters.bushesChopped = Number(d.counters.bushesChopped) || 0;
          state.counters.monstersKilled = Number(d.counters.monstersKilled) || 0;
          state.counters.fishCaught = Number(d.counters.fishCaught) || 0;
          state.counters.qSkillByBiome = d.counters.qSkillByBiome || {};
          state.counters.enteredCastleByBiome = d.counters.enteredCastleByBiome || {};
        }
      }
    } catch (_) {}
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        collapsed: state.collapsed,
        trackedFocusId: state.trackedFocusId,
        seen: state.seen,
        claimed: state.claimed,
        counters: state.counters
      }));
    } catch (_) {}
  }

  function countInvItem(id) {
    const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
    if (!inv) return 0;
    if (Array.isArray(inv.slots)) {
      let tot = 0;
      for (const sl of inv.slots) { if (sl && sl.id === id) tot += sl.qty || 0; }
      return tot;
    }
    return (inv.items && inv.items[id]) || 0;
  }

  function getZone() {
    return state.hooks.getZone ? state.hooks.getZone() : null;
  }

  function getHero() {
    return state.hooks.getHero ? state.hooks.getHero() : null;
  }

  function getRegionKey(zone) {
    return (zone && (zone.regionKey || zone.key)) || 'MEADOW';
  }

  function isBossDefeated(rk) {
    return !!(window.BOSS_SYSTEM && window.BOSS_SYSTEM.state && window.BOSS_SYSTEM.state.defeated && window.BOSS_SYSTEM.state.defeated[rk]);
  }

  function findNearestTarget(zone, kind) {
    if (!zone) return null;
    const tc = zone.townCenter || (zone.size >= 1400 && window.WORLD_BORDERS && window.WORLD_BORDERS.TOWN_CENTER) || { gx: Math.floor((zone.size || 1568) / 2), gy: Math.floor((zone.size || 1568) / 2) };
    const CX = tc.gx, CY = tc.gy;
    const rk = getRegionKey(zone);

    if (kind === 'castle') {
      if (zone.isCastleInterior) {
        const bossDef = isBossDefeated(rk);
        return bossDef ? { gx: 32, gy: 9 } : { gx: 32, gy: 32 };
      }
      const lm = zone.enterables && zone.enterables.find((e) => e.poiType === 'landmark');
      return lm ? { gx: lm.gx, gy: lm.gy } : { gx: CX, gy: CY + 12 };
    }
    if (kind === 'facility') {
      if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.getZoneFacilities) {
        const facs = window.SURVIVAL_REBUILD.getZoneFacilities(zone);
        const nextF = facs.find((f) => !window.SURVIVAL_REBUILD.state.restored[f.id]);
        if (nextF) return { gx: nextF.gx, gy: nextF.gy };
      }
      return { gx: CX, gy: CY + 16 };
    }
    if (kind === 'craft_house') {
      const h = zone.enterables && zone.enterables.find((e) => e.poiType !== 'landmark');
      return h ? { gx: h.gx, gy: h.gy } : { gx: CX - 10, gy: CY + 18 };
    }
    if (kind === 'monster') {
      const aw = window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.state && window.ADVENTURE_WORLD.state.zones[rk];
      const hero = getHero();
      if (aw && aw.monsters && aw.monsters.length && hero) {
        let best = aw.monsters[0], bd = Infinity;
        for (const m of aw.monsters) {
          const d = Math.hypot(m.gx - hero.gx, m.gy - hero.gy);
          if (d < bd) { bd = d; best = m; }
        }
        return { gx: best.gx, gy: best.gy };
      }
      return { gx: CX + 36, gy: CY + 28 };
    }
    if (kind === 'lair') {
      const aw = window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.state && window.ADVENTURE_WORLD.state.zones[rk];
      if (aw && aw.lairs && aw.lairs.length) {
        const openLair = aw.lairs.find((l) => !window.ADVENTURE_WORLD.state.lairsOpened[l.id]) || aw.lairs[0];
        return { gx: openLair.gx, gy: openLair.gy };
      }
      return { gx: CX + 45, gy: CY - 32 };
    }
    if (kind === 'waystone') {
      const aw = window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.state && window.ADVENTURE_WORLD.state.zones[rk];
      if (aw && aw.waystones && aw.waystones.length) {
        const ws = aw.waystones.find((w) => !window.ADVENTURE_WORLD.state.waystonesLit[w.id]) || aw.waystones[0];
        return { gx: ws.gx, gy: ws.gy };
      }
      return { gx: CX - 44, gy: CY + 12 };
    }
    if (kind === 'corridor_event') {
      if (window.WORLD_EVENTS && window.WORLD_EVENTS.getEventDefs) {
        const evs = window.WORLD_EVENTS.getEventDefs(rk);
        const clearedMap = (window.WORLD_EVENTS.state && window.WORLD_EVENTS.state.cleared) || {};
        const nextEv = evs.find((e) => !clearedMap[e.id] && e.kind !== 'outpost') || evs[0];
        if (nextEv) return { gx: nextEv.gx, gy: nextEv.gy };
      }
      return { gx: 642, gy: 1140 };
    }
    if (kind === 'outpost') {
      if (window.WORLD_EVENTS && window.WORLD_EVENTS.getEventDefs) {
        const op = window.WORLD_EVENTS.getEventDefs(rk).find((e) => e.kind === 'outpost');
        if (op) return { gx: op.gx, gy: op.gy };
      }
      return { gx: 784, gy: 268 };
    }
    if (kind === 'fish') {
      const wl = window.WORLD_LIFE && window.WORLD_LIFE.state && window.WORLD_LIFE.state.ripples[rk];
      if (wl && wl.length) return { gx: wl[0].gx, gy: wl[0].gy };
      return { gx: CX - 22, gy: CY + 32 };
    }
    return { gx: CX, gy: CY + 14 };
  }

  // =========================================================================
  // QUEST DEFINITIONS (5 Main Story Quests + 4 Side Quests, synced per biome)
  // =========================================================================
  let _qCacheList = null, _qCacheMs = 0, _qCacheKey = '';
  function invalidateQuestCache() { _qCacheMs = 0; _qCacheList = null; }
  function evaluateQuests(zone) {
    const _now = performance.now();
    const _rk = getRegionKey(zone) + (zone && zone.isInterior ? '_I' : '');
    if (_qCacheList && _qCacheKey === _rk && (_now - _qCacheMs) < 650 && !state.open) return _qCacheList;
    const rk = getRegionKey(zone);
    const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
    const hasAxe = !!(window.CRAFTING && inv && window.CRAFTING.hasAxe(inv));
    const sticksOrBushes = Math.min(3, Math.max(state.counters.bushesChopped, countInvItem('stick'), hasAxe ? 3 : 0));
    const kills = state.counters.monstersKilled;
    const heroLv = (window.LEVEL_SYSTEM && window.LEVEL_SYSTEM.state) ? window.LEVEL_SYSTEM.state.level : 1;
    const restored = (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.countRestored) ? window.SURVIVAL_REBUILD.countRestored(rk) : 0;
    const qUsed = state.counters.qSkillByBiome[rk] ? 1 : 0;
    const enteredCastle = (state.counters.enteredCastleByBiome[rk] || (zone && zone.isCastleInterior)) ? 1 : 0;
    const bossDef = isBossDefeated(rk) ? 1 : 0;

    const starlight = countInvItem('starlight_dust');
    const lairsCount = (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.state && window.ADVENTURE_WORLD.state.lairsOpened)
      ? Object.values(window.ADVENTURE_WORLD.state.lairsOpened).filter(Boolean).length : 0;
    const waystonesCount = (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.state && window.ADVENTURE_WORLD.state.waystonesLit)
      ? Object.values(window.ADVENTURE_WORLD.state.waystonesLit).filter(Boolean).length : 0;
    const fishCount = state.counters.fishCaught;
    const corridorClearedMap = (window.WORLD_EVENTS && window.WORLD_EVENTS.state && window.WORLD_EVENTS.state.cleared) || {};
    const corridorCombatCleared = Math.max(
      state.counters.corridorEventsDone || 0,
      Object.entries(corridorClearedMap).filter(([k, v]) => v > 0 && !k.endsWith('_vanguard_outpost') && !k.endsWith('_ruins_market')).length
    );
    const outpostRested = (state.counters.outpostVisited || Object.entries(corridorClearedMap).some(([k, v]) => v > 0 && k.endsWith('_vanguard_outpost'))) ? 1 : 0;

    const list = [
      {
        id: 'm1_survival',
        cat: 'main',
        typeIcon: '🌿',
        titleKey: 'quest.m1.title',
        loreKey: 'quest.m1.lore',
        howtoKey: 'quest.m1.howto',
        steps: [
          { labelKey: 'quest.m1.s1', cur: sticksOrBushes, max: 3 },
          { labelKey: 'quest.m1.s2', cur: hasAxe ? 1 : 0, max: 1 }
        ],
        targetKind: sticksOrBushes < 3 ? 'craft_house' : 'craft_house',
        rewards: { exp: 150, gold: 80, item: { id: 'hp_potion', qty: 2, sprite: 'assets/items/hp_potion.png', nameVi: 'Bình Máu', nameEn: 'HP Potion' } }
      },
      {
        id: 'm2_combat',
        cat: 'main',
        typeIcon: '⚔️',
        titleKey: 'quest.m2.title',
        loreKey: 'quest.m2.lore',
        howtoKey: 'quest.m2.howto',
        steps: [
          { labelKey: 'quest.m2.s1', cur: Math.min(3, kills), max: 3 },
          { labelKey: 'quest.m2.s2', cur: Math.min(2, heroLv), max: 2 }
        ],
        targetKind: 'monster',
        rewards: { exp: 200, gold: 120, item: { id: 'bread', qty: 3, sprite: 'assets/items/bread.png', nameVi: 'Bánh Mì', nameEn: 'Bread' } }
      },
      {
        id: `m3_restore_${rk}`,
        cat: 'main',
        typeIcon: '🔨',
        titleKey: 'quest.m3.title',
        loreKey: 'quest.m3.lore',
        howtoKey: 'quest.m3.howto',
        steps: [
          { labelKey: 'quest.m3.s1', cur: Math.min(3, restored), max: 3 }
        ],
        targetKind: 'facility',
        rewards: { exp: 260, gold: 180, item: { id: 'starlight_dust', qty: 2, sprite: 'assets/items/starlight_dust.png', nameVi: 'Bụi Ánh Sao', nameEn: 'Starlight Dust' } }
      },
      {
        id: `m4_anomaly_${rk}`,
        cat: 'main',
        typeIcon: '🔍',
        titleKey: 'quest.m4.title',
        loreKey: 'quest.m4.lore',
        howtoKey: 'quest.m4.howto',
        steps: [
          { labelKey: 'quest.m4.s1', cur: qUsed, max: 1 }
        ],
        targetKind: 'monster',
        rewards: { exp: 180, gold: 110, item: { id: 'mana_potion', qty: 2, sprite: 'assets/items/mana_potion.png', nameVi: 'Bình Năng Lượng', nameEn: 'Mana Potion' } }
      },
      {
        id: `m5_boss_${rk}`,
        cat: 'main',
        typeIcon: '👑',
        titleKey: 'quest.m5.title',
        loreKey: 'quest.m5.lore',
        howtoKey: 'quest.m5.howto',
        steps: [
          { labelKey: 'quest.m5.s1', cur: enteredCastle, max: 1 },
          { labelKey: 'quest.m5.s2', cur: bossDef, max: 1 }
        ],
        targetKind: 'castle',
        rewards: { exp: 350, gold: 320, item: { id: 'ancient_relic', qty: 1, sprite: 'assets/items/astrolabe_shard.png', nameVi: 'Mảnh Thiên Cầu', nameEn: 'Astrolabe Shard' } }
      },
      // SIDE QUESTS
      {
        id: 's_night_hunt',
        cat: 'side',
        typeIcon: '⚔️',
        titleKey: 'quest.s_night.title',
        loreKey: 'quest.s_night.lore',
        howtoKey: 'quest.s_night.howto',
        steps: [
          { labelKey: 'quest.s_night.s1', cur: Math.min(2, starlight), max: 2 }
        ],
        targetKind: 'monster',
        rewards: { exp: 160, gold: 140, item: { id: 'hp_potion', qty: 2, sprite: 'assets/items/hp_potion.png', nameVi: 'Bình Máu', nameEn: 'HP Potion' } }
      },
      {
        id: 's_lair_clear',
        cat: 'side',
        typeIcon: '⚔️',
        titleKey: 'quest.s_lair.title',
        loreKey: 'quest.s_lair.lore',
        howtoKey: 'quest.s_lair.howto',
        steps: [
          { labelKey: 'quest.s_lair.s1', cur: Math.min(1, lairsCount), max: 1 }
        ],
        targetKind: 'lair',
        rewards: { exp: 190, gold: 160, item: { id: 'iron_ingot', qty: 2, sprite: 'assets/items/iron_ingot.png', nameVi: 'Thỏi Sắt', nameEn: 'Iron Ingot' } }
      },
      {
        id: 's_waystone',
        cat: 'side',
        typeIcon: '🔍',
        titleKey: 'quest.s_waystone.title',
        loreKey: 'quest.s_waystone.lore',
        howtoKey: 'quest.s_waystone.howto',
        steps: [
          { labelKey: 'quest.s_waystone.s1', cur: Math.min(1, waystonesCount), max: 1 }
        ],
        targetKind: 'waystone',
        rewards: { exp: 140, gold: 100, item: { id: 'bread', qty: 2, sprite: 'assets/items/bread.png', nameVi: 'Bánh Mì', nameEn: 'Bread' } }
      },
      {
        id: 's_fishing',
        cat: 'side',
        typeIcon: '🌿',
        titleKey: 'quest.s_fish.title',
        loreKey: 'quest.s_fish.lore',
        howtoKey: 'quest.s_fish.howto',
        steps: [
          { labelKey: 'quest.s_fish.s1', cur: Math.min(2, fishCount), max: 2 }
        ],
        targetKind: 'fish',
        rewards: { exp: 120, gold: 90, item: { id: 'forest_berry', qty: 4, sprite: 'assets/items/berries.png', nameVi: 'Quả Mọng', nameEn: 'Berries' } }
      },
      {
        id: 's_corridor_expedition',
        cat: 'side',
        typeIcon: '⚔️',
        titleKey: 'quest.s_corridor.title',
        titleVi: 'Viễn Chinh Hành Lang 20K×50K',
        titleEn: '20K×50K Corridor Expedition',
        loreVi: 'Dọc đại lộ viễn chinh hướng Bắc có 6 khu vực sự kiện ẩn chứa quái biến dị, Huyết Đàn và kho báu cổ.',
        loreEn: 'Six interactive world events line the northern expedition highway — clear them for relics & gold.',
        howtoVi: 'Đi theo đại lộ chính về hướng Bắc, bấm [F] kích hoạt & dọn sạch 2 sự kiện chiến đấu trên hành lang.',
        howtoEn: 'Follow the northern highway and press [F] to trigger and clear 2 combat corridor events.',
        steps: [
          { labelVi: 'Hoàn thành 2 Sự Kiện Chiến Đấu Hành Lang', labelEn: 'Clear 2 Corridor Combat Events', cur: Math.min(2, corridorCombatCleared), max: 2 }
        ],
        targetKind: 'corridor_event',
        rewards: { exp: 1400, gold: 1200, item: { id: 'upgrade_stone', qty: 4, sprite: 'assets/items/iron_ingot.png', nameVi: 'Đá Cường Hóa', nameEn: 'Upgrade Stone' } }
      },
      {
        id: 's_vanguard_outpost',
        cat: 'side',
        typeIcon: '🔥',
        titleKey: 'quest.s_outpost.title',
        titleVi: 'Chạm Tới Tiền Đồn Pháo Đài Boss',
        titleEn: 'Reach the Boss Gate Vanguard Outpost',
        loreVi: 'Tiền Đồn ở cực Bắc hành lang (784, 268) là trạm hồi phục 100% và buff +30% ATK trước khi xông vào Pháo Đài Boss.',
        loreEn: 'The Vanguard Outpost at (784, 268) restores 100% vitals and grants +30% ATK before the Boss Fortress.',
        howtoVi: 'Tiến dọc Đại Lộ Viễn Chinh tới tọa độ (784, 268) rồi bấm [F] bên lửa trại Tiền Đồn.',
        howtoEn: 'Travel up the Expedition Highway to (784, 268) and press [F] at the Vanguard bonfire.',
        steps: [
          { labelVi: 'Nghỉ tại Lửa Trại Tiền Đồn Boss', labelEn: 'Rest at the Vanguard Outpost Bonfire', cur: outpostRested, max: 1 }
        ],
        targetKind: 'outpost',
        rewards: { exp: 900, gold: 800, item: { id: 'starlight_dust', qty: 4, sprite: 'assets/items/astrolabe_shard.png', nameVi: 'Mảnh Ánh Sao', nameEn: 'Starlight Dust' } }
      }
    ];

    for (const q of list) {
      let curSum = 0, maxSum = 0;
      for (const s of q.steps) {
        s.done = s.cur >= s.max;
        curSum += Math.min(s.cur, s.max);
        maxSum += s.max;
      }
      q.cur = curSum;
      q.max = Math.max(1, maxSum);
      q.pct = Math.round((q.cur / q.max) * 100);
      q.completed = q.steps.every((s) => s.done);
      q.claimed = !!state.claimed[q.id];
      q.readyToClaim = q.completed && !q.claimed;
      q.target = findNearestTarget(zone, q.targetKind);
    }
    _qCacheList = list; _qCacheMs = _now; _qCacheKey = _rk;
    return list;
  }

  function getDirectionArrow(hero, target) {
    if (!hero || !target) return { dist: 0, arrow: '★' };
    const dx = target.gx - hero.gx;
    const dy = target.gy - hero.gy;
    const dist = Math.round(Math.hypot(dx, dy));
    if (dist <= 3) return { dist, arrow: '★' };
    // Isometric screen vector: sx = dx - dy, sy = (dx + dy) * 0.5
    const sx = dx - dy;
    const sy = (dx + dy) * 0.5;
    const ang = Math.atan2(sy, sx);
    const arrows = ['→', '↘', '↓', '↙', '←', '↖', '↑', '↗'];
    const idx = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
    return { dist, arrow: arrows[idx] };
  }

  function getActiveHudQuests(zone) {
    const all = evaluateQuests(zone);
    const mains = all.filter((q) => q.cat === 'main' && !q.claimed);
    const sides = all.filter((q) => q.cat === 'side' && !q.claimed);

    const activeMain = mains.find((q) => q.id === state.trackedMainId) || mains.find((q) => q.readyToClaim) || mains[0] || null;
    const activeSide = sides.find((q) => q.id === state.trackedSideId) || sides.find((q) => q.readyToClaim) || sides[0] || null;
    return { all, activeMain, activeSide };
  }

  function getTrackedTarget(zone) {
    const { all, activeMain, activeSide } = getActiveHudQuests(zone);
    const focused = state.trackedFocusId ? all.find((q) => q.id === state.trackedFocusId && !q.claimed) : null;
    const pick = focused || activeMain || activeSide;
    if (!pick || !pick.target) return null;
    return { gx: pick.target.gx, gy: pick.target.gy, title: (pick.titleVi ? (lang() === 'en' ? pick.titleEn : pick.titleVi) : tr(pick.titleKey)), id: pick.id };
  }

  // =========================================================================
  // HOVER HOW-TO TOOLTIP (120ms delay, smart getBoundingClientRect edge flip)
  // =========================================================================
  function ensureTooltip() {
    if (tooltipEl) return tooltipEl;
    tooltipEl = document.createElement('div');
    tooltipEl.id = 'quest-howto-tooltip';
    document.body.appendChild(tooltipEl);
    return tooltipEl;
  }

  function buildRewardsHtml(q, forJournal) {
    const isEn = lang() === 'en';
    const r = q.rewards;
    if (!forJournal) {
      const chips = [];
      if (r.exp) chips.push(`<span class="qht-rew-chip exp">✦ +${r.exp} EXP</span>`);
      if (r.gold) chips.push(`<span class="qht-rew-chip gold"><img src="assets/items/gold_pouch.png" alt="G"/>+${r.gold} G</span>`);
      if (r.item) chips.push(`<span class="qht-rew-chip"><img src="${r.item.sprite}" alt=""/>${r.item.qty}× ${isEn ? r.item.nameEn : r.item.nameVi}</span>`);
      return chips.join('');
    }
    const cards = [];
    if (r.exp) {
      cards.push(`
        <div class="qj-rew-card exp">
          <img src="assets/items/starlight_dust.png" alt="EXP"/>
          <div class="qj-rew-info"><span class="qj-rew-val">+${r.exp} EXP</span><span class="qj-rew-name">${isEn ? 'Experience' : 'Kinh nghiệm'}</span></div>
        </div>
      `);
    }
    if (r.gold) {
      cards.push(`
        <div class="qj-rew-card">
          <img src="assets/items/gold_pouch.png" alt="Gold"/>
          <div class="qj-rew-info"><span class="qj-rew-val">+${r.gold} G</span><span class="qj-rew-name">${isEn ? 'Gold Coins' : 'Vàng'}</span></div>
        </div>
      `);
    }
    if (r.item) {
      cards.push(`
        <div class="qj-rew-card">
          <img src="${r.item.sprite}" alt=""/>
          <div class="qj-rew-info"><span class="qj-rew-val">×${r.item.qty}</span><span class="qj-rew-name">${isEn ? r.item.nameEn : r.item.nameVi}</span></div>
        </div>
      `);
    }
    return cards.join('');
  }

  function showTooltipFor(q, anchorEl) {
    const el = ensureTooltip();
    const catLbl = q.cat === 'main' ? tr('quest.badge_main') : tr('quest.badge_side');
    el.innerHTML = `
      <div class="qht-header">
        <div class="qht-title">${q.typeIcon} ${(q.titleVi ? (lang() === 'en' ? q.titleEn : q.titleVi) : tr(q.titleKey))}</div>
        <span class="qht-cat ${q.cat}">${catLbl}</span>
      </div>
      <div class="qht-howto-box">
        <div class="qht-howto-lbl">✦ ${tr('quest.howto_title')}</div>
        <div class="qht-howto-text">${(q.howtoVi ? (lang() === 'en' ? q.howtoEn : q.howtoVi) : tr(q.howtoKey))}</div>
      </div>
      <div class="qht-rewards">
        <span class="qht-rew-lbl">${tr('quest.rewards_title')}:</span>
        ${buildRewardsHtml(q, false)}
      </div>
    `;

    el.classList.remove('flip-left');
    const rect = anchorEl.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const tipW = 290;
    const tipH = el.offsetHeight || 190;

    let left = rect.right + 10;
    if (left + tipW > vw - 12) {
      left = Math.max(12, rect.left - tipW - 10);
      el.classList.add('flip-left');
    }
    let top = rect.top - 6;
    if (top + tipH > vh - 12) top = vh - tipH - 12;
    if (top < 12) top = 12;

    el.style.left = `${Math.round(left)}px`;
    el.style.top = `${Math.round(top)}px`;
    el.classList.add('show');
  }

  function scheduleTooltip(q, anchorEl) {
    if (document.body.classList.contains('is-mobile') || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)) return;
    clearTimeout(hoverTimer);
    currentHoverAnchor = anchorEl;
    hoverTimer = setTimeout(() => {
      if (currentHoverAnchor === anchorEl) showTooltipFor(q, anchorEl);
    }, 120);
  }

  function hideTooltip() {
    clearTimeout(hoverTimer);
    currentHoverAnchor = null;
    if (tooltipEl) tooltipEl.classList.remove('show');
  }

  // =========================================================================
  // ACTIVE QUEST TRACKER HUD (Top-Left, max 1 Main + 1 Side)
  // =========================================================================
  function ensureHud() {
    if (hudEl) return hudEl;
    hudEl = document.createElement('div');
    hudEl.id = 'quest-tracker-v2';
    hudEl.innerHTML = `
      <div class="qtv2-head" id="qtv2-head">
        <div class="qtv2-head-left">
          <img class="rpg-ui-ico" src="assets/ui/ui_quest.png?v=34" alt="Quests" />
          <span id="qtv2-head-title">${tr('quest.hud_title')}</span>
          <span class="qtv2-head-key">L</span>
        </div>
        <button type="button" class="qtv2-toggle-btn" id="qtv2-toggle" title="Thu gọn / Mở rộng">▾</button>
      </div>
      <div class="qtv2-body" id="qtv2-body"></div>
    `;
    document.body.appendChild(hudEl);

    hudEl.querySelector('#qtv2-toggle').addEventListener('click', (e) => {
      e.stopPropagation();
      state.collapsed = !state.collapsed;
      hudEl.classList.toggle('collapsed', state.collapsed);
      hudEl.querySelector('#qtv2-toggle').textContent = state.collapsed ? '▸' : '▾';
      hideTooltip();
      save();
    });

    hudEl.querySelector('#qtv2-head').addEventListener('click', () => {
      hideTooltip();
      openModal();
    });

    if (state.collapsed) {
      hudEl.classList.add('collapsed');
      hudEl.querySelector('#qtv2-toggle').textContent = '▸';
    }
    return hudEl;
  }

  function renderHud(zone, hero) {
    const el = ensureHud();
    if (!zone || !hero) return;
    const headTitle = el.querySelector('#qtv2-head-title');
    if (headTitle) headTitle.textContent = tr('quest.hud_title');

    const body = el.querySelector('#qtv2-body');
    const { activeMain, activeSide } = getActiveHudQuests(zone);
    const rows = [activeMain, activeSide].filter(Boolean);

    // Update DOM in-place when active quest IDs match (eliminates 3x/s innerHTML rebuilds & GC!)
    const sameRows = body.children.length === rows.length && rows.every((q, i) => body.children[i].dataset.qid === q.id);
    if (sameRows) {
      rows.forEach((q, i) => {
        const row = body.children[i];
        if (!row) return;
        const dir = getDirectionArrow(hero, q.target);
        const distEl = row.querySelector('.qtv2-dist');
        const fillEl = row.querySelector('.qtv2-prog-fill');
        const txtEl = row.querySelector('.qtv2-prog-txt');
        if (distEl) distEl.textContent = q.readyToClaim ? '★' : (dir.dist > 3 ? `${dir.dist}m ${dir.arrow}` : '★');
        if (fillEl) fillEl.style.width = `${q.pct}%`;
        if (txtEl) txtEl.textContent = `${q.cur}/${q.max}`;
      });
      return;
    }

    body.innerHTML = '';
    for (const q of rows) {
      const dir = getDirectionArrow(hero, q.target);
      const row = document.createElement('div');
      row.className = `qtv2-row ${q.cat === 'side' ? 'is-side' : 'is-main'}${q.readyToClaim ? ' is-ready' : ''}`;
      row.dataset.qid = q.id;
      const badge = q.cat === 'main' ? '👑' : '🧭';
      const rightTxt = q.readyToClaim ? '★' : (dir.dist > 3 ? `${dir.dist}m ${dir.arrow}` : '★');
      row.innerHTML = `
        <div class="qtv2-row-top">
          <div class="qtv2-row-title-wrap">
            <span class="qtv2-badge-ico">${badge}</span>
            <span class="qtv2-type-ico">${q.typeIcon}</span>
            <span class="qtv2-title">${(q.titleVi ? (lang() === 'en' ? q.titleEn : q.titleVi) : tr(q.titleKey))}</span>
          </div>
          <span class="qtv2-dist">${rightTxt}</span>
        </div>
        <div class="qtv2-prog-row">
          <div class="qtv2-prog-track"><div class="qtv2-prog-fill" style="width:${q.pct}%"></div></div>
          <span class="qtv2-prog-txt">${q.cur}/${q.max}</span>
        </div>
      `;
      row.addEventListener('mouseenter', () => scheduleTooltip(q, row));
      row.addEventListener('mouseleave', hideTooltip);
      row.addEventListener('click', () => {
        hideTooltip();
        state.activeTab = q.cat;
        state.selectedId = q.id;
        openModal();
      });
      body.appendChild(row);
    }
  }

  // =========================================================================
  // 2-COLUMN QUEST JOURNAL MODAL ([L] / HUD Click / Dock)
  // =========================================================================
  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'quest-journal-modal';
    modalEl.innerHTML = `
      <div class="qj-window" role="dialog" aria-modal="true">
        <div class="qj-gem qj-gem-tl">${GEM_SVG}</div>
        <div class="qj-gem qj-gem-tr">${GEM_SVG}</div>
        <div class="qj-gem qj-gem-bl">${GEM_SVG}</div>
        <div class="qj-gem qj-gem-br">${GEM_SVG}</div>

        <div class="qj-ribbon-wrap">
          <div class="qj-ribbon-outer">
            <div class="qj-ribbon-inner">
              <span class="qj-ribbon-diamond">◆</span>
              <span class="qj-ribbon-title" id="qj-ribbon-title">QUEST JOURNAL</span>
              <span class="qj-ribbon-diamond">◆</span>
            </div>
          </div>
        </div>

        <button type="button" class="qj-close-btn" id="qj-close-btn">[ESC] CLOSE</button>

        <div class="qj-columns">
          <div class="qj-col-left">
            <div class="qj-tabs" id="qj-tabs">
              <button type="button" class="qj-tab active" data-tab="main" id="qj-tab-main"></button>
              <button type="button" class="qj-tab" data-tab="side" id="qj-tab-side"></button>
              <button type="button" class="qj-tab" data-tab="done" id="qj-tab-done"></button>
            </div>
            <div class="qj-list-box" id="qj-list"></div>
          </div>
          <div class="qj-divider"></div>
          <div class="qj-col-right" id="qj-detail"></div>
        </div>

        <div class="qj-footer-bar" id="qj-footer-bar"></div>
      </div>
    `;
    document.body.appendChild(modalEl);

    modalEl.addEventListener('click', (e) => {
      if (e.target === modalEl) closeModal();
    });
    modalEl.querySelector('#qj-close-btn').addEventListener('click', closeModal);
    modalEl.querySelector('#qj-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.qj-tab');
      if (!btn) return;
      state.activeTab = btn.dataset.tab;
      if (window.AudioSFX) window.AudioSFX.play('ui_open');
      renderModal();
    });
    return modalEl;
  }

  function claimQuest(q) {
    invalidateQuestCache();
    if (!q || !q.readyToClaim) return;
    state.claimed[q.id] = true;
    state.seen[q.id] = true;
    save();

    const r = q.rewards || {};
    const hero = getHero();
    if (r.exp && window.LEVEL_SYSTEM) {
      window.LEVEL_SYSTEM.addExp(r.exp, hero ? { gx: hero.gx, gy: hero.gy } : null);
    }
    if (r.gold && window.RPG_SYSTEMS) {
      window.RPG_SYSTEMS.addGold(r.gold);
    }
    if (r.item && state.hooks.addItem) {
      state.hooks.addItem(r.item.id, r.item.qty);
    }
    if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
    if (state.hooks.showToast) {
      state.hooks.showToast(
        `🏆 ${tr('quest.toast_claimed')}`,
        `${(q.titleVi ? (lang() === 'en' ? q.titleEn : q.titleVi) : tr(q.titleKey))} (+${r.exp || 0} EXP, +${r.gold || 0} G)`
      );
    }
    renderModal();
    const z = getZone();
    if (z && hero) renderHud(z, hero);
  }

  function trackQuest(q) {
    invalidateQuestCache();
    if (!q) return;
    if (q.cat === 'main') state.trackedMainId = q.id;
    else state.trackedSideId = q.id;
    state.trackedFocusId = q.id;
    save();

    if (window.WORLD_LIFE && window.WORLD_LIFE.state) {
      window.WORLD_LIFE.state.showArrow = true;
    }
    if (window.FULLMAP_SYSTEM && window.FULLMAP_SYSTEM.state && q.target) {
      window.FULLMAP_SYSTEM.state.ping = { gx: q.target.gx, gy: q.target.gy, t: 2.0 };
    }
    if (window.AudioSFX) window.AudioSFX.play('pickup');
    if (state.hooks.showToast) {
      state.hooks.showToast(`🧭 ${tr('quest.toast_tracked')}`, (q.titleVi ? (lang() === 'en' ? q.titleEn : q.titleVi) : tr(q.titleKey)));
    }
    renderModal();
    const z = getZone(), h = getHero();
    if (z && h) renderHud(z, h);
  }

  function renderModal() {
    const el = ensureModal();
    const zone = getZone();
    const all = evaluateQuests(zone);

    el.querySelector('#qj-ribbon-title').textContent = tr('quest.journal_title');
    const isMobQ = document.body.classList.contains('is-mobile');
    el.querySelector('#qj-close-btn').textContent = isMobQ ? (lang() === 'en' ? '✕ Close' : '✕ Đóng') : (lang() === 'en' ? '[ESC] CLOSE' : '[ESC] ĐÓNG');
    el.querySelector('#qj-footer-bar').textContent = tr('quest.footer_hint');

    const mainList = all.filter((q) => q.cat === 'main' && !q.claimed);
    const sideList = all.filter((q) => q.cat === 'side' && !q.claimed);
    const doneList = all.filter((q) => q.claimed);

    const hasMainReady = mainList.some((q) => q.readyToClaim);
    const hasSideReady = sideList.some((q) => q.readyToClaim);

    const tMain = el.querySelector('#qj-tab-main');
    const tSide = el.querySelector('#qj-tab-side');
    const tDone = el.querySelector('#qj-tab-done');
    tMain.innerHTML = `${tr('quest.tab_main')} (${mainList.length})${hasMainReady ? '<span class="qj-tab-dot"></span>' : ''}`;
    tSide.innerHTML = `${tr('quest.tab_side')} (${sideList.length})${hasSideReady ? '<span class="qj-tab-dot"></span>' : ''}`;
    tDone.innerHTML = `${tr('quest.tab_done')} (${doneList.length})`;

    tMain.classList.toggle('active', state.activeTab === 'main');
    tSide.classList.toggle('active', state.activeTab === 'side');
    tDone.classList.toggle('active', state.activeTab === 'done');

    const visible = state.activeTab === 'main' ? mainList : (state.activeTab === 'side' ? sideList : doneList);
    const listBox = el.querySelector('#qj-list');
    listBox.innerHTML = '';

    let selected = visible.find((q) => q.id === state.selectedId) || visible[0] || null;
    if (selected) {
      state.selectedId = selected.id;
      if (!state.seen[selected.id]) { state.seen[selected.id] = true; save(); }
    }

    if (!visible.length) {
      listBox.innerHTML = `<div class="qj-empty">${tr('quest.empty_list')}</div>`;
    } else {
      for (const q of visible) {
        const isSel = selected && selected.id === q.id;
        const isTracked = state.trackedFocusId === q.id && !q.claimed;
        const isUnseen = !state.seen[q.id] && !q.claimed;
        const item = document.createElement('div');
        item.className = `qj-item${isSel ? ' selected' : ''}${q.readyToClaim ? ' ready' : ''}`;
        const statusTxt = q.claimed
          ? `<span class="qj-item-status done">✓ ${tr('quest.status_done')}</span>`
          : (q.readyToClaim
            ? `<span class="qj-item-status ready">★ ${tr('quest.status_ready')}</span>`
            : `<span>${q.cur}/${q.max} (${q.pct}%)</span>`);
        item.innerHTML = `
          <div class="qj-item-top">
            <div class="qj-item-name">
              <span>${q.cat === 'main' ? '👑' : '🧭'}</span>
              <span>${q.typeIcon} ${(q.titleVi ? (lang() === 'en' ? q.titleEn : q.titleVi) : tr(q.titleKey))}</span>
            </div>
            ${isUnseen ? '<span class="qj-new-dot"></span>' : (isTracked ? `<span class="qj-item-tracked">★</span>` : '')}
          </div>
          <div class="qj-item-meta">
            <span>${q.cat === 'main' ? tr('quest.badge_main') : tr('quest.badge_side')}</span>
            ${statusTxt}
          </div>
        `;
        item.addEventListener('click', () => {
          state.selectedId = q.id;
          state.seen[q.id] = true;
          save();
          renderModal();
        });
        item.addEventListener('mouseenter', () => scheduleTooltip(q, item));
        item.addEventListener('mouseleave', hideTooltip);
        listBox.appendChild(item);
      }
    }

    const detail = el.querySelector('#qj-detail');
    if (!selected) {
      detail.innerHTML = `<div class="qj-empty">${tr('quest.empty_list')}</div>`;
      return;
    }

    const catLbl = selected.cat === 'main' ? tr('quest.badge_main') : tr('quest.badge_side');
    let firstPendingFound = false;
    const stepsHtml = selected.steps.map((s) => {
      const cls = s.done ? 'done' : (!firstPendingFound ? (firstPendingFound = true, 'current') : '');
      const mark = s.done ? '✔' : (cls === 'current' ? '▶' : '○');
      return `
        <div class="qj-step ${cls}">
          <div class="qj-step-left">
            <span class="qj-step-check">${mark}</span>
            <span>${(s.labelVi ? (lang() === 'en' ? s.labelEn : s.labelVi) : tr(s.labelKey))}</span>
          </div>
          <span class="qj-step-count">${Math.min(s.cur, s.max)}/${s.max}</span>
        </div>
      `;
    }).join('');

    const isTracked = state.trackedFocusId === selected.id && !selected.claimed;
    detail.innerHTML = `
      <div class="qj-detail-head">
        <div class="qj-detail-title"><span>${selected.typeIcon}</span><span>${selected.titleVi ? (lang() === 'en' ? selected.titleEn : selected.titleVi) : tr(selected.titleKey)}</span></div>
        <span class="qht-cat ${selected.cat}">${catLbl}</span>
      </div>
      <p class="qj-lore">${selected.loreVi ? (lang() === 'en' ? selected.loreEn : selected.loreVi) : tr(selected.loreKey)}</p>
      <div>
        <div class="qj-sec-label">✦ ${tr('quest.steps_title')}</div>
        <div class="qj-steps-box">${stepsHtml}</div>
      </div>
      <div class="qj-howto-box">
        <div class="qj-sec-label">✦ ${tr('quest.guide_title')}</div>
        <div class="qj-howto-text">${selected.howtoVi ? (lang() === 'en' ? selected.howtoEn : selected.howtoVi) : tr(selected.howtoKey)}</div>
      </div>
      <div>
        <div class="qj-sec-label">✦ ${tr('quest.rewards_title')}</div>
        <div class="qj-rewards-grid">${buildRewardsHtml(selected, true)}</div>
      </div>
      <div class="qj-actions">
        ${!selected.claimed ? `<button type="button" class="qj-btn track${isTracked ? ' active' : ''}" id="qj-btn-track">🧭 ${isTracked ? tr('quest.btn_tracking') : tr('quest.btn_track')}</button>` : ''}
        <button type="button" class="qj-btn claim" id="qj-btn-claim" ${selected.readyToClaim ? '' : 'disabled'}>🎁 ${selected.claimed ? tr('quest.btn_claimed') : tr('quest.btn_claim')}</button>
      </div>
    `;

    const trackBtn = detail.querySelector('#qj-btn-track');
    if (trackBtn) trackBtn.addEventListener('click', () => trackQuest(selected));
    const claimBtn = detail.querySelector('#qj-btn-claim');
    if (claimBtn && selected.readyToClaim) claimBtn.addEventListener('click', () => claimQuest(selected));
  }

  function openModal() {
    hideTooltip();
    if (state.hooks.onBeforeOpen) state.hooks.onBeforeOpen();
    if (state.hooks.clearKeys) state.hooks.clearKeys();
    state.open = true;
    const el = ensureModal();
    renderModal();
    el.classList.add('show');
    if (window.AudioSFX) window.AudioSFX.play('ui_open');
  }

  function closeModal() {
    hideTooltip();
    if (!state.open) return;
    state.open = false;
    if (modalEl) modalEl.classList.remove('show');
    if (state.hooks.clearKeys) state.hooks.clearKeys();
  }

  function toggleModal() {
    if (state.open) closeModal();
    else openModal();
  }

  // =========================================================================
  // EVENT HOOKS & UPDATE LOOP
  // =========================================================================
  function onBushChopped() {
    invalidateQuestCache();
    state.counters.bushesChopped++;
    save();
  }
  function onMonsterKilled() {
    invalidateQuestCache();
    state.counters.monstersKilled++;
    save();
  }
  function onQSkillUsed(rk) {
    invalidateQuestCache();
    if (!rk) return;
    state.counters.qSkillByBiome[rk] = true;
    save();
  }
  function onCastleEntered(rk) {
    invalidateQuestCache();
    if (!rk) return;
    state.counters.enteredCastleByBiome[rk] = true;
    save();
  }
  function onFishCaught() {
    invalidateQuestCache();
    state.counters.fishCaught++;
    save();
  }
  function onCorridorEventCompleted(ev) {
    invalidateQuestCache();
    if (!ev) return;
    if (ev.kind === 'outpost') {
      state.counters.outpostVisited = true;
    } else if (ev.kind !== 'ruins') {
      state.counters.corridorEventsDone = (state.counters.corridorEventsDone || 0) + 1;
    }
    save();
    const z = getZone(), h = getHero();
    if (z && h) renderHud(z, h);
    if (state.open) renderModal();
  }

  function update(dt, zone, hero) {
    if (!zone || !hero) return;
    if (zone.isCastleInterior) {
      const rk = getRegionKey(zone);
      if (!state.counters.enteredCastleByBiome[rk]) {
        state.counters.enteredCastleByBiome[rk] = true;
        save();
      }
    }
    lastHudTick += dt;
    if (lastHudTick >= 0.5) {
      lastHudTick = 0;
      renderHud(zone, hero);
    }
  }

  load();

  if (window.I18N && window.I18N.onChange) {
    window.I18N.onChange(() => {
      const z = getZone(), h = getHero();
      if (z && h) renderHud(z, h);
      if (state.open) renderModal();
    });
  }

  window.QUEST_SYSTEM = {
    state,
    load,
    save,
    evaluateQuests,
    getActiveHudQuests,
    getTrackedTarget,
    openModal,
    closeModal,
    toggleModal,
    isOpen: () => state.open,
    update,
    onBushChopped,
    onMonsterKilled,
    onQSkillUsed,
    onCastleEntered,
    onFishCaught,
    onCorridorEventCompleted,
    registerHooks(h) { state.hooks = Object.assign(state.hooks, h || {}); }
  };
})();
