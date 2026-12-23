(() => {
  'use strict';

  /**
   * LIVING WORLD & ACTIVE OBJECTIVE TRACKER (world_life.js)
   * - Central Town Campfire (warm pre-baked amber glow, heals Hero at night, gathers town NPCs at night).
   * - Lightweight Town Micro-Scenery (4-way wooden signpost, wildflower clusters, low wooden fences, supply crates).
   * - Ambient Wildlife & Quick Fishing [F] (hopping chickens/rabbits, daytime butterflies, nighttime fireflies, bubbling fish ripples).
   * - Active Objective Tracker HUD (#quest-tracker-hud) + Soft Foot Compass Arrow pointing to current goal.
   */

  let glowSpr = null;
  let trackerEl = null;
  let lastHudTick = 0;

  const state = {
    showArrow: true,
    critters: {}, // keyed by regionKey -> array of lightweight critters
    ripples: {},  // keyed by regionKey -> array of fishing spots
    decor: {},    // keyed by regionKey -> array of static town micro-props
    hooks: {}
  };

  function lang() {
    return (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
  }
  function isNight() {
    const h = (window.ATMOSPHERE && window.ATMOSPHERE.worldTime) ? window.ATMOSPHERE.worldTime.hour : 12;
    return h >= 19 || h < 5;
  }

  function getWarmGlowSpr() {
    if (glowSpr) return glowSpr;
    const c = document.createElement('canvas');
    c.width = 64; c.height = 36;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 18, 2, 32, 18, 30);
    gr.addColorStop(0, 'rgba(255, 198, 96, 0.65)');
    gr.addColorStop(0.5, 'rgba(235, 142, 48, 0.25)');
    gr.addColorStop(1, 'rgba(214, 110, 30, 0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 36);
    glowSpr = c;
    return c;
  }

  // =========================================================================
  // 1. INITIALIZE BIOME CRITTERS, FISHING RIPPLES & TOWN MICRO-SCENERY
  // =========================================================================
  function getTC(zone) {
    if (zone && zone.townCenter) return zone.townCenter;
    const N = (zone && zone.size) || 1568;
    if (N >= 1400 && window.WORLD_BORDERS && window.WORLD_BORDERS.TOWN_CENTER) return window.WORLD_BORDERS.TOWN_CENTER;
    return { gx: Math.floor(N / 2), gy: Math.floor(N / 2) };
  }

  function ensureZoneLife(zone) {
    if (!zone || zone.isCave || zone.isInterior) return;
    const rk = zone.regionKey || zone.key;
    const tc = getTC(zone);
    const CX = tc.gx, CY = tc.gy;

    if (!state.decor[rk]) {
      // Procedural signposts, H-fences, crates & campfires removed — 100% real PNG assets only!
      state.decor[rk] = [];
    }

    if (!state.critters[rk]) {
      const arr = [];
      // Biome-specific ground wildlife using 9 crisp RGBA ani_* sprites
      const biomeGroundPool = {
        MEADOW:  [
          { spriteKey: 'ani_chicken', size: 24, flying: false },
          { spriteKey: 'ani_rabbit',  size: 24, flying: false },
          { spriteKey: 'ani_sheep',   size: 32, flying: false },
          { spriteKey: 'ani_songbird', size: 22, flying: true }
        ],
        WOODS:   [
          { spriteKey: 'ani_forest_owl', size: 28, flying: true },
          { spriteKey: 'ani_rabbit',     size: 24, flying: false }
        ],
        PYRAMID: [
          { spriteKey: 'ani_fennec_fox', size: 28, flying: false }
        ],
        FROST:   [
          { spriteKey: 'ani_snow_fox',   size: 28, flying: false }
        ]
      };
      const pool = biomeGroundPool[rk] || [];
      const count = rk === 'MEADOW' ? 10 : (pool.length ? 6 : 0);
      for (let i = 0; i < count; i++) {
        const spec = pool[i % pool.length];
        const ang = (i / Math.max(1, count)) * Math.PI * 2;
        const r = 15 + (i % 3) * 12;
        arr.push({
          kind: 'animal',
          spriteKey: spec.spriteKey,
          size: spec.size,
          flying: spec.flying,
          gx: CX + Math.cos(ang) * r,
          gy: CY + Math.sin(ang) * r,
          homeX: CX + Math.cos(ang) * r,
          homeY: CY + Math.sin(ang) * r,
          vx: 0, vy: 0, facingLeft: (i % 2 === 1),
          waitT: 0.6 + i * 0.3, hopT: 0, phase: Math.random() * Math.PI * 2
        });
      }
      // Ambient butterflies (ani_butterfly by day in Meadow/Woods) & fireflies (night)
      const ambCount = (rk === 'MEADOW' || rk === 'WOODS') ? 8 : 6;
      for (let i = 0; i < ambCount; i++) {
        arr.push({
          kind: 'ambient',
          spriteKey: (rk === 'MEADOW' || rk === 'WOODS') ? 'ani_butterfly' : null,
          size: 20,
          gx: CX + (Math.random() - 0.5) * 70,
          gy: CY + (Math.random() - 0.5) * 70,
          facingLeft: (i % 2 === 0),
          phase: Math.random() * Math.PI * 2,
          col: rk === 'CYBER' ? '#38f8ff' : (rk === 'FROST' ? '#b8f0ff' : '#ffe484')
        });
      }
      state.critters[rk] = arr;
    }

    if (!state.ripples[rk]) {
      // Place 3 fishable bubbling water spots (near water tiles if found, or scenic town fountain/oasis!)
      const spots = [];
      const N = zone.size;
      for (let gx = CX - 90; gx <= CX + 90 && spots.length < 3; gx += 12) {
        for (let gy = CY - 90; gy <= CY + 90 && spots.length < 3; gy += 12) {
          const tid = zone.tiles[gx * N + gy];
          if (tid === 11 || tid === 9) { // WATER_CLEAR or CYBER_WATER
            spots.push({ gx, gy, cd: 0 });
          }
        }
      }
      if (!spots.length) {
        spots.push({ gx: CX, gy: CY - 1, cd: 0 }); // Town square fountain wishes/fishing spot
      }
      state.ripples[rk] = spots;
    }
  }

  // =========================================================================
  // 2. ACTIVE OBJECTIVE TRACKER (Auto-Progression + Soft Foot Compass)
  // =========================================================================
  function getActiveObjective(zone) {
    if (!zone) return null;
    if (window.QUEST_SYSTEM && window.QUEST_SYSTEM.getTrackedTarget) {
      const qt = window.QUEST_SYSTEM.getTrackedTarget(zone);
      if (qt) return qt;
    }
    const rk = zone.regionKey || zone.key;
    const tc = getTC(zone);
    const C = tc.gx, CY = tc.gy;
    const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
    const isEn = lang() === 'en';

    const hasAxe = window.CRAFTING && inv ? window.CRAFTING.hasAxe(inv) : true;
    const restored = window.SURVIVAL_REBUILD ? window.SURVIVAL_REBUILD.countRestored(rk) : 3;
    const bossDef = !!(window.BOSS_SYSTEM && window.BOSS_SYSTEM.state && window.BOSS_SYSTEM.state.defeated[rk]);

    // Inside Castle Interior
    if (zone.isCastleInterior) {
      if (!bossDef) {
        return {
          title: isEn ? '⚔ Defeat the Castle Boss' : '⚔ Hạ gục Boss Lâu Đài',
          gx: 32, gy: 32
        };
      }
      return {
        title: isEn ? '🌀 Enter World Portal (Zone 3)' : '🌀 Mở Cổng Thế Giới (Khu 3)',
        gx: 32, gy: 9
      };
    }

    // Outdoor progression chain
    if (!hasAxe) {
      return {
        title: isEn ? '🪓 Gather 3 Sticks & Craft Axe' : '🪓 Phá bụi lấy 3 Que & Chế Rìu gỗ',
        gx: C, gy: CY + 10
      };
    }
    if (restored < 3 && window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.getZoneFacilities) {
      const facs = window.SURVIVAL_REBUILD.getZoneFacilities(zone);
      const nextF = facs.find((f) => !window.SURVIVAL_REBUILD.state.restored[f.id]);
      if (nextF) {
        return {
          title: isEn
            ? `🔨 Restore ${nextF.en} (${restored}/3)`
            : `🔨 Khôi phục ${nextF.vi} (${restored}/3)`,
          gx: nextF.gx, gy: nextF.gy
        };
      }
    }
    if (!bossDef) {
      const lm = zone.enterables && zone.enterables.find((e) => e.poiType === 'landmark');
      return {
        title: isEn ? '👑 Enter Royal Citadel & Fight Boss' : '👑 Vào Lâu Đài Hoàng Gia hạ Boss',
        gx: lm ? lm.gx : C, gy: lm ? lm.gy : 62
      };
    }
    const lm = zone.enterables && zone.enterables.find((e) => e.poiType === 'landmark');
    return {
      title: isEn ? '🌀 Use Citadel Portal to Travel' : '🌀 Qua Cổng Thế Giới sang đảo khác',
      gx: lm ? lm.gx : C, gy: lm ? lm.gy : 62
    };
  }

  function ensureTrackerHud() {
    if (trackerEl) return trackerEl;
    trackerEl = document.createElement('div');
    trackerEl.id = 'quest-tracker-hud';
    trackerEl.innerHTML = `
      <div class="qt-head">
        <span id="qt-label">🎯 MỤC TIÊU</span>
        <span class="qt-dist" id="qt-dist">--</span>
      </div>
      <div class="qt-body" id="qt-body">...</div>
    `;
    trackerEl.onclick = () => {
      state.showArrow = !state.showArrow;
      if (state.hooks.showToast) {
        state.hooks.showToast(
          lang() === 'en' ? '🧭 Guide Arrow' : '🧭 Mũi Tên Dẫn Đường',
          state.showArrow ? (lang() === 'en' ? 'ON' : 'Đã BẬT') : (lang() === 'en' ? 'OFF' : 'Đã TẮT')
        );
      }
    };
    document.body.appendChild(trackerEl);
    return trackerEl;
  }

  let _wlRefs = null, _wlSig = '';
  function updateTrackerHud(zone, hero) {
    const el = ensureTrackerHud();
    if (!zone || !hero) return;
    if (!_wlRefs) {
      _wlRefs = { lbl: el.querySelector('#qt-label'), body: el.querySelector('#qt-body'), dist: el.querySelector('#qt-dist') };
    }
    const obj = getActiveObjective(zone);
    if (!obj) return;
    const dist = Math.round(Math.hypot(obj.gx - hero.gx, obj.gy - hero.gy));
    const lblT = lang() === 'en' ? '🎯 OBJECTIVE' : '🎯 MỤC TIÊU';
    const dT = dist > 3 ? `${dist}m` : '★';
    const sig = `${lblT}|${obj.title}|${dT}`;
    if (sig === _wlSig) return;
    _wlSig = sig;
    _wlRefs.lbl.textContent = lblT;
    _wlRefs.body.textContent = obj.title;
    _wlRefs.dist.textContent = dT;
  }

  // =========================================================================
  // 3. UPDATE LOOP (Campfire Healing, Night NPC Gathering, Wildlife, Ripples)
  // =========================================================================
  function update(dt, zone, hero) {
    if (!zone || !hero) return;
    lastHudTick += dt;
    if (lastHudTick >= 0.55) {
      lastHudTick = 0;
      updateTrackerHud(zone, hero);
    }
    if (zone.isCave || zone.isInterior) return;

    ensureZoneLife(zone);
    const rk = zone.regionKey || zone.key;
    const tc = getTC(zone);
    const fireGx = tc.gx + 5, fireGy = tc.gy + 7;
    const night = isNight();

    // 1) Central Campfire safe-zone gentle heal at night
    if (night && window.SURVIVAL_REBUILD && Math.hypot(hero.gx - fireGx, hero.gy - fireGy) <= 5.5) {
      const maxHp = window.SURVIVAL_REBUILD.getMaxHp();
      if (window.SURVIVAL_REBUILD.state.hp < maxHp) {
        window.SURVIVAL_REBUILD.state.hp = Math.min(maxHp, window.SURVIVAL_REBUILD.state.hp + 3.5 * dt);
      }
    }

    // 2) Nighttime NPC gathering near Central Campfire (disperses by day)
    if (zone.npcs && night) {
      for (let i = 0; i < Math.min(3, zone.npcs.length); i++) {
        const npc = zone.npcs[i];
        const dHome = Math.hypot(npc.homeX - tc.gx, npc.homeY - tc.gy);
        if (dHome < 45) {
          const targetX = fireGx + Math.cos(i * 2.1) * 3.2;
          const targetY = fireGy + Math.sin(i * 2.1) * 3.2;
          const d = Math.hypot(targetX - npc.gx, targetY - npc.gy);
          if (d > 1.2 && d < 35) {
            npc.gx += ((targetX - npc.gx) / d) * 2.2 * dt;
            npc.gy += ((targetY - npc.gy) / d) * 2.2 * dt;
          }
        }
      }
    }

    // 3) Update Wildlife & Ambient Critters
    const list = state.critters[rk] || [];
    for (const cr of list) {
      if (cr.kind === 'ambient') {
        cr.phase += dt * 2.1;
        const dx = Math.cos(cr.phase) * 0.9 * dt;
        const dy = Math.sin(cr.phase * 1.3) * 0.9 * dt;
        cr.gx += dx;
        cr.gy += dy;
        const isoDx = dx - dy;
        if (Math.abs(isoDx) > 0.001) cr.facingLeft = isoDx < 0;
      } else {
        cr.phase = (cr.phase || 0) + dt * 3.0;
        cr.waitT -= dt;
        if (cr.waitT <= 0) {
          const a = Math.random() * Math.PI * 2;
          cr.vx = Math.cos(a) * (cr.flying ? 2.4 : 1.8);
          cr.vy = Math.sin(a) * (cr.flying ? 2.4 : 1.8);
          const isoDx = cr.vx - cr.vy;
          if (Math.abs(isoDx) > 0.05) cr.facingLeft = isoDx < 0;
          cr.waitT = 1.4 + Math.random() * 2.2;
          cr.hopT = cr.flying ? 0.85 : 0.45;
        }
        if (cr.hopT > 0) {
          cr.hopT -= dt;
          const nx = cr.gx + cr.vx * dt, ny = cr.gy + cr.vy * dt;
          if (Math.hypot(nx - cr.homeX, ny - cr.homeY) < 12) {
            cr.gx = nx; cr.gy = ny;
          }
        }
      }
    }

    // 4) Fishing Ripple cooldowns
    const rips = state.ripples[rk] || [];
    for (const r of rips) { if (r.cd > 0) r.cd = Math.max(0, r.cd - dt); }
  }

  // Quick Fishing [F] near bubbling water ripples
  function handleInteract(zone, hero, hooks) {
    if (!zone || zone.isCave || zone.isInterior || !hero) return false;
    const rk = zone.regionKey || zone.key;
    const rips = state.ripples[rk] || [];
    for (const r of rips) {
      if (r.cd <= 0 && Math.hypot(hero.gx - r.gx, hero.gy - r.gy) <= 4.2) {
        r.cd = 14;
        const gold = 18 + Math.floor(Math.random() * 24);
        if (window.RPG_SYSTEMS) window.RPG_SYSTEMS.addGold(gold);
        if (window.LEVEL_SYSTEM) window.LEVEL_SYSTEM.addExp(10, { gx: r.gx, gy: r.gy });
        if (window.QUEST_SYSTEM) window.QUEST_SYSTEM.onFishCaught();
        if (hooks && hooks.addItem) hooks.addItem(Math.random() < 0.65 ? 'forest_berry' : 'bread', 1);
        if (window.AudioSFX) window.AudioSFX.play('pickup');
        if (hooks && hooks.showToast) {
          hooks.showToast(
            lang() === 'en' ? '🎣 Quick Catch!' : '🎣 Câu Nhanh Thành Công!',
            lang() === 'en' ? `Reeled in +${gold} Gold & fresh food!` : `Thu được +${gold} Gold và thực phẩm tươi!`
          );
        }
        return true;
      }
    }
    return false;
  }

  // =========================================================================
  // 4. WORLD-SPACE RENDERING (Campfire, Micro-Scenery, Wildlife, Soft Foot Arrow)
  // =========================================================================
  function renderWorld(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (!zone || !hero) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 1) Soft Foot Compass Arrow around Hero pointing toward Active Objective (hidden inside house interiors!)
    if (false && state.showArrow && !zone.isHouseInterior && !window.COMPASS_NAV) {
      const obj = getActiveObjective(zone);
      if (obj) {
        const dist = Math.hypot(obj.gx - hero.gx, obj.gy - hero.gy);
        if (dist > 4.5) {
          const hw = gridToWorld(hero.gx, hero.gy);
          const hy = getGroundScreenY(hero.gx, hero.gy, LAND_ELEV, 0);
          const ow = gridToWorld(obj.gx, obj.gy);
          const oy = getGroundScreenY(obj.gx, obj.gy, LAND_ELEV, 0);
          const ang = Math.atan2(oy - hy, ow - hw.wx);
          const ox = hw.wx + Math.cos(ang) * 26;
          const oyP = hy + Math.sin(ang) * 15;
          ctx.save();
          ctx.translate(ox, oyP);
          ctx.rotate(ang);
          ctx.globalAlpha = 0.58 + 0.18 * Math.sin(now * 0.006);
          ctx.fillStyle = '#ffe082';
          ctx.beginPath();
          ctx.moveTo(7, 0); ctx.lineTo(-4, -4); ctx.lineTo(-2, 0); ctx.lineTo(-4, 4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }

    if (zone.isCave || zone.isInterior) { ctx.restore(); return; }
    ensureZoneLife(zone);

    const rk = zone.regionKey || zone.key;
    const tc = getTC(zone);
    const C = tc.gx;
    const night = isNight();

    // 2) Town Micro-Scenery & Campfire procedural boxes REMOVED (zero procedural rectangles/fences/signposts!)

    // 4) Fishing Ripples + Meadow Koi Fish (ani_koi_fish swimming in water!)
    const aniAssets = (window.GAME_ASSETS && window.GAME_ASSETS.animals) ? window.GAME_ASSETS.animals : {};
    const koiSpr = aniAssets.ani_koi_fish && aniAssets.ani_koi_fish.img ? aniAssets.ani_koi_fish.img : null;
    for (const r of (state.ripples[rk] || [])) {
      if (r.cd > 0 || ((hero.gx - r.gx) * (hero.gx - r.gx) + (hero.gy - r.gy) * (hero.gy - r.gy)) > 1296) continue;
      const rw = gridToWorld(r.gx, r.gy);
      const ry = getGroundScreenY(r.gx, r.gy, LAND_ELEV, 0);
      const t = (now * 0.002 + r.gx) % 1;
      ctx.strokeStyle = `rgba(180, 240, 255, ${(1 - t) * 0.75})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(rw.wx, ry, 4 + t * 14, 2 + t * 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (koiSpr && rk === 'MEADOW') {
        const ka = now * 0.0018 + r.gx;
        const kx = rw.wx + Math.cos(ka) * 8;
        const ky = ry + Math.sin(ka) * 4;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = 0.88;
        ctx.translate(Math.round(kx), Math.round(ky));
        if (Math.sin(ka) > 0) ctx.scale(-1, 1);
        ctx.drawImage(koiSpr, -11, -11, 22, 22);
        ctx.restore();
      }
    }

    // 5) Wildlife (9 crisp RGBA ani_* sprites per biome, imageSmoothingEnabled = false!)
    for (const cr of (state.critters[rk] || [])) {
      if (((hero.gx - cr.gx) * (hero.gx - cr.gx) + (hero.gy - cr.gy) * (hero.gy - cr.gy)) > 1296) continue;
      const cw = gridToWorld(cr.gx, cr.gy);
      const cy = getGroundScreenY(cr.gx, cr.gy, LAND_ELEV, 0);
      if (cr.kind === 'ambient') {
        const bob = Math.sin(cr.phase * 2.5) * 6;
        const bSpr = (!night && cr.spriteKey && aniAssets[cr.spriteKey] && aniAssets[cr.spriteKey].img)
          ? aniAssets[cr.spriteKey].img : null;
        if (bSpr) {
          const sz = cr.size || 20;
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(cw.wx), Math.round(cy - 16 + bob));
          if (cr.facingLeft) ctx.scale(-1, 1);
          ctx.drawImage(bSpr, -Math.round(sz / 2), -Math.round(sz / 2), sz, sz);
          ctx.restore();
        } else {
          ctx.fillStyle = night ? cr.col : '#ffe8f2';
          ctx.globalAlpha = night ? (0.45 + 0.55 * Math.sin(now * 0.008 + cr.phase)) : 0.8;
          ctx.fillRect(Math.round(cw.wx), Math.round(cy - 18 + bob), night ? 3 : 4, night ? 3 : 2);
          ctx.globalAlpha = 1;
        }
      } else {
        const aEntry = cr.spriteKey ? aniAssets[cr.spriteKey] : null;
        const aSpr = aEntry && aEntry.img ? aEntry.img : null;
        const sz = cr.size || 26;
        const lift = cr.flying
          ? (-12 + Math.sin(now * 0.007 + cr.phase) * 4)
          : (cr.hopT > 0 ? -Math.abs(Math.sin(cr.hopT * 14)) * 4 : 0);

        // Thin ground ellipse shadow
        ctx.fillStyle = 'rgba(14, 12, 26, 0.30)';
        ctx.beginPath();
        ctx.ellipse(Math.round(cw.wx), Math.round(cy + 1), Math.round(sz * 0.28), Math.round(sz * 0.10), 0, 0, Math.PI * 2);
        ctx.fill();

        if (aSpr) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(cw.wx), Math.round(cy + lift));
          if (cr.facingLeft) ctx.scale(-1, 1);
          ctx.drawImage(aSpr, -Math.round(sz / 2), -sz + 2, sz, sz);
          ctx.restore();
        } else {
          ctx.fillStyle = '#fff5e4';
          ctx.fillRect(Math.round(cw.wx - 3), Math.round(cy - 6 + lift), 6, 5);
        }
      }
    }

    ctx.restore();
  }

  window.WORLD_LIFE = {
    state,
    getActiveObjective,
    update,
    handleInteract,
    renderWorld,
    registerHooks(h) { state.hooks = Object.assign(state.hooks, h || {}); ensureTrackerHud(); }
  };
})();
