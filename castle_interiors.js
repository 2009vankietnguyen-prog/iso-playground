(() => {
  'use strict';

  /**
   * 6 CASTLE INTERIORS MODULE (castle_interiors.js)
   * Renders all 6 Mega Landmark Boss Halls using the full 2688x1512
   * castle_interior_<biome>.png paintings at colossal Boss-Arena scale.
   *
   * Key guarantees:
   * - ZERO off-theme medieval furniture sprites or floating braziers pasted over the art.
   * - All walkable polygons, spawn, entrance exit door, Boss arena, and interactive hotspots
   *   are synchronized via normalized painting UV (0..1) coordinates so nothing ever drifts.
   * - Subtle glowing floor hotspot rings locked strictly to world floor coordinates.
   * - Smooth camera zoom pull-back (0.80x) inside Zone 2 Grand Boss Arena.
   */

  const CASTLE_KEY_MAP = {
    MEADOW: 'meadow',
    WOODS: 'woods',
    CYBER: 'neon',
    PYRAMID: 'desert',
    FROST: 'frost',
    FOUNDRY: 'foundry'
  };

  const BIOME_ACCENT = {
    MEADOW: '#f2cc8f',
    WOODS: '#5ce69d',
    CYBER: '#38f8ff',
    PYRAMID: '#ffd166',
    FROST: '#7ce8ff',
    FOUNDRY: '#ff8a4c'
  };

  // Colossal Boss Hall world-space painting dimensions (coupled with 0.52x Hero scale -> ~65x-85x floor area)
  const GRID_N = 200;
  const ARENA_GX = 32;
  const ARENA_GY = 72;
  const LAND_ELEV_CONST = 5;

  const CASTLE_DRAW_W = 3680;
  const CASTLE_DRAW_H = Math.round(CASTLE_DRAW_W * (1512 / 2688)); // 2070 world px
  const ARENA_ANCHOR_U = 0.535;
  const ARENA_ANCHOR_V = 0.535;

  const CENTER_WX = (ARENA_GX - ARENA_GY) * 16;
  const CENTER_SY = (ARENA_GX + ARENA_GY) * 8 - LAND_ELEV_CONST;
  const CASTLE_DRAW_X = Math.round(CENTER_WX - CASTLE_DRAW_W * ARENA_ANCHOR_U);
  const CASTLE_DRAW_Y = Math.round(CENTER_SY - CASTLE_DRAW_H * ARENA_ANCHOR_V);

  // Grand Boss Hall proportions:
  // Hero scaled ~2.5x larger than old 0.52 (39px * 1.30 = ~50.7px world, ~77px on screen at 1.52x hall zoom!)
  const HERO_RENDER_SCALE = 1.30;
  const CASTLE_SPEED_MUL = 1.15;
  const HALL_ZOOM = 1.52;
  const ARENA_ZOOM = 1.28;

  let _emptySprite = null;
  function getEmptySprite() {
    if (_emptySprite) return _emptySprite;
    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      c.width = 2; c.height = 2;
      _emptySprite = c;
    } else {
      _emptySprite = { width: 2, height: 2 };
    }
    return _emptySprite;
  }

  function lang() {
    return (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
  }

  function gridToUV(gx, gy) {
    const wx = (gx - gy) * 16;
    const sy = (gx + gy) * 8 - LAND_ELEV_CONST;
    return {
      u: (wx - CASTLE_DRAW_X) / CASTLE_DRAW_W,
      v: (sy - CASTLE_DRAW_Y) / CASTLE_DRAW_H
    };
  }

  function uvToGrid(u, v) {
    const wx = CASTLE_DRAW_X + u * CASTLE_DRAW_W;
    const sy = CASTLE_DRAW_Y + v * CASTLE_DRAW_H;
    const diff = wx / 16;
    const sum = (sy + LAND_ELEV_CONST) / 8;
    return {
      gx: Math.round((diff + sum) / 2),
      gy: Math.round((sum - diff) / 2)
    };
  }

  // Synchronized 3-zone walkable floor polygon in normalized painting UV (0..1)
  function isCastleFloor(gx, gy) {
    if (gx < 2 || gx >= GRID_N - 2 || gy < 2 || gy >= GRID_N - 2) return 0;
    const { u, v } = gridToUV(gx, gy);

    // Zone 1: Entrance & Logistics Hall (Bottom-Left) + Door Vestibule
    const z1du = u - 0.255;
    const z1dv = v - 0.765;
    const z1Along = z1du * 0.85 - z1dv * 0.52;
    const z1Across = z1du * 0.52 + z1dv * 0.85;
    if (Math.abs(z1Along) <= 0.132 && Math.abs(z1Across) <= 0.082) return 1;
    // Entrance Door Carpet Vestibule (Bottom-Left)
    if (Math.hypot((u - 0.185) / 0.055, (v - 0.835) / 0.050) <= 1.0) return 1;

    // Archway Corridor (Zone 1 -> Zone 2)
    const aDu = u - 0.365;
    const aDv = v - 0.655;
    const aAlong = aDu * 0.78 - aDv * 0.62;
    const aAcross = aDu * 0.62 + aDv * 0.78;
    if (Math.abs(aAlong) <= 0.085 && Math.abs(aAcross) <= 0.048) return 1;

    // Zone 2: Grand Octagonal / Circular Boss Arena (Center)
    const arU = (u - ARENA_ANCHOR_U) / 0.168;
    const arV = (v - ARENA_ANCHOR_V) / 0.158;
    if (arU * arU + arV * arV <= 1.0) return 2;

    // Stairway Corridor (Zone 2 -> Zone 3)
    const sDu = u - 0.680;
    const sDv = v - 0.380;
    const sAlong = sDu * 0.72 - sDv * 0.69;
    const sAcross = sDu * 0.69 + sDv * 0.72;
    if (Math.abs(sAlong) <= 0.120 && Math.abs(sAcross) <= 0.058) return 2;

    // Zone 3: Elevated World Portal Dais (Top-Right)
    const pU = (u - 0.785) / 0.098;
    const pV = (v - 0.265) / 0.098;
    if (pU * pU + pV * pV <= 1.0) return 3;

    return 0;
  }

  function isInBossArena(zone, hero) {
    if (!zone || !zone.isCastleInterior || !hero) return false;
    return isCastleFloor(hero.gx, hero.gy) === 2 || Math.hypot(hero.gx - ARENA_GX, hero.gy - ARENA_GY) <= 28;
  }

  function getRecommendedZoom(zone, hero) {
    if (!zone || !zone.isCastleInterior) return 1.20;
    const bossActive = !!(window.BOSS_SYSTEM && window.BOSS_SYSTEM.isActive && window.BOSS_SYSTEM.isActive());
    if (bossActive || isInBossArena(zone, hero)) return ARENA_ZOOM;
    return HALL_ZOOM;
  }

  // Smart Combat Camera Target: 70% Hero + 30% Boss when fighting so both are always framed cleanly!
  function getCameraTarget(zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV) {
    const hw = gridToWorld(hero.gx, hero.gy);
    const hy = getGroundScreenY(hero.gx, hero.gy, LAND_ELEV, 0) - 18;
    const boss = (window.BOSS_SYSTEM && window.BOSS_SYSTEM.getActiveBoss) ? window.BOSS_SYSTEM.getActiveBoss() : null;
    if (zone && zone.isCastleInterior && boss) {
      const bw = gridToWorld(boss.gx, boss.gy);
      const by = getGroundScreenY(boss.gx, boss.gy, LAND_ELEV, 0) - 34;
      return {
        x: hw.wx * 0.70 + bw.wx * 0.30,
        y: hy * 0.70 + by * 0.30
      };
    }
    return { x: hw.wx, y: hy };
  }

  function buildCastleInterior(entMeta, surfaceZone, deps) {
    const { T, REGIONS, CHUNK_SIZE = 16 } = deps;
    const N = GRID_N;
    const zChunks = Math.ceil(N / CHUNK_SIZE);
    const rk = (surfaceZone && (surfaceZone.regionKey || surfaceZone.key)) || entMeta.regionKey || 'MEADOW';
    const castleKey = CASTLE_KEY_MAP[rk] || 'meadow';

    const tiles = new Uint8Array(N * N);
    const flags = new Uint8Array(N * N);
    const elevMap = new Uint8Array(N * N);
    const blockCount = new Uint8Array(N * N);
    const propChunks = Array.from({ length: zChunks * zChunks }, () => []);
    const moverChunks = Array.from({ length: zChunks * zChunks }, () => []);

    for (let x = 0; x < N; x++) {
      for (let y = 0; y < N; y++) {
        const zId = isCastleFloor(x, y);
        const idx = x * N + y;
        if (zId > 0) {
          tiles[idx] = T.STONE_PLAZA;
          flags[idx] = 1 | (0 << 1) | (2 << 3); // Walkable floor inside painted hall
        } else {
          tiles[idx] = T.VOID;
          flags[idx] = 0; // Solid wall / void boundary
        }
      }
    }

    const hotspots = [];
    const emptySpr = getEmptySprite();

    // Register invisible floor hotspots (ZERO off-theme furniture sprites pasted over the painting!)
    const addHotspot = (u, v, icon, accent, extra) => {
      const pt = uvToGrid(u, v);
      const gx = Math.max(2, Math.min(N - 3, pt.gx));
      const gy = Math.max(2, Math.min(N - 3, pt.gy));
      const cx = (gx / CHUNK_SIZE) | 0;
      const cy = (gy / CHUNK_SIZE) | 0;
      const hs = {
        gx, gy, u, v, icon, accent,
        sprite: emptySpr,
        ox: 1, oy: 1,
        noShadow: true,
        isCastleHotspot: true,
        ...extra
      };
      propChunks[cx * zChunks + cy].push(hs);
      hotspots.push(hs);
    };

    const accent = BIOME_ACCENT[rk] || '#f2cc8f';

    // ZONE 1 — Subtle floor hotspots aligned to painted desks / consoles / stations
    addHotspot(0.220, 0.720, '⚒', accent, {
      isCraftBench: true, interiorAction: 'craft',
      actionLabel: '[F] Bàn Chế Tạo'
    });
    addHotspot(0.275, 0.695, '✦', '#5ce69d', {
      interiorAction: 'sleep',
      actionLabel: '[F] Nghỉ & Hồi Phục'
    });
    addHotspot(0.315, 0.780, '📖', '#7ce8ff', {
      interiorAction: 'lore', loreKey: rk,
      actionLabel: '[F] Dữ Liệu & Lore'
    });
    addHotspot(0.265, 0.820, '⚔', '#ffd166', {
      interiorAction: 'forge_upgrade',
      actionLabel: '[F] Nâng Cấp Trang Bị'
    });
    addHotspot(0.340, 0.740, '◆', '#ffe082', {
      interiorAction: 'chest', chestId: `castle_chest_${rk}`,
      actionLabel: '[F] Kho Báu Sảnh'
    });

    // ZONE 3 — World Portal Dais Hotspot (aligned directly on the painted circular portal dais)
    addHotspot(0.800, 0.250, '◎', '#38f8ff', {
      interiorAction: 'castle_world_portal', castleBiome: rk,
      actionLabel: '[F] Cổng Thế Giới'
    });

    // Entrance Doorway (Bottom-Left Zone 1 Carpet / Archway) & Spawn just inside doorway
    const portal = uvToGrid(0.185, 0.835);
    const spawn = uvToGrid(0.225, 0.795);

    const gatePt = uvToGrid(0.365, 0.655);

    return {
      key: `castle_${rk}`,
      regionKey: rk,
      castleKey,
      region: (REGIONS && REGIONS[rk]) || { name: entMeta.name, accent, skyTop: '#16132b', skyBot: '#16132b', bgSolid: '#16132b' },
      size: N,
      chunkCount: zChunks,
      isCave: true,
      isInterior: true,
      isCastleInterior: true,
      interiorTemplate: 'castle_citadel',
      roomLabel: 'GRAND BOSS CITADEL',
      caveMeta: entMeta,
      surfaceZone,
      tiles, flags, elevMap, blockCount,
      propChunks, moverChunks,
      castleHotspots: hotspots,
      megaLandmarks: [], choppedProps: [],
      pois: [], npcs: [], chimneys: [], globalDrones: [],
      enterables: [],
      bossArena: { gx: ARENA_GX, gy: ARENA_GY, radius: 26, gateGy: gatePt.gy, rk },
      spawn, portal
    };
  }

  // =========================================================================
  // RENDER COLOSSAL CASTLE INTERIOR PAINTING + FLOOR HOTSPOTS (ZERO FLOATING PROPS!)
  // =========================================================================
  function renderBackground(ctx, zone, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (!zone || !zone.isCastleInterior) return;
    const cMap = window.GAME_ASSETS && window.GAME_ASSETS.castleInteriors;
    const entry = cMap && (cMap[zone.castleKey] || cMap.meadow);

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    // Solid #16132b backdrop extending far beyond the painting so sky/weather never leak
    ctx.fillStyle = '#16132b';
    ctx.fillRect(CASTLE_DRAW_X - 1800, CASTLE_DRAW_Y - 1200, CASTLE_DRAW_W + 3600, CASTLE_DRAW_H + 2400);

    if (entry && entry.img) {
      ctx.drawImage(entry.img, CASTLE_DRAW_X, CASTLE_DRAW_Y, CASTLE_DRAW_W, CASTLE_DRAW_H);
    }

    const rk = zone.regionKey;
    const pulse = 0.55 + 0.45 * Math.sin(now * 0.0045);

    // 1) Subtle floor hotspot rings + minimal icons anchored strictly to painted stations
    if (Array.isArray(zone.castleHotspots)) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const hs of zone.castleHotspots) {
        if (hs.interiorAction === 'castle_world_portal') continue; // Drawn with dedicated Portal Dais aura below
        const p = gridToWorld(hs.gx, hs.gy);
        const sy = getGroundScreenY(hs.gx, hs.gy, LAND_ELEV, 0);

        ctx.save();
        ctx.beginPath();
        ctx.ellipse(p.wx, sy, 22, 11, 0, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(22, 19, 43, ${0.42})`;
        ctx.fill();
        ctx.strokeStyle = hs.accent || '#f2cc8f';
        ctx.globalAlpha = 0.45 + 0.35 * pulse;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Small crisp inner diamond + icon on floor
        ctx.globalAlpha = 0.88;
        ctx.font = 'bold 11px Consolas, monospace';
        ctx.fillStyle = hs.accent || '#fce2a6';
        ctx.fillText(hs.icon || '✦', Math.round(p.wx), Math.round(sy - 1));
        ctx.restore();
      }
    }

    // 2) Entrance Exit Doorway Floor Glow (Bottom-Left Zone 1 Carpet)
    if (zone.portal) {
      const ep = gridToWorld(zone.portal.gx, zone.portal.gy);
      const ey = getGroundScreenY(zone.portal.gx, zone.portal.gy, LAND_ELEV, 0);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ep.wx, ey, 34, 17, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 224, 102, ${0.12 + 0.08 * pulse})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 224, 102, ${0.55 + 0.3 * pulse})`;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // 3) Subtle Restoration Progress Floor Crest at Entrance Archway
    const done = window.SURVIVAL_REBUILD ? window.SURVIVAL_REBUILD.countRestored(rk) : 0;
    const archPt = uvToGrid(0.355, 0.665);
    const aPos = gridToWorld(archPt.gx, archPt.gy);
    const aY = getGroundScreenY(archPt.gx, archPt.gy, LAND_ELEV, 0) - 52;
    const isEn = lang() === 'en';
    const progLbl = isEn
      ? `🏛 Town Restoration: ${done}/3`
      : `🏛 Khôi phục hạ tầng: ${done}/3`;
    ctx.font = 'bold 11px Consolas, monospace';
    const tw = Math.ceil(ctx.measureText(progLbl).width) + 16;
    ctx.fillStyle = 'rgba(22, 19, 43, 0.86)';
    ctx.fillRect(Math.round(aPos.wx - tw / 2), Math.round(aY - 10), tw, 20);
    ctx.strokeStyle = done >= 3 ? '#ffe082' : '#d6a25e';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(Math.round(aPos.wx - tw / 2) + 0.5, Math.round(aY - 10) + 0.5, tw - 1, 19);
    ctx.fillStyle = done >= 3 ? '#ffe082' : '#f3ead8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(progLbl, Math.round(aPos.wx), Math.round(aY));

    // 4) Energy Barrier sealing Archway while Boss Fight is active
    if (window.BOSS_SYSTEM && window.BOSS_SYSTEM.isActive && window.BOSS_SYSTEM.isActive()) {
      const b1 = uvToGrid(0.335, 0.625);
      const b2 = uvToGrid(0.395, 0.685);
      const p1 = gridToWorld(b1.gx, b1.gy);
      const p2 = gridToWorld(b2.gx, b2.gy);
      const y1 = getGroundScreenY(b1.gx, b1.gy, LAND_ELEV, 0);
      const y2 = getGroundScreenY(b2.gx, b2.gy, LAND_ELEV, 0);
      ctx.strokeStyle = `rgba(255, 72, 108, ${0.65 + 0.3 * Math.sin(now * 0.01)})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(p1.wx, y1 - 18);
      ctx.lineTo(p2.wx, y2 - 18);
      ctx.stroke();
    }

    // 5) Zone 3 World Portal Dais Aura (Sealed vs Unlocked, anchored right on painted dais!)
    const bossDefeated = !!(window.BOSS_SYSTEM && window.BOSS_SYSTEM.state && window.BOSS_SYSTEM.state.defeated[rk]);
    const pGrid = uvToGrid(0.800, 0.250);
    const pW = gridToWorld(pGrid.gx, pGrid.gy);
    const pY = getGroundScreenY(pGrid.gx, pGrid.gy, LAND_ELEV, 0);
    ctx.beginPath();
    ctx.ellipse(pW.wx, pY, 72, 36, 0, 0, Math.PI * 2);
    if (bossDefeated) {
      ctx.fillStyle = `rgba(56, 248, 255, ${0.22 * pulse})`;
      ctx.fill();
      ctx.strokeStyle = '#38f8ff';
      ctx.lineWidth = 2.6;
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(80, 65, 105, 0.24)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 100, 120, 0.55)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();
  }

  // Enforce archway seal during active Boss Fight
  function enforceArenaSeal(zone, hero) {
    if (!zone || !zone.isCastleInterior || !hero) return;
    if (window.BOSS_SYSTEM && window.BOSS_SYSTEM.isActive && window.BOSS_SYSTEM.isActive()) {
      const maxGy = (zone.bossArena && zone.bossArena.gateGy) ? zone.bossArena.gateGy - 2 : 102;
      if (hero.gy > maxGy) hero.gy = maxGy;
    }
  }

  function handlePortalAction(zone, hooks) {
    if (!zone || !zone.isCastleInterior) return false;
    const rk = zone.regionKey;
    const defeated = !!(window.BOSS_SYSTEM && window.BOSS_SYSTEM.state && window.BOSS_SYSTEM.state.defeated[rk]);
    const isEn = lang() === 'en';
    if (!defeated) {
      if (window.AudioSFX) window.AudioSFX.play('ui_close');
      if (hooks && hooks.showToast) {
        hooks.showToast(
          isEn ? '🔒 World Portal Sealed' : '🔒 Cổng Thế Giới Đang Khóa',
          isEn ? 'Defeat this castle\'s Boss in the central arena to unseal the World Portal!' : 'Hãy đánh bại Boss ở Đấu Trường trung tâm để mở khóa Cổng Thế Giới!'
        );
      }
      return true;
    }
    if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
    if (hooks && hooks.onOpenWorldHub) hooks.onOpenWorldHub();
    return true;
  }

  window.CASTLE_INTERIORS = {
    CASTLE_KEY_MAP,
    HERO_RENDER_SCALE,
    CASTLE_SPEED_MUL,
    HALL_ZOOM,
    ARENA_ZOOM,
    gridToUV,
    uvToGrid,
    isCastleFloor,
    isInBossArena,
    getRecommendedZoom,
    getCameraTarget,
    buildCastleInterior,
    renderBackground,
    enforceArenaSeal,
    handlePortalAction
  };
})();
