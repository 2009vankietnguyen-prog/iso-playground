(() => {
  'use strict';

  /**
   * SECRET APEX BOSS ENGINE v21 — AETERNUS, THE SILENT COSMOS (999Sx HP)
   * - Hidden Dimensional Rift Shrine at Central Meadow Far Southeast Edge (gx: 598, gy: 594)
   * - Unlocked ONLY after defeating ALL 9 Floor Bosses across the 3 open worlds:
   *   MEADOW (T1, T2, T3) + WOODS (T1, T2, T3) + PYRAMID (T1, T2, T3)
   * - Square Cosmic Monolith Arena (5800x3260) with exact square walkable bounds
   * - Serene 60+ FPS multi-layer Canvas 2D animations (counter-rotating golden astrolabe rings,
   *   orbiting geometric octahedrons & starlight spears, nebula veil aura, faceless blink afterimages)
   * - 8 Custom Hand-Drawn Ultra-Hard Skills (ZERO shadowBlur, ZERO setLineDash, cached 128px glows -> 60+ FPS!)
   */

  const SHRINE_POS = { gx: 1054, gy: 1518 }; // Meadow far SE inside 464..1104 x 0..1568!
  const SECRET_RK = 'SECRET_VOID';
  const SECRET_HP = 999e21; // 999Sx HP!
  const REQUIRED_WORLDS = ['MEADOW', 'WOODS', 'PYRAMID'];

  const sv = {
    afterimages: [],
    swords: [],
    wells: [],
    donuts: [],
    rifts: [],
    heroPrevGx: null,
    heroPrevGy: null,
    heroVx: 0,
    heroVy: 0,
    dimAlpha: 0,
    prismFlareT: 0
  };

  // Pre-baked 128x128 radial glow sprite cache (ZERO per-frame gradient allocations!)
  const _glow = Object.create(null);
  function glowTex(key, stops) {
    if (_glow[key]) return _glow[key];
    const sz = 128;
    const c = document.createElement('canvas');
    c.width = sz; c.height = sz;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(sz / 2, sz / 2, 2, sz / 2, sz / 2, sz / 2);
    for (const [pos, col] of stops) gr.addColorStop(pos, col);
    g.fillStyle = gr;
    g.fillRect(0, 0, sz, sz);
    _glow[key] = c;
    return c;
  }

  function lang() {
    return (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
  }

  function getUnlockProgress() {
    const bs = window.BOSS_SYSTEM;
    let count = 0;
    const missing = [];
    const worldNames = {
      MEADOW: lang() === 'en' ? 'Meadow' : 'Thảo Nguyên',
      WOODS:  lang() === 'en' ? 'Woods'  : 'Rừng Ngọc',
      PYRAMID:lang() === 'en' ? 'Pyramid': 'Kim Tự Tháp'
    };
    for (const rk of REQUIRED_WORLDS) {
      for (let fl = 1; fl <= 3; fl++) {
        const done = bs && bs.isFloorDefeated ? bs.isFloorDefeated(rk, fl) : false;
        if (done) count++;
        else missing.push(`${worldNames[rk]} T${fl}`);
      }
    }
    return { count, total: 9, unlocked: count >= 9, missing };
  }

  function clearFightVfx() {
    sv.afterimages.length = 0;
    sv.swords.length = 0;
    sv.wells.length = 0;
    sv.donuts.length = 0;
    sv.rifts.length = 0;
    sv.dimAlpha = 0;
    sv.prismFlareT = 0;
  }

  function enforceCaps() {
    while (sv.afterimages.length > 6) sv.afterimages.shift();
    while (sv.swords.length > 18) sv.swords.shift();
    while (sv.wells.length > 2) sv.wells.shift();
    while (sv.donuts.length > 5) sv.donuts.shift();
    while (sv.rifts.length > 12) sv.rifts.shift();
  }

  // Clamp coordinates cleanly inside the SQUARE Secret Arena
  function clampToArena(zone, gx, gy, margin = 4) {
    const ar = (zone && zone.bossArena) ? zone.bossArena : { gx: 48, gy: 104, radius: 42 };
    const half = Math.max(10, (ar.radius || 42) - margin);
    return {
      gx: Math.max(ar.gx - half, Math.min(ar.gx + half, gx)),
      gy: Math.max(ar.gy - half, Math.min(ar.gy + half, gy))
    };
  }

  // =========================================================================
  // 1) OVERWORLD HIDDEN VOID MONOLITH RIFT AT MEADOW SE EDGE (598, 594)
  // =========================================================================
  function renderOverworldShrine(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (!zone || zone.isCave || zone.isInterior) return;
    if ((zone.regionKey || zone.key) !== 'MEADOW') return;
    const dist = Math.hypot(hero.gx - SHRINE_POS.gx, hero.gy - SHRINE_POS.gy);
    if (dist > 48) return;

    const prog = getUnlockProgress();
    const p = gridToWorld(SHRINE_POS.gx, SHRINE_POS.gy);
    const sy = getGroundScreenY(SHRINE_POS.gx, SHRINE_POS.gy, LAND_ELEV, 0);
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.004);
    const isEn = lang() === 'en';

    ctx.save();
    // Square obsidian-gold cosmic plinth under the hidden rift
    const gTex = prog.unlocked
      ? glowTex('sh_open', [[0, 'rgba(255,235,170,0.88)'], [0.38, 'rgba(155,105,255,0.65)'], [0.75, 'rgba(40,20,95,0.30)'], [1, 'rgba(0,0,0,0)']])
      : glowTex('sh_lock', [[0, 'rgba(130,90,210,0.42)'], [0.58, 'rgba(30,16,65,0.28)'], [1, 'rgba(0,0,0,0)']]);
    const rGlow = prog.unlocked ? (112 + pulse * 20) : (78 + pulse * 8);
    ctx.save();
    ctx.translate(p.wx, sy);
    ctx.scale(1, 0.5);
    ctx.drawImage(gTex, -rGlow, -rGlow, rGlow * 2, rGlow * 2);

    // Square astronomical seal on ground
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = prog.unlocked ? '#ffd875' : '#6c5a8f';
    ctx.lineWidth = prog.unlocked ? 3.0 : 2.0;
    ctx.strokeRect(-48, -48, 96, 96);
    ctx.strokeStyle = prog.unlocked ? '#8cd8ff' : '#4a3d68';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(-34, -34, 68, 68);
    ctx.restore();

    // Floating serene monolith pillars + square cosmic doorway
    const lift = -46 + Math.sin(now * 0.0032) * 5;
    ctx.save();
    ctx.translate(p.wx, sy + lift);
    for (const side of [-1, 1]) {
      const px = side * 42, py = 26 + Math.sin(now * 0.0028 + side) * 3.5;
      ctx.fillStyle = '#120e22';
      ctx.fillRect(px - 7, py - 40, 14, 54);
      ctx.strokeStyle = prog.unlocked ? '#ffd875' : '#584878';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(px - 7, py - 40, 14, 54);
      ctx.fillStyle = prog.unlocked ? '#9be8ff' : '#4a3a6b';
      ctx.fillRect(px - 1.5, py - 30, 3, 30);
    }

    if (prog.unlocked) {
      // Open radiant square Astral Portal!
      const pTex = glowTex('sh_portal', [[0, 'rgba(255,255,255,0.95)'], [0.35, 'rgba(165,130,255,0.82)'], [0.7, 'rgba(255,216,117,0.40)'], [1, 'rgba(0,0,0,0)']]);
      ctx.drawImage(pTex, -56, -56, 112, 112);
      ctx.fillStyle = '#070512';
      ctx.fillRect(-24, -34, 48, 68);
      ctx.strokeStyle = '#ffd875'; ctx.lineWidth = 2.8;
      ctx.strokeRect(-25, -35, 50, 70);
      ctx.strokeStyle = '#b49bff'; ctx.lineWidth = 2.0;
      ctx.strokeRect(-18, -28, 36, 56);
    } else {
      // Sealed dark monolith frame with antique-gold X chains
      ctx.fillStyle = '#090616';
      ctx.fillRect(-20, -30, 40, 60);
      ctx.strokeStyle = '#7562a0'; ctx.lineWidth = 2;
      ctx.strokeRect(-20, -30, 40, 60);
      ctx.strokeStyle = '#c9a152'; ctx.lineWidth = 3.0;
      ctx.beginPath();
      ctx.moveTo(-34, -22); ctx.lineTo(34, 22);
      ctx.moveTo(34, -22); ctx.lineTo(-34, 22);
      ctx.stroke();
      ctx.fillStyle = '#1b142e'; ctx.fillRect(-9, -9, 18, 18);
      ctx.strokeStyle = '#ffd875'; ctx.lineWidth = 1.8; ctx.strokeRect(-9, -9, 18, 18);
    }
    ctx.restore();

    if (dist <= 16) {
      const lbl = prog.unlocked
        ? (isEn ? '[F] ENTER ASTRAL VAULT — AETERNUS (999Sx)' : '[F] VÀO ĐIỆN VŨ TRỤ ẨN — AETERNUS (999Sx)')
        : (isEn ? `🔒 SEALED ASTRAL RIFT (${prog.count}/9 Floor Bosses)` : `🔒 PHONG ẤN VŨ TRỤ ẨN (${prog.count}/9 Boss Tầng)`);
      const by = sy - 108;
      ctx.font = '900 12px Consolas, monospace';
      ctx.textAlign = 'center';
      const tw = Math.ceil(ctx.measureText(lbl).width) + 22;
      ctx.fillStyle = 'rgba(12, 9, 24, 0.90)';
      ctx.fillRect(Math.round(p.wx - tw / 2), by - 11, tw, 22);
      ctx.strokeStyle = prog.unlocked ? '#ffd875' : '#8b74ba';
      ctx.lineWidth = 1.6;
      ctx.strokeRect(Math.round(p.wx - tw / 2) + 0.5, by - 10.5, tw - 1, 21);
      ctx.fillStyle = prog.unlocked ? '#ffe89a' : '#d6c6f5';
      ctx.fillText(lbl, Math.round(p.wx), by + 4);
    }
    ctx.restore();
  }

  function handleOverworldInteract(zone, hero, hooks) {
    if (!zone || zone.isCave || zone.isInterior) return false;
    if ((zone.regionKey || zone.key) !== 'MEADOW') return false;
    const dist = Math.hypot(hero.gx - SHRINE_POS.gx, hero.gy - SHRINE_POS.gy);
    if (dist > 7.5) return false;

    const prog = getUnlockProgress();
    const isEn = lang() === 'en';
    if (!prog.unlocked) {
      if (window.AudioSFX) window.AudioSFX.play('ui_close');
      const rem = prog.missing.slice(0, 4).join(', ') + (prog.missing.length > 4 ? '...' : '');
      if (hooks && hooks.showToast) {
        hooks.showToast(
          isEn ? `🔒 Astral Rift Sealed (${prog.count}/9 Bosses)` : `🔒 Phong Ấn Vũ Trụ Đang Khóa (${prog.count}/9 Boss Tầng)`,
          isEn
            ? `Defeat all 3 Floors in Meadow, Woods & Pyramid! Remaining: ${rem}`
            : `Cần hạ hết 3 tầng Boss ở cả 3 thế giới! Còn thiếu: ${rem}`
        );
      }
      return true;
    }

    if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
    if (hooks && hooks.onEnterSecretBoss) {
      hooks.onEnterSecretBoss();
      return true;
    }
    return false;
  }

  // =========================================================================
  // 2) 8 CUSTOM HAND-DRAWN ULTRA-HARD COSMIC SKILLS (60+ FPS!)
  // =========================================================================
  function fireSecretPattern(b, hero, zone, api) {
    const p2 = b.form === 2;
    const enr = !!b.enraged;
    const isEn = lang() === 'en';
    const pool = p2 ? 8 : 7;
    const pat = b.patternIdx % pool;
    b.patternIdx++;
    const toHero = Math.atan2(hero.gy - b.gy, hero.gx - b.gx);
    const dmgBase = p2 ? 32 : 24;
    const c1 = p2 ? '#c084ff' : '#8cd8ff';
    const c2 = '#ffd875';

    b.castT = 0.50;
    api.addShockwave(b.gx, b.gy, 185, c2, 0.36, 4.0, true);
    api.addParticles(b.gx, b.gy, 55, 12, c1, 165, 0.42, 3.2);

    // SKILL 0: SILENT ASTRAL BLINK + CONSTELLATION STAR RIFT
    if (pat === 0) {
      api.showCallout(isEn ? '✦ SILENT BLINK: CONSTELLATION CUT' : '✦ HƯ VÔ TỨC THÌ: TINH ĐỒ TRẢM', c2);
      if (window.AudioSFX) window.AudioSFX.play('skill_omni_cut');
      const oldGx = b.gx, oldGy = b.gy;
      const blinkAng = toHero + Math.PI + (Math.random() - 0.5) * 1.4;
      const dest = clampToArena(zone, hero.gx + Math.cos(blinkAng) * 11, hero.gy + Math.sin(blinkAng) * 11, 5);
      for (let i = 0; i < 4; i++) {
        const f = i / 4;
        sv.afterimages.push({
          gx: oldGx + (dest.gx - oldGx) * f,
          gy: oldGy + (dest.gy - oldGy) * f,
          life: 0.44 + i * 0.06, maxLife: 0.62, p2
        });
      }
      b.gx = dest.gx; b.gy = dest.gy;
      api.addShockwave(b.gx, b.gy, 165, c1, 0.34, 4.2);

      const cx = hero.gx + sv.heroVx * 0.25, cy = hero.gy + sv.heroVy * 0.25;
      const cnt = enr ? 5 : (p2 ? 4 : 3);
      for (let k = 0; k < cnt; k++) {
        const a = (k / cnt) * Math.PI + 0.2;
        const len = 24;
        sv.rifts.push({
          x1: cx - Math.cos(a) * len, y1: cy - Math.sin(a) * len,
          x2: cx + Math.cos(a) * len, y2: cy + Math.sin(a) * len,
          w: 1.65, t: -k * 0.07, warnDur: p2 ? 0.52 : 0.62, sliceDur: 0.30,
          dmg: Math.round(dmgBase * 1.35), col: c1, col2: c2, hit: false
        });
      }
    }

    // SKILL 1: SQUARE ASTRAL MATRIX LASER CAGE (Matches the Square Arena!)
    else if (pat === 1) {
      api.showCallout(isEn ? '❖ ASTRAL MATRIX CAGE' : '❖ MA TRẬN LỒNG CHÒM SAO', '#8cd8ff');
      if (window.AudioSFX) window.AudioSFX.play('skill_railgun_charge');
      const cx = hero.gx, cy = hero.gy;
      const spacing = p2 ? 6.2 : 7.2;
      const lines = p2 ? [-1.5, -0.5, 0.5, 1.5] : [-1, 0, 1];
      const halfSpan = 24;
      for (const off of lines) {
        sv.rifts.push({
          x1: cx - halfSpan, y1: cy + off * spacing,
          x2: cx + halfSpan, y2: cy + off * spacing,
          w: 1.35, t: 0, warnDur: p2 ? 0.64 : 0.76, sliceDur: 0.42,
          dmg: Math.round(dmgBase * 1.25), col: '#8cd8ff', col2: '#ffd875', hit: false
        });
        sv.rifts.push({
          x1: cx + off * spacing, y1: cy - halfSpan,
          x2: cx + off * spacing, y2: cy + halfSpan,
          w: 1.35, t: -0.06, warnDur: p2 ? 0.64 : 0.76, sliceDur: 0.42,
          dmg: Math.round(dmgBase * 1.25), col: '#c084ff', col2: '#ffffff', hit: false
        });
      }
    }

    // SKILL 2: 12 LOCKING CELESTIAL SPEARS
    else if (pat === 2) {
      api.showCallout(isEn ? '✧ 12 CELESTIAL SPEARS OF JUDGMENT' : '✧ THẬP NHỊ THÁNH THƯƠNG KHÓA ĐÍCH', '#ffd875');
      sv.prismFlareT = 0.85;
      if (window.AudioSFX) window.AudioSFX.play('skill_sword_rain_cast');
      const total = enr ? 14 : (p2 ? 12 : 10);
      const rad = 11.5;
      for (let i = 0; i < total; i++) {
        const a = (i / total) * Math.PI * 2 + 0.1;
        const sx = hero.gx + Math.cos(a) * rad;
        const sy = hero.gy + Math.sin(a) * rad;
        sv.swords.push({
          gx: sx, gy: sy,
          ang: Math.atan2(hero.gy - sy, hero.gx - sx),
          state: 'lock',
          t: -(i % 2) * 0.24,
          lockDur: p2 ? 0.54 : 0.66,
          spd: p2 ? 25 : 20,
          dmg: Math.round(dmgBase * 1.15),
          col: i % 2 === 0 ? '#ffd875' : '#c084ff',
          col2: '#ffffff',
          r: 1.45, life: 2.2, hit: false
        });
      }
    }

    // SKILL 3: GALACTIC GRAVITY WELL + TWIN DANMAKU SPIRAL
    else if (pat === 3) {
      api.showCallout(isEn ? '🌑 GRAVITY WELL & NEBULA SPIRAL' : '🌑 HỐ ĐEN TRỌNG LỰC & XOẮN TINH VÂN', '#c084ff');
      if (window.AudioSFX) window.AudioSFX.play('skill_black_hole_open');
      const ar = (zone && zone.bossArena) ? zone.bossArena : { gx: b.gx, gy: b.gy };
      sv.wells.push({ gx: ar.gx, gy: ar.gy, r: 19, pullStr: p2 ? 5.6 : 4.2, t: 0, dur: 2.9, dmgTick: 0.45 });
      const waves = enr ? 6 : (p2 ? 5 : 4);
      const steps = [];
      for (let w = 0; w < waves; w++) {
        steps.push({
          at: w * 0.34,
          fn: (z, h, boss) => {
            const baseA = toHero + w * 0.44;
            const arms = p2 ? 8 : 6;
            for (let k = 0; k < arms; k++) {
              const a = baseA + (k / arms) * Math.PI * 2;
              api.pushProjectile({
                kind: k % 2 === 0 ? 'crescent' : 'lance',
                gx: boss.gx, gy: boss.gy,
                vx: Math.cos(a) * (12.5 + w * 0.7), vy: Math.sin(a) * (12.5 + w * 0.7),
                r: 1.35, dmg: Math.round(dmgBase * 0.95),
                col: k % 2 === 0 ? c1 : c2, col2: '#ffffff', life: 2.6
              });
            }
          }
        });
      }
      api.addSeq(steps);
    }

    // SKILL 4: LEAD-AIMED STARFALL METEORS
    else if (pat === 4) {
      api.showCallout(isEn ? '☄ PREDICTIVE STARFALL COLLAPSE' : '☄ MƯA SAO BĂNG ĐÓN ĐẦU', '#ffd875');
      if (window.AudioSFX) window.AudioSFX.play('skill_meteor_cast');
      const cnt = enr ? 10 : (p2 ? 9 : 7);
      for (let i = 0; i < cnt; i++) {
        const leadT = 0.25 + i * 0.08;
        const lx = hero.gx + sv.heroVx * leadT + (i === 0 ? 0 : (Math.random() - 0.5) * 9.5);
        const ly = hero.gy + sv.heroVy * leadT + (i === 0 ? 0 : (Math.random() - 0.5) * 9.5);
        const pt = clampToArena(zone, lx, ly, 3);
        api.pushMeteor({
          gx: pt.gx, gy: pt.gy,
          t: -i * 0.12, fallDur: p2 ? 0.56 : 0.66,
          r: i === cnt - 1 ? 4.8 : 3.2,
          big: i === cnt - 1,
          dmg: Math.round(dmgBase * (i === cnt - 1 ? 1.55 : 1.15)),
          col: p2 ? '#a855f7' : '#63b3ff',
          col2: '#ffd875'
        });
      }
    }

    // SKILL 5: 6-RAY REVERSE-FLIP ASTROLABE BEAMS
    else if (pat === 5) {
      api.showCallout(isEn ? '🔆 6-RAY REVERSE ASTROLABE' : '🔆 THIÊN CẦU 6 TIA ĐẢO CHIỀU', '#ffd875', 1.7);
      if (window.AudioSFX) window.AudioSFX.play('skill_railgun_charge');
      const rays = enr ? 7 : 6;
      const dir = (b.patternIdx % 2 === 0) ? 1 : -1;
      const createdBeams = [];
      for (let k = 0; k < rays; k++) {
        const bm = {
          gx: b.gx, gy: b.gy, ang: toHero + (k / rays) * Math.PI * 2,
          rotSpd: dir * (p2 ? 0.72 : 0.54),
          length: 34, width: 1.55,
          chargeDur: 0.68, fireDur: 2.15,
          dmg: Math.round(dmgBase * 1.2), col: c1, col2: '#ffd875', t: 0, fired: false
        };
        api.pushBeam(bm);
        createdBeams.push(bm);
      }
      api.addSeq([{
        at: 1.65,
        fn: (z, h, boss) => {
          if (window.AudioSFX) window.AudioSFX.play('skill_volt');
          api.showCallout(isEn ? '⚡ ORBIT REVERSAL!' : '⚡ ĐẢO NGHỊCH QUỸ ĐẠO!', '#c084ff', 0.8);
          api.addShockwave(boss.gx, boss.gy, 210, '#ffd875', 0.30, 5.0);
          for (const bm of createdBeams) bm.rotSpd = -bm.rotSpd * 1.25;
        }
      }]);
    }

    // SKILL 6: ALTERNATING INNER/OUTER DIMENSIONAL DONUT WAVES
    else if (pat === 6) {
      api.showCallout(isEn ? '◎ DIMENSIONAL PULSE RINGS' : '◎ VÒNG SÓNG KHÔNG GIAN ĐÓNG MỞ', '#c084ff');
      if (window.AudioSFX) window.AudioSFX.play('skill_nova_charge');
      const cx = b.gx, cy = b.gy;
      sv.donuts.push({ gx: cx, gy: cy, innerR: 9.5, outerR: 26, t: 0, maxT: 0.78, dmg: Math.round(dmgBase * 1.35), col: '#8cd8ff', col2: '#ffd875' });
      sv.donuts.push({ gx: cx, gy: cy, innerR: 0, outerR: 11.2, t: -0.68, maxT: 0.74, dmg: Math.round(dmgBase * 1.40), col: '#c084ff', col2: '#ffffff' });
      if (p2) {
        sv.donuts.push({ gx: cx, gy: cy, innerR: 9.0, outerR: 28, t: -1.32, maxT: 0.72, dmg: Math.round(dmgBase * 1.45), col: '#ffd875', col2: '#ffffff' });
      }
    }

    // SKILL 7 (PHASE 2 ULTIMATE): TRANSCENDENT GALAXY COLLAPSE
    else {
      api.showCallout(isEn ? '🌌 ULTIMATE: GALAXY SINGULARITY' : '🌌 TUYỆT KỸ: THIÊN HÀ SỤP ĐỔ', '#ffd875', 2.2);
      b.roarT = 1.1;
      sv.dimAlpha = 0.52;
      sv.prismFlareT = 1.4;
      if (window.AudioSFX) window.AudioSFX.play('skill_black_hole_open');
      api.addShockwave(b.gx, b.gy, 310, '#c084ff', 0.55, 6.5, true);
      api.addShockwave(b.gx, b.gy, 220, '#ffd875', 0.45, 5.0);

      api.addSeq([
        {
          at: 0.15,
          fn: (z, h) => {
            for (let k = 0; k < 8; k++) {
              const a = (k / 8) * Math.PI * 2;
              const px = h.gx + Math.cos(a) * 6.8, py = h.gy + Math.sin(a) * 6.8;
              api.pushTelegraph({
                kind: 'thunder', gx: px, gy: py, r: 3.1, t: -k * 0.05, maxT: 0.62,
                dmg: Math.round(dmgBase * 1.35), col: '#c084ff', col2: '#ffd875',
                onTrigger: (tg) => {
                  if (window.AudioSFX) window.AudioSFX.play('skill_volt');
                  api.pushLightning({ x1: tg.gx, y1: tg.gy, z1: 450, x2: tg.gx, y2: tg.gy, z2: 8, col: '#b49bff', w: 6.5, t: 0, dur: 0.38 });
                  api.addPillar(tg.gx, tg.gy, { kind: 'holy', col: '#9d6bff', col2: '#fff2be', width: 32, height: 310, dur: 0.44 });
                  api.addShockwave(tg.gx, tg.gy, 115, '#ffd875', 0.32, 4.0);
                }
              });
            }
          }
        },
        {
          at: 0.92,
          fn: (z, h, boss) => {
            if (window.AudioSFX) window.AudioSFX.play('skill_nova_boom');
            api.addShockwave(boss.gx, boss.gy, 340, '#ffd875', 0.52, 7.0);
            api.addShockwave(boss.gx, boss.gy, 240, '#c084ff', 0.44, 5.0);
            api.addParticles(boss.gx, boss.gy, 40, 24, '#ffd875', 250, 0.52, 3.8);
            const cnt = 16;
            for (let i = 0; i < cnt; i++) {
              const a = toHero + (i / cnt) * Math.PI * 2;
              api.pushProjectile({
                kind: 'crescent', gx: boss.gx, gy: boss.gy,
                vx: Math.cos(a) * 15.0, vy: Math.sin(a) * 15.0,
                r: 1.45, dmg: Math.round(dmgBase * 1.25),
                col: i % 2 === 0 ? '#c084ff' : '#ffd875', col2: '#ffffff', life: 2.6
              });
            }
          }
        }
      ]);
    }

    enforceCaps();
  }

  // =========================================================================
  // 3) UPDATE CUSTOM MECHANICS
  // =========================================================================
  function updateSecret(dt, zone, hero, b, api) {
    if (hero) {
      if (sv.heroPrevGx != null && dt > 0.001) {
        const vx = (hero.gx - sv.heroPrevGx) / dt;
        const vy = (hero.gy - sv.heroPrevGy) / dt;
        sv.heroVx = sv.heroVx * 0.72 + vx * 0.28;
        sv.heroVy = sv.heroVy * 0.72 + vy * 0.28;
      }
      sv.heroPrevGx = hero.gx;
      sv.heroPrevGy = hero.gy;
    }

    if (sv.dimAlpha > 0) sv.dimAlpha = Math.max(0, sv.dimAlpha - dt * 0.35);
    if (sv.prismFlareT > 0) sv.prismFlareT = Math.max(0, sv.prismFlareT - dt);

    const dmgScale = b ? (b.def.dmgScale || 3.4) : 3.4;

    for (let i = sv.afterimages.length - 1; i >= 0; i--) {
      sv.afterimages[i].life -= dt;
      if (sv.afterimages[i].life <= 0) sv.afterimages.splice(i, 1);
    }

    for (let i = sv.rifts.length - 1; i >= 0; i--) {
      const rf = sv.rifts[i];
      rf.t += dt;
      if (rf.t >= rf.warnDur && !rf.hit) {
        rf.hit = true;
        if (window.AudioSFX) window.AudioSFX.play('skill_omni_detonate');
        api.shake(0.18);
        if (hero && window.SURVIVAL_REBUILD) {
          const vx = rf.x2 - rf.x1, vy = rf.y2 - rf.y1;
          const len2 = vx * vx + vy * vy || 1;
          const proj = Math.max(0, Math.min(1, ((hero.gx - rf.x1) * vx + (hero.gy - rf.y1) * vy) / len2));
          const cx = rf.x1 + vx * proj, cy = rf.y1 + vy * proj;
          if (Math.hypot(hero.gx - cx, hero.gy - cy) <= rf.w) {
            window.SURVIVAL_REBUILD.damageHero(Math.round(rf.dmg * dmgScale), zone, hero);
          }
        }
      }
      if (rf.t >= rf.warnDur + rf.sliceDur) sv.rifts.splice(i, 1);
    }

    for (let i = sv.swords.length - 1; i >= 0; i--) {
      const sw = sv.swords[i];
      sw.t += dt;
      if (sw.t < 0) continue;
      if (sw.state === 'lock') {
        if (hero && sw.t < sw.lockDur * 0.72) {
          sw.ang = Math.atan2(hero.gy - sw.gy, hero.gx - sw.gx);
        }
        if (sw.t >= sw.lockDur) {
          sw.state = 'fly';
          sw.vx = Math.cos(sw.ang) * sw.spd;
          sw.vy = Math.sin(sw.ang) * sw.spd;
          if (window.AudioSFX) window.AudioSFX.play('sword');
        }
      } else {
        sw.gx += sw.vx * dt;
        sw.gy += sw.vy * dt;
        sw.life -= dt;
        if (!sw.hit && hero && Math.hypot(hero.gx - sw.gx, hero.gy - sw.gy) <= sw.r) {
          sw.hit = true;
          if (window.SURVIVAL_REBUILD) window.SURVIVAL_REBUILD.damageHero(Math.round(sw.dmg * dmgScale), zone, hero);
          api.addParticles(sw.gx, sw.gy, 18, 6, sw.col, 150, 0.30, 3.0);
          sv.swords.splice(i, 1);
          continue;
        }
        if (sw.life <= 0) sv.swords.splice(i, 1);
      }
    }

    for (let i = sv.wells.length - 1; i >= 0; i--) {
      const wl = sv.wells[i];
      wl.t += dt;
      if (hero) {
        const dx = wl.gx - hero.gx, dy = wl.gy - hero.gy;
        const d = Math.hypot(dx, dy);
        if (d > 1.2 && d < wl.r) {
          const pull = wl.pullStr * (1 - d / wl.r * 0.45) * dt;
          hero.gx += (dx / d) * pull;
          hero.gy += (dy / d) * pull;
        }
        wl.dmgTick -= dt;
        if (wl.dmgTick <= 0) {
          wl.dmgTick = 0.45;
          if (d <= 3.6 && window.SURVIVAL_REBUILD) {
            window.SURVIVAL_REBUILD.damageHero(Math.round(18 * dmgScale), zone, hero);
          }
        }
      }
      if (wl.t >= wl.dur) {
        api.addShockwave(wl.gx, wl.gy, 220, '#c084ff', 0.42, 5.2);
        sv.wells.splice(i, 1);
      }
    }

    for (let i = sv.donuts.length - 1; i >= 0; i--) {
      const dn = sv.donuts[i];
      dn.t += dt;
      if (dn.t >= dn.maxT) {
        if (window.AudioSFX) window.AudioSFX.play('skill_meteor_impact');
        api.addShockwave(dn.gx, dn.gy, dn.outerR * 15, dn.col, 0.36, 5.2);
        if (dn.innerR > 0) api.addShockwave(dn.gx, dn.gy, dn.innerR * 15, dn.col2, 0.30, 4.0);
        api.shake(0.20);
        if (hero && window.SURVIVAL_REBUILD) {
          const hd = Math.hypot(hero.gx - dn.gx, hero.gy - dn.gy);
          if (hd >= dn.innerR && hd <= dn.outerR) {
            window.SURVIVAL_REBUILD.damageHero(Math.round(dn.dmg * dmgScale), zone, hero);
          }
        }
        sv.donuts.splice(i, 1);
      }
    }
  }

  // =========================================================================
  // 4) SERENE COSMIC ANIMATION LAYERS (ASTROLBE HALO + OCTAHEDRONS + SPEARS)
  // =========================================================================
  function drawCosmicAstrolabe(ctx, wx, cy, baseH, showP2, now) {
    const hy = cy - baseH * 0.78;
    const rOuter = baseH * (showP2 ? 0.32 : 0.25);
    const col1 = '#ffd875';
    const col2 = showP2 ? '#c084ff' : '#8cd8ff';

    ctx.save();
    ctx.translate(wx, hy);
    const hTex = showP2
      ? glowTex('chalo_p2', [[0, 'rgba(255,235,175,0.72)'], [0.45, 'rgba(180,120,255,0.48)'], [1, 'rgba(0,0,0,0)']])
      : glowTex('chalo_p1', [[0, 'rgba(255,228,155,0.58)'], [0.50, 'rgba(120,190,255,0.32)'], [1, 'rgba(0,0,0,0)']]);
    ctx.drawImage(hTex, -rOuter * 1.45, -rOuter * 1.45, rOuter * 2.9, rOuter * 2.9);

    // Outer slow-rotating golden celestial dial
    ctx.save();
    ctx.rotate(now * (showP2 ? 0.0014 : 0.0008));
    ctx.strokeStyle = col1;
    ctx.globalAlpha = 0.78;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, rOuter, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.moveTo(Math.cos(a) * rOuter * 0.84, Math.sin(a) * rOuter * 0.84);
      ctx.lineTo(Math.cos(a) * rOuter * 1.14, Math.sin(a) * rOuter * 1.14);
    }
    ctx.stroke();
    ctx.restore();

    // Tilted elliptical planet orbit ring
    ctx.save();
    ctx.rotate(-0.35 + Math.sin(now * 0.001) * 0.12);
    ctx.strokeStyle = col2;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(0, 0, rOuter * 1.25, rOuter * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
    const pAng = now * (showP2 ? 0.0030 : 0.0018);
    const px = Math.cos(pAng) * rOuter * 1.25;
    const py = Math.sin(pAng) * rOuter * 0.34;
    ctx.fillStyle = '#fff5cc';
    ctx.beginPath(); ctx.arc(px, py, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  function drawGeometricPrism(ctx, x, y, r, rot, col1, col2) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = col1;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(0, -r); ctx.lineTo(r * 0.82, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.82, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = col2;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.82, 0); ctx.lineTo(r * 0.82, 0);
    ctx.moveTo(0, -r); ctx.lineTo(0, r);
    ctx.stroke();
    ctx.restore();
  }

  function drawCelestialSpear(ctx, x, y, ang, scale, col1, col2) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#120c24';
    ctx.beginPath();
    ctx.moveTo(34, 0); ctx.lineTo(14, -6); ctx.lineTo(8, -2); ctx.lineTo(-26, -2);
    ctx.lineTo(-26, 2); ctx.lineTo(8, 2); ctx.lineTo(14, 6); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = col1;
    ctx.beginPath();
    ctx.moveTo(30, 0); ctx.lineTo(14, -4); ctx.lineTo(-24, -1); ctx.lineTo(-24, 1); ctx.lineTo(14, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = col2 || '#ffffff';
    ctx.fillRect(-20, -0.8, 44, 1.6);
    ctx.restore();
  }

  function renderBossBackLayer(ctx, b, bp, by, baseH, showP2, now) {
    const hoverY = by + 12 + (-16 + Math.sin(now * 0.0038) * 9);
    // Serene deep-space nebula aura behind boss + rotating astrolabe halo
    const auraTex = showP2
      ? glowTex('nb_p2', [[0, 'rgba(180,115,255,0.45)'], [0.5, 'rgba(70,130,255,0.22)'], [1, 'rgba(0,0,0,0)']])
      : glowTex('nb_p1', [[0, 'rgba(110,95,215,0.36)'], [0.5, 'rgba(255,215,120,0.14)'], [1, 'rgba(0,0,0,0)']]);
    const ar = baseH * 0.68;
    ctx.drawImage(auraTex, bp.wx - ar, hoverY - baseH * 0.55 - ar, ar * 2, ar * 2);
    drawCosmicAstrolabe(ctx, bp.wx, hoverY, baseH, showP2, now);
  }

  function renderBossFrontLayer(ctx, b, bp, by, baseH, showP2, now, gridToWorld, getGroundScreenY, LAND_ELEV) {
    const hoverY = by + 12 + (-16 + Math.sin(now * 0.0038) * 9);
    const col1 = showP2 ? '#b47cff' : '#ffd875';
    const col2 = showP2 ? '#ffd875' : '#fff7d6';

    // Orbiting serene geometric octahedrons (2 in Form 1, 6 in Form 2!)
    const cnt = showP2 ? 6 : 2;
    const rx = baseH * (sv.prismFlareT > 0 ? 0.54 : 0.42);
    const ry = baseH * 0.11;
    const spd = showP2 ? 0.0022 : 0.0014;
    for (let i = 0; i < cnt; i++) {
      const a = now * spd + (i / cnt) * Math.PI * 2;
      const ox = bp.wx + Math.cos(a) * rx;
      const oy = hoverY - baseH * 0.52 + Math.sin(a) * ry;
      const rad = (showP2 ? 11 : 12) * (0.85 + Math.sin(a) * 0.22);
      drawGeometricPrism(ctx, ox, oy, rad, now * 0.002 + i, i % 2 === 0 ? col1 : '#8cd8ff', col2);
    }

    // Faceless silent teleport afterimages
    for (const af of sv.afterimages) {
      const ap = gridToWorld(af.gx, af.gy);
      const ay = getGroundScreenY(af.gx, af.gy, LAND_ELEV, 0);
      ctx.save();
      ctx.globalAlpha = Math.max(0, (af.life / af.maxLife) * 0.38);
      drawCosmicAstrolabe(ctx, ap.wx, ay - 10, baseH * 0.82, af.p2, now);
      ctx.restore();
    }
  }

  function drawProceduralSecretBody(ctx, wx, cy, baseH, showP2, now) {
    ctx.save();
    ctx.translate(wx, cy);
    ctx.fillStyle = '#120d26';
    ctx.beginPath();
    ctx.moveTo(0, -baseH * 0.85); ctx.lineTo(baseH * 0.22, -baseH * 0.55);
    ctx.lineTo(baseH * 0.26, -baseH * 0.05); ctx.lineTo(-baseH * 0.26, -baseH * 0.05);
    ctx.lineTo(-baseH * 0.22, -baseH * 0.55); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffd875'; ctx.lineWidth = 2.6; ctx.stroke();
    // Completely blank faceless cosmic sphere head
    ctx.fillStyle = '#05030d';
    ctx.beginPath(); ctx.arc(0, -baseH * 0.72, baseH * 0.095, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = showP2 ? '#fff4cc' : '#ffd875'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.restore();
  }

  // =========================================================================
  // 5) RENDER CUSTOM COSMIC SKILL VFX
  // =========================================================================
  function renderSecretVfx(ctx, zone, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (sv.dimAlpha > 0.01) {
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = `rgba(8, 5, 22, ${(sv.dimAlpha * 0.52).toFixed(3)})`;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      ctx.restore();
    }

    // 1) Gravity Wells
    for (const wl of sv.wells) {
      const wp = gridToWorld(wl.gx, wl.gy);
      const wy = getGroundScreenY(wl.gx, wl.gy, LAND_ELEV, 0);
      const fade = Math.min(1, wl.t * 3.5, (wl.dur - wl.t) * 3.0);
      const wTex = glowTex('well_bh', [[0, 'rgba(255,220,130,0.85)'], [0.35, 'rgba(170,100,255,0.65)'], [0.75, 'rgba(35,15,85,0.28)'], [1, 'rgba(0,0,0,0)']]);
      const rad = 185 + Math.sin(now * 0.012) * 14;
      ctx.save();
      ctx.translate(wp.wx, wy);
      ctx.scale(1, 0.5);
      ctx.globalAlpha = Math.max(0, fade * 0.92);
      ctx.drawImage(wTex, -rad, -rad, rad * 2, rad * 2);
      ctx.rotate(now * 0.005);
      ctx.strokeStyle = '#ffd875'; ctx.lineWidth = 3.0;
      ctx.beginPath(); ctx.arc(0, 0, 82, 0, Math.PI * 1.6); ctx.stroke();
      ctx.rotate(-now * 0.009);
      ctx.strokeStyle = '#b49bff'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, 118, 0, Math.PI * 1.4); ctx.stroke();
      ctx.fillStyle = '#030108';
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.0; ctx.stroke();
      ctx.restore();
    }

    // 2) Donut Ring Waves
    for (const dn of sv.donuts) {
      if (dn.t < 0) continue;
      const dp = gridToWorld(dn.gx, dn.gy);
      const dy = getGroundScreenY(dn.gx, dn.gy, LAND_ELEV, 0);
      const ratio = Math.min(1, dn.t / dn.maxT);
      const rOut = dn.outerR * 16, rIn = dn.innerR * 16;
      ctx.save();
      ctx.translate(dp.wx, dy);
      ctx.scale(1, 0.5);
      ctx.fillStyle = `rgba(175, 110, 255, ${0.14 + 0.26 * ratio})`;
      ctx.beginPath();
      ctx.arc(0, 0, rOut, 0, Math.PI * 2);
      if (rIn > 2) ctx.arc(0, 0, rIn, 0, Math.PI * 2, true);
      ctx.fill('evenodd');
      ctx.strokeStyle = dn.col; ctx.lineWidth = 3.0;
      ctx.beginPath(); ctx.arc(0, 0, rOut, 0, Math.PI * 2); ctx.stroke();
      if (rIn > 2) {
        ctx.strokeStyle = '#8cd8ff'; ctx.lineWidth = 3.0;
        ctx.beginPath(); ctx.arc(0, 0, rIn, 0, Math.PI * 2); ctx.stroke();
      }
      const progR = rIn + (rOut - rIn) * ratio;
      ctx.strokeStyle = dn.col2 || '#ffd875'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, 0, progR, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // 3) Spatial Rifts & Square Matrix Lasers
    for (const rf of sv.rifts) {
      if (rf.t < 0) continue;
      const p1 = gridToWorld(rf.x1, rf.y1), y1 = getGroundScreenY(rf.x1, rf.y1, LAND_ELEV, 0) - 10;
      const p2 = gridToWorld(rf.x2, rf.y2), y2 = getGroundScreenY(rf.x2, rf.y2, LAND_ELEV, 0) - 10;
      ctx.save();
      ctx.lineCap = 'round';
      if (rf.t < rf.warnDur) {
        const k = rf.t / rf.warnDur;
        ctx.strokeStyle = rf.col;
        ctx.globalAlpha = 0.28 + 0.60 * k;
        ctx.lineWidth = 3 + k * 6.5;
        ctx.beginPath(); ctx.moveTo(p1.wx, y1); ctx.lineTo(p2.wx, y2); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.4; ctx.stroke();
      } else {
        const k = (rf.t - rf.warnDur) / rf.sliceDur;
        ctx.globalAlpha = Math.max(0, 1 - k);
        ctx.strokeStyle = rf.col; ctx.lineWidth = 26 * (1 - k * 0.4);
        ctx.beginPath(); ctx.moveTo(p1.wx, y1); ctx.lineTo(p2.wx, y2); ctx.stroke();
        ctx.strokeStyle = rf.col2 || '#ffd875'; ctx.lineWidth = 12 * (1 - k * 0.4); ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4.5 * (1 - k * 0.4); ctx.stroke();
      }
      ctx.restore();
    }

    // 4) 12 Locking Celestial Spears
    for (const sw of sv.swords) {
      if (sw.t < 0) continue;
      const sp = gridToWorld(sw.gx, sw.gy);
      const sy = getGroundScreenY(sw.gx, sw.gy, LAND_ELEV, 0) - 24;
      const v1 = gridToWorld(sw.gx + Math.cos(sw.ang), sw.gy + Math.sin(sw.ang));
      const v1y = getGroundScreenY(sw.gx + Math.cos(sw.ang), sw.gy + Math.sin(sw.ang), LAND_ELEV, 0) - 24;
      const scrAng = Math.atan2(v1y - sy, v1.wx - sp.wx);
      if (sw.state === 'lock') {
        const k = Math.min(1, sw.t / sw.lockDur);
        const ep = gridToWorld(sw.gx + Math.cos(sw.ang) * 24, sw.gy + Math.sin(sw.ang) * 24);
        const ey = getGroundScreenY(sw.gx + Math.cos(sw.ang) * 24, sw.gy + Math.sin(sw.ang) * 24, LAND_ELEV, 0) - 18;
        ctx.save();
        ctx.globalAlpha = 0.24 + k * 0.54;
        ctx.strokeStyle = sw.col; ctx.lineWidth = 1.6 + k * 2.0;
        ctx.beginPath(); ctx.moveTo(sp.wx, sy); ctx.lineTo(ep.wx, ey); ctx.stroke();
        ctx.restore();
      }
      drawCelestialSpear(ctx, sp.wx, sy, scrAng, sw.state === 'fly' ? 1.35 : 1.15, sw.col, sw.col2);
    }
  }

  window.SECRET_BOSS = {
    SHRINE_POS,
    SECRET_RK,
    SECRET_HP,
    SHRINE_POS,
    getUnlockProgress,
    clearFightVfx,
    renderOverworldShrine,
    handleOverworldInteract,
    fireSecretPattern,
    updateSecret,
    renderBossBackLayer,
    renderBossFrontLayer,
    drawProceduralSecretBody,
    renderSecretVfx
  };
})();
