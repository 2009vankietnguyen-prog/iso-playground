(() => {
  'use strict';

  /**
   * COMBAT JUICE & BEE SWARM SIMULATOR DAMAGE POPUP ENGINE (vfx_combat_juice.js)
   * - Bouncy spring-scale Damage Popups (thick dark outline, magnitude-scaled size,
   *   elemental colors, star Crit popups, clean fountain spread with zero overlapping).
   * - Explosive Kill Bursts + Homing EXP/Gold Soul Orbs that arc into the Hero.
   * - Multi-Layer Tapered Crescent Slashes & Impact Hit Sparks.
   * - Persistent Bestiary Kill Counter ('iso_bestiary_kills_v1') for Codex Index!
   * - Live Kill Streak Banner (Double Kill -> Rampage -> Godlike).
   * - ZERO ctx.filter & ZERO per-frame radial gradients -> locked 60 FPS while zooming!
   */

  const KILLS_KEY = 'iso_bestiary_kills_v1';
  const MAX_POPUPS = 75;
  const MAX_ORBS = 45;
  const MAX_BURSTS = 140;
  const MAX_SLASHES = 18;

  const state = {
    popups: [],       // { gx, gy, ox, oy, vx, vy, text, col, outline, size, crit, rainbow, life, maxLife }
    orbs: [],         // { gx, gy, z, vx, vy, vz, col, kind, life }
    bursts: [],       // { gx, gy, ox, oy, vx, vy, col, sz, life, maxLife }
    rings: [],
    impacts: [],        // { gx, gy, maxR, col, t, dur }
    slashes: [],      // { gx, gy, ang, isSpin, col, col2, life, maxLife, reach }
    streak: 0,
    streakT: 0,
    kills: {},        // { mobId: count }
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
    if (v >= 1e18) return (v / 1e18).toFixed(2).replace(/\.00$/, '') + 'Qi';
    if (v >= 1e15) return (v / 1e15).toFixed(2).replace(/\.00$/, '') + 'Qa';
    if (v >= 1e12) return (v / 1e12).toFixed(2).replace(/\.00$/, '') + 'T';
    if (v >= 1e9)  return (v / 1e9).toFixed(2).replace(/\.00$/, '') + 'B';
    if (v >= 1e6)  return (v / 1e6).toFixed(2).replace(/\.00$/, '') + 'M';
    if (v >= 1e4)  return (v / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
    if (v >= 1e3)  return (v / 1e3).toFixed(2).replace(/\.00$/, '') + 'K';
    return String(v);
  }

  // Bee Swarm Simulator-style bouncy Damage Popup!
  function spawnDmg(gx, gy, amount, opts = {}) {
    if (state.popups.length >= MAX_POPUPS) state.popups.shift();
    const num = Math.max(1, Math.round(amount || 0));
    const crit = !!opts.crit;
    const isHeal = !!opts.heal;
    const isStatus = !!opts.statusTag;
    const str = opts.rawText ? String(opts.rawText) : formatCompact(num);

    // Dynamic size scaling by tier magnitude (like Bee Swarm huge K/M/B/T popups!)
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

    // Crisp pixel-art hit impact burst (Row 3 of vfx_basic_slash!)
    if (!isHeal && !isStatus) {
      if (state.impacts.length < 18) {
        state.impacts.push({
          gx, gy,
          yOff: opts.yOff != null ? opts.yOff + 8 : -18,
          size: crit ? 76 : 52,
          rot: (Math.random() - 0.5) * 0.9,
          t: 0,
          dur: crit ? 0.28 : 0.21
        });
      }
      const spCnt = crit ? 6 : 3;
      const spCol = crit ? '#ffe066' : (opts.color || '#ffffff');
      for (let i = 0; i < spCnt; i++) {
        if (state.bursts.length >= MAX_BURSTS) state.bursts.shift();
        const a = Math.random() * Math.PI * 2;
        const sp = (crit ? 75 : 48) + Math.random() * 55;
        state.bursts.push({
          gx, gy,
          ox: 0, oy: -18,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp * 0.65 - 18,
          col: i === 0 ? '#ffffff' : spCol,
          sz: crit ? 3.5 : 2.5,
          life: 0.24 + Math.random() * 0.14,
          maxLife: 0.38
        });
      }
    }
  }

  // Multi-layer Crescent Slash VFX
  function spawnSlash(gx, gy, ang, opts = {}) {
    if (state.slashes.length >= MAX_SLASHES) state.slashes.shift();
    const isSpin = !!opts.isSpin;
    state.slashes.push({
      gx, gy, ang,
      isSpin,
      step: opts.step || 0,
      col: opts.color || (isSpin ? '#5ef2ff' : '#d8f6ff'),
      col2: opts.color2 || '#ffffff',
      reach: opts.reach || (isSpin ? 52 : 42),
      life: isSpin ? 0.30 : 0.22,
      maxLife: isSpin ? 0.30 : 0.22
    });
  }

  // Juicy Kill Burst + Homing EXP/Gold Soul Orbs + Bestiary Tracking + Streak!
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

    // Pixel-art kill impact burst (zero HTML ellipse ring!)
    if (state.impacts.length < 18) {
      state.impacts.push({
        gx, gy, yOff: -18,
        size: isElite ? 118 : 78,
        rot: Math.random() * Math.PI,
        t: 0, dur: isElite ? 0.36 : 0.26
      });
    }

    // Explosive biome-colored debris burst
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

    // Homing EXP (violet-cyan) & Gold (amber) Soul Orbs flying to Hero!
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

    // Update Kill Streak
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

    // Popups physics (bouncy upward fountain + gentle gravity!)
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const p = state.popups[i];
      p.life -= dt;
      p.ox += p.vx * dt;
      p.oy += p.vy * dt;
      p.vx *= Math.max(0, 1 - dt * 2.8);
      p.vy += 125 * dt; // subtle gravity arc so numbers bloom & settle cleanly
      if (p.life <= 0) state.popups.splice(i, 1);
    }

    // Burst debris
    for (let i = state.bursts.length - 1; i >= 0; i--) {
      const b = state.bursts[i];
      b.life -= dt;
      b.ox += b.vx * dt;
      b.oy += b.vy * dt;
      b.vy += 165 * dt;
      if (b.life <= 0) state.bursts.splice(i, 1);
    }

    // Shockwave rings
    for (let i = state.impacts.length - 1; i >= 0; i--) {
      state.impacts[i].t += dt;
      if (state.impacts[i].t >= state.impacts[i].dur) state.impacts.splice(i, 1);
    }
    for (let i = state.rings.length - 1; i >= 0; i--) {
      const r = state.rings[i];
      r.t += dt;
      if (r.t >= r.dur) state.rings.splice(i, 1);
    }

    // Slashes
    for (let i = state.slashes.length - 1; i >= 0; i--) {
      state.slashes[i].life -= dt;
      if (state.slashes[i].life <= 0) state.slashes.splice(i, 1);
    }

    // Homing EXP/Gold orbs magnetically arc into Hero!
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

  function renderWorld(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (!zone) return;
    ctx.save();

    // 1 & 2) 100% Pixel-Art 16-Frame Normal Sword Slash Combo (vfx_basic_slash.png — ZERO HTML arcs!)
    const slSheet = window.GAME_ASSETS && window.GAME_ASSETS.vfxExtra && window.GAME_ASSETS.vfxExtra.basic_slash;
    if (slSheet && slSheet.img) {
      ctx.imageSmoothingEnabled = false;
      for (let i = 0; i < state.slashes.length; i++) {
        const sl = state.slashes[i];
        const p = gridToWorld(sl.gx, sl.gy);
        const sy = getGroundScreenY(sl.gx, sl.gy, LAND_ELEV, 0) - 18;
        const prog = Math.max(0, Math.min(0.999, 1 - (sl.life / sl.maxLife)));
        const colIdx = Math.min(3, Math.floor(prog * 4));
        const sx = Math.cos(sl.ang) - Math.sin(sl.ang);
        const sdy = (Math.cos(sl.ang) + Math.sin(sl.ang)) * 0.5;
        const scrAng = Math.atan2(sdy, sx);

        ctx.save();
        ctx.translate(Math.round(p.wx), Math.round(sy));
        ctx.globalAlpha = prog > 0.78 ? Math.max(0, (1 - prog) / 0.22) : 1;
        if (sl.isSpin) {
          // Row 2 (frames 8..11): 360-degree Cyan-Gold Whirlwind Finisher!
          const sz = Math.round(sl.reach * 2.55);
          ctx.drawImage(slSheet.img, colIdx * slSheet.fw, 2 * slSheet.fh, slSheet.fw, slSheet.fh, -sz / 2, -sz * 0.52, sz, sz);
        } else {
          // Row 0 (Cyan Slash 1) & Row 1 (Gold Reverse Slash 2) aimed along cursor direction!
          const rowIdx = (sl.step % 2 === 0) ? 0 : 1;
          const sz = Math.round(sl.reach * 2.35);
          const fwd = sl.reach * 0.42;
          ctx.translate(Math.round(Math.cos(scrAng) * fwd), Math.round(Math.sin(scrAng) * fwd));
          ctx.rotate(scrAng);
          if (rowIdx === 0) ctx.scale(-1, 1); // Orient cyan crescent tip cleanly forward
          ctx.drawImage(slSheet.img, colIdx * slSheet.fw, rowIdx * slSheet.fh, slSheet.fw, slSheet.fh, -sz / 2, -sz / 2, sz, sz);
        }
        ctx.restore();
      }

      // Row 3 (frames 12..15): Crisp Pixel-Art Hit & Kill Impact Spark Bursts!
      for (let i = 0; i < state.impacts.length; i++) {
        const im = state.impacts[i];
        const p = gridToWorld(im.gx, im.gy);
        const sy = getGroundScreenY(im.gx, im.gy, LAND_ELEV, 0) + im.yOff;
        const prog = Math.max(0, Math.min(0.999, im.t / Math.max(0.01, im.dur)));
        const colIdx = Math.min(3, Math.floor(prog * 4));
        const sz = Math.round(im.size * (0.85 + prog * 0.35));
        ctx.save();
        ctx.translate(Math.round(p.wx), Math.round(sy));
        ctx.rotate(im.rot || 0);
        ctx.globalAlpha = prog > 0.72 ? Math.max(0, (1 - prog) / 0.28) : 1;
        ctx.drawImage(slSheet.img, colIdx * slSheet.fw, 3 * slSheet.fh, slSheet.fw, slSheet.fh, -sz / 2, -sz / 2, sz, sz);
        ctx.restore();
      }
    }

    // 3) Burst Sparks & Debris
    for (let i = 0; i < state.bursts.length; i++) {
      const b = state.bursts[i];
      const p = gridToWorld(b.gx, b.gy);
      const sy = getGroundScreenY(b.gx, b.gy, LAND_ELEV, 0);
      ctx.globalAlpha = Math.max(0, Math.min(1, (b.life / b.maxLife) * 1.4));
      ctx.fillStyle = b.col;
      ctx.fillRect(Math.round(p.wx + b.ox), Math.round(sy + b.oy), b.sz, b.sz);
    }

    // 4) Homing EXP / Gold Soul Orbs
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

    // 5) Bee Swarm Simulator Style Bouncy Damage Popups!
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (let i = 0; i < state.popups.length; i++) {
      const dp = state.popups[i];
      const p = gridToWorld(dp.gx, dp.gy);
      const sy = getGroundScreenY(dp.gx, dp.gy, LAND_ELEV, 0);
      const elapsed = dp.maxLife - dp.life;
      const frac = dp.life / dp.maxLife;

      // Elastic spring pop-in (0 -> 1.38 -> 1.0 in first 0.16s!)
      let sc = 1.0;
      if (elapsed < 0.08) {
        sc = 0.45 + (elapsed / 0.08) * 0.95;
      } else if (elapsed < 0.18) {
        sc = 1.40 - ((elapsed - 0.08) / 0.10) * 0.40;
      } else if (frac < 0.25) {
        sc = 0.72 + (frac / 0.25) * 0.28;
      }

      const alpha = frac < 0.30 ? Math.max(0, frac / 0.30) : 1;
      const x = Math.round(p.wx + dp.ox);
      const y = Math.round(sy + dp.oy);

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${Math.round(dp.size)}px "Trebuchet MS", "Segoe UI", Consolas, sans-serif`;
      // Thick crisp Bee-Swarm style dark border + soft drop shadow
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
