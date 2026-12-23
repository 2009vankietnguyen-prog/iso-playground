(() => {
  'use strict';

  /**
   * 6 WORLD EVENT ZONES ALONG THE 20K×50K RECTANGULAR CORRIDOR (world_events_corridor.js — v28)
   * Fills the entire 1,100-tile journey between the Start Town (gy=1360) and Boss Fortress (gy=92)
   * with 6 distinct interactive encounter zones, wave rituals, meteor mining, hidden black markets,
   * shadow mini-boss duels & a Boss-Slayer Vanguard Outpost!
   */

  const STORAGE_KEY = 'iso_v28_world_events_v1';

  const BASE_EVENTS = [
    {
      slot: 'ambush_camp',
      kind: 'ambush',
      gx: 642, gy: 1140, clearR: 15,
      icon: '⚔', color: '#ff9248',
      names: {
        MEADOW:  { vi: 'Trại Phục Kích Thảo Nguyên', en: 'Meadow Ambush Camp' },
        WOODS:   { vi: 'Trại Độc Dược Rừng Sâu',     en: 'Deepwood Poacher Camp' },
        PYRAMID: { vi: 'Trại Cướp Sa Mạc',           en: 'Desert Raider Camp' },
        CYBER:   { vi: 'Trạm Phục Kích Cyber',       en: 'Cyber Ambush Node' },
        FROST:   { vi: 'Trại Săn Bão Tuyết',         en: 'Blizzard Raider Camp' },
        FOUNDRY: { vi: 'Ổ Phục Kích Hỏa Lò',         en: 'Smelter Ambush Camp' }
      },
      promptVi: '[F] ⚔ Kích Hoạt Phục Kích & Mở Rương Trại',
      promptEn: '[F] ⚔ Trigger Ambush & Claim War Chest'
    },
    {
      slot: 'blood_altar',
      kind: 'blood_altar',
      gx: 926, gy: 960, clearR: 16,
      icon: '🩸', color: '#ff4d6d',
      names: {
        MEADOW:  { vi: 'Huyết Đàn Cổ Đại (3 Đợt)',   en: 'Crimson Blood Altar (3 Waves)' },
        WOODS:   { vi: 'Huyết Thụ Tế Đàn (3 Đợt)',   en: 'Bloodroot Ritual Altar (3 Waves)' },
        PYRAMID: { vi: 'Đàn Tế Nhật Thực (3 Đợt)',   en: 'Eclipse Blood Altar (3 Waves)' },
        CYBER:   { vi: 'Lõi Huyết Dữ Liệu (3 Đợt)',  en: 'Crimson Core Altar (3 Waves)' },
        FROST:   { vi: 'Huyết Đàn Băng Giá (3 Đợt)', en: 'Frostblood Altar (3 Waves)' },
        FOUNDRY: { vi: 'Lò Tế Dung Nham (3 Đợt)',    en: 'Magma Ritual Altar (3 Waves)' }
      },
      promptVi: '[F] 🩸 Khai Mở Huyết Đàn (3 Đợt Quái → Relic + 1,500G)',
      promptEn: '[F] 🩸 Begin Blood Ritual (3 Waves → Relic + 1,500G)'
    },
    {
      slot: 'meteor_crater',
      kind: 'meteor',
      gx: 638, gy: 780, clearR: 15,
      icon: '☄', color: '#c77dff',
      names: {
        MEADOW:  { vi: 'Hố Thiên Thạch Tinh Tú',     en: 'Starlight Meteor Crater' },
        WOODS:   { vi: 'Hố Sao Rừng Ngọc',           en: 'Emerald Starfall Crater' },
        PYRAMID: { vi: 'Hố Thiên Thạch Hoàng Kim',   en: 'Golden Meteor Crater' },
        CYBER:   { vi: 'Hố Vệ Tinh Rơi Neon',        en: 'Fallen Satellite Crater' },
        FROST:   { vi: 'Hố Thiên Thạch Băng Tinh',   en: 'Glacial Meteor Crater' },
        FOUNDRY: { vi: 'Hố Thiên Thạch Quặng Sao',   en: 'Star-Ore Meteor Crater' }
      },
      promptVi: '[F] ☄ Đào Lõi Thiên Thạch (Gọi Quái Hoàng Kim + Mảnh Sao)',
      promptEn: '[F] ☄ Mine Meteor Core (Golden Mutants + Starlight)'
    },
    {
      slot: 'ruins_market',
      kind: 'ruins',
      gx: 930, gy: 620, clearR: 15,
      icon: '🏛', color: '#5ef2ff',
      names: {
        MEADOW:  { vi: 'Tàn Tích Cổ Vật & Chợ Đen',  en: 'Ancient Ruins & Black Market' },
        WOODS:   { vi: 'Đền Hoang & Chợ Rừng Sâu',   en: 'Overgrown Shrine & Market' },
        PYRAMID: { vi: 'Ốc Đảo Bí Ẩn & Chợ Đen',     en: 'Hidden Oasis Black Market' },
        CYBER:   { vi: 'Kho Ngầm & Chợ Đen Neon',    en: 'Underground Neon Black Market' },
        FROST:   { vi: 'Tàn Tích Băng & Chợ Đen',    en: 'Frozen Ruins & Black Market' },
        FOUNDRY: { vi: 'Kho Rèn Ngầm & Chợ Đen',     en: 'Foundry Vault & Black Market' }
      },
      promptVi: '[F] 🏛 Hồi Đầy 100% & Mở Chợ Đen Viễn Chinh',
      promptEn: '[F] 🏛 Full Restore & Open Expedition Black Market'
    },
    {
      slot: 'cursed_arena',
      kind: 'miniboss',
      gx: 646, gy: 460, clearR: 16,
      icon: '💀', color: '#ffd166',
      names: {
        MEADOW:  { vi: 'Chiến Trường Cổ Đại (Mini-Boss)', en: 'Ancient Duel Ring (Mini-Boss)' },
        WOODS:   { vi: 'Huyết Trì Quái Thú (Mini-Boss)',  en: 'Feral Colosseum (Mini-Boss)' },
        PYRAMID: { vi: 'Đấu Trường Anubis (Mini-Boss)',   en: 'Anubis Duel Ring (Mini-Boss)' },
        CYBER:   { vi: 'Đấu Trường Cyber (Mini-Boss)',    en: 'Cyber Duel Ring (Mini-Boss)' },
        FROST:   { vi: 'Đấu Trường Băng Vương (Mini-Boss)', en: 'Glacial Arena (Mini-Boss)' },
        FOUNDRY: { vi: 'Đấu Trường Lò Thép (Mini-Boss)',  en: 'Iron Colosseum (Mini-Boss)' }
      },
      promptVi: '[F] 💀 Thách Đấu Mini-Boss Biến Dị Bóng Tối (+2,200G)',
      promptEn: '[F] 💀 Challenge Shadow Mutant Mini-Boss (+2,200G)'
    },
    {
      slot: 'vanguard_outpost',
      kind: 'outpost',
      gx: 784, gy: 268, clearR: 15,
      icon: '🔥', color: '#6ef28a',
      names: {
        MEADOW:  { vi: 'Tiền Đồn Cổng Pháo Đài Boss', en: 'Boss Gate Vanguard Outpost' },
        WOODS:   { vi: 'Tiền Đồn Dưới Chân Đại Thụ',  en: 'World-Tree Vanguard Outpost' },
        PYRAMID: { vi: 'Tiền Đồn Chân Kim Tự Tháp',   en: 'Pyramid Vanguard Outpost' },
        CYBER:   { vi: 'Tiền Đồn Tháp Neon Boss',     en: 'Neon Spire Vanguard Outpost' },
        FROST:   { vi: 'Tiền Đồn Thành Băng Boss',    en: 'Frost Gate Vanguard Outpost' },
        FOUNDRY: { vi: 'Tiền Đồn Cổng Lò Cao Boss',   en: 'Foundry Gate Vanguard Outpost' }
      },
      promptVi: '[F] 🔥 Nghỉ Lửa Trại Tiền Đồn (Hồi 100% + Buff +30% ATK)',
      promptEn: '[F] 🔥 Rest at Vanguard Bonfire (100% Heal + +30% ATK)'
    }
  ];

  const state = {
    cooldowns: {},   // { evId: timestampMsReady }
    cleared: {},     // { evId: count }
    activeWave: null, // { evId, rk, kind, gx, gy, wave, maxWaves, remaining, nextWaveT }
    hooks: {}
  };

  function lang() {
    return (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
  }
  function isEn() { return lang() === 'en'; }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d && d.cleared) state.cleared = d.cleared;
    } catch (_) {}
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ cleared: state.cleared }));
    } catch (_) {}
  }

  const _evDefsCache = Object.create(null);
  function getEventDefs(rk) {
    const key = rk || 'MEADOW';
    if (_evDefsCache[key]) return _evDefsCache[key];
    const out = BASE_EVENTS.map((e) => {
      const nm = e.names[key] || e.names.MEADOW;
      return {
        ...e,
        id: `${key}_ev_${e.slot}`,
        vi: nm.vi,
        en: nm.en
      };
    });
    _evDefsCache[key] = out;
    return out;
  }

  function isInSafeOutpost(zone, gx, gy, extraPad = 0) {
    if (!zone || zone.isCave || zone.isInterior) return false;
    const op = BASE_EVENTS[5]; // vanguard_outpost at (784, 268)
    return Math.hypot(gx - op.gx, gy - op.gy) <= (op.clearR + 2 + extraPad);
  }

  function snapEventCell(zone, gx, gy) {
    if (!zone || !zone.flags) return { gx, gy };
    const N = zone.size || 1568;
    const b = (window.WORLD_BORDERS && window.WORLD_BORDERS.getBounds) ? window.WORLD_BORDERS.getBounds(zone) : { x0: 0, x1: N, y0: 0, y1: N };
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

  let hudEl = null;
  function updateEventHud() {
    if (typeof document === 'undefined') return;
    if (!state.activeWave) {
      if (hudEl) hudEl.style.display = 'none';
      return;
    }
    if (!hudEl) {
      hudEl = document.createElement('div');
      hudEl.id = 'corridor-event-hud';
      hudEl.style.cssText = [
        'position:fixed;top:92px;left:50%;transform:translateX(-50%);z-index:260;',
        'background:rgba(14,11,26,0.92);border:1.5px solid #ffd166;border-radius:10px;',
        'padding:7px 14px;color:#fff6de;font:700 12px Consolas,monospace;',
        'box-shadow:0 4px 18px rgba(0,0,0,0.55);pointer-events:none;text-align:center;'
      ].join('');
      document.body.appendChild(hudEl);
    }
    const aw = state.activeWave;
    const ev = aw.ev;
    hudEl.style.display = 'block';
    hudEl.style.borderColor = ev.color || '#ffd166';
    const title = isEn() ? ev.en : ev.vi;
    hudEl.innerHTML = `<span style="color:${ev.color || '#ffd166'}">${ev.icon} ${title}</span> • ` +
      (isEn() ? `Wave ${aw.wave}/${aw.maxWaves} • Left: <b>${aw.remaining}</b>` : `Đợt ${aw.wave}/${aw.maxWaves} • Còn: <b>${aw.remaining}</b>`);
  }

  function spawnEventSquad(zone, ev, count, opts = {}) {
    if (!window.ADVENTURE_WORLD || !window.ADVENTURE_WORLD.getZoneData) return 0;
    const adv = window.ADVENTURE_WORLD.getZoneData(zone);
    if (!adv) return 0;
    const defs = window.ADVENTURE_WORLD.MONSTER_DEFS[adv.rk] || window.ADVENTURE_WORLD.MONSTER_DEFS.MEADOW;
    const tc = zone.townCenter || { gx: 784, gy: 1360 };
    const prog = Math.max(0.15, Math.min(1.0, (tc.gy - ev.gy) / Math.max(1, tc.gy - 92)));
    let spawned = 0;

    for (let i = 0; i < count; i++) {
      const a = (i / Math.max(1, count)) * Math.PI * 2 + Math.random() * 0.25;
      const r = 6.5 + (i % 3) * 2.2;
      const sp = snapEventCell(zone, Math.round(ev.gx + Math.cos(a) * r), Math.round(ev.gy + Math.sin(a) * r));
      const gx = sp.gx;
      const gy = sp.gy;
      const isBossLead = (i === 0 && (opts.miniboss || opts.elite));
      const def = isBossLead ? defs[3] : defs[(i + Math.floor(prog * defs.length)) % defs.length];
      const hpMul = isBossLead && opts.miniboss ? 3.8 : (isBossLead ? 1.8 : (1.0 + prog * 0.65));
      const dmgMul = isBossLead && opts.miniboss ? 1.45 : (1.0 + prog * 0.3);
      const mob = {
        def,
        gx, gy, homeX: ev.gx, homeY: ev.gy,
        lv: Math.round((def.lv || 10) * (1 + prog * 0.55) + (opts.wave || 0) * 3),
        size: isBossLead && opts.miniboss ? Math.round((def.size || 64) * 1.32) : (def.size || 48),
        hp: Math.round((def.hp || 800) * hpMul),
        maxHp: Math.round((def.hp || 800) * hpMul),
        dmg: Math.round((def.dmg || 22) * dmgMul),
        exp: Math.round((def.exp || 80) * (isBossLead ? 3.0 : 1.35)),
        gold: Math.round((def.gold || 40) * (isBossLead ? 3.5 : 1.5)),
        vx: 0, vy: 0, kbX: 0, kbY: 0,
        atkCd: 0.5, teleT: 0, teleMax: 0.42,
        hitFlash: 0, patrolT: 1.0, flankSign: i % 2 ? 1 : -1,
        alertT: 0.9, aggroLock: 30, enraged: !!opts.miniboss && i === 0,
        isDevSpawn: true,
        eventId: ev.id,
        mutantType: (opts.forceMutant && i < (opts.mutantCount || 2))
          ? opts.forceMutant
          : ((isBossLead && opts.miniboss) ? 'shadow' : null)
      };
      adv.monsters.push(mob);
      spawned++;
    }
    return spawned;
  }

  function grantEventReward(ev) {
    state.cleared[ev.id] = (state.cleared[ev.id] || 0) + 1;
    state.cooldowns[ev.id] = performance.now() + 90000; // 90s replayable cooldown!
    save();

    if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
    if (ev.kind === 'blood_altar') {
      if (window.RPG_SYSTEMS) window.RPG_SYSTEMS.addGold(1500);
      if (window.LEVEL_SYSTEM) window.LEVEL_SYSTEM.addExp(1200, { gx: ev.gx, gy: ev.gy });
      if (state.hooks.addItem) { state.hooks.addItem('starlight_dust', 4); state.hooks.addItem('upgrade_stone', 3); }
      if (window.RELICS_SYSTEM && window.RELICS_SYSTEM.grantRandomRelic) window.RELICS_SYSTEM.grantRandomRelic('boss');
      if (state.hooks.showToast) state.hooks.showToast('🩸 CHINH PHỤC HUYẾT ĐÀN!', '+1,500 Gold • 4× Mảnh Sao • 3× Đá Cường Hóa • +1 Di Vật!');
    } else if (ev.kind === 'miniboss') {
      if (window.RPG_SYSTEMS) window.RPG_SYSTEMS.addGold(2200);
      if (window.LEVEL_SYSTEM) window.LEVEL_SYSTEM.addExp(1800, { gx: ev.gx, gy: ev.gy });
      if (state.hooks.addItem) { state.hooks.addItem('ancient_relic', 2); state.hooks.addItem('upgrade_stone', 5); }
      if (window.RELICS_SYSTEM && window.RELICS_SYSTEM.grantRandomRelic) window.RELICS_SYSTEM.grantRandomRelic('boss');
      if (state.hooks.showToast) state.hooks.showToast('💀 HẠ GỤC MINI-BOSS BÓNG TỐI!', '+2,200 Gold • 2× Di Vật Cổ • 5× Đá Cường Hóa!');
    } else if (ev.kind === 'meteor') {
      if (window.RPG_SYSTEMS) window.RPG_SYSTEMS.addGold(900);
      if (window.LEVEL_SYSTEM) window.LEVEL_SYSTEM.addExp(800, { gx: ev.gx, gy: ev.gy });
      if (state.hooks.addItem) { state.hooks.addItem('starlight_dust', 5); state.hooks.addItem('upgrade_stone', 3); }
      if (state.hooks.showToast) state.hooks.showToast('☄ THU HOẠCH LÕI THIÊN THẠCH!', '+900 Gold • 5× Mảnh Ánh Sao • 3× Đá Cường Hóa!');
    } else if (ev.kind === 'ambush') {
      if (window.RPG_SYSTEMS) window.RPG_SYSTEMS.addGold(650);
      if (window.LEVEL_SYSTEM) window.LEVEL_SYSTEM.addExp(550, { gx: ev.gx, gy: ev.gy });
      if (state.hooks.addItem) { state.hooks.addItem('upgrade_stone', 3); state.hooks.addItem('starlight_dust', 2); }
      if (state.hooks.showToast) state.hooks.showToast('⚔ QUÉT SẠCH TRẠI PHỤC KÍCH!', '+650 Gold • 3× Đá Cường Hóa • 2× Mảnh Sao!');
    }
    if (window.QUEST_SYSTEM && window.QUEST_SYSTEM.onCorridorEventCompleted) {
      window.QUEST_SYSTEM.onCorridorEventCompleted(ev);
    }
    updateEventHud();
  }

  function handleInteract(zone, hero) {
    if (!zone || zone.isCave || zone.isInterior || !hero) return false;
    const rk = zone.regionKey || zone.key;
    const list = getEventDefs(rk);
    for (const ev of list) {
      if (Math.hypot(hero.gx - ev.gx, hero.gy - ev.gy) > 5.2) continue;

      if (ev.kind === 'ruins') {
        if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.state) {
          window.SURVIVAL_REBUILD.state.hp = window.SURVIVAL_REBUILD.getMaxHp();
          window.SURVIVAL_REBUILD.state.stamina = window.SURVIVAL_REBUILD.getMaxStamina ? window.SURVIVAL_REBUILD.getMaxStamina() : 100;
          window.SURVIVAL_REBUILD.state.energy = 100;
          window.SURVIVAL_REBUILD.refreshHud(true);
        }
        if (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.openWanderingMerchant) {
          window.ADVENTURE_WORLD.openWanderingMerchant(rk);
        }
        state.cleared[ev.id] = (state.cleared[ev.id] || 0) + 1;
        save();
        if (window.QUEST_SYSTEM && window.QUEST_SYSTEM.onCorridorEventCompleted) {
          window.QUEST_SYSTEM.onCorridorEventCompleted(ev);
        }
        if (state.hooks.showToast) state.hooks.showToast(`🏛 ${ev.vi}`, 'Đã hồi đầy 100% sức lực & mở Chợ Đen Viễn Chinh!');
        return true;
      }

      if (ev.kind === 'outpost') {
        if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.state) {
          window.SURVIVAL_REBUILD.state.hp = window.SURVIVAL_REBUILD.getMaxHp();
          window.SURVIVAL_REBUILD.state.stamina = window.SURVIVAL_REBUILD.getMaxStamina ? window.SURVIVAL_REBUILD.getMaxStamina() : 100;
          window.SURVIVAL_REBUILD.state.energy = 100;
          window.SURVIVAL_REBUILD.refreshHud(true);
        }
        if (window.V25_OVERHAUL && window.V25_OVERHAUL.grantBlessing) {
          window.V25_OVERHAUL.grantBlessing('Lửa Trại Tiền Đồn Boss');
          if (window.V25_OVERHAUL.state && window.V25_OVERHAUL.state.blessing) {
            window.V25_OVERHAUL.state.blessing.atkMul = 1.30;
            window.V25_OVERHAUL.state.blessing.timer = 240;
          }
        }
        state.cleared[ev.id] = (state.cleared[ev.id] || 0) + 1;
        save();
        if (window.QUEST_SYSTEM && window.QUEST_SYSTEM.onCorridorEventCompleted) {
          window.QUEST_SYSTEM.onCorridorEventCompleted(ev);
        }
        if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
        if (state.hooks.showToast) state.hooks.showToast(`🔥 ${ev.vi}`, 'Hồi đầy 100% HP/Thể Lực • Nhận Buff +30% ATK (240s)!');
        return true;
      }

      // Combat Events (Ambush, Blood Altar, Meteor, Mini-Boss)
      if (state.activeWave && state.activeWave.evId === ev.id) {
        if (state.hooks.showToast) state.hooks.showToast(`⚔ ${ev.vi}`, `Sự kiện đang diễn ra — còn ${state.activeWave.remaining} quái!`);
        return true;
      }
      const cdUntil = state.cooldowns[ev.id] || 0;
      if (performance.now() < cdUntil) {
        const sec = Math.ceil((cdUntil - performance.now()) / 1000);
        if (state.hooks.showToast) state.hooks.showToast(`⏳ ${ev.vi}`, `Sự kiện hồi lại sau ${sec}s!`);
        return true;
      }

      if (ev.kind === 'blood_altar') {
        const cnt = spawnEventSquad(zone, ev, 7, { elite: true, wave: 1 });
        state.activeWave = { ev, evId: ev.id, rk, wave: 1, maxWaves: 3, remaining: cnt, nextWaveT: 0 };
        if (window.AudioSFX) window.AudioSFX.play('q_steam');
        if (state.hooks.showToast) state.hooks.showToast('🩸 HUYẾT ĐÀN ĐỢT 1/3!', 'Tiêu diệt hết 3 đợt quái để nhận Di Vật & 1,500 Gold!');
        return true;
      }
      if (ev.kind === 'ambush') {
        const cnt = spawnEventSquad(zone, ev, 9, { elite: true, wave: 1 });
        state.activeWave = { ev, evId: ev.id, rk, wave: 1, maxWaves: 1, remaining: cnt, nextWaveT: 0 };
        if (window.AudioSFX) window.AudioSFX.play('q_steam');
        if (state.hooks.showToast) state.hooks.showToast('⚔ PHỤC KÍCH TRẠI QUÁI!', 'Quét sạch 9 tên mai phục để mở Rương Chiến Lợi Phẩm!');
        return true;
      }
      if (ev.kind === 'meteor') {
        const cnt = spawnEventSquad(zone, ev, 7, { forceMutant: 'golden', mutantCount: 2, wave: 1 });
        state.activeWave = { ev, evId: ev.id, rk, wave: 1, maxWaves: 1, remaining: cnt, nextWaveT: 0 };
        if (window.AudioSFX) window.AudioSFX.play('q_steam');
        if (state.hooks.showToast) state.hooks.showToast('☄ ĐÁNH THỨC QUÁI HOÀNG KIM!', 'Hạ gục 2 Quái Biến Dị Hoàng Kim & đàn canh hố để lấy 5× Mảnh Sao!');
        return true;
      }
      if (ev.kind === 'miniboss') {
        const cnt = spawnEventSquad(zone, ev, 7, { miniboss: true, wave: 2 });
        state.activeWave = { ev, evId: ev.id, rk, wave: 1, maxWaves: 1, remaining: cnt, nextWaveT: 0 };
        if (window.AudioSFX) window.AudioSFX.play('q_steam');
        if (state.hooks.showToast) state.hooks.showToast('💀 MINI-BOSS BIẾN DỊ XUẤT HIỆN!', 'Đánh bại Chúa Tể Bóng Tối để nhận +2,200 Gold & Di Vật!');
        return true;
      }
    }
    return false;
  }

  function update(dt, zone, hero) {
    if (!zone || zone.isCave || zone.isInterior) {
      if (state.activeWave) { state.activeWave = null; updateEventHud(); }
      return;
    }
    // Passive campfire heal inside Vanguard Outpost safe zone
    if (hero && isInSafeOutpost(zone, hero.gx, hero.gy, -6) && window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.state) {
      const maxHp = window.SURVIVAL_REBUILD.getMaxHp();
      if (window.SURVIVAL_REBUILD.state.hp < maxHp) {
        window.SURVIVAL_REBUILD.state.hp = Math.min(maxHp, window.SURVIVAL_REBUILD.state.hp + 8.0 * dt);
      }
    }
    if (!state.activeWave) { updateEventHud(); return; }
    const aw = state.activeWave;
    if (aw.rk !== (zone.regionKey || zone.key)) { state.activeWave = null; return; }
    const adv = window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.getZoneData ? window.ADVENTURE_WORLD.getZoneData(zone) : null;
    if (!adv) return;

    const alive = adv.monsters.filter((m) => m.eventId === aw.evId && m.hp > 0).length;
    aw.remaining = alive;
    if (alive <= 0) {
      if (aw.wave < aw.maxWaves) {
        aw.nextWaveT += dt;
        if (aw.nextWaveT >= 1.4) {
          aw.nextWaveT = 0;
          aw.wave++;
          const cnt = spawnEventSquad(zone, aw.ev, 7 + aw.wave * 2, {
            elite: true,
            miniboss: aw.wave === aw.maxWaves,
            forceMutant: aw.wave === aw.maxWaves ? 'shadow' : 'golden',
            mutantCount: 2,
            wave: aw.wave
          });
          aw.remaining = cnt;
          if (window.AudioSFX) window.AudioSFX.play('q_steam');
          if (state.hooks.showToast) state.hooks.showToast(`🩸 HUYẾT ĐÀN ĐỢT ${aw.wave}/${aw.maxWaves}!`, 'Quái tinh anh & biến dị đang tràn ra!');
        }
      } else {
        const doneEv = aw.ev;
        state.activeWave = null;
        grantEventReward(doneEv);
      }
    }
    updateEventHud();
  }

  function renderWorld(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (!zone || zone.isCave || zone.isInterior || !hero) return;
    const rk = zone.regionKey || zone.key;
    const list = getEventDefs(rk);

    ctx.save();
    for (const ev of list) {
      const dist = Math.hypot(hero.gx - ev.gx, hero.gy - ev.gy);
      if (dist > 64) continue;

      const w = gridToWorld(ev.gx, ev.gy);
      const sy = getGroundScreenY(ev.gx, ev.gy, LAND_ELEV, 0);
      const pulse = 0.6 + 0.4 * Math.sin(now * 0.005 + ev.gy);
      const isAct = !!(state.activeWave && state.activeWave.evId === ev.id);
      const onCd = performance.now() < (state.cooldowns[ev.id] || 0);

      // Dramatic ground rune circle (iso 2:1)
      const rad = (ev.clearR || 14) * 5.2;
      ctx.save();
      ctx.globalAlpha = isAct ? 0.85 : (onCd ? 0.25 : 0.55 * pulse);
      ctx.strokeStyle = ev.color;
      ctx.lineWidth = isAct ? 3.0 : 2.0;
      ctx.beginPath();
      ctx.ellipse(Math.round(w.wx), Math.round(sy), rad, rad * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = ev.color;
      ctx.globalAlpha = isAct ? 0.18 : 0.08 * pulse;
      ctx.fill();
      ctx.restore();

      // Center Monument Sprite (uses real interior/prop PNGs — zero crude boxes!)
      const iProps = window.GAME_ASSETS && window.GAME_ASSETS.interiorProps;
      const monSpr = (ev.kind === 'blood_altar' || ev.kind === 'miniboss')
        ? (iProps && iProps.int_astrolabe_altar && iProps.int_astrolabe_altar.img)
        : (ev.kind === 'outpost' || ev.kind === 'ambush')
          ? (iProps && iProps.int_brazier_pillar && iProps.int_brazier_pillar.img)
          : (iProps && iProps.int_treasure_chest && iProps.int_treasure_chest.img);
      if (monSpr) {
        const mh = ev.kind === 'ambush' || ev.kind === 'ruins' ? 46 : 64;
        const mw = Math.round((monSpr.width / Math.max(1, monSpr.height)) * mh);
        ctx.drawImage(monSpr, Math.round(w.wx - mw / 2), Math.round(sy - mh + 6), mw, mh);
      }

      // Floating Icon & Title Banner
      ctx.font = '900 11px Consolas, monospace';
      ctx.textAlign = 'center';
      const title = isAct
        ? `${ev.icon} ${ev.vi} — Đợt ${state.activeWave.wave}/${state.activeWave.maxWaves} (Còn ${state.activeWave.remaining})`
        : `${ev.icon} ${isEn() ? ev.en : ev.vi}`;
      const ty = Math.round(sy - 72 + Math.sin(now * 0.006) * 2.5);
      const tw = Math.ceil(ctx.measureText(title).width) + 16;
      ctx.fillStyle = 'rgba(12, 10, 24, 0.88)';
      ctx.fillRect(Math.round(w.wx - tw / 2), ty - 11, tw, 19);
      ctx.strokeStyle = ev.color;
      ctx.lineWidth = 1.4;
      ctx.strokeRect(Math.round(w.wx - tw / 2) + 0.5, ty - 10.5, tw - 1, 18);
      ctx.fillStyle = ev.color;
      ctx.fillText(title, Math.round(w.wx), ty + 2);

      if (dist <= 5.5 && !isAct) {
        const prompt = onCd
          ? `⏳ Hồi lại sau ${Math.ceil(((state.cooldowns[ev.id] || 0) - performance.now()) / 1000)}s`
          : (isEn() ? ev.promptEn : ev.promptVi);
        const pw = Math.ceil(ctx.measureText(prompt).width) + 16;
        ctx.fillStyle = 'rgba(18, 14, 34, 0.94)';
        ctx.fillRect(Math.round(w.wx - pw / 2), ty + 13, pw, 19);
        ctx.strokeStyle = '#ffe082';
        ctx.strokeRect(Math.round(w.wx - pw / 2) + 0.5, ty + 13.5, pw - 1, 18);
        ctx.fillStyle = '#fff3c4';
        ctx.fillText(prompt, Math.round(w.wx), ty + 26);
      }
    }
    ctx.restore();
  }

  load();

  window.WORLD_EVENTS = {
    BASE_EVENTS,
    state,
    getEventDefs,
    isInSafeOutpost,
    getActiveEvent: () => state.activeWave,
    clearCooldowns: () => { state.cooldowns = {}; },
    handleInteract,
    update,
    renderWorld,
    registerHooks(h) { state.hooks = Object.assign(state.hooks, h || {}); }
  };
})();
