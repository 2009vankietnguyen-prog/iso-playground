(() => {
  'use strict';

  /**
   * ISO PLAYGROUND v24 — UNIFIED EXPANSION SYSTEMS (v24_systems.js)
   * - Idea 1: 5-Tier Weapon Rarity (Thường -> Thần Thoại) + 1-3 Substats + Reforge (Tẩy Dòng)
   * - Idea 4: Mutant / Bounty Mini-Bosses (Hoàng Kim & Bóng Tối) w/ Aura, Radar & Bonus Loot
   * - Idea 6: Blood Moon & Meteor Shower Night Events w/ Sky Tint, Collectible Star Shards & 3x Rare Drop
   * - Idea 7: Bestiary Milestones (10 / 30 / 100 kills) -> Permanent +ATK%, +MaxHP, +Luck Buffs
   * - Idea 8: Endless Wave Arena Statue at Central Meadow Square (Escalating Waves, Boss every 5 Waves)
   * - Royal UI Delayed HP Trail Bar + 18 New Monster AI Hooks + 14 New Weapon Effects
   */

  const STORAGE_KEY = 'iso_v24_systems_v1';

  const RARITIES = [
    { id: 'common',    vi: 'Thường',     en: 'Common',    col: '#d8dce6', mul: 1.00, subs: 1, weight: 46 },
    { id: 'rare',      vi: 'Hiếm',       en: 'Rare',      col: '#5ecbff', mul: 1.18, subs: 1, weight: 28 },
    { id: 'epic',      vi: 'Sử Thi',     en: 'Epic',      col: '#c77dff', mul: 1.42, subs: 2, weight: 16 },
    { id: 'legendary', vi: 'Huyền Thoại',en: 'Legendary', col: '#ffd166', mul: 1.78, subs: 2, weight: 8  },
    { id: 'mythic',    vi: 'Thần Thoại', en: 'Mythic',    col: '#ff5d8f', mul: 2.35, subs: 3, weight: 2  }
  ];

  const SUBSTAT_POOL = [
    { key: 'atkPct',   vi: 'Sát Thương',  en: 'ATK',       min: 6,  max: 24, unit: '%' },
    { key: 'crit',     vi: 'Chí Mạng',    en: 'Crit',      min: 3,  max: 14, unit: '%' },
    { key: 'critDmg',  vi: 'ST Chí Mạng', en: 'Crit DMG',  min: 10, max: 40, unit: '%' },
    { key: 'lifesteal',vi: 'Hút Máu',     en: 'Lifesteal', min: 1,  max: 6,  unit: '%' },
    { key: 'bossDmg',  vi: 'Diệt Boss',   en: 'Boss DMG',  min: 8,  max: 28, unit: '%' },
    { key: 'luck',     vi: 'May Mắn',     en: 'Luck',      min: 5,  max: 20, unit: '%' }
  ];

  const state = {
    weaponRolls: {},   // { weaponId: { rarity: 'epic', subs: [{key, val}] } }
    bestWave: 0,
    arena: {
      active: false,
      wave: 0,
      remaining: 0,
      spawnCooldown: 0,
      statueGx: 342,
      statueGy: 344
    },
    event: {
      type: null,      // null | 'blood_moon' | 'meteor_shower'
      timer: 0,
      stars: [],       // [{ gx, gy, life }]
      starSpawnT: 0
    },
    bestiaryBuffs: { atkPct: 0, hpFlat: 0, luckPct: 0, milestones: 0 },
    hpTrailPct: 100,
    bossTrailPct: 100
  };

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.weaponRolls) state.weaponRolls = d.weaponRolls;
      if (typeof d.bestWave === 'number') state.bestWave = d.bestWave;
    } catch (_) {}
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        weaponRolls: state.weaponRolls,
        bestWave: state.bestWave
      }));
    } catch (_) {}
  }

  // =========================================================================
  // 1. IDEA 1: WEAPON RARITY + SUBSTATS + REFORGE (TẨY DÒNG)
  // =========================================================================
  function rollRarity(luckBonus = 0) {
    const total = RARITIES.reduce((s, r) => s + r.weight, 0);
    let roll = Math.random() * total;
    if (luckBonus > 0 && Math.random() < Math.min(0.45, luckBonus * 0.01)) {
      roll = Math.max(0, roll - 18); // Bias toward higher tiers
    }
    let acc = 0;
    for (let i = RARITIES.length - 1; i >= 0; i--) {
      acc += RARITIES[i].weight;
      if (roll <= acc) return RARITIES[i];
    }
    return RARITIES[0];
  }

  function rollWeapon(weaponId, luckBonus = 0) {
    if (!weaponId) return null;
    const rar = rollRarity(luckBonus);
    const pool = SUBSTAT_POOL.slice();
    const subs = [];
    for (let i = 0; i < rar.subs; i++) {
      const idx = Math.floor(Math.random() * pool.length);
      const st = pool.splice(idx, 1)[0];
      const tierBoost = 1 + RARITIES.findIndex((r) => r.id === rar.id) * 0.16;
      const val = Math.round((st.min + Math.random() * (st.max - st.min)) * tierBoost);
      subs.push({ key: st.key, val });
    }
    const res = { rarity: rar.id, subs };
    state.weaponRolls[weaponId] = res;
    save();
    return res;
  }

  function getWeaponRoll(weaponId) {
    if (!weaponId) return null;
    if (!state.weaponRolls[weaponId]) return rollWeapon(weaponId, state.bestiaryBuffs.luckPct);
    return state.weaponRolls[weaponId];
  }

  function getRarityMeta(rarityId) {
    return RARITIES.find((r) => r.id === rarityId) || RARITIES[0];
  }

  function getActiveWeaponRollStats() {
    const heldId = (window.HOTBAR_SYSTEM && window.HOTBAR_SYSTEM.getActiveItemId) ? window.HOTBAR_SYSTEM.getActiveItemId() : null;
    if (!heldId) return { atkMul: 1, crit: 0, critDmg: 0, lifesteal: 0, bossDmg: 0, luck: 0 };
    const r = getWeaponRoll(heldId);
    if (!r) return { atkMul: 1, crit: 0, critDmg: 0, lifesteal: 0, bossDmg: 0, luck: 0 };
    const meta = getRarityMeta(r.rarity);
    let atkPct = 0, crit = 0, critDmg = 0, lifesteal = 0, bossDmg = 0, luck = 0;
    for (const s of (r.subs || [])) {
      if (s.key === 'atkPct') atkPct += s.val;
      else if (s.key === 'crit') crit += s.val / 100;
      else if (s.key === 'critDmg') critDmg += s.val / 100;
      else if (s.key === 'lifesteal') lifesteal += s.val / 100;
      else if (s.key === 'bossDmg') bossDmg += s.val / 100;
      else if (s.key === 'luck') luck += s.val;
    }
    return {
      rarity: meta,
      atkMul: meta.mul * (1 + atkPct / 100),
      crit, critDmg, lifesteal, bossDmg, luck
    };
  }

  function reforgeWeapon(weaponId) {
    const costGold = 250;
    if (window.RPG_SYSTEMS && window.RPG_SYSTEMS.state) {
      if (window.RPG_SYSTEMS.state.gold < costGold) return { ok: false, reason: 'Không đủ 250 Gold!' };
      window.RPG_SYSTEMS.state.gold -= costGold;
      window.RPG_SYSTEMS.save();
    }
    const res = rollWeapon(weaponId, state.bestiaryBuffs.luckPct + 10);
    if (window.AudioSFX) window.AudioSFX.play('buy');
    return { ok: true, roll: res };
  }

  // =========================================================================
  // 2. IDEA 7: BESTIARY MILESTONES (10 / 30 / 100 KILLS -> PERMANENT BUFFS)
  // =========================================================================
  function recalcBestiaryBuffs() {
    const kills = (window.COMBAT_VFX && window.COMBAT_VFX.state && window.COMBAT_VFX.state.kills) || {};
    let atkPct = 0, hpFlat = 0, luckPct = 0, milestones = 0;
    for (const kc of Object.values(kills)) {
      if (kc >= 10)  { atkPct += 2; hpFlat += 15; milestones++; }
      if (kc >= 30)  { atkPct += 4; hpFlat += 35; luckPct += 3; milestones++; }
      if (kc >= 100) { atkPct += 8; hpFlat += 80; luckPct += 6; milestones++; }
    }
    state.bestiaryBuffs = { atkPct, hpFlat, luckPct, milestones };
    return state.bestiaryBuffs;
  }

  // =========================================================================
  // 3. IDEA 4: MUTANT / BOUNTY MINI-BOSSES (HOÀNG KIM & BÓNG TỐI)
  // =========================================================================
  function maybeMutateMonster(m, depthRatio = 0) {
    if (!m || m.mutantType || m.isNightRim) return;
    const chance = (state.event.type === 'blood_moon' ? 0.14 : 0.055) + depthRatio * 0.04;
    if (Math.random() > chance) return;
    const isGold = Math.random() < 0.52;
    m.mutantType = isGold ? 'golden' : 'shadow';
    m.maxHp = Math.round(m.maxHp * (isGold ? 2.2 : 2.8));
    m.hp = m.maxHp;
    m.dmg = Math.round(m.dmg * (isGold ? 1.25 : 1.45));
    m.gold = Math.round(m.gold * (isGold ? 5.0 : 3.2));
    m.exp = Math.round(m.exp * 3.0);
    m.size = Math.round((m.size || 46) * 1.18);
  }

  function onMutantKilled(m, hooks) {
    if (!m || !m.mutantType) return;
    const bonusGold = m.mutantType === 'golden' ? 600 : 380;
    if (window.RPG_SYSTEMS) window.RPG_SYSTEMS.addGold(bonusGold);
    if (hooks && hooks.addItem) {
      hooks.addItem('upgrade_stone', m.mutantType === 'golden' ? 3 : 2);
      hooks.addItem('starlight_dust', 2);
    }
    if (hooks && hooks.showToast) {
      hooks.showToast(
        m.mutantType === 'golden' ? '👑 Hạ Quái Biến Dị Hoàng Kim!' : '🌑 Hạ Quái Biến Dị Bóng Tối!',
        `+${bonusGold} Gold, Đá Cường Hóa & Mảnh Ánh Sao!`
      );
    }
  }

  // =========================================================================
  // 4. IDEA 6: BLOOD MOON & METEOR SHOWER NIGHT EVENTS
  // =========================================================================
  function triggerEvent(type, dur = 90) {
    state.event.type = type;
    state.event.timer = dur;
    state.event.stars = [];
    state.event.starSpawnT = 1.0;
    updateEventBanner();
    if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
  }

  function getRareDropMultiplier() {
    const evMul = state.event.type ? 3.0 : 1.0;
    const luckMul = 1 + (state.bestiaryBuffs.luckPct || 0) * 0.01;
    return evMul * luckMul;
  }

  function ensureEventBanner() {
    let el = document.getElementById('v24-event-banner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'v24-event-banner';
      document.body.appendChild(el);
    }
    return el;
  }

  function updateEventBanner() {
    const el = ensureEventBanner();
    if (!state.event.type) {
      el.classList.remove('visible');
      return;
    }
    const sec = Math.max(0, Math.ceil(state.event.timer));
    if (state.event.type === 'blood_moon') {
      el.innerHTML = `🩸 ĐÊM HUYẾT NGUYỆT • ×3 Tỷ Lệ Đồ Hiếm & Biến Dị • ⏳ ${sec}s`;
    } else {
      el.innerHTML = `☄️ MƯA SAO BĂNG • Nhặt Mảnh Sao Ngoài Rừng • ×3 Đồ Hiếm • ⏳ ${sec}s`;
    }
    el.classList.add('visible');
  }

  // =========================================================================
  // 5. IDEA 8: ENDLESS WAVE ARENA (CENTRAL MEADOW SQUARE)
  // =========================================================================
  function ensureArenaHud() {
    let el = document.getElementById('v24-arena-hud');
    if (!el) {
      el = document.createElement('div');
      el.id = 'v24-arena-hud';
      document.body.appendChild(el);
    }
    return el;
  }

  function updateArenaHud() {
    const el = ensureArenaHud();
    if (!state.arena.active) {
      el.classList.remove('visible');
      return;
    }
    el.innerHTML = `<span>⚔️ ĐẤU TRƯỜNG WAVE ${state.arena.wave} • Quái còn: ${state.arena.remaining} • 🏆 Kỷ lục: ${state.bestWave}</span><button id="v24-arena-stop">Rời Đấu Trường</button>`;
    el.classList.add('visible');
    const btn = el.querySelector('#v24-arena-stop');
    if (btn) btn.onclick = () => stopArena();
  }

  function startArena(zone, hero) {
    if (!zone || !hero) return;
    state.arena.active = true;
    state.arena.wave = 0;
    state.arena.remaining = 0;
    state.arena.spawnCooldown = 0.6;
    updateArenaHud();
    if (window.AudioSFX) window.AudioSFX.play('q_steam');
  }

  function stopArena() {
    state.arena.active = false;
    state.arena.remaining = 0;
    updateArenaHud();
  }

  function spawnNextArenaWave(zone, hero) {
    if (!window.ADVENTURE_WORLD || !zone) return;
    const data = window.ADVENTURE_WORLD.getZoneData ? window.ADVENTURE_WORLD.getZoneData(zone) : null;
    if (!data) return;
    state.arena.wave++;
    const w = state.arena.wave;
    if (w > state.bestWave) {
      state.bestWave = w;
      save();
    }
    const isBossWave = (w % 5 === 0);
    const count = isBossWave ? 4 : Math.min(12, 4 + Math.floor(w * 0.8));
    const defs = window.ADVENTURE_WORLD.MONSTER_DEFS[data.rk] || window.ADVENTURE_WORLD.MONSTER_DEFS.MEADOW;
    const sx = state.arena.statueGx, sy = state.arena.statueGy;

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const gx = Math.round(sx + Math.cos(ang) * 7.5);
      const gy = Math.round(sy + Math.sin(ang) * 7.5);
      const def = (isBossWave && i === 0) ? defs[defs.length - 1] : defs[i % defs.length];
      const hpScale = Math.pow(1.22, w - 1) * (isBossWave && i === 0 ? 3.5 : 1.0);
      data.monsters.push({
        def, gx, gy, homeX: sx, homeY: sy,
        lv: Math.max(1, (def.lv || 5) + w * 2),
        size: isBossWave && i === 0 ? Math.round((def.size || 56) * 1.35) : (def.size || 46),
        hp: Math.round((def.hp || 450) * hpScale),
        maxHp: Math.round((def.hp || 450) * hpScale),
        dmg: Math.round((def.dmg || 16) * (1 + w * 0.1)),
        exp: Math.round((def.exp || 50) * (1 + w * 0.25)),
        gold: Math.round((def.gold || 30) * (1 + w * 0.3)),
        vx: 0, vy: 0, kbX: 0, kbY: 0,
        atkCd: 0.6, teleT: 0, teleMax: 0.4,
        hitFlash: 0, patrolT: 1, flankSign: i % 2 ? 1 : -1,
        alertT: 0.9, aggroLock: 99, enraged: isBossWave && i === 0,
        isDevSpawn: true, isArenaMob: true,
        mutantType: (isBossWave && i === 0) ? 'golden' : null
      });
    }
    state.arena.remaining = count;
    updateArenaHud();
  }

  // =========================================================================
  // 6. MAIN UPDATE & WORLD OVERLAY RENDERER
  // =========================================================================
  let _v24BestiaryT = 99, _v24LastKills = -1, _v24HpFill = null, _v24HpTrail = null, _v24LastTrailW = '';
  function update(dt, zone, hero) {
    const totK = (window.COMBAT_VFX && window.COMBAT_VFX.state) ? (window.COMBAT_VFX.state.totalKills || 0) : 0;
    _v24BestiaryT += dt;
    if (_v24BestiaryT >= 2.0 || totK !== _v24LastKills) {
      _v24BestiaryT = 0;
      _v24LastKills = totK;
      recalcBestiaryBuffs();
    }

    // Update Event timer & Meteor Star Shards
    if (state.event.type) {
      state.event.timer -= dt;
      if (state.event.timer <= 0) {
        state.event.type = null;
        state.event.stars = [];
      } else if (state.event.type === 'meteor_shower' && zone && hero && !zone.isInterior) {
        state.event.starSpawnT -= dt;
        if (state.event.starSpawnT <= 0 && state.event.stars.length < 8) {
          state.event.starSpawnT = 3.2;
          const a = Math.random() * Math.PI * 2;
          const r = 8 + Math.random() * 14;
          state.event.stars.push({ gx: hero.gx + Math.cos(a) * r, gy: hero.gy + Math.sin(a) * r, life: 22 });
        }
        for (let i = state.event.stars.length - 1; i >= 0; i--) {
          const st = state.event.stars[i];
          st.life -= dt;
          if (Math.hypot(hero.gx - st.gx, hero.gy - st.gy) <= 2.2) {
            if (window.RPG_SYSTEMS) window.RPG_SYSTEMS.addGold(120);
            if (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.state && window.ADVENTURE_WORLD.state.hooks && window.ADVENTURE_WORLD.state.hooks.addItem) {
              window.ADVENTURE_WORLD.state.hooks.addItem('starlight_dust', 2);
            }
            if (window.AudioSFX) window.AudioSFX.play('pickup');
            state.event.stars.splice(i, 1);
          } else if (st.life <= 0) {
            state.event.stars.splice(i, 1);
          }
        }
      }
      updateEventBanner();
    }

    // Update Endless Wave Arena
    if (state.arena.active && zone && hero) {
      const data = window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.getZoneData ? window.ADVENTURE_WORLD.getZoneData(zone) : null;
      if (data) {
        const alive = data.monsters.filter((m) => m.isArenaMob && m.hp > 0).length;
        state.arena.remaining = alive;
        if (alive <= 0) {
          if (state.arena.wave > 0 && state.arena.spawnCooldown <= 0) {
            const rewGold = 150 * state.arena.wave;
            if (window.RPG_SYSTEMS) window.RPG_SYSTEMS.addGold(rewGold);
            state.arena.spawnCooldown = 2.0;
          } else {
            state.arena.spawnCooldown -= dt;
            if (state.arena.spawnCooldown <= 0) {
              spawnNextArenaWave(zone, hero);
            }
          }
        }
        updateArenaHud();
      }
    }

    // Delayed HP Trail Bar sync (cached DOM refs + dirty guard!)
    if (!_v24HpFill || !_v24HpFill.isConnected) {
      _v24HpFill = document.getElementById('surv-hp-fill');
      _v24HpTrail = null;
    }
    if (_v24HpFill && _v24HpFill.parentElement) {
      if (!_v24HpTrail || !_v24HpTrail.isConnected) {
        _v24HpTrail = document.getElementById('surv-hp-trail');
        if (!_v24HpTrail) {
          _v24HpTrail = document.createElement('div');
          _v24HpTrail.id = 'surv-hp-trail';
          _v24HpTrail.className = 'surv-fill hp-trail';
          _v24HpFill.parentElement.insertBefore(_v24HpTrail, _v24HpFill);
        }
      }
      const nextW = _v24HpFill.style.width || '100%';
      if (nextW !== _v24LastTrailW) { _v24LastTrailW = nextW; _v24HpTrail.style.width = nextW; }
    }
  }

  function renderWorldOverlay(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (!zone || zone.isInterior || !hero) return;
    const rk = zone.regionKey || zone.key || 'MEADOW';

    // 1) Endless Wave Arena Statue in Central Meadow Square (rendered by v25 prop_arena_statue!)
    if (false && rk === 'MEADOW' && !zone.isCave) {
      const sx = state.arena.statueGx, sy = state.arena.statueGy;
      if (Math.hypot(hero.gx - sx, hero.gy - sy) < 42) {
        const w = gridToWorld(sx, sy);
        const gy = getGroundScreenY(sx, sy, LAND_ELEV, 0);
        const pulse = 0.65 + 0.35 * Math.sin(now * 0.006);
        ctx.save();
        ctx.strokeStyle = `rgba(255, 209, 102, ${(0.65 * pulse).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(Math.round(w.wx), Math.round(gy), 24, 12, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#2d2640';
        ctx.fillRect(Math.round(w.wx - 10), Math.round(gy - 34), 20, 32);
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(Math.round(w.wx - 6), Math.round(gy - 40), 12, 8);
        ctx.font = 'bold 9.5px Consolas, monospace'; ctx.textAlign = 'center';
        ctx.fillStyle = '#ffe082';
        ctx.fillText(state.arena.active ? `⚔️ WAVE ${state.arena.wave}` : `[F] 🏟️ Tượng Đấu Trường (Best: W${state.bestWave})`, Math.round(w.wx), Math.round(gy - 46));
        ctx.restore();
      }
    }

    // 2) Meteor Shower Collectible Star Shards
    if (state.event.stars.length) {
      ctx.save();
      for (const st of state.event.stars) {
        const w = gridToWorld(st.gx, st.gy);
        const gy = getGroundScreenY(st.gx, st.gy, LAND_ELEV, 0);
        const p = 0.7 + 0.3 * Math.sin(now * 0.01 + st.gx);
        ctx.fillStyle = `rgba(124, 247, 255, ${(0.35 * p).toFixed(2)})`;
        ctx.beginPath(); ctx.arc(w.wx, gy - 8, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff5b8';
        ctx.beginPath(); ctx.arc(w.wx, gy - 8, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  function handleInteract(zone, hero) {
    if (!zone || zone.isInterior || zone.isCave || !hero) return false;
    const rk = zone.regionKey || zone.key || 'MEADOW';
    if (rk === 'MEADOW' && Math.hypot(hero.gx - state.arena.statueGx, hero.gy - state.arena.statueGy) <= 4.0) {
      if (!state.arena.active) startArena(zone, hero);
      else stopArena();
      return true;
    }
    return false;
  }

  function renderSkyOverlay(ctx, canvas) {
    if (!state.event.type) return;
    ctx.save();
    if (state.event.type === 'blood_moon') {
      ctx.fillStyle = 'rgba(130, 12, 32, 0.24)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (state.event.type === 'meteor_shower') {
      ctx.fillStyle = 'rgba(18, 28, 72, 0.20)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.restore();
  }

  load();

  window.V24_SYSTEMS = {
    RARITIES,
    SUBSTAT_POOL,
    state,
    load,
    save,
    rollWeapon,
    getWeaponRoll,
    getRarityMeta,
    getActiveWeaponRollStats,
    reforgeWeapon,
    recalcBestiaryBuffs,
    maybeMutateMonster,
    onMutantKilled,
    triggerEvent,
    getRareDropMultiplier,
    startArena,
    stopArena,
    handleInteract,
    update,
    renderWorldOverlay,
    renderSkyOverlay
  };
})();
