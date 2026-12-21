(() => {
  'use strict';

  /**
   * IMMORTAL TRAINING DUMMY & LIVE DPS METER (training_dummy.js — window.TRAINING_DUMMY)
   * - Spawns 1 primary immortal Training Dummy near the central/entrance plaza of ALL 6 biomes
   *   (5-7 tiles from spawn, guaranteed walkable, strictly off roadMask & building hitboxes).
   * - Spring-wobble pendulum physics, 1-frame white flash, straw/wood splinter particles,
   *   floating damage/CRIT numbers, Black Hole spaghettification pull + elastic snap-back,
   *   and visual Freeze / Burn / Shock status effects.
   * - Auto-showing floating DPS meter (DPS, Total, Max Crit, Combo Hits) that hides after 4.5s idle.
   * - Press [F] near Dummy to reset DPS meter & toggle 3-Dummy Multi-Target training mode!
   */

  const IDLE_HIDE_SEC = 4.5;

  const state = {
    byBiome: Object.create(null), // rk -> { multiMode: bool, dummies: [...] }
    particles: [],
    dmgTexts: [],
    hooks: {}
  };

  function lang() {
    return (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
  }
  function tr(vi, en) { return lang() === 'en' ? en : vi; }

  function getInteractKey() {
    return (window.KEYBINDS && window.KEYBINDS.getLabel) ? window.KEYBINDS.getLabel('interact') : 'F';
  }

  function isTileOpenForDummy(zone, gx, gy, avoidRoads = true) {
    if (!zone) return false;
    const N = zone.size || 640;
    if (gx < 22 || gy < 22 || gx >= N - 22 || gy >= N - 22) return false;
    const idx = gx * N + gy;
    if (!zone.flags || (zone.flags[idx] & 1) === 0) return false;
    if (avoidRoads && zone._roadMask && zone._roadMask[idx]) return false;
    // Require 4 cardinal neighbors walkable so Hero can easily circle & strike from any angle
    return ((zone.flags[(gx + 1) * N + gy] & 1) !== 0)
      && ((zone.flags[(gx - 1) * N + gy] & 1) !== 0)
      && ((zone.flags[gx * N + (gy + 1)] & 1) !== 0)
      && ((zone.flags[gx * N + (gy - 1)] & 1) !== 0);
  }

  function findDummySpot(zone, targetGx, targetGy, excludeList = []) {
    const tooClose = (tx, ty) => excludeList.some((e) => Math.hypot(e.baseGx - tx, e.baseGy - ty) < 3.0);
    // Pass 1: strictly off roadMask & fully open
    for (let r = 0; r <= 18; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dy = -r; dy <= r; dy++) {
          if (r > 0 && Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const tx = Math.round(targetGx + dx), ty = Math.round(targetGy + dy);
          if (!tooClose(tx, ty) && isTileOpenForDummy(zone, tx, ty, true)) {
            return { gx: tx, gy: ty };
          }
        }
      }
    }
    // Pass 2: fallback to any walkable spot near target
    for (let r = 0; r <= 24; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dy = -r; dy <= r; dy++) {
          if (r > 0 && Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const tx = Math.round(targetGx + dx), ty = Math.round(targetGy + dy);
          if (!tooClose(tx, ty) && isTileOpenForDummy(zone, tx, ty, false)) {
            return { gx: tx, gy: ty };
          }
        }
      }
    }
    return { gx: Math.round(targetGx), gy: Math.round(targetGy) };
  }

  function createDummy(gx, gy, isPrimary = true) {
    return {
      isPrimary,
      baseGx: gx,
      baseGy: gy,
      gx,
      gy,
      // Spring pendulum wobble
      angle: 0,
      angVel: 0,
      hitFlashT: 0,
      // Black Hole spaghettification pull
      pullDx: 0,
      pullDy: 0,
      stretchX: 1,
      stretchY: 1,
      pullActiveT: 0,
      // Status effects
      burnT: 0,
      burnTickT: 0,
      freezeT: 0,
      shockT: 0,
      // Live DPS meter state (tracked on primary or shared per dummy)
      firstHitAt: 0,
      lastHitAt: 0,
      totalDmg: 0,
      maxCrit: 0,
      hits: 0,
      recentHits: [] // [{ t, dmg }] for smooth 4.5s window DPS
    };
  }

  function ensureZoneDummy(zone) {
    if (!zone || zone.isCave || zone.isInterior) return null;
    const rk = zone.regionKey || zone.key || 'MEADOW';
    if (state.byBiome[rk] && state.byBiome[rk].dummies.length) {
      return state.byBiome[rk];
    }
    const sp = zone.spawn || { gx: Math.floor((zone.size || 640) / 2), gy: Math.floor((zone.size || 640) / 2) + 16 };
    // Place 6 tiles to the East-South-East of Spawn (clear of the 5-tile South Avenue roadMask!)
    const pos = findDummySpot(zone, sp.gx + 6, sp.gy - 2, []);
    const primary = createDummy(pos.gx, pos.gy, true);
    state.byBiome[rk] = {
      multiMode: false,
      dummies: [primary]
    };
    return state.byBiome[rk];
  }

  function getDummies(zone) {
    if (!zone || zone.isCave || zone.isInterior) return [];
    const rec = ensureZoneDummy(zone);
    return rec ? rec.dummies : [];
  }

  function resetStats(rec) {
    if (!rec) return;
    for (const d of rec.dummies) {
      d.firstHitAt = 0;
      d.lastHitAt = 0;
      d.totalDmg = 0;
      d.maxCrit = 0;
      d.hits = 0;
      d.recentHits.length = 0;
      d.burnT = 0;
      d.freezeT = 0;
      d.shockT = 0;
    }
  }

  function spawnStrawParticles(gx, gy, count = 7, colOverride = null) {
    const cols = colOverride ? [colOverride, '#f5d782', '#c78a4e'] : ['#f5d782', '#d9a441', '#a66b38', '#ffe9a8'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 22 + Math.random() * 44;
      state.particles.push({
        gx, gy,
        ox: (Math.random() - 0.5) * 10,
        oy: -22 - Math.random() * 14,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp * 0.5 - 38 - Math.random() * 24,
        col: cols[i % cols.length],
        sz: 2 + Math.random() * 2,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.70
      });
    }
  }

  // =========================================================================
  // 1. DAMAGE, BLACK HOLE PULL & STATUS API (for Normal Attacks, Relics & 10 Skills)
  // =========================================================================
  function applyDamage(dummy, dmg, opts = {}) {
    if (!dummy) return 0;
    const amount = Math.max(1, Math.round(dmg || 1));
    const now = performance.now();
    const crit = !!opts.crit;
    const dirSign = opts.fromGx != null ? ((dummy.gx - opts.fromGx) >= (dummy.gy - (opts.fromGy || dummy.gy)) ? 1 : -1) : (Math.random() < 0.5 ? 1 : -1);

    // Immortal spring wobble kick!
    const kick = (crit ? 14.5 : 9.5) * dirSign;
    dummy.angVel = Math.max(-22, Math.min(22, dummy.angVel + kick));
    dummy.hitFlashT = 0.085;

    // Record DPS stats on this dummy (and aggregate to primary if needed)
    if (!dummy.firstHitAt || (now - dummy.lastHitAt) > IDLE_HIDE_SEC * 1000) {
      dummy.firstHitAt = now;
      dummy.totalDmg = 0;
      dummy.maxCrit = 0;
      dummy.hits = 0;
      dummy.recentHits.length = 0;
    }
    dummy.lastHitAt = now;
    dummy.totalDmg += amount;
    dummy.hits += 1;
    if (crit && amount > dummy.maxCrit) dummy.maxCrit = amount;
    dummy.recentHits.push({ t: now, dmg: amount });

    // Optional elemental status effects
    if (opts.status) applyStatus(dummy, opts.status, opts.statusDur || 3.0);

    // Floating damage number & straw/wood splinters
    const statusCol = opts.status === 'burn' ? '#ff7b3b' : (opts.status === 'freeze' ? '#7ce8ff' : (opts.status === 'shock' ? '#ffe066' : null));
    spawnStrawParticles(dummy.gx, dummy.gy, crit ? 10 : 6, statusCol);
    if (window.COMBAT_VFX && window.COMBAT_VFX.spawnDmg) {
      window.COMBAT_VFX.spawnDmg(dummy.gx, dummy.gy, amount, { crit, color: statusCol || undefined, yOff: -48, rainbow: !!opts.rainbow });
    } else {
      state.dmgTexts.push({ gx: dummy.gx, gy: dummy.gy, wyOff: -50, text: crit ? `💥 ${amount}!` : `-${amount}`, col: statusCol || (crit ? '#ffe082' : '#ffffff'), crit, life: 0.85 });
    }

    if (window.AudioSFX) window.AudioSFX.play('chop');
    return amount;
  }

  function applyStatus(dummy, type, duration = 3.0) {
    if (!dummy) return;
    if (type === 'burn' || type === 'fire') {
      dummy.burnT = Math.max(dummy.burnT, duration);
    } else if (type === 'freeze' || type === 'chill' || type === 'frost') {
      dummy.freezeT = Math.max(dummy.freezeT, duration);
    } else if (type === 'shock' || type === 'volt' || type === 'lightning') {
      dummy.shockT = Math.max(dummy.shockT, duration);
    }
  }

  function applyBlackHolePull(zone, cx, cy, radius = 9, strength = 1.0) {
    const list = getDummies(zone);
    for (const d of list) {
      const dx = cx - d.baseGx, dy = cy - d.baseGy;
      const dist = Math.hypot(dx, dy);
      if (dist > radius || dist < 0.05) continue;
      const falloff = (1 - dist / radius) * Math.min(1.5, strength);
      // Visual lean + spaghettification stretch toward Black Hole core (base post stays anchored!)
      const isoDx = (dx - dy) * 16;
      const isoDy = (dx + dy) * 8;
      const len = Math.max(1, Math.hypot(isoDx, isoDy));
      d.pullDx = (isoDx / len) * Math.min(22, 16 * falloff);
      d.pullDy = (isoDy / len) * Math.min(12, 9 * falloff);
      d.stretchX = 1 + 0.24 * falloff;
      d.stretchY = 1 - 0.14 * falloff;
      d.pullActiveT = 0.22;
      d.angle = Math.max(-0.52, Math.min(0.52, (isoDx / len) * 0.45 * falloff));
    }
  }

  function damageInArc(zone, hero, aimAngle, dmg, crit, reach = 5.6, opts = {}) {
    const list = getDummies(zone);
    if (!list.length || !hero) return 0;
    let hitCount = 0;
    for (const d of list) {
      const dist = Math.hypot(d.gx - hero.gx, d.gy - hero.gy);
      if (dist > reach) continue;
      if (aimAngle != null && dist > 2.2) {
        const ang = Math.atan2(d.gy - hero.gy, d.gx - hero.gx);
        const diff = Math.abs(Math.atan2(Math.sin(ang - aimAngle), Math.cos(ang - aimAngle)));
        if (diff > 1.35) continue;
      }
      applyDamage(d, dmg, { crit, fromGx: hero.gx, fromGy: hero.gy, status: opts.status });
      // Trigger equipped elemental relics on Dummy for realistic testing!
      if (window.RELICS_SYSTEM && window.RELICS_SYSTEM.isEquipped) {
        if (window.RELICS_SYSTEM.isEquipped('ember_charm')) applyStatus(d, 'burn', 3.0);
        if (window.RELICS_SYSTEM.isEquipped('glacial_sigil')) applyStatus(d, 'freeze', 2.5);
        if (window.RELICS_SYSTEM.isEquipped('storm_stone') && (d.hits % 3 === 0)) {
          applyStatus(d, 'shock', 1.6);
          // Chain lightning jump to nearby extra dummies in multi-target mode!
          for (const other of list) {
            if (other !== d && Math.hypot(other.gx - d.gx, other.gy - d.gy) <= 7.5) {
              applyDamage(other, Math.round(dmg * 0.65), { crit: false, fromGx: d.gx, fromGy: d.gy, status: 'shock' });
            }
          }
        }
      }
      hitCount++;
    }
    return hitCount;
  }

  function damageInRadius(zone, cx, cy, radius, dmg, opts = {}) {
    const list = getDummies(zone);
    let hitCount = 0;
    for (const d of list) {
      if (Math.hypot(d.gx - cx, d.gy - cy) <= radius) {
        applyDamage(d, dmg, { crit: !!opts.crit, fromGx: cx, fromGy: cy, status: opts.status });
        hitCount++;
      }
    }
    return hitCount;
  }

  // =========================================================================
  // 2. [F] INTERACTION: RESET DPS METER & TOGGLE 3-DUMMY MULTI-TARGET MODE
  // =========================================================================
  function handleInteract(zone, hero, hooks = {}) {
    if (!zone || zone.isCave || zone.isInterior || !hero) return false;
    const rec = ensureZoneDummy(zone);
    if (!rec || !rec.dummies.length) return false;
    const primary = rec.dummies[0];
    const dist = Math.hypot(hero.gx - primary.gx, hero.gy - primary.gy);
    if (dist > 4.2) return false;

    const now = performance.now();
    const hasActiveDps = rec.dummies.some((d) => d.hits > 0 && (now - d.lastHitAt) < IDLE_HIDE_SEC * 1000);
    if (hasActiveDps) {
      resetStats(rec);
      if (window.AudioSFX) window.AudioSFX.play('ui_open');
      if (hooks.showToast) {
        hooks.showToast(
          tr('🎯 Hình Nộm Tập Luyện', '🎯 Training Dummy'),
          tr(`Đã reset bảng đo DPS! Bấm [${getInteractKey()}] lần nữa để ${rec.multiMode ? 'tắt' : 'bật'} chế độ 3 Dummy.`,
             `DPS Meter reset! Press [${getInteractKey()}] again to ${rec.multiMode ? 'disable' : 'enable'} 3-Dummy mode.`)
        );
      }
      return true;
    }

    // Toggle 3-Dummy Multi-Target mode (great for testing Volt Chain & Black Hole!)
    rec.multiMode = !rec.multiMode;
    if (rec.multiMode) {
      const p2 = findDummySpot(zone, primary.baseGx + 3, primary.baseGy + 2, rec.dummies);
      const d2 = createDummy(p2.gx, p2.gy, false);
      const p3 = findDummySpot(zone, primary.baseGx - 3, primary.baseGy + 2, [primary, d2]);
      const d3 = createDummy(p3.gx, p3.gy, false);
      rec.dummies = [primary, d2, d3];
      if (hooks.showToast) {
        hooks.showToast(
          tr('🎯 Chế Độ 3 Mục Tiêu: BẬT', '🎯 3-Target Mode: ON'),
          tr('Đã triệu hồi thêm 2 Hình Nộm phụ để test Sét Lan & Hố Đen!', 'Spawned 2 extra Dummies to test Chain Lightning & Black Hole!')
        );
      }
    } else {
      rec.dummies = [primary];
      if (hooks.showToast) {
        hooks.showToast(
          tr('🎯 Chế Độ 1 Mục Tiêu', '🎯 Single-Target Mode'),
          tr('Đã thu hồi 2 Hình Nộm phụ.', 'Dismissed extra Training Dummies.')
        );
      }
    }
    if (window.AudioSFX) window.AudioSFX.play('pickup');
    return true;
  }

  // =========================================================================
  // 3. PHYSICS & STATUS UPDATE LOOP
  // =========================================================================
  function update(dt, zone) {
    const list = getDummies(zone);
    const now = performance.now();

    for (const d of list) {
      // Spring-damper pendulum wobble (k = 190, damping = 10.5)
      const acc = -190 * d.angle - 10.5 * d.angVel;
      d.angVel += acc * dt;
      d.angle += d.angVel * dt;
      if (Math.abs(d.angle) < 0.001 && Math.abs(d.angVel) < 0.01) {
        d.angle = 0; d.angVel = 0;
      }
      if (d.hitFlashT > 0) d.hitFlashT = Math.max(0, d.hitFlashT - dt);

      // Elastic snap-back after Black Hole pull ends
      if (d.pullActiveT > 0) {
        d.pullActiveT = Math.max(0, d.pullActiveT - dt);
      } else {
        const snap = Math.min(1, dt * 12);
        d.pullDx += (0 - d.pullDx) * snap;
        d.pullDy += (0 - d.pullDy) * snap;
        d.stretchX += (1 - d.stretchX) * snap;
        d.stretchY += (1 - d.stretchY) * snap;
      }

      // Burn DoT tick
      if (d.burnT > 0) {
        d.burnT = Math.max(0, d.burnT - dt);
        d.burnTickT += dt;
        if (d.burnTickT >= 0.75) {
          d.burnTickT = 0;
          applyDamage(d, 6, { crit: false, status: 'burn', statusDur: 0 });
        }
      }
      if (d.freezeT > 0) d.freezeT = Math.max(0, d.freezeT - dt);
      if (d.shockT > 0) d.shockT = Math.max(0, d.shockT - dt);

      // Prune old recent hits (> 4.5s)
      while (d.recentHits.length && (now - d.recentHits[0].t) > IDLE_HIDE_SEC * 1000) {
        d.recentHits.shift();
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.ox += p.vx * dt;
      p.oy += p.vy * dt;
      p.vy += 120 * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.dmgTexts.length - 1; i >= 0; i--) {
      const ft = state.dmgTexts[i];
      ft.wyOff -= 26 * dt;
      ft.life -= dt;
      if (ft.life <= 0) state.dmgTexts.splice(i, 1);
    }
  }

  // =========================================================================
  // 4. WORLD-SPACE RENDERING (CRISP RGBA SPRITE, WOBBLE, STATUS FX & DPS METER)
  // =========================================================================
  function getDummySprite() {
    const ga = window.GAME_ASSETS;
    if (!ga) return null;
    if (ga.trainingDummy && ga.trainingDummy.img) return ga.trainingDummy.img;
    if (ga.props && ga.props.training_dummy && ga.props.training_dummy.img) return ga.props.training_dummy.img;
    return null;
  }

  function renderWorld(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (!zone || zone.isCave || zone.isInterior) return;
    const rec = ensureZoneDummy(zone);
    if (!rec || !rec.dummies.length) return;

    const spr = getDummySprite();
    const drawH = 58;

    for (const d of rec.dummies) {
      if (hero && Math.hypot(hero.gx - d.gx, hero.gy - d.gy) > 55) continue;
      const w = gridToWorld(d.gx, d.gy);
      const sy = getGroundScreenY(d.gx, d.gy, LAND_ELEV, 0);

      // Ground anchor shadow & straw mat ring
      ctx.save();
      ctx.fillStyle = 'rgba(12, 10, 22, 0.34)';
      ctx.beginPath();
      ctx.ellipse(w.wx, sy + 2, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Anchor transform at wooden base post so wobble pivots cleanly from the ground!
      ctx.translate(Math.round(w.wx + d.pullDx), Math.round(sy + 2 + d.pullDy));
      ctx.rotate(d.angle);
      ctx.scale(d.stretchX, d.stretchY);
      ctx.imageSmoothingEnabled = false;

      if (spr && spr.width > 0) {
        const drawW = Math.round((spr.width / Math.max(1, spr.height)) * drawH);
        if (d.hitFlashT > 0) {
          ctx.globalAlpha = 0.95;
          ctx.drawImage(spr, Math.round(-drawW / 2), -drawH, drawW, drawH);
          // Crisp 1-frame white impact flash via pre-baked warm glow sprite
          const gSpr = window.ATMOSPHERE && window.ATMOSPHERE.GLOW_SPRITES && window.ATMOSPHERE.GLOW_SPRITES.warm;
          if (gSpr) {
            ctx.globalCompositeOperation = 'lighter';
            ctx.drawImage(gSpr, -drawW * 0.7, -drawH - 6, drawW * 1.4, drawH + 12);
          }
        } else {
          ctx.drawImage(spr, Math.round(-drawW / 2), -drawH, drawW, drawH);
        }
      } else {
        // Fallback pixel dummy if sprite not loaded yet
        ctx.fillStyle = '#6b4528'; ctx.fillRect(-3, -44, 6, 44);
        ctx.fillStyle = '#d9a441'; ctx.fillRect(-10, -38, 20, 20);
        ctx.fillStyle = '#f5d782'; ctx.beginPath(); ctx.arc(0, -45, 7, 0, Math.PI * 2); ctx.fill();
      }

      // Status Overlays on Dummy body (Freeze / Burn / Shock)
      if (d.freezeT > 0) {
        ctx.strokeStyle = 'rgba(124, 232, 255, 0.85)';
        ctx.fillStyle = 'rgba(124, 232, 255, 0.28)';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(0, -28, 16, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      if (d.burnT > 0) {
        const fl = Math.sin(now * 0.02 + d.gx) * 3;
        ctx.fillStyle = 'rgba(255, 118, 42, 0.85)';
        ctx.beginPath(); ctx.arc(-6, -34 + fl, 4, 0, Math.PI * 2); ctx.arc(6, -24 - fl, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255, 224, 102, 0.9)';
        ctx.beginPath(); ctx.arc(0, -40 - fl, 3, 0, Math.PI * 2); ctx.fill();
      }
      if (d.shockT > 0) {
        ctx.strokeStyle = '#64f6ff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-12, -46); ctx.lineTo(-4, -34); ctx.lineTo(8, -30); ctx.lineTo(2, -16);
        ctx.stroke();
      }
      ctx.restore();

      // Floating DPS Meter above Primary Dummy (aggregates all dummies in Multi-Target mode!)
      if (d.isPrimary) {
        let latestHit = 0, totalDmg = 0, maxCrit = 0, totalHits = 0, winDmg = 0, earliestWin = Infinity;
        for (const dm of rec.dummies) {
          if (dm.lastHitAt > latestHit) latestHit = dm.lastHitAt;
          totalDmg += dm.totalDmg;
          if (dm.maxCrit > maxCrit) maxCrit = dm.maxCrit;
          totalHits += dm.hits;
          for (const h of dm.recentHits) {
            winDmg += h.dmg;
            if (h.t < earliestWin) earliestWin = h.t;
          }
        }
        const idleSec = latestHit ? (now - latestHit) / 1000 : 99;
        if (totalHits > 0 && idleSec <= IDLE_HIDE_SEC) {
          const spanSec = Math.max(1.0, (now - Math.min(earliestWin, now)) / 1000);
          const dps = Math.round(winDmg / spanSec);
          const alpha = idleSec > IDLE_HIDE_SEC - 0.8 ? Math.max(0, (IDLE_HIDE_SEC - idleSec) / 0.8) : 1;
          const bx = Math.round(w.wx);
          const by = Math.round(sy - drawH - 36);
          const bw = 154, bh = 34;

          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.fillStyle = 'rgba(18, 15, 30, 0.92)';
          ctx.strokeStyle = '#d6a25e';
          ctx.lineWidth = 1.6;
          ctx.fillRect(bx - bw / 2, by, bw, bh);
          ctx.strokeRect(bx - bw / 2, by, bw, bh);

          ctx.font = 'bold 10px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffe066';
          ctx.fillText(`DPS: ${dps}  •  HIT: ${totalHits}`, bx, by + 13);
          ctx.font = 'bold 9px Consolas, monospace';
          ctx.fillStyle = '#c8f7ff';
          ctx.fillText(`Total: ${totalDmg}  |  Max Crit: ${maxCrit || '-'}`, bx, by + 26);
          ctx.restore();
        }

        // Context prompt when Hero stands nearby
        if (hero && Math.hypot(hero.gx - d.gx, hero.gy - d.gy) <= 4.2) {
          const lbl = totalHits > 0 && idleSec <= IDLE_HIDE_SEC
            ? `[${getInteractKey()}] 🎯 Reset DPS`
            : `[${getInteractKey()}] 🎯 ${rec.multiMode ? tr('Tắt 3 Dummy', '1 Dummy') : tr('Bật 3 Dummy', '3 Dummies')}`;
          ctx.save();
          ctx.font = 'bold 9.5px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#141024';
          ctx.fillText(lbl, Math.round(w.wx + 1), Math.round(sy - drawH - 5));
          ctx.fillStyle = '#ffd166';
          ctx.fillText(lbl, Math.round(w.wx), Math.round(sy - drawH - 6));
          ctx.restore();
        }
      }
    }

    // Straw / wood particles
    for (const p of state.particles) {
      const w = gridToWorld(p.gx, p.gy);
      const sy = getGroundScreenY(p.gx, p.gy, LAND_ELEV, 0);
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.col;
      ctx.fillRect(Math.round(w.wx + p.ox), Math.round(sy + p.oy), p.sz, p.sz);
      ctx.restore();
    }

    // Floating damage / CRIT numbers
    for (const ft of state.dmgTexts) {
      const w = gridToWorld(ft.gx, ft.gy);
      const sy = getGroundScreenY(ft.gx, ft.gy, LAND_ELEV, 0);
      ctx.save();
      ctx.globalAlpha = Math.min(1, ft.life * 1.6);
      ctx.font = ft.crit ? 'bold 12px Consolas, monospace' : 'bold 10px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#120d1c';
      ctx.fillText(ft.text, Math.round(w.wx + 1), Math.round(sy + ft.wyOff + 1));
      ctx.fillStyle = ft.col;
      ctx.fillText(ft.text, Math.round(w.wx), Math.round(sy + ft.wyOff));
      ctx.restore();
    }
  }

  window.TRAINING_DUMMY = {
    state,
    ensureZoneDummy,
    getDummies,
    applyDamage,
    applyStatus,
    applyBlackHolePull,
    damageInArc,
    damageInRadius,
    handleInteract,
    update,
    renderWorld,
    registerHooks(h) { Object.assign(state.hooks, h || {}); }
  };
})();
