(() => {
  'use strict';

  /**
   * COMBAT JUICE & PER-WEAPON NORMAL ATTACK VFX ENGINE (vfx_combat_juice.js — v29)
   * - Dedicated VFX profile for Bare Hand (zero fire!), Axes, Pickaxes, and ALL 27 Weapons!
   * - Distinct archetypes: punch, chop, mine, slash, heavy_cleave, twin_x, slam,
   *   thrust, bow_shot, staff_orb, chakram, scythe, katana_glitch, eclipse_apex.
   * - Clean 60 FPS Canvas2D geometry + sprite overlays (ZERO ctx.filter, ZERO per-frame radial gradients).
   * - Bee Swarm Simulator style bouncy Damage Popups + Homing EXP/Gold Soul Orbs + Bestiary Kills.
   */

  const KILLS_KEY = 'iso_bestiary_kills_v1';
  const MAX_POPUPS = 75;
  const MAX_ORBS = 45;
  const MAX_BURSTS = 150;
  const MAX_SLASHES = 24;
  const MAX_PROJS = 24;

  // Every single weapon / tool / bare-hand has its OWN distinct visual identity!
  const WEAPON_VFX = {
    // --- BARE HAND (Clean air jab puff — ZERO FIRE!) ---
    bare:                 { kind: 'punch',        c1: '#eef6ff', c2: '#b8cde0', c3: '#ffffff', reach: 26, dur: 0.16, sparks: 3,  arc: 0.65 },
    // --- GATHERING TOOLS ---
    wooden_axe:           { kind: 'chop',         c1: '#d49a5c', c2: '#8a582c', c3: '#fff1d6', reach: 34, dur: 0.19, sparks: 4,  arc: 1.15 },
    wood_axe:             { kind: 'chop',         c1: '#d49a5c', c2: '#8a582c', c3: '#fff1d6', reach: 34, dur: 0.19, sparks: 4,  arc: 1.15 },
    stone_axe:            { kind: 'chop',         c1: '#b8c4d4', c2: '#6b7788', c3: '#f2f7ff', reach: 36, dur: 0.19, sparks: 5,  arc: 1.22 },
    iron_axe:             { kind: 'chop',         c1: '#d8ecff', c2: '#7fa4c4', c3: '#ffffff', reach: 40, dur: 0.20, sparks: 6,  arc: 1.32 },
    pickaxe:              { kind: 'mine',         c1: '#c8d6e6', c2: '#6f8196', c3: '#ffffff', reach: 35, dur: 0.18, sparks: 5,  arc: 0.85 },
    iron_pickaxe:         { kind: 'mine',         c1: '#e0f2ff', c2: '#7ca3c9', c3: '#ffffff', reach: 38, dur: 0.18, sparks: 6,  arc: 0.90 },

    // --- T1 MEADOW WEAPONS ---
    wooden_sword:         { kind: 'slash',        c1: '#d9a46c', c2: '#946233', c3: '#fff5e0', reach: 38, dur: 0.20, sparks: 4,  arc: 1.45, width: 7 },
    wood_sword:           { kind: 'slash',        c1: '#d9a46c', c2: '#946233', c3: '#fff5e0', reach: 38, dur: 0.20, sparks: 4,  arc: 1.45, width: 7 },
    stone_sword:          { kind: 'slash',        c1: '#bfc9d6', c2: '#717d8f', c3: '#f7fbff', reach: 41, dur: 0.21, sparks: 5,  arc: 1.55, width: 8 },
    iron_sword:           { kind: 'slash',        c1: '#9fe4ff', c2: '#4f8db8', c3: '#ffffff', reach: 45, dur: 0.21, sparks: 6,  arc: 1.70, width: 9 },
    wind_twinblades:      { kind: 'twin_x',       c1: '#7ce8ff', c2: '#38bdf8', c3: '#e8fbff', reach: 44, dur: 0.19, sparks: 7,  arc: 1.55, width: 6 },
    moss_greatmaul:       { kind: 'slam',         c1: '#80ed99', c2: '#4d7c4f', c3: '#e9ffe8', reach: 48, dur: 0.27, sparks: 9,  arc: 1.90, width: 12 },
    aetherion_blades:     { kind: 'twin_x',       c1: '#ffe066', c2: '#38f8ff', c3: '#ffffff', reach: 52, dur: 0.20, sparks: 10, arc: 1.85, width: 7, bolt: true },

    // --- T2 EMERALD WOODS WEAPONS ---
    emerald_glaive:       { kind: 'scythe',       c1: '#3ae38c', c2: '#198754', c3: '#c8ffdf', reach: 54, dur: 0.23, sparks: 7,  arc: 2.05, width: 10 },
    elder_vinebow:        { kind: 'bow_shot',     c1: '#52d669', c2: '#1f7a3d', c3: '#d8ffe0', reach: 92, dur: 0.28, sparks: 6,  projSpr: 'proj_vine_arrow' },
    verdant_reaper:       { kind: 'scythe',       c1: '#5dff4d', c2: '#136b32', c3: '#e5ffd1', reach: 58, dur: 0.25, sparks: 9,  arc: 2.30, width: 12 },
    spore_staff:          { kind: 'staff_orb',    c1: '#d180ff', c2: '#6b21a8', c3: '#fae8ff', reach: 86, dur: 0.30, sparks: 8,  orbR: 9 },
    yggdrathor_scepter:   { kind: 'staff_orb',    c1: '#6eff8a', c2: '#f5cb5c', c3: '#ffffff', reach: 94, dur: 0.31, sparks: 10, orbR: 11, ring: true },

    // --- T3 SUNKEN PYRAMID WEAPONS ---
    solar_blade:          { kind: 'slash',        c1: '#ff9e00', c2: '#ff4800', c3: '#fff5b8', reach: 49, dur: 0.22, sparks: 8,  arc: 1.85, width: 11, ember: true },
    anubis_spear:         { kind: 'thrust',       c1: '#ffd166', c2: '#c97a16', c3: '#fff9d6', reach: 78, dur: 0.21, sparks: 7,  width: 8 },
    eclipse_scimitar:     { kind: 'scythe',       c1: '#ffd166', c2: '#3b2066', c3: '#fff2a6', reach: 56, dur: 0.23, sparks: 9,  arc: 2.20, width: 11 },
    desert_chakram:       { kind: 'chakram',      c1: '#ff8533', c2: '#ffd166', c3: '#fff5d1', reach: 90, dur: 0.36, sparks: 8,  orbR: 13 },
    ra_amon_scythe:       { kind: 'scythe',       c1: '#ff6b00', c2: '#ffd166', c3: '#fff8cc', reach: 64, dur: 0.25, sparks: 11, arc: 2.45, width: 14, ember: true },

    // --- T4 FROST CITADEL WEAPONS ---
    crystal_sword:        { kind: 'slash',        c1: '#5ef2ff', c2: '#228be6', c3: '#e8ffff', reach: 50, dur: 0.22, sparks: 8,  arc: 1.85, width: 10, frost: true },
    frost_battleaxe:      { kind: 'heavy_cleave', c1: '#8ef6ff', c2: '#1c7ed6', c3: '#ffffff', reach: 58, dur: 0.26, sparks: 10, arc: 2.15, width: 14, frost: true },

    // --- T5 IRON FOUNDRY WEAPONS ---
    magma_hammer:         { kind: 'slam',         c1: '#ff591c', c2: '#ffbe0b', c3: '#fff3b0', reach: 58, dur: 0.28, sparks: 12, arc: 2.10, width: 15, ember: true },
    supernova_cleaver:    { kind: 'heavy_cleave', c1: '#ff7b29', c2: '#d90429', c3: '#ffe66d', reach: 64, dur: 0.26, sparks: 12, arc: 2.35, width: 15, ember: true },

    // --- T6 NEON METROPOLIS WEAPONS ---
    neon_katana:          { kind: 'katana_glitch',c1: '#38f8ff', c2: '#ff4fd8', c3: '#ffffff', reach: 58, dur: 0.20, sparks: 10, arc: 2.05, width: 8 },
    singularity_edge:     { kind: 'heavy_cleave', c1: '#b565ff', c2: '#ff9d42', c3: '#fff0ff', reach: 66, dur: 0.25, sparks: 12, arc: 2.40, width: 14, voidFx: true },

    // --- COSMIC & APEX WEAPONS ---
    starlight_greatsword: { kind: 'heavy_cleave', c1: '#74d6ff', c2: '#b388ff', c3: '#ffffff', reach: 70, dur: 0.26, sparks: 13, arc: 2.45, width: 16, star: true },
    nebula_scythe:        { kind: 'scythe',       c1: '#e066ff', c2: '#48bfe3', c3: '#fff0ff', reach: 74, dur: 0.26, sparks: 14, arc: 2.60, width: 15, star: true },
    blackhole_lance:      { kind: 'thrust',       c1: '#a855f7', c2: '#ff8a3d', c3: '#f5e6ff', reach: 96, dur: 0.24, sparks: 12, width: 11, voidFx: true },
    celestial_claymore:   { kind: 'heavy_cleave', c1: '#ffd166', c2: '#6c2bd9', c3: '#ffffff', reach: 76, dur: 0.28, sparks: 15, arc: 2.55, width: 18, star: true },
    aeternus_eclipse:     { kind: 'eclipse_apex', c1: '#ff3b7f', c2: '#ffd166', c3: '#ffffff', reach: 84, dur: 0.29, sparks: 18, arc: 2.85, width: 20, voidFx: true, star: true }
  };

  function getWeaponProfile(weaponId, attackKind) {
    if (attackKind === 'bare' || (!weaponId && !attackKind)) return WEAPON_VFX.bare;
    if (weaponId && WEAPON_VFX[weaponId]) return WEAPON_VFX[weaponId];
    if (attackKind === 'axe') return WEAPON_VFX.iron_axe;
    if (attackKind === 'pickaxe') return WEAPON_VFX.iron_pickaxe;
    return WEAPON_VFX.iron_sword;
  }

  const state = {
    popups: [],
    orbs: [],
    bursts: [],
    rings: [],
    impacts: [],
    slashes: [],
    projs: [],        // Normal-attack travelling projectiles (vinebow arrows, spore orbs, chakram boomerang, lance rays)
    streak: 0,
    streakT: 0,
    kills: {},
    totalKills: 0
  };

  let streakEl = null;

  function loadKills() {
    try {
      const raw = localStorage.getItem(KILLS_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d && typeof d.kills === 'object') state.kills = d.kills;
      if (typeof d.totalKills === 'number') state.totalKills = d.totalKills;
    } catch (_) {}
  }

  function saveKills() {
    try {
      localStorage.setItem(KILLS_KEY, JSON.stringify({
        kills: state.kills,
        totalKills: state.totalKills
      }));
    } catch (_) {}
  }

  function formatCompact(n) {
    const v = Math.max(0, Math.round(n || 0));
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

  // Bee Swarm Simulator-style bouncy Damage Popup + Weapon-Matched Hit Impact (NO fiery burst on bare-hand!)
  function spawnDmg(gx, gy, amount, opts = {}) {
    if (state.popups.length >= MAX_POPUPS) state.popups.shift();
    const num = Math.max(1, Math.round(amount || 0));
    const crit = !!opts.crit;
    const isHeal = !!opts.heal;
    const isStatus = !!opts.statusTag;
    const str = opts.rawText ? String(opts.rawText) : formatCompact(num);

    let baseSize = 13.5;
    if (num >= 1e15) baseSize = 22;
    else if (num >= 1e12) baseSize = 20;
    else if (num >= 1e9)  baseSize = 18.5;
    else if (num >= 1e6)  baseSize = 16.5;
    else if (num >= 1e3)  baseSize = 15;
    if (crit) baseSize += 4;
    if (isStatus) baseSize = 12;

    const label = opts.rawText
      ? str
      : (isHeal ? `+${str}` : (crit ? `★${str}!` : (opts.prefix ? `${opts.prefix}${str}` : str)));

    let col = opts.color || '#ffffff';
    if (isHeal) col = '#6ef296';
    else if (crit && !opts.color) col = '#ffe247';
    else if (num >= 1e12 && !opts.color) col = '#ff85ff';
    else if (num >= 1e9 && !opts.color) col = '#7ef4ff';

    const spreadAng = -Math.PI / 2 + (Math.random() - 0.5) * 1.15;
    const launchSpd = (crit ? 78 : 58) + Math.random() * 24;

    state.popups.push({
      gx, gy,
      ox: (Math.random() - 0.5) * 18,
      oy: (opts.yOff != null ? opts.yOff : -26) + (Math.random() - 0.5) * 8,
      vx: Math.cos(spreadAng) * launchSpd * 0.72,
      vy: Math.sin(spreadAng) * launchSpd,
      text: label,
      col,
      outline: crit ? '#2b1200' : '#0b0816',
      size: baseSize,
      crit,
      rainbow: !!(opts.rainbow || (crit && num >= 1e12)),
      life: crit ? 1.05 : 0.85,
      maxLife: crit ? 1.05 : 0.85
    });

    if (!isHeal && !isStatus) {
      // Determine current active weapon so bare-hand punches NEVER draw fiery Row-3 sprites!
      let activeKind = opts.attackKind || null;
      let activeWep = opts.weaponId || null;
      if (!activeKind && window.HOTBAR_SYSTEM && window.HOTBAR_SYSTEM.getActiveItem) {
        const ai = window.HOTBAR_SYSTEM.getActiveItem();
        if (ai) { activeKind = ai.kind; activeWep = ai.id; }
      }
      const prof = getWeaponProfile(activeWep, activeKind);
      const isBare = prof.kind === 'punch';

      if (state.impacts.length < 18) {
        state.impacts.push({
          gx, gy,
          yOff: opts.yOff != null ? opts.yOff + 8 : -18,
          size: isBare ? (crit ? 34 : 24) : (crit ? 62 : 42),
          rot: (Math.random() - 0.5) * 1.2,
          col1: crit ? '#ffe247' : (opts.color || prof.c1),
          col2: prof.c2,
          col3: prof.c3,
          style: isBare ? 'puff' : (prof.ember ? 'fire' : (prof.frost ? 'frost' : (prof.voidFx ? 'void' : 'star'))),
          t: 0,
          dur: isBare ? 0.16 : (crit ? 0.25 : 0.19)
        });
      }

      const spCnt = isBare ? (crit ? 4 : 2) : (crit ? 6 : 3);
      const spCol = isBare ? '#e8f1fa' : (crit ? '#ffe066' : (opts.color || prof.c1));
      for (let i = 0; i < spCnt; i++) {
        if (state.bursts.length >= MAX_BURSTS) state.bursts.shift();
        const a = Math.random() * Math.PI * 2;
        const sp = (isBare ? 34 : (crit ? 75 : 48)) + Math.random() * (isBare ? 28 : 55);
        state.bursts.push({
          gx, gy,
          ox: 0, oy: -18,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp * 0.65 - (isBare ? 8 : 18),
          col: i === 0 ? '#ffffff' : spCol,
          sz: isBare ? 2.2 : (crit ? 3.5 : 2.5),
          life: (isBare ? 0.16 : 0.24) + Math.random() * 0.12,
          maxLife: 0.36
        });
      }
    }
  }

  function spawnAttackParticles(gx, gy, scrAng, prof, isSpin) {
    const cnt = Math.min(16, (prof.sparks || 4) + (isSpin ? 4 : 0));
    for (let i = 0; i < cnt; i++) {
      if (state.bursts.length >= MAX_BURSTS) state.bursts.shift();
      const spread = isSpin ? (Math.random() * Math.PI * 2) : (scrAng + (Math.random() - 0.5) * (prof.arc || 1.2));
      const spd = (prof.kind === 'punch' ? 36 : 58) + Math.random() * (prof.reach || 40) * 1.1;
      const dist0 = (prof.reach || 36) * (0.28 + Math.random() * 0.42);
      state.bursts.push({
        gx, gy,
        ox: Math.cos(spread) * dist0,
        oy: -16 + Math.sin(spread) * dist0 * 0.65,
        vx: Math.cos(spread) * spd,
        vy: Math.sin(spread) * spd * 0.6 - (prof.ember ? 26 : 10),
        col: (i % 3 === 0) ? prof.c3 : ((i % 2 === 0) ? prof.c1 : prof.c2),
        sz: prof.kind === 'punch' ? 2.0 : (2.4 + (i % 3) * 0.9),
        life: 0.18 + Math.random() * 0.18,
        maxLife: 0.36
      });
    }
  }

  // Per-Weapon Normal Attack & Slash VFX Spawner!
  function spawnSlash(gx, gy, ang, opts = {}) {
    if (state.slashes.length >= MAX_SLASHES) state.slashes.shift();
    const prof = getWeaponProfile(opts.weaponId, opts.attackKind);
    const isBare = prof.kind === 'punch';
    const isSpin = !isBare && !!opts.isSpin;
    const step = opts.step || 0;
    const crit = !!opts.crit;

    const sx = Math.cos(ang) - Math.sin(ang);
    const sdy = (Math.cos(ang) + Math.sin(ang)) * 0.5;
    const scrAng = Math.atan2(sdy, sx);

    const dur = isSpin ? (prof.dur * 1.30) : prof.dur;
    const reach = Math.max(22, (prof.reach || 42) * (isSpin ? 1.22 : 1.0));

    state.slashes.push({
      gx, gy, ang, scrAng,
      isSpin,
      step,
      crit,
      weaponId: opts.weaponId || 'bare',
      kind: prof.kind,
      c1: prof.c1,
      c2: prof.c2,
      c3: crit ? '#fff8cc' : prof.c3,
      arc: prof.arc || 1.6,
      width: (prof.width || 9) * (crit ? 1.18 : 1.0),
      reach,
      ember: !!prof.ember,
      frost: !!prof.frost,
      bolt: !!prof.bolt,
      voidFx: !!prof.voidFx,
      star: !!prof.star,
      ring: !!prof.ring,
      life: dur,
      maxLife: dur
    });

    // Ranged / thrown weapon projectiles (Bow, Staff/Scepter, Chakram Boomerang)
    if (prof.kind === 'bow_shot' || prof.kind === 'staff_orb' || prof.kind === 'chakram') {
      if (state.projs.length >= MAX_PROJS) state.projs.shift();
      state.projs.push({
        gx, gy, ang, scrAng,
        kind: prof.kind,
        c1: prof.c1, c2: prof.c2, c3: prof.c3,
        orbR: prof.orbR || 9,
        projSpr: prof.projSpr || null,
        dist: prof.reach || 88,
        ring: !!prof.ring,
        t: 0,
        dur: prof.dur || 0.30
      });
    }

    spawnAttackParticles(gx, gy, scrAng, prof, isSpin);
  }

  function onKill(gx, gy, opts = {}) {
    const col1 = opts.col1 || '#ffe066';
    const col2 = opts.col2 || '#5ef2ff';
    const isElite = !!opts.isElite;
    const mobId = opts.mobId || null;

    if (mobId) {
      state.kills[mobId] = (state.kills[mobId] || 0) + 1;
      state.totalKills++;
      saveKills();
    }

    if (state.impacts.length < 18) {
      state.impacts.push({
        gx, gy, yOff: -18,
        size: isElite ? 112 : 74,
        rot: Math.random() * Math.PI,
        col1, col2, col3: '#ffffff',
        style: 'kill',
        t: 0, dur: isElite ? 0.36 : 0.26
      });
    }

    const cnt = isElite ? 22 : 12;
    for (let i = 0; i < cnt; i++) {
      if (state.bursts.length >= MAX_BURSTS) state.bursts.shift();
      const a = (i / cnt) * Math.PI * 2 + Math.random() * 0.35;
      const spd = (isElite ? 95 : 65) + Math.random() * 65;
      state.bursts.push({
        gx, gy,
        ox: 0, oy: -18,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.55 - 32 - Math.random() * 25,
        col: (i % 3 === 0) ? '#ffffff' : (i % 2 === 0 ? col1 : col2),
        sz: isElite ? (3 + (i % 3)) : (2.5 + (i % 2)),
        life: 0.42 + Math.random() * 0.26,
        maxLife: 0.68
      });
    }

    const orbCnt = isElite ? 7 : 4;
    for (let i = 0; i < orbCnt; i++) {
      if (state.orbs.length >= MAX_ORBS) state.orbs.shift();
      const a = Math.random() * Math.PI * 2;
      const sp = 2.6 + Math.random() * 2.4;
      const isGold = i % 2 === 0;
      state.orbs.push({
        gx, gy,
        z: 14 + Math.random() * 14,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        vz: 24 + Math.random() * 16,
        col: isGold ? '#ffd166' : '#b78aff',
        age: 0,
        life: 1.4
      });
    }

    state.streak++;
    state.streakT = 4.2;
    refreshStreakBanner();
  }

  function refreshStreakBanner() {
    if (state.streak < 2) {
      if (streakEl) streakEl.classList.remove('show');
      return;
    }
    if (!streakEl) {
      streakEl = document.createElement('div');
      streakEl.id = 'kill-streak-pill';
      document.body.appendChild(streakEl);
    }
    let tag = 'DOUBLE KILL';
    if (state.streak >= 25) tag = 'GODLIKE!';
    else if (state.streak >= 15) tag = 'UNSTOPPABLE!';
    else if (state.streak >= 10) tag = 'RAMPAGE!';
    else if (state.streak >= 5)  tag = 'KILLING SPREE!';
    else if (state.streak === 4) tag = 'QUADRA KILL!';
    else if (state.streak === 3) tag = 'TRIPLE KILL!';

    streakEl.innerHTML = `<span class="ks-num">${state.streak}×</span> <span class="ks-txt">${tag}</span>`;
    streakEl.classList.remove('pop');
    void streakEl.offsetWidth;
    streakEl.classList.add('show', 'pop');
  }

  function update(dt, hero) {
    if (state.streakT > 0) {
      state.streakT -= dt;
      if (state.streakT <= 0) {
        state.streak = 0;
        if (streakEl) streakEl.classList.remove('show');
      }
    }

    for (let i = state.popups.length - 1; i >= 0; i--) {
      const p = state.popups[i];
      p.life -= dt;
      p.ox += p.vx * dt;
      p.oy += p.vy * dt;
      p.vx *= Math.max(0, 1 - dt * 2.8);
      p.vy += 125 * dt;
      if (p.life <= 0) state.popups.splice(i, 1);
    }

    for (let i = state.bursts.length - 1; i >= 0; i--) {
      const b = state.bursts[i];
      b.life -= dt;
      b.ox += b.vx * dt;
      b.oy += b.vy * dt;
      b.vy += 165 * dt;
      if (b.life <= 0) state.bursts.splice(i, 1);
    }

    for (let i = state.impacts.length - 1; i >= 0; i--) {
      state.impacts[i].t += dt;
      if (state.impacts[i].t >= state.impacts[i].dur) state.impacts.splice(i, 1);
    }
    for (let i = state.rings.length - 1; i >= 0; i--) {
      const r = state.rings[i];
      r.t += dt;
      if (r.t >= r.dur) state.rings.splice(i, 1);
    }

    for (let i = state.slashes.length - 1; i >= 0; i--) {
      state.slashes[i].life -= dt;
      if (state.slashes[i].life <= 0) state.slashes.splice(i, 1);
    }

    for (let i = state.projs.length - 1; i >= 0; i--) {
      state.projs[i].t += dt;
      if (state.projs[i].t >= state.projs[i].dur) state.projs.splice(i, 1);
    }

    for (let i = state.orbs.length - 1; i >= 0; i--) {
      const o = state.orbs[i];
      o.age += dt;
      o.life -= dt;
      if (o.age < 0.24 || !hero) {
        o.gx += o.vx * dt;
        o.gy += o.vy * dt;
        o.z = Math.max(4, o.z + o.vz * dt);
        o.vz -= 75 * dt;
      } else {
        const dx = hero.gx - o.gx, dy = hero.gy - o.gy;
        const d = Math.hypot(dx, dy);
        if (d < 0.85 || o.life <= 0) {
          state.orbs.splice(i, 1);
          continue;
        }
        const pullSpd = 12 + o.age * 16;
        o.gx += (dx / d) * pullSpd * dt;
        o.gy += (dy / d) * pullSpd * dt;
        o.z += (18 - o.z) * Math.min(1, dt * 8);
      }
      if (o.life <= 0) state.orbs.splice(i, 1);
    }
  }

  // Helper: Draw tapered crescent blade ribbon (sharp leading edge, smooth fading tail)
  function drawCrescentRibbon(ctx, radius, aStart, aEnd, maxThick, fillCol, alpha) {
    const segs = 12;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    for (let s = 0; s <= segs; s++) {
      const f = s / segs;
      const a = aStart + (aEnd - aStart) * f;
      const rOut = radius + Math.sin(f * Math.PI) * (maxThick * 0.45);
      const x = Math.cos(a) * rOut;
      const y = Math.sin(a) * rOut;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    for (let s = segs; s >= 0; s--) {
      const f = s / segs;
      const a = aStart + (aEnd - aStart) * f;
      const taper = Math.pow(Math.sin(f * Math.PI), 0.72);
      const rIn = Math.max(2, radius - maxThick * taper);
      ctx.lineTo(Math.cos(a) * rIn, Math.sin(a) * rIn);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function renderOneAttack(ctx, sl, wx, sy, now) {
    const prog = Math.max(0, Math.min(0.999, 1 - (sl.life / sl.maxLife)));
    const fade = prog > 0.62 ? Math.max(0, (1 - prog) / 0.38) : 1;
    const ease = 1 - Math.pow(1 - prog, 2.2);
    const dir = (sl.step % 2 === 0) ? 1 : -1;

    ctx.save();
    ctx.translate(Math.round(wx), Math.round(sy));

    // 1) BARE HAND: Fast white air-jab puff + short kinetic punch wave (ZERO fire!)
    if (sl.kind === 'punch') {
      ctx.rotate(sl.scrAng);
      const fwd = 10 + ease * sl.reach * 0.85;
      ctx.globalAlpha = fade * 0.85;
      // Outer soft wind crescent
      ctx.strokeStyle = sl.c2;
      ctx.lineWidth = 3.2 * (1 - prog * 0.45);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(fwd - 8, 0, 12 + ease * 6, -0.62, 0.62);
      ctx.stroke();
      // Inner crisp white kinetic air-ring
      ctx.strokeStyle = sl.c3;
      ctx.lineWidth = 2.0 * (1 - prog * 0.35);
      ctx.beginPath();
      ctx.arc(fwd - 4, 0, 8 + ease * 5, -0.52, 0.52);
      ctx.stroke();
      // Speed jab lines
      ctx.globalAlpha = fade * 0.65;
      ctx.strokeStyle = sl.c1;
      ctx.lineWidth = 1.6;
      for (const oy of [-5, 0, 5]) {
        ctx.beginPath();
        ctx.moveTo(fwd - 16, oy);
        ctx.lineTo(fwd - 3, oy * 0.6);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // 2) PICKAXE: Sharp downward-forward chisel strike + metallic glint cross!
    if (sl.kind === 'mine') {
      ctx.rotate(sl.scrAng);
      const r = sl.reach * (0.65 + ease * 0.35);
      drawCrescentRibbon(ctx, r * 0.85, -0.55 * dir, 0.55 * dir * ease, 7, sl.c2, fade * 0.65);
      drawCrescentRibbon(ctx, r * 0.88, -0.35 * dir, 0.55 * dir * ease, 3.5, sl.c3, fade * 0.95);
      // Glint cross at tip
      const tx = Math.cos(0.25 * dir) * r;
      const ty = Math.sin(0.25 * dir) * r;
      const gs = (1 - prog) * 11 + 3;
      ctx.globalAlpha = fade;
      ctx.strokeStyle = sl.c3;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(tx - gs, ty); ctx.lineTo(tx + gs, ty);
      ctx.moveTo(tx, ty - gs); ctx.lineTo(tx, ty + gs);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // 3) AXE CHOP: Heavy directional wood/steel cleave arc
    if (sl.kind === 'chop') {
      ctx.rotate(sl.scrAng);
      const r = sl.reach * (0.78 + ease * 0.25);
      const span = sl.arc;
      const a0 = -span * 0.5 * dir;
      const a1 = (-span * 0.5 + span * ease) * dir;
      drawCrescentRibbon(ctx, r, Math.min(a0, a1), Math.max(a0, a1), 11, sl.c2, fade * 0.55);
      drawCrescentRibbon(ctx, r, Math.min(a0, a1), Math.max(a0, a1), 6, sl.c1, fade * 0.88);
      drawCrescentRibbon(ctx, r + 2, Math.min(a0, a1), Math.max(a0, a1), 2.5, sl.c3, fade);
      ctx.restore();
      return;
    }

    // 4) TWINBLADES (Wind Twinblades & Aetherion Blades): Rapid Cross-X Dual Slash!
    if (sl.kind === 'twin_x') {
      ctx.rotate(sl.scrAng);
      const r = sl.reach * (0.82 + ease * 0.24);
      const half = sl.arc * 0.52;
      // Primary blade arc
      drawCrescentRibbon(ctx, r, -half, half * (0.2 + ease * 0.8), sl.width + 3, sl.c2, fade * 0.55);
      drawCrescentRibbon(ctx, r, -half, half * (0.2 + ease * 0.8), sl.width, sl.c1, fade * 0.92);
      // Secondary reverse twin arc (slightly staggered!)
      const e2 = Math.max(0, Math.min(1, (prog - 0.12) / 0.88));
      if (e2 > 0) {
        drawCrescentRibbon(ctx, r * 0.86, half * (1 - e2 * 2), half, sl.width * 0.85, sl.c3, fade * 0.90);
      }
      // X cross-flash at focal point
      const fx = r * 0.72;
      const xLen = (1 - prog * 0.4) * (sl.isSpin ? 24 : 16);
      ctx.globalAlpha = fade * 0.9;
      ctx.strokeStyle = sl.c3;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(fx - xLen, -xLen * 0.7); ctx.lineTo(fx + xLen, xLen * 0.7);
      ctx.moveTo(fx - xLen, xLen * 0.7);  ctx.lineTo(fx + xLen, -xLen * 0.7);
      ctx.stroke();
      // Lightning zigzag for Aetherion Blades!
      if (sl.bolt) {
        ctx.strokeStyle = '#5ef2ff';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(8, -10); ctx.lineTo(fx * 0.55, 6); ctx.lineTo(fx * 0.85, -8); ctx.lineTo(fx + 10, 4);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // 5) HEAVY SLAM (Moss Greatmaul & Magma Hammer): Ground Shockwave Ring + Radial Cracks!
    if (sl.kind === 'slam') {
      const fwd = sl.isSpin ? 0 : sl.reach * 0.58;
      const cx = Math.cos(sl.scrAng) * fwd;
      const cy = Math.sin(sl.scrAng) * fwd * 0.6 + 8;
      ctx.translate(cx, cy);
      const rad = (sl.isSpin ? sl.reach * 1.15 : sl.reach * 0.88) * (0.32 + ease * 0.78);
      // Isometric ground shockwave ring
      ctx.globalAlpha = fade * 0.82;
      ctx.strokeStyle = sl.c2;
      ctx.lineWidth = 6 * (1 - prog * 0.5);
      ctx.beginPath();
      ctx.ellipse(0, 0, rad, rad * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = sl.c1;
      ctx.lineWidth = 3.2 * (1 - prog * 0.4);
      ctx.beginPath();
      ctx.ellipse(0, 0, rad * 0.86, rad * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Inner flash fill on impact
      if (prog < 0.45) {
        ctx.globalAlpha = (1 - prog / 0.45) * 0.35;
        ctx.fillStyle = sl.c3;
        ctx.beginPath();
        ctx.ellipse(0, 0, rad * 0.7, rad * 0.36, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6 Radial ground fissures
      ctx.globalAlpha = fade * 0.9;
      ctx.strokeStyle = sl.c3;
      ctx.lineWidth = 2.0;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2 + 0.3;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * rad * 0.25, Math.sin(a) * rad * 0.13);
        ctx.lineTo(Math.cos(a) * rad * 0.95, Math.sin(a) * rad * 0.50);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // 6) SPEAR / LANCE THRUST (Anubis Spear & Blackhole Lance): Piercing Beam + Shock Rings!
    if (sl.kind === 'thrust') {
      ctx.rotate(sl.scrAng);
      const len = sl.reach * (0.45 + ease * 0.72);
      const w = sl.width * (1 - prog * 0.45);
      // Outer lance aura
      ctx.globalAlpha = fade * 0.55;
      ctx.fillStyle = sl.c2;
      ctx.beginPath();
      ctx.moveTo(6, -w);
      ctx.lineTo(len + 12, 0);
      ctx.lineTo(6, w);
      ctx.closePath();
      ctx.fill();
      // Core piercing spear shaft
      ctx.globalAlpha = fade * 0.95;
      ctx.fillStyle = sl.c1;
      ctx.beginPath();
      ctx.moveTo(8, -w * 0.55);
      ctx.lineTo(len + 16, 0);
      ctx.lineTo(8, w * 0.55);
      ctx.closePath();
      ctx.fill();
      // White hot needle center
      ctx.fillStyle = sl.c3;
      ctx.beginPath();
      ctx.moveTo(12, -w * 0.24);
      ctx.lineTo(len + 18, 0);
      ctx.lineTo(12, w * 0.24);
      ctx.closePath();
      ctx.fill();
      // 2 Sonic pierce rings along shaft
      ctx.strokeStyle = sl.c3;
      ctx.lineWidth = 2.0;
      for (let k = 0; k < 2; k++) {
        const rx = len * (0.42 + k * 0.34);
        const rr = (8 + k * 4) * (0.7 + ease * 0.5);
        ctx.globalAlpha = fade * (0.85 - k * 0.25);
        ctx.beginPath();
        ctx.ellipse(rx, 0, rr * 0.38, rr, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Mini void vortex at tip for Blackhole Lance!
      if (sl.voidFx) {
        ctx.globalAlpha = fade * 0.9;
        ctx.fillStyle = '#090416';
        ctx.beginPath(); ctx.arc(len + 6, 0, 9 * (1 - prog * 0.3), 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ff9d42';
        ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(len + 6, 0, 12 * (0.7 + ease * 0.4), now * 0.015, now * 0.015 + Math.PI * 1.4); ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // 7) BOW / STAFF / CHAKRAM MUZZLE CAST RING (actual projectile rendered in projs pass!)
    if (sl.kind === 'bow_shot' || sl.kind === 'staff_orb' || sl.kind === 'chakram') {
      ctx.rotate(sl.scrAng);
      ctx.globalAlpha = fade * 0.85;
      ctx.strokeStyle = sl.c1;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(16, 0, 5 + ease * 4, 13 + ease * 8, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = sl.c3;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(16, 0, 7 + ease * 6, -0.9, 0.9);
      ctx.stroke();
      ctx.restore();
      return;
    }

    // 8) NEON KATANA GLITCH SLASH: Cyber cyan-magenta dual-offset razor arc + scanlines!
    if (sl.kind === 'katana_glitch') {
      ctx.rotate(sl.scrAng);
      const r = sl.reach * (0.82 + ease * 0.25);
      const span = sl.isSpin ? Math.PI * 1.95 : sl.arc;
      const a0 = sl.isSpin ? (prog * 1.6) : (-span * 0.5 * dir);
      const a1 = sl.isSpin ? (a0 + span * ease) : ((-span * 0.5 + span * ease) * dir);
      const lo = Math.min(a0, a1), hi = Math.max(a0, a1);
      // Chromatic aberration magenta offset
      ctx.save(); ctx.translate(-3, 2);
      drawCrescentRibbon(ctx, r, lo, hi, sl.width + 2, sl.c2, fade * 0.72);
      ctx.restore();
      // Cyan plasma blade
      drawCrescentRibbon(ctx, r + 2, lo, hi, sl.width, sl.c1, fade * 0.95);
      drawCrescentRibbon(ctx, r + 3, lo, hi, 3.0, sl.c3, fade);
      // Glitch horizontal cyber bars
      ctx.globalAlpha = fade * 0.85;
      for (let g = 0; g < 4; g++) {
        const ga = lo + (hi - lo) * ((g + 0.5) / 4);
        const gx0 = Math.cos(ga) * r;
        const gy0 = Math.sin(ga) * r;
        ctx.fillStyle = (g % 2 === 0) ? sl.c1 : sl.c2;
        ctx.fillRect(Math.round(gx0 - 7), Math.round(gy0 - 1), 14, 2);
      }
      ctx.restore();
      return;
    }

    // 9) APEX AETERNUS ECLIPSE: Dual Cosmic Crimson-Gold-Void Eclipse Rift + Starburst!
    if (sl.kind === 'eclipse_apex') {
      ctx.rotate(sl.scrAng);
      const r = sl.reach * (0.82 + ease * 0.26);
      const span = sl.isSpin ? Math.PI * 2.0 : sl.arc;
      const a0 = sl.isSpin ? (prog * 2.2) : (-span * 0.5 * dir);
      const a1 = sl.isSpin ? (a0 + span * ease) : ((-span * 0.5 + span * ease) * dir);
      const lo = Math.min(a0, a1), hi = Math.max(a0, a1);
      // Outer crimson-void shadow ribbon
      drawCrescentRibbon(ctx, r + 4, lo, hi, sl.width + 6, '#1a0628', fade * 0.75);
      drawCrescentRibbon(ctx, r + 1, lo, hi, sl.width, sl.c1, fade * 0.95);
      // Counter-rotating golden eclipse inner arc
      drawCrescentRibbon(ctx, r * 0.74, hi - (hi - lo) * 0.85, hi, sl.width * 0.55, sl.c2, fade * 0.92);
      drawCrescentRibbon(ctx, r + 3, lo, hi, 4.0, sl.c3, fade);
      // Cosmic star diamond glints along blade
      ctx.globalAlpha = fade;
      ctx.fillStyle = '#ffffff';
      for (let k = 0; k < 5; k++) {
        const ka = lo + (hi - lo) * (k / 4);
        const sx0 = Math.cos(ka) * (r + 2);
        const sy0 = Math.sin(ka) * (r + 2);
        ctx.fillRect(Math.round(sx0 - 4), Math.round(sy0 - 1), 8, 2);
        ctx.fillRect(Math.round(sx0 - 1), Math.round(sy0 - 4), 2, 8);
      }
      ctx.restore();
      return;
    }

    // 10) STANDARD SWORDS, SCYTHES & HEAVY CLEAVERS (each with unique palette, width, arc & elemental accents!)
    ctx.rotate(sl.scrAng);
    const r = sl.reach * (0.80 + ease * 0.24);
    const isScythe = sl.kind === 'scythe';
    const isHeavy = sl.kind === 'heavy_cleave';
    const span = sl.isSpin ? Math.PI * 1.95 : sl.arc;
    const a0 = sl.isSpin ? (prog * 1.8) : (-span * 0.5 * dir);
    const a1 = sl.isSpin ? (a0 + span * ease) : ((-span * 0.5 + span * ease) * dir);
    const lo = Math.min(a0, a1), hi = Math.max(a0, a1);

    // Outer deep elemental glow ribbon
    drawCrescentRibbon(ctx, r, lo, hi, sl.width + (isHeavy ? 6 : 4), sl.c2, fade * 0.62);
    // Main vibrant blade ribbon
    drawCrescentRibbon(ctx, r + 1, lo, hi, sl.width, sl.c1, fade * 0.92);
    // Crisp razor white highlight edge
    drawCrescentRibbon(ctx, r + (isHeavy ? 4 : 2), lo, hi, Math.max(2.2, sl.width * 0.30), sl.c3, fade);

    // Hooked outer tip accent for Scythes / Glaives
    if (isScythe) {
      const tipA = dir > 0 ? hi : lo;
      const tx = Math.cos(tipA) * (r + 4), ty = Math.sin(tipA) * (r + 4);
      ctx.globalAlpha = fade * 0.92;
      ctx.strokeStyle = sl.c3;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(tx * 0.78, ty * 0.78, 12, tipA - 0.8, tipA + 0.8);
      ctx.stroke();
    }
    // Frost diamond crystals along blade for Crystal Sword & Frost Battleaxe
    if (sl.frost) {
      ctx.globalAlpha = fade * 0.95;
      ctx.fillStyle = '#e8ffff';
      for (let k = 1; k <= 3; k++) {
        const ka = lo + (hi - lo) * (k / 4);
        const fx = Math.cos(ka) * (r + 2), fy = Math.sin(ka) * (r + 2);
        ctx.save(); ctx.translate(fx, fy); ctx.rotate(ka + 0.78);
        ctx.fillRect(-3, -3, 6, 6);
        ctx.restore();
      }
    }
    // Starlight diamond twinkles for Cosmic Greatsword / Nebula Scythe / Celestial Claymore
    if (sl.star) {
      ctx.globalAlpha = fade;
      ctx.fillStyle = '#ffffff';
      for (let k = 0; k < 4; k++) {
        const ka = lo + (hi - lo) * ((k + 0.3) / 4);
        const sx0 = Math.cos(ka) * (r + 1), sy0 = Math.sin(ka) * (r + 1);
        ctx.fillRect(Math.round(sx0 - 3.5), Math.round(sy0 - 0.8), 7, 1.6);
        ctx.fillRect(Math.round(sx0 - 0.8), Math.round(sy0 - 3.5), 1.6, 7);
      }
    }
    // Void energy cracks for Singularity Edge
    if (sl.voidFx) {
      ctx.globalAlpha = fade * 0.85;
      ctx.strokeStyle = '#18082b';
      ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.82, lo, hi);
      ctx.stroke();
    }

    ctx.restore();
  }

  function renderWorld(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (!zone) return;
    ctx.save();

    // 1) Per-Weapon Normal Attack Slashes / Punches / Slams / Thrusts
    for (let i = 0; i < state.slashes.length; i++) {
      const sl = state.slashes[i];
      const p = gridToWorld(sl.gx, sl.gy);
      const sy = getGroundScreenY(sl.gx, sl.gy, LAND_ELEV, 0) - 18;
      renderOneAttack(ctx, sl, p.wx, sy, now);
    }

    // 2) Ranged / Thrown Normal Attack Projectiles (Elder Vinebow, Spore Staff, Yggdrathor Scepter, Desert Chakram)
    const vfxExtra = window.GAME_ASSETS && window.GAME_ASSETS.vfxExtra;
    for (let i = 0; i < state.projs.length; i++) {
      const pr = state.projs[i];
      const f = Math.min(1, pr.t / Math.max(0.01, pr.dur));
      const p = gridToWorld(pr.gx, pr.gy);
      const sy = getGroundScreenY(pr.gx, pr.gy, LAND_ELEV, 0) - 18;
      // Boomerang arc for Chakram; straight shot for Bow / Staff!
      const travel = pr.kind === 'chakram' ? Math.sin(f * Math.PI) * pr.dist : f * pr.dist;
      const px = p.wx + Math.cos(pr.scrAng) * travel;
      const py = sy + Math.sin(pr.scrAng) * travel * 0.72;
      const alpha = f > 0.80 ? Math.max(0, (1 - f) / 0.20) : 1;

      ctx.save();
      ctx.translate(Math.round(px), Math.round(py));
      ctx.globalAlpha = alpha;

      if (pr.kind === 'bow_shot') {
        ctx.rotate(pr.scrAng);
        const spr = pr.projSpr && vfxExtra && vfxExtra[pr.projSpr];
        if (spr && spr.img) {
          ctx.imageSmoothingEnabled = false;
          ctx.drawImage(spr.img, -20, -10, 40, 20);
        } else {
          ctx.strokeStyle = pr.c1; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(12, 0); ctx.stroke();
          ctx.fillStyle = pr.c3;
          ctx.beginPath(); ctx.moveTo(16, 0); ctx.lineTo(6, -5); ctx.lineTo(6, 5); ctx.closePath(); ctx.fill();
        }
        // Emerald wind trail
        ctx.globalAlpha = alpha * 0.55;
        ctx.strokeStyle = pr.c3; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(-34, -2); ctx.lineTo(-10, 0); ctx.moveTo(-30, 3); ctx.lineTo(-10, 0); ctx.stroke();
      } else if (pr.kind === 'staff_orb') {
        const r = pr.orbR * (0.85 + Math.sin(f * Math.PI) * 0.45);
        ctx.fillStyle = pr.c2; ctx.globalAlpha = alpha * 0.45;
        ctx.beginPath(); ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pr.c1; ctx.globalAlpha = alpha * 0.92;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pr.c3; ctx.globalAlpha = alpha;
        ctx.beginPath(); ctx.arc(-2, -2, r * 0.45, 0, Math.PI * 2); ctx.fill();
        if (pr.ring) {
          ctx.strokeStyle = pr.c2; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, r * 1.45, now * 0.012, now * 0.012 + Math.PI * 1.3); ctx.stroke();
        }
      } else if (pr.kind === 'chakram') {
        ctx.rotate(now * 0.028);
        const r = pr.orbR;
        ctx.strokeStyle = pr.c1; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = pr.c2; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(0, 0, r - 3, 0, Math.PI * 2); ctx.stroke();
        // 4 spinning solar blades
        ctx.fillStyle = pr.c3;
        for (let b = 0; b < 4; b++) {
          const ba = (b / 4) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ba) * r, Math.sin(ba) * r);
          ctx.lineTo(Math.cos(ba + 0.35) * (r + 7), Math.sin(ba + 0.35) * (r + 7));
          ctx.lineTo(Math.cos(ba + 0.6) * r, Math.sin(ba + 0.6) * r);
          ctx.closePath(); ctx.fill();
        }
      }
      ctx.restore();
    }

    // 3) Weapon-Matched Hit Impact Bursts (Clean puff for bare hand, crisp elemental cross/ring for weapons!)
    for (let i = 0; i < state.impacts.length; i++) {
      const im = state.impacts[i];
      const p = gridToWorld(im.gx, im.gy);
      const sy = getGroundScreenY(im.gx, im.gy, LAND_ELEV, 0) + im.yOff;
      const prog = Math.max(0, Math.min(0.999, im.t / Math.max(0.01, im.dur)));
      const fade = prog > 0.55 ? Math.max(0, (1 - prog) / 0.45) : 1;
      const r = (im.size * 0.36) * (0.55 + prog * 0.72);

      ctx.save();
      ctx.translate(Math.round(p.wx), Math.round(sy));
      ctx.rotate(im.rot || 0);
      ctx.globalAlpha = fade;

      if (im.style === 'puff') {
        // Bare-hand hit: clean white kinetic punch ring — ZERO orange fire!
        ctx.strokeStyle = '#d6e4f2';
        ctx.lineWidth = 2.4 * (1 - prog * 0.5);
        ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4);
          ctx.lineTo(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25);
          ctx.stroke();
        }
      } else {
        // Elemental / Weapon hit star + crisp impact ring
        ctx.strokeStyle = im.col1 || '#ffe066';
        ctx.lineWidth = (im.style === 'kill' ? 4.0 : 2.6) * (1 - prog * 0.45);
        ctx.beginPath(); ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2); ctx.stroke();

        const rays = im.style === 'kill' ? 8 : 4;
        ctx.strokeStyle = im.col3 || '#ffffff';
        ctx.lineWidth = 2.2 * (1 - prog * 0.4);
        for (let k = 0; k < rays; k++) {
          const a = (k / rays) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 0.25, Math.sin(a) * r * 0.25);
          ctx.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // 4) Burst Sparks & Debris
    for (let i = 0; i < state.bursts.length; i++) {
      const b = state.bursts[i];
      const p = gridToWorld(b.gx, b.gy);
      const sy = getGroundScreenY(b.gx, b.gy, LAND_ELEV, 0);
      ctx.globalAlpha = Math.max(0, Math.min(1, (b.life / b.maxLife) * 1.4));
      ctx.fillStyle = b.col;
      ctx.fillRect(Math.round(p.wx + b.ox), Math.round(sy + b.oy), b.sz, b.sz);
    }

    // 5) Homing EXP / Gold Soul Orbs
    for (let i = 0; i < state.orbs.length; i++) {
      const o = state.orbs[i];
      const p = gridToWorld(o.gx, o.gy);
      const sy = getGroundScreenY(o.gx, o.gy, LAND_ELEV, 0) - o.z;
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = '#0c0918';
      ctx.beginPath(); ctx.arc(p.wx, sy, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = o.col;
      ctx.beginPath(); ctx.arc(p.wx, sy, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(p.wx - 1), Math.round(sy - 1), 1.8, 1.8);
    }

    // 6) Bee Swarm Simulator Style Bouncy Damage Popups!
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (let i = 0; i < state.popups.length; i++) {
      const dp = state.popups[i];
      const p = gridToWorld(dp.gx, dp.gy);
      const sy = getGroundScreenY(dp.gx, dp.gy, LAND_ELEV, 0);
      const elapsed = dp.maxLife - dp.life;
      const frac = dp.life / dp.maxLife;

      let sc = 1.0;
      if (elapsed < 0.08) sc = 0.45 + (elapsed / 0.08) * 0.95;
      else if (elapsed < 0.18) sc = 1.40 - ((elapsed - 0.08) / 0.10) * 0.40;
      else if (frac < 0.25) sc = 0.72 + (frac / 0.25) * 0.28;

      const alpha = frac < 0.30 ? Math.max(0, frac / 0.30) : 1;
      const x = Math.round(p.wx + dp.ox);
      const y = Math.round(sy + dp.oy);

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${Math.round(dp.size)}px "Trebuchet MS", "Segoe UI", Consolas, sans-serif`;
      ctx.strokeStyle = dp.outline;
      ctx.lineWidth = dp.crit ? 4.8 : 3.8;
      ctx.strokeText(dp.text, 0, 1);

      if (dp.rainbow) {
        const hue = (now * 0.35 + i * 45) % 360;
        ctx.fillStyle = `hsl(${hue}, 100%, 70%)`;
      } else {
        ctx.fillStyle = dp.col;
      }
      ctx.fillText(dp.text, 0, 0);
      ctx.restore();
    }

    ctx.restore();
  }

  loadKills();

  window.COMBAT_VFX = {
    state,
    WEAPON_VFX,
    getWeaponProfile,
    formatCompact,
    spawnDmg,
    spawnSlash,
    onKill,
    getKillCount: (mobId) => state.kills[mobId] || 0,
    getTotalKills: () => state.totalKills || 0,
    update,
    renderWorld
  };
})();
