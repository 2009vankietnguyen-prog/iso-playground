(() => {
  'use strict';

  /**
   * 12 RELICS BUILD SYSTEM & GAME JUICE (relics_system.js)
   * - 12 distinct Relics (8 Adventure/Chest/Trial/Merchant + 4 Boss Relics), max 3 equipped simultaneously.
   * - Renders crisp 3-Slot Relic Bar + Owned Relics drawer directly inside Inventory [E].
   * - Real gameplay effects: Whirlwind Dash, 3rd-Hit Chain Lightning, Soul Leech & 6-tile Magnet,
   *   Night +35% DMG, Hunter +40% Speed burst, Thorn Reflect +30 HP, Burn DoT, +50% Gold & +15% Crit,
   *   Golem Heart, Bramble Crown, Quantum Prism, Glacial Chill.
   * - Parabolic bouncing Loot Pops that magnetize smoothly to Hero + Hit-Stop timer (~35ms on Crit).
   */

  const STORAGE_KEY = 'iso_relics_v1';

  const RELICS = [
    { id: 'wind_claw',       ico: '🌪', src: 'adventure', vi: 'Móng Vuốt Gió',       en: 'Wind Claw',         dVi: 'Lướt [Space] tạo lốc xoáy gây 22 sát thương + đẩy lùi quái.',      dEn: 'Dodge [Space] unleashes a 22-DMG whirlwind with knockback.' },
    { id: 'storm_stone',     ico: '⚡', src: 'adventure', vi: 'Đá Sét',              en: 'Storm Stone',       dVi: 'Mỗi đòn đánh thứ 3 phóng tia sét lan sang 2 quái gần nhất.',       dEn: 'Every 3rd hit arcs Chain Lightning to 2 nearby enemies.' },
    { id: 'soul_ring',       ico: '💍', src: 'adventure', vi: 'Nhẫn Hút Hồn',        en: 'Soul Leech Ring',   dVi: 'Hạ quái hồi +10 HP và tự hút vật phẩm rơi trong 6 ô.',             dEn: 'Defeating foes heals +10 HP & expands Loot Magnet to 6 tiles.' },
    { id: 'firefly_lantern', ico: '🏮', src: 'adventure', vi: 'Lồng Đèn Đom Đóm',    en: 'Firefly Lantern',   dVi: 'Ban đêm tăng +35% sát thương & tăng tầm nhìn xua sương.',         dEn: 'At night, +35% attack damage & wider vision radius.' },
    { id: 'hunter_boots',    ico: '🥾', src: 'adventure', vi: 'Ủng Thợ Săn',         en: 'Hunter Boots',      dVi: 'Chặt cây hoặc hạ quái tăng +40% tốc chạy trong 3 giây.',           dEn: 'Chopping trees or slaying foes grants +40% speed for 3s.' },
    { id: 'thorn_plate',     ico: '🛡', src: 'adventure', vi: 'Mảnh Giáp Gai',       en: 'Thorn Plate',       dVi: '+30 Max HP & phản lại 30% sát thương khi bị đánh.',                dEn: '+30 Max HP & reflects 30% damage back to attackers.' },
    { id: 'ember_charm',     ico: '🔥', src: 'adventure', vi: 'Bùa Lửa Cổ',          en: 'Ember Charm',       dVi: 'Đòn đánh gây thiêu đốt (6 DMG/s trong 3s) kèm đốm lửa.',           dEn: 'Attacks inflict Burn DoT (6 DMG/s for 3s) with flame sparks.' },
    { id: 'rogue_band',      ico: '🪙', src: 'adventure', vi: 'Nhẫn Đạo Tặc',        en: 'Rogue Band',        dVi: 'Tăng +50% Gold rơi và +15% tỉ lệ Chí mạng (Crit).',                dEn: '+50% Gold drops and +15% Critical Hit chance.' },
    { id: 'golem_heart',     ico: '💚', src: 'boss',      vi: 'Trái Tim Golem',      en: 'Golem Heart',       dVi: 'Di vật Boss: +45 Max HP & hồi Stamina nhanh hơn +20%.',            dEn: 'Boss Relic: +45 Max HP & +20% faster Stamina regen.' },
    { id: 'bramble_crown',   ico: '👑', src: 'boss',      vi: 'Vương Miện Gai',      en: 'Bramble Crown',     dVi: 'Di vật Boss: Đòn xoay nhịp 3 tăng +30% Crit & hồi +6 Stamina.',    dEn: 'Boss Relic: 3rd combo spin deals +30% Crit & restores +6 Stamina.' },
    { id: 'cyber_prism',     ico: '🔷', src: 'boss',      vi: 'Lăng Kính Lượng Tử',  en: 'Quantum Prism',     dVi: 'Di vật Boss: Giảm 30% hồi chiêu kỹ năng [Q] mọi đảo.',             dEn: 'Boss Relic: Reduces [Q] Biome Skill cooldown by 30%.' },
    { id: 'glacial_sigil',   ico: '❄', src: 'boss',      vi: 'Ấn Băng Vĩnh Cửu',    en: 'Glacial Sigil',     dVi: 'Di vật Boss: Đòn đánh làm chậm quái vật 35% trong 2.5s.',          dEn: 'Boss Relic: Attacks chill & slow wild monsters by 35% for 2.5s.' }
  ];

  const RELIC_MAP = Object.fromEntries(RELICS.map((r) => [r.id, r]));

  const state = {
    owned: { wind_claw: true }, // Starter relic unlocked so player can immediately test equipping!
    equipped: ['wind_claw', null, null], // 3 Relic slots
    hitCounter: 0,
    hunterBuffT: 0,
    hitStopT: 0,
    lootPops: [],   // { gx, gy, vx, vy, z, vz, col, icon, itemId, qty, gold, life }
    lightningFx: [],// { x1, y1, x2, y2, life }
    whirlFx: [],    // { gx, gy, r, life }
    hooks: {}
  };

  let panelEl = null;

  function lang() {
    return (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
  }
  function isNight() {
    const h = (window.ATMOSPHERE && window.ATMOSPHERE.worldTime) ? window.ATMOSPHERE.worldTime.hour : 12;
    return h >= 20 || h < 5;
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.owned) state.owned = Object.assign({ wind_claw: true }, d.owned);
      if (Array.isArray(d.equipped) && d.equipped.length === 3) {
        state.equipped = d.equipped.map((id) => (id && state.owned[id] ? id : null));
      }
    } catch (_) {}
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        owned: state.owned,
        equipped: state.equipped
      }));
    } catch (_) {}
  }

  function isEquipped(id) {
    return state.equipped.includes(id);
  }

  function equipRelic(id) {
    if (!state.owned[id]) return false;
    const curIdx = state.equipped.indexOf(id);
    if (curIdx >= 0) {
      state.equipped[curIdx] = null; // Unequip on click
      save();
      renderInventoryPanel();
      if (window.AudioSFX) window.AudioSFX.play('ui_close');
      return true;
    }
    const emptyIdx = state.equipped.indexOf(null);
    if (emptyIdx >= 0) {
      state.equipped[emptyIdx] = id;
    } else {
      state.equipped[2] = id; // Replace slot 3 cleanly
    }
    save();
    renderInventoryPanel();
    if (window.AudioSFX) window.AudioSFX.play('pickup');
    return true;
  }

  function unequipSlot(idx) {
    if (idx < 0 || idx > 2 || !state.equipped[idx]) return false;
    state.equipped[idx] = null;
    save();
    renderInventoryPanel();
    if (window.AudioSFX) window.AudioSFX.play('ui_close');
    return true;
  }

  function grantRandomRelic(srcFilter) {
    const pool = RELICS.filter((r) => !state.owned[r.id] && (!srcFilter || r.src === srcFilter));
    const pickPool = pool.length ? pool : RELICS.filter((r) => !state.owned[r.id]);
    if (!pickPool.length) return null;
    const chosen = pickPool[Math.floor(Math.random() * pickPool.length)];
    state.owned[chosen.id] = true;
    save();
    if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
    if (state.hooks.showToast) {
      const isEn = lang() === 'en';
      state.hooks.showToast(
        `${chosen.ico} ${isEn ? 'New Relic:' : 'Nhận Di Vật:'} ${isEn ? chosen.en : chosen.vi}!`,
        (isEn ? chosen.dEn : chosen.dVi) + (isEn ? ' (Equip in Bag [E])' : ' (Lắp trong Túi Đồ [E])')
      );
    }
    renderInventoryPanel();
    return chosen;
  }

  // =========================================================================
  // GAMEPLAY STAT & COMBAT EFFECT HOOKS
  // =========================================================================
  function getBonusMaxHp() {
    return (isEquipped('thorn_plate') ? 30 : 0) + (isEquipped('golem_heart') ? 45 : 0);
  }
  function getCritChanceBonus() {
    return isEquipped('rogue_band') ? 0.15 : 0;
  }
  function getDamageMultiplier() {
    return (isEquipped('firefly_lantern') && isNight()) ? 1.35 : 1.0;
  }
  function getGoldMultiplier() {
    return isEquipped('rogue_band') ? 1.5 : 1.0;
  }
  function getSpeedMultiplier() {
    return state.hunterBuffT > 0 ? 1.4 : 1.0;
  }
  function getMagnetRadius() {
    return isEquipped('soul_ring') ? 6.2 : 3.4;
  }
  function triggerHitStop(ms) {
    state.hitStopT = Math.max(state.hitStopT, (ms || 35) / 1000);
  }

  function onHeroDash(zone, hero) {
    if (!isEquipped('wind_claw') || !zone || !hero) return;
    state.whirlFx.push({ gx: hero.gx, gy: hero.gy, r: 4.5, life: 0.35 });
    if (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.damageMonstersInArc) {
      window.ADVENTURE_WORLD.damageMonstersInArc(zone, hero, null, 22, false);
    }
  }

  function onHeroAttackHit(zone, hero, primaryTarget) {
    state.hitCounter++;
    // 1) Storm Stone: Every 3rd hit fires Chain Lightning to 2 nearest monsters!
    if (isEquipped('storm_stone') && state.hitCounter % 3 === 0 && window.ADVENTURE_WORLD && zone) {
      const data = window.ADVENTURE_WORLD.state.zones[zone.regionKey || zone.key];
      if (data && data.monsters && data.monsters.length) {
        const sorted = data.monsters
          .filter((m) => m.hp > 0 && Math.hypot(m.gx - hero.gx, m.gy - hero.gy) <= 10)
          .sort((a, b) => Math.hypot(a.gx - hero.gx, a.gy - hero.gy) - Math.hypot(b.gx - hero.gx, b.gy - hero.gy))
          .slice(0, 2);
        let px = hero.gx, py = hero.gy;
        for (const m of sorted) {
          state.lightningFx.push({ x1: px, y1: py, x2: m.gx, y2: m.gy, life: 0.24 });
          px = m.gx; py = m.gy;
          m.hp -= 18;
          m.hitFlash = 0.16;
          window.ADVENTURE_WORLD.state.dmgTexts.push({ gx: m.gx, gy: m.gy, wyOff: -30, text: '⚡-18', col: '#38f8ff', life: 0.75 });
        }
        if (sorted.length && window.AudioSFX) window.AudioSFX.play('q_cyber');
      }
    }
    // 2) Ember Charm (Burn DoT) & Glacial Sigil (Slow) on nearby hit monsters
    if ((isEquipped('ember_charm') || isEquipped('glacial_sigil')) && window.ADVENTURE_WORLD && zone) {
      const data = window.ADVENTURE_WORLD.state.zones[zone.regionKey || zone.key];
      if (data && data.monsters) {
        for (const m of data.monsters) {
          if (Math.hypot(m.gx - hero.gx, m.gy - hero.gy) <= 5.0) {
            if (isEquipped('ember_charm')) m.burnT = 3.0;
            if (isEquipped('glacial_sigil')) m.chillT = 2.5;
          }
        }
      }
    }
  }

  function onMonsterKilled(zone, hero, gx, gy) {
    if (isEquipped('hunter_boots')) state.hunterBuffT = 3.0;
    if (isEquipped('soul_ring') && window.SURVIVAL_REBUILD) {
      const maxHp = window.SURVIVAL_REBUILD.getMaxHp();
      window.SURVIVAL_REBUILD.state.hp = Math.min(maxHp, window.SURVIVAL_REBUILD.state.hp + 10);
    }
    spawnLootPop(gx, gy, { col: '#ffd166', gold: 0 });
  }

  function onTreeChopped() {
    if (isEquipped('hunter_boots')) state.hunterBuffT = 3.0;
  }

  function onHeroDamaged(amount, zone, hero) {
    if (!isEquipped('thorn_plate') || !zone || !hero) return;
    const refl = Math.max(4, Math.round(amount * 0.30));
    if (window.ADVENTURE_WORLD) {
      window.ADVENTURE_WORLD.damageMonstersInArc(zone, hero, null, refl, false);
    }
  }

  // =========================================================================
  // PARABOLIC MAGNETIZED LOOT POPS ("Game Juice")
  // =========================================================================
  function spawnLootPop(gx, gy, opts = {}) {
    const a = Math.random() * Math.PI * 2;
    const spd = 1.6 + Math.random() * 1.4;
    state.lootPops.push({
      gx, gy,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      z: 2,
      vz: 48 + Math.random() * 16,
      col: opts.col || '#ffe082',
      itemId: opts.itemId || null,
      qty: opts.qty || 0,
      gold: opts.gold || 0,
      life: 12
    });
  }

  function update(dt, zone, hero) {
    if (state.hitStopT > 0) {
      state.hitStopT = Math.max(0, state.hitStopT - dt);
      return true; // Signals brief 35ms hit-stop freeze frame!
    }
    if (state.hunterBuffT > 0) state.hunterBuffT = Math.max(0, state.hunterBuffT - dt);

    // Tick Burn DoT & Chill on wild monsters
    if (zone && !zone.isCave && !zone.isInterior && window.ADVENTURE_WORLD) {
      const data = window.ADVENTURE_WORLD.state.zones[zone.regionKey || zone.key];
      if (data && data.monsters) {
        for (const m of data.monsters) {
          if (m.burnT > 0) {
            m.burnT -= dt;
            m.hp -= 6 * dt;
          }
          if (m.chillT > 0) m.chillT -= dt;
        }
      }
    }

    // Update FX
    for (let i = state.lightningFx.length - 1; i >= 0; i--) {
      state.lightningFx[i].life -= dt;
      if (state.lightningFx[i].life <= 0) state.lightningFx.splice(i, 1);
    }
    for (let i = state.whirlFx.length - 1; i >= 0; i--) {
      state.whirlFx[i].life -= dt;
      if (state.whirlFx[i].life <= 0) state.whirlFx.splice(i, 1);
    }

    // Update Parabolic Magnetized Loot Pops!
    if (hero) {
      const magR = getMagnetRadius();
      for (let i = state.lootPops.length - 1; i >= 0; i--) {
        const lp = state.lootPops[i];
        lp.life -= dt;
        if (lp.z > 0 || lp.vz > 0) {
          lp.gx += lp.vx * dt;
          lp.gy += lp.vy * dt;
          lp.z += lp.vz * dt;
          lp.vz -= 160 * dt;
          if (lp.z <= 0) { lp.z = 0; lp.vz = 0; lp.vx *= 0.3; lp.vy *= 0.3; }
        } else {
          const d = Math.hypot(hero.gx - lp.gx, hero.gy - lp.gy);
          if (d <= magR) {
            const spd = 11 * dt;
            lp.gx += ((hero.gx - lp.gx) / (d || 1)) * spd;
            lp.gy += ((hero.gy - lp.gy) / (d || 1)) * spd;
          }
          if (d <= 1.1 || lp.life <= 0) {
            if (lp.gold > 0 && window.RPG_SYSTEMS) window.RPG_SYSTEMS.addGold(lp.gold);
            if (lp.itemId && lp.qty > 0 && state.hooks.addItem) state.hooks.addItem(lp.itemId, lp.qty);
            if (window.AudioSFX) window.AudioSFX.play('pickup');
            state.lootPops.splice(i, 1);
          }
        }
      }
    }
    return false;
  }

  function renderWorld(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV) {
    ctx.save();
    // Chain Lightning Bolts
    for (const ln of state.lightningFx) {
      const p1 = gridToWorld(ln.x1, ln.y1), p2 = gridToWorld(ln.x2, ln.y2);
      const y1 = getGroundScreenY(ln.x1, ln.y1, LAND_ELEV, 0) - 18;
      const y2 = getGroundScreenY(ln.x2, ln.y2, LAND_ELEV, 0) - 14;
      const mx = (p1.wx + p2.wx) / 2 + (Math.random() - 0.5) * 14;
      const my = (y1 + y2) / 2 + (Math.random() - 0.5) * 10;
      ctx.strokeStyle = '#38f8ff';
      ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(p1.wx, y1); ctx.lineTo(mx, my); ctx.lineTo(p2.wx, y2); ctx.stroke();
    }
    // Wind Claw Whirlwind Ring
    for (const wh of state.whirlFx) {
      const p = gridToWorld(wh.gx, wh.gy);
      const sy = getGroundScreenY(wh.gx, wh.gy, LAND_ELEV, 0) - 8;
      const prog = 1 - wh.life / 0.35;
      ctx.strokeStyle = `rgba(184, 255, 156, ${Math.max(0, 1 - prog)})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(p.wx, sy, 18 + prog * 46, 9 + prog * 23, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // Parabolic Loot Orbs
    for (const lp of state.lootPops) {
      const p = gridToWorld(lp.gx, lp.gy);
      const sy = getGroundScreenY(lp.gx, lp.gy, LAND_ELEV, 0) - 4 - lp.z;
      ctx.fillStyle = '#16132b';
      ctx.beginPath(); ctx.arc(p.wx, sy, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = lp.col;
      ctx.beginPath(); ctx.arc(p.wx, sy, 3.5, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // =========================================================================
  // 3-SLOT RELIC DRAWER INSIDE INVENTORY MODAL [E]
  // =========================================================================
  function renderInventoryPanel() {
    const invWin = document.querySelector('#inventory-modal .inv-window');
    if (!invWin) return;
    if (!panelEl) {
      panelEl = document.createElement('div');
      panelEl.id = 'relics-inv-panel';
      panelEl.style.cssText = 'margin-top:10px;padding-top:8px;border-top:1.5px solid rgba(214,162,94,0.35);font-family:Segoe UI,system-ui,sans-serif;';
      const footer = invWin.querySelector('.inv-footer');
      if (footer) invWin.insertBefore(panelEl, footer);
      else invWin.appendChild(panelEl);
    }

    const isEn = lang() === 'en';
    const slotsHtml = state.equipped.map((rid, idx) => {
      const r = rid ? RELIC_MAP[rid] : null;
      return `<button data-unequip="${idx}" title="${r ? (isEn ? r.dEn : r.dVi) : ''}" style="flex:1;background:${r ? '#2d2542' : '#141122'};border:1.5px solid ${r ? '#ffd166' : '#4a4061'};border-radius:4px;padding:5px 7px;color:#fff3d6;font:700 11px/1.2 Consolas,monospace;cursor:pointer;text-align:left;">
        ${r ? `${r.ico} ${isEn ? r.en : r.vi}` : `<span style="color:#7d7394">${isEn ? `Slot ${idx + 1} (Empty)` : `Ô ${idx + 1} (Trống)`}</span>`}
      </button>`;
    }).join('');

    const ownedList = RELICS.filter((r) => state.owned[r.id]);
    const listHtml = ownedList.map((r) => {
      const eq = isEquipped(r.id);
      return `<button data-eq="${r.id}" title="${isEn ? r.dEn : r.dVi}" style="background:${eq ? '#3b2f1f' : '#1f1b2e'};border:1.5px solid ${eq ? '#ffd166' : '#504569'};border-radius:4px;padding:4px 7px;color:${eq ? '#ffe39e' : '#ded6eb'};font:700 11px/1.2 Consolas,monospace;cursor:pointer;">
        ${r.ico} ${isEn ? r.en : r.vi} ${eq ? '✓' : ''}
      </button>`;
    }).join('');

    panelEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
        <span style="font:800 11px Consolas,monospace;color:#ffd166;">✨ ${isEn ? 'RELICS EQUIPPED (MAX 3)' : 'DI VẬT TRANG BỊ (TỐI ĐA 3 Ô)'}</span>
        <span style="font:700 10px Consolas,monospace;color:#a99ec0;">${ownedList.length}/12 ${isEn ? 'Collected' : 'Đã sưu tầm'}</span>
      </div>
      <div style="display:flex;gap:6px;margin-bottom:6px;">${slotsHtml}</div>
      <div style="display:flex;flex-wrap:wrap;gap:5px;">${listHtml}</div>
    `;

    panelEl.querySelectorAll('[data-unequip]').forEach((b) => {
      b.onclick = () => unequipSlot(Number(b.dataset.unequip));
    });
    panelEl.querySelectorAll('[data-eq]').forEach((b) => {
      b.onclick = () => equipRelic(b.dataset.eq);
    });
  }

  load();
  if (window.I18N && window.I18N.onChange) {
    window.I18N.onChange(() => renderInventoryPanel());
  }

  window.RELICS_SYSTEM = {
    RELICS,
    RELIC_MAP,
    state,
    load,
    save,
    isEquipped,
    equipRelic,
    unequipSlot,
    grantRandomRelic,
    getBonusMaxHp,
    getCritChanceBonus,
    getDamageMultiplier,
    getGoldMultiplier,
    getSpeedMultiplier,
    getMagnetRadius,
    triggerHitStop,
    onHeroDash,
    onHeroAttackHit,
    onMonsterKilled,
    onTreeChopped,
    onHeroDamaged,
    spawnLootPop,
    update,
    renderWorld,
    renderInventoryPanel,
    registerHooks(h) { state.hooks = Object.assign(state.hooks, h || {}); }
  };
})();
