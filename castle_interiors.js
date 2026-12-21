(() => {
  'use strict';

  /**
   * 3-FLOOR BOSS CITADEL INTERIORS ENGINE v18 (castle_interiors.js)
   * Each Boss Fortress now has 3 escalating floors:
   *  - Floor 1 (3680x2070, 1.00x): Classic Citadel Hall
   *  - Floor 2 (4480x2520, 1.22x ~1.5x area): Grand Sanctum Hall (castle_interior_<biome>_f2.png)
   *  - Floor 3 (5600x3150, 1.52x ~2.3x COLOSSAL area!): Apex God-Colosseum (castle_interior_<biome>_f3.png)
   *
   * Progression:
   *  - Defeat Floor 1 Boss -> Top-Right Portal Dais unlocks [F] Ascend to Floor 2!
   *  - Defeat Floor 2 Boss -> Top-Right Portal Dais unlocks [F] Ascend to Floor 3 (Apex)!
   *  - Defeat Floor 3 Boss -> Top-Right Portal Dais opens the World Portal!
   *  - Zone 1 Floor Warp Hotspot lets you jump straight to any unlocked floor (F1/F2/F3).
   */

  const CASTLE_KEY_MAP = {
    MEADOW: 'meadow',
    WOODS: 'woods',
    CYBER: 'neon',
    PYRAMID: 'desert',
    FROST: 'frost',
    FOUNDRY: 'foundry',
    SECRET_VOID: 'secret_void'
  };

  const BIOME_ACCENT = {
    MEADOW: '#f2cc8f',
    WOODS: '#5ce69d',
    CYBER: '#38f8ff',
    PYRAMID: '#ffd166',
    FROST: '#7ce8ff',
    FOUNDRY: '#ff8a4c',
    SECRET_VOID: '#c084ff'
  };

  const FLOOR_TITLES = {
    MEADOW: {
      1: { vi: 'Tầng 1 • Sảnh Phong Cối',         en: 'Floor 1 • Windmill Hall' },
      2: { vi: 'Tầng 2 • Thánh Điện Gió Hoàng Kim', en: 'Floor 2 • Sky-Wind Sanctum' },
      3: { vi: 'Tầng 3 • Đỉnh Thiên Bão Tố (ĐẠI ĐẤU TRƯỜNG)', en: 'Floor 3 • Celestial Tempest Throne' }
    },
    WOODS: {
      1: { vi: 'Tầng 1 • Sảnh Rễ Cổ Thụ',          en: 'Floor 1 • Root Sanctuary' },
      2: { vi: 'Tầng 2 • Thánh Đường Tâm Mộc',      en: 'Floor 2 • Elder Heartwood Hall' },
      3: { vi: 'Tầng 3 • Vương Đình Nguyên Sơ (ĐẠI ĐẤU TRƯỜNG)', en: 'Floor 3 • Primeval World-Crown' }
    },
    PYRAMID: {
      1: { vi: 'Tầng 1 • Đại Sảnh Sa Thạch',        en: 'Floor 1 • Sandstone Chamber' },
      2: { vi: 'Tầng 2 • Điện Vàng Nhật Quang',     en: 'Floor 2 • Grand Solar Treasury' },
      3: { vi: 'Tầng 3 • Thánh Đỉnh Nhật Thực (ĐẠI ĐẤU TRƯỜNG)', en: 'Floor 3 • Eclipse Sun-God Apex' }
    },
    SECRET_VOID: {
      1: { vi: '🌌 ĐIỆN VŨ TRỤ ẨN • AETERNUS (999Sx)', en: '🌌 ASTRAL MONOLITH VAULT • AETERNUS (999Sx)' },
      4: { vi: '🌌 ĐIỆN VŨ TRỤ ẨN • AETERNUS (999Sx)', en: '🌌 ASTRAL MONOLITH VAULT • AETERNUS (999Sx)' }
    }
  };

  const LAND_ELEV_CONST = 5;
  const ARENA_ANCHOR_U = 0.535;
  const ARENA_ANCHOR_V = 0.535;

  // Progressive scale per floor — Floor 3 is MONUMENTALLY HUGE (~2.32x floor area!)
  const FLOOR_SPECS = {
    1: { gridN: 200, arenaGx: 32, arenaGy: 72, drawW: 3680, arenaRad: 26, hallZoom: 1.48, arenaZoom: 1.24 },
    2: { gridN: 240, arenaGx: 40, arenaGy: 88, drawW: 4480, arenaRad: 33, hallZoom: 1.28, arenaZoom: 1.04 },
    3: { gridN: 280, arenaGx: 48, arenaGy: 104, drawW: 5600, arenaRad: 42, hallZoom: 1.06, arenaZoom: 0.84 },
    4: { gridN: 280, arenaGx: 48, arenaGy: 104, drawW: 5800, arenaRad: 44, hallZoom: 1.02, arenaZoom: 0.80 }
  };

  const HERO_RENDER_SCALE = 1.30;
  const CASTLE_SPEED_MUL = 1.18;
  const HALL_ZOOM = 1.48;
  const ARENA_ZOOM = 1.24;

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

  function getFloorBounds(floor = 1) {
    const f = Math.max(1, Math.min(4, Math.floor(Number(floor) || 1)));
    const sp = FLOOR_SPECS[f] || FLOOR_SPECS[1];
    const drawW = sp.drawW;
    const drawH = Math.round(drawW * (1512 / 2688));
    const centerWx = (sp.arenaGx - sp.arenaGy) * 16;
    const centerSy = (sp.arenaGx + sp.arenaGy) * 8 - LAND_ELEV_CONST;
    return {
      floor: f,
      gridN: sp.gridN,
      arenaGx: sp.arenaGx,
      arenaGy: sp.arenaGy,
      arenaRad: sp.arenaRad,
      drawW,
      drawH,
      drawX: Math.round(centerWx - drawW * ARENA_ANCHOR_U),
      drawY: Math.round(centerSy - drawH * ARENA_ANCHOR_V),
      hallZoom: sp.hallZoom,
      arenaZoom: sp.arenaZoom
    };
  }

  const DEFAULT_BOUNDS = getFloorBounds(1);

  function gridToUV(gx, gy, boundsOrZone) {
    const b = (boundsOrZone && boundsOrZone.castleBounds) ? boundsOrZone.castleBounds : (boundsOrZone && boundsOrZone.drawW ? boundsOrZone : DEFAULT_BOUNDS);
    const wx = (gx - gy) * 16;
    const sy = (gx + gy) * 8 - LAND_ELEV_CONST;
    return {
      u: (wx - b.drawX) / b.drawW,
      v: (sy - b.drawY) / b.drawH
    };
  }

  function uvToGrid(u, v, boundsOrZone) {
    const b = (boundsOrZone && boundsOrZone.castleBounds) ? boundsOrZone.castleBounds : (boundsOrZone && boundsOrZone.drawW ? boundsOrZone : DEFAULT_BOUNDS);
    const wx = b.drawX + u * b.drawW;
    const sy = b.drawY + v * b.drawH;
    const diff = wx / 16;
    const sum = (sy + LAND_ELEV_CONST) / 8;
    return {
      gx: Math.round((diff + sum) / 2),
      gy: Math.round((sum - diff) / 2)
    };
  }

  // Synchronized 3-zone walkable floor polygon in normalized painting UV (0..1)
  // Floor 3 uses an even wider circular colosseum arena footprint!
  function isCastleFloor(gx, gy, boundsOrZone) {
    const b = (boundsOrZone && boundsOrZone.castleBounds) ? boundsOrZone.castleBounds : (boundsOrZone && boundsOrZone.drawW ? boundsOrZone : DEFAULT_BOUNDS);
    const N = b.gridN;
    if (gx < 2 || gx >= N - 2 || gy < 2 || gy >= N - 2) return 0;
    const { u, v } = gridToUV(gx, gy, b);
    const f = b.floor || 1;

    // Zone 1: Entrance & Arrival Causeway (Bottom-Left)
    const z1du = u - 0.255;
    const z1dv = v - 0.765;
    const z1Along = z1du * 0.85 - z1dv * 0.52;
    const z1Across = z1du * 0.52 + z1dv * 0.85;
    if (Math.abs(z1Along) <= 0.135 && Math.abs(z1Across) <= 0.085) return 1;
    if (Math.hypot((u - 0.185) / 0.060, (v - 0.835) / 0.055) <= 1.0) return 1;

    // Archway / Bridge Corridor (Zone 1 -> Zone 2)
    const aDu = u - 0.365;
    const aDv = v - 0.655;
    const aAlong = aDu * 0.78 - aDv * 0.62;
    const aAcross = aDu * 0.62 + aDv * 0.78;
    if (Math.abs(aAlong) <= 0.090 && Math.abs(aAcross) <= 0.052) return 1;

    // Zone 2: Floor 4 (Secret Boss) is a TRUE SQUARE diamond arena; Floors 1-3 are circular!
    if (f === 4) {
      if (Math.abs(u - 0.500) / 0.315 + Math.abs(v - 0.538) / 0.295 <= 1.0) return 2;
    } else {
      const rU = f === 3 ? 0.205 : (f === 2 ? 0.184 : 0.168);
      const rV = f === 3 ? 0.190 : (f === 2 ? 0.172 : 0.158);
      const arU = (u - ARENA_ANCHOR_U) / rU;
      const arV = (v - ARENA_ANCHOR_V) / rV;
      if (arU * arU + arV * arV <= 1.0) return 2;
    }

    // Stairway Corridor (Zone 2 -> Zone 3)
    const sDu = u - 0.680;
    const sDv = v - 0.380;
    const sAlong = sDu * 0.72 - sDv * 0.69;
    const sAcross = sDu * 0.69 + sDv * 0.72;
    if (Math.abs(sAlong) <= 0.130 && Math.abs(sAcross) <= 0.062) return 2;

    // Zone 3: Elevated Ascent / World Portal Dais (Top-Right)
    const pU = (u - 0.785) / 0.105;
    const pV = (v - 0.265) / 0.105;
    if (pU * pU + pV * pV <= 1.0) return 3;

    return 0;
  }

  function isInBossArena(zone, hero) {
    if (!zone || !zone.isCastleInterior || !hero) return false;
    const b = zone.castleBounds || DEFAULT_BOUNDS;
    return isCastleFloor(hero.gx, hero.gy, b) === 2 || Math.hypot(hero.gx - b.arenaGx, hero.gy - b.arenaGy) <= b.arenaRad + 2;
  }

  function getRecommendedZoom(zone, hero) {
    if (!zone || !zone.isCastleInterior) return 1.20;
    const b = zone.castleBounds || DEFAULT_BOUNDS;
    const bossActive = !!(window.BOSS_SYSTEM && window.BOSS_SYSTEM.isActive && window.BOSS_SYSTEM.isActive());
    if (bossActive || isInBossArena(zone, hero)) return b.arenaZoom;
    return b.hallZoom;
  }

  // Smart Combat Camera Target: frames both Hero and Colossal Boss cleanly
  function getCameraTarget(zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV) {
    const hw = gridToWorld(hero.gx, hero.gy);
    const hy = getGroundScreenY(hero.gx, hero.gy, LAND_ELEV, 0) - 18;
    const boss = (window.BOSS_SYSTEM && window.BOSS_SYSTEM.getActiveBoss) ? window.BOSS_SYSTEM.getActiveBoss() : null;
    if (zone && zone.isCastleInterior && boss) {
      const f = zone.castleFloor || 1;
      const bw = gridToWorld(boss.gx, boss.gy);
      const bossYOff = f === 3 ? 110 : (f === 2 ? 68 : 38);
      const by = getGroundScreenY(boss.gx, boss.gy, LAND_ELEV, 0) - bossYOff;
      const wHero = f === 3 ? 0.58 : (f === 2 ? 0.64 : 0.70);
      const wBoss = 1 - wHero;
      return {
        x: hw.wx * wHero + bw.wx * wBoss,
        y: hy * wHero + by * wBoss
      };
    }
    return { x: hw.wx, y: hy };
  }

  function getFloorTitle(rk, floor) {
    const f = Math.max(1, Math.min(3, floor || 1));
    const map = FLOOR_TITLES[rk];
    if (map && map[f]) return lang() === 'en' ? map[f].en : map[f].vi;
    return lang() === 'en' ? `Floor ${f} • Boss Citadel` : `Tầng ${f} • Khán Phòng Boss`;
  }

  function isFloorBossDefeated(rk, floor) {
    if (!window.BOSS_SYSTEM) return false;
    if (window.BOSS_SYSTEM.isFloorDefeated) return window.BOSS_SYSTEM.isFloorDefeated(rk, floor);
    const key = floor <= 1 ? rk : `${rk}_F${floor}`;
    return !!(window.BOSS_SYSTEM.state && window.BOSS_SYSTEM.state.defeated && window.BOSS_SYSTEM.state.defeated[key]);
  }

  function getHighestUnlockedFloor(rk) {
    if (isFloorBossDefeated(rk, 2)) return 3;
    if (isFloorBossDefeated(rk, 1)) return 2;
    return 1;
  }

  function buildCastleInterior(entMeta, surfaceZone, deps, floorNum = 1) {
    const { T, REGIONS, CHUNK_SIZE = 16 } = deps;
    const isSecret = !!(entMeta && (entMeta.regionKey === 'SECRET_VOID' || entMeta.isSecretVoid));
    const floor = isSecret ? 4 : Math.max(1, Math.min(3, Math.floor(Number(floorNum || entMeta.castleFloor) || 1)));
    const b = getFloorBounds(floor);
    const N = b.gridN;
    const zChunks = Math.ceil(N / CHUNK_SIZE);
    const rk = isSecret ? 'SECRET_VOID' : ((surfaceZone && (surfaceZone.regionKey || surfaceZone.key)) || entMeta.regionKey || 'MEADOW');
    const baseKey = CASTLE_KEY_MAP[rk] || 'meadow';
    const castleKey = isSecret ? 'secret_void' : (floor === 1 ? baseKey : `${baseKey}_f${floor}`);

    const tiles = new Uint8Array(N * N);
    const flags = new Uint8Array(N * N);
    const elevMap = new Uint8Array(N * N);
    const blockCount = new Uint8Array(N * N);
    const propChunks = Array.from({ length: zChunks * zChunks }, () => []);
    const moverChunks = Array.from({ length: zChunks * zChunks }, () => []);

    for (let x = 0; x < N; x++) {
      for (let y = 0; y < N; y++) {
        const zId = isCastleFloor(x, y, b);
        const idx = x * N + y;
        if (zId > 0) {
          tiles[idx] = T.STONE_PLAZA;
          flags[idx] = 1 | (0 << 1) | (2 << 3);
        } else {
          tiles[idx] = T.VOID;
          flags[idx] = 0;
        }
      }
    }

    const hotspots = [];
    const emptySpr = getEmptySprite();

    const addHotspot = (u, v, icon, accent, extra) => {
      const pt = uvToGrid(u, v, b);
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

    // ZONE 1 — Entrance stations (Crafting, Rest, Forge, Chest & Quick Floor Selector!)
    addHotspot(0.220, 0.720, '⚒', accent, {
      isCraftBench: true, interiorAction: 'craft',
      actionLabel: '[F] Bàn Chế Tạo'
    });
    addHotspot(0.275, 0.695, '✦', '#5ce69d', {
      interiorAction: 'sleep',
      actionLabel: '[F] Nghỉ & Hồi Phục'
    });
    addHotspot(0.315, 0.780, '🪜', '#ffe066', {
      interiorAction: 'castle_floor_switch', castleBiome: rk,
      actionLabel: '[F] Thang Chuyển Tầng (T1/T2/T3)'
    });
    addHotspot(0.265, 0.820, '⚔', '#ffd166', {
      interiorAction: 'forge_upgrade',
      actionLabel: '[F] Nâng Cấp Trang Bị'
    });
    addHotspot(0.340, 0.740, '◆', '#ffe082', {
      interiorAction: 'chest', chestId: `castle_chest_${rk}_f${floor}`,
      actionLabel: `[F] Kho Báu Tầng ${floor}`
    });

    // ZONE 3 — Top-Right Dais: Ascend to Floor 2 -> Ascend to Floor 3 -> World Portal!
    addHotspot(0.800, 0.250, floor < 3 ? '⬆' : '◎', floor === 3 ? '#ffe066' : '#38f8ff', {
      interiorAction: 'castle_world_portal', castleBiome: rk,
      actionLabel: floor < 3 ? `[F] Lên Tầng ${floor + 1}` : '[F] Cổng Thế Giới'
    });

    const portal = uvToGrid(0.185, 0.835, b);
    const spawn = uvToGrid(0.225, 0.795, b);
    const gatePt = uvToGrid(0.365, 0.655, b);

    return {
      key: `castle_${rk}_f${floor}`,
      regionKey: rk,
      castleKey,
      castleBaseKey: baseKey,
      castleFloor: floor,
      castleBounds: b,
      region: (REGIONS && REGIONS[rk]) || { name: entMeta.name, accent, skyTop: '#16132b', skyBot: '#16132b', bgSolid: '#16132b' },
      size: N,
      chunkCount: zChunks,
      isCave: true,
      isInterior: true,
      isCastleInterior: true,
      interiorTemplate: 'castle_citadel',
      roomLabel: isSecret ? '🌌 ĐIỆN VŨ TRỤ ẨN • AETERNUS (999Sx)' : `TẦNG ${floor}/3 • ${floor === 3 ? 'ĐỈNH THÁP TỐI THƯỢNG' : (floor === 2 ? 'ĐẠI ĐIỆN' : 'SẢNH BOSS')}`,
      caveMeta: entMeta,
      surfaceZone,
      tiles, flags, elevMap, blockCount,
      propChunks, moverChunks,
      castleHotspots: hotspots,
      megaLandmarks: [], choppedProps: [],
      pois: [], npcs: [], chimneys: [], globalDrones: [],
      enterables: [],
      bossArena: { gx: b.arenaGx, gy: b.arenaGy, radius: b.arenaRad, gateGy: gatePt.gy, rk, floor },
      spawn, portal
    };
  }

  // =========================================================================
  // RENDER COLOSSAL CASTLE INTERIOR PAINTING (T1 -> T2 -> T3!)
  // =========================================================================
  function renderBackground(ctx, zone, gridToWorld, getGroundScreenY, LAND_ELEV, now, viewBounds) {
    if (!zone || !zone.isCastleInterior) return;
    const b = zone.castleBounds || DEFAULT_BOUNDS;
    const floor = zone.castleFloor || 1;
    const cMap = window.GAME_ASSETS && window.GAME_ASSETS.castleInteriors;
    const entry = cMap && (cMap[zone.castleKey] || cMap[zone.castleBaseKey] || cMap.meadow);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (entry && entry.img) {
      const img = entry.img;
      const iw = img.naturalWidth || img.width;
      const ih = img.naturalHeight || img.height;
      if (viewBounds && iw > 0 && ih > 0) {
        // Clip source & destination strictly to visible camera viewport (cuts Floor 3 fill-rate ~15x!)
        const vx0 = Math.max(b.drawX, viewBounds.minWX - 40);
        const vy0 = Math.max(b.drawY, viewBounds.minWY - 40);
        const vx1 = Math.min(b.drawX + b.drawW, viewBounds.maxWX + 40);
        const vy1 = Math.min(b.drawY + b.drawH, viewBounds.maxWY + 40);
        if (vx1 > vx0 && vy1 > vy0) {
          const sx = ((vx0 - b.drawX) / b.drawW) * iw;
          const sy = ((vy0 - b.drawY) / b.drawH) * ih;
          const sw = ((vx1 - vx0) / b.drawW) * iw;
          const sh = ((vy1 - vy0) / b.drawH) * ih;
          ctx.drawImage(img, sx, sy, sw, sh, vx0, vy0, vx1 - vx0, vy1 - vy0);
        }
      } else {
        ctx.drawImage(img, b.drawX, b.drawY, b.drawW, b.drawH);
      }
    }

    const rk = zone.regionKey;
    const pulse = 0.55 + 0.45 * Math.sin(now * 0.0045);

    // Subtle cosmic / golden ambient rim on Floor 2 & Floor 3 circular arenas (Floor 4 is a clean painted square!)
    if (floor >= 2 && floor <= 3) {
      const cp = gridToWorld(b.arenaGx, b.arenaGy);
      const cy = getGroundScreenY(b.arenaGx, b.arenaGy, LAND_ELEV, 0);
      ctx.save();
      ctx.strokeStyle = floor === 3
        ? `rgba(255, 214, 102, ${(0.24 + 0.16 * pulse).toFixed(3)})`
        : `rgba(94, 242, 255, ${(0.18 + 0.12 * pulse).toFixed(3)})`;
      ctx.lineWidth = floor === 3 ? 4.5 : 2.6;
      const rx = floor === 3 ? 620 : 440;
      ctx.beginPath();
      ctx.ellipse(cp.wx, cy, rx, rx * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 1) Floor hotspot rings
    if (Array.isArray(zone.castleHotspots)) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const hs of zone.castleHotspots) {
        if (hs.interiorAction === 'castle_world_portal') continue;
        const p = gridToWorld(hs.gx, hs.gy);
        const sy = getGroundScreenY(hs.gx, hs.gy, LAND_ELEV, 0);
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(p.wx, sy, 24, 12, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(22, 19, 43, 0.44)';
        ctx.fill();
        ctx.strokeStyle = hs.accent || '#f2cc8f';
        ctx.globalAlpha = 0.48 + 0.35 * pulse;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.globalAlpha = 0.90;
        ctx.font = 'bold 12px Consolas, monospace';
        ctx.fillStyle = hs.accent || '#fce2a6';
        ctx.fillText(hs.icon || '✦', Math.round(p.wx), Math.round(sy - 1));
        ctx.restore();
      }
    }

    // 2) Entrance Exit Doorway Floor Glow
    if (zone.portal) {
      const ep = gridToWorld(zone.portal.gx, zone.portal.gy);
      const ey = getGroundScreenY(zone.portal.gx, zone.portal.gy, LAND_ELEV, 0);
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ep.wx, ey, 38, 19, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 224, 102, ${0.12 + 0.08 * pulse})`;
      ctx.fill();
      ctx.strokeStyle = `rgba(255, 224, 102, ${0.55 + 0.3 * pulse})`;
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    }

    // 3) Grand Floor Crest Banner at Entrance Archway
    const archPt = uvToGrid(0.355, 0.665, b);
    const aPos = gridToWorld(archPt.gx, archPt.gy);
    const aY = getGroundScreenY(archPt.gx, archPt.gy, LAND_ELEV, 0) - 56;
    const floorLbl = `👑 ${getFloorTitle(rk, floor)}`;
    ctx.font = 'bold 12px Consolas, monospace';
    const tw = Math.ceil(ctx.measureText(floorLbl).width) + 20;
    ctx.fillStyle = 'rgba(22, 19, 43, 0.90)';
    ctx.fillRect(Math.round(aPos.wx - tw / 2), Math.round(aY - 12), tw, 24);
    ctx.strokeStyle = floor === 3 ? '#ff9e42' : (floor === 2 ? '#5ef2ff' : '#d6a25e');
    ctx.lineWidth = 1.6;
    ctx.strokeRect(Math.round(aPos.wx - tw / 2) + 0.5, Math.round(aY - 12) + 0.5, tw - 1, 23);
    ctx.fillStyle = floor === 3 ? '#ffe082' : '#f3ead8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(floorLbl, Math.round(aPos.wx), Math.round(aY));

    // 4) Energy Barrier sealing Archway while Boss Fight is active
    if (window.BOSS_SYSTEM && window.BOSS_SYSTEM.isActive && window.BOSS_SYSTEM.isActive()) {
      const b1 = uvToGrid(0.335, 0.625, b);
      const b2 = uvToGrid(0.395, 0.685, b);
      const p1 = gridToWorld(b1.gx, b1.gy);
      const p2 = gridToWorld(b2.gx, b2.gy);
      const y1 = getGroundScreenY(b1.gx, b1.gy, LAND_ELEV, 0);
      const y2 = getGroundScreenY(b2.gx, b2.gy, LAND_ELEV, 0);
      ctx.strokeStyle = `rgba(255, 72, 108, ${0.65 + 0.3 * Math.sin(now * 0.01)})`;
      ctx.lineWidth = floor === 3 ? 7 : 5;
      ctx.beginPath();
      ctx.moveTo(p1.wx, y1 - 18);
      ctx.lineTo(p2.wx, y2 - 18);
      ctx.stroke();
    }

    // 5) Zone 3 Top-Right Dais Aura (Ascend to Next Floor OR World Portal!)
    const floorCleared = isFloorBossDefeated(rk, floor);
    const pGrid = uvToGrid(0.800, 0.250, b);
    const pW = gridToWorld(pGrid.gx, pGrid.gy);
    const pY = getGroundScreenY(pGrid.gx, pGrid.gy, LAND_ELEV, 0);
    const daisR = floor === 3 ? 96 : (floor === 2 ? 84 : 72);
    ctx.beginPath();
    ctx.ellipse(pW.wx, pY, daisR, daisR * 0.5, 0, 0, Math.PI * 2);
    if (floorCleared) {
      const col = floor === 3 ? '255, 214, 102' : '56, 248, 255';
      ctx.fillStyle = `rgba(${col}, ${(0.24 * pulse).toFixed(3)})`;
      ctx.fill();
      ctx.strokeStyle = floor === 3 ? '#ffd166' : '#38f8ff';
      ctx.lineWidth = 3.2;
      ctx.stroke();

      const tag = floor < 3
        ? (lang() === 'en' ? `[F] ⬆ ASCEND TO FLOOR ${floor + 1}` : `[F] ⬆ LÊN TẦNG ${floor + 1}`)
        : (lang() === 'en' ? '[F] ◎ WORLD PORTAL' : '[F] ◎ CỔNG THẾ GIỚI');
      ctx.font = 'bold 12px Consolas, monospace';
      const lw = Math.ceil(ctx.measureText(tag).width) + 18;
      ctx.fillStyle = 'rgba(18, 15, 34, 0.92)';
      ctx.fillRect(Math.round(pW.wx - lw / 2), Math.round(pY - 58), lw, 22);
      ctx.strokeStyle = floor === 3 ? '#ffd166' : '#38f8ff';
      ctx.strokeRect(Math.round(pW.wx - lw / 2) + 0.5, Math.round(pY - 58) + 0.5, lw - 1, 21);
      ctx.fillStyle = '#fff5cc';
      ctx.fillText(tag, Math.round(pW.wx), Math.round(pY - 47));
    } else {
      ctx.fillStyle = 'rgba(80, 65, 105, 0.24)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 100, 120, 0.55)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    ctx.restore();
  }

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
    const floor = zone.castleFloor || 1;
    const defeated = isFloorBossDefeated(rk, floor);
    const isEn = lang() === 'en';
    if (!defeated) {
      if (window.AudioSFX) window.AudioSFX.play('ui_close');
      if (hooks && hooks.showToast) {
        hooks.showToast(
          isEn ? `🔒 Floor ${floor} Exit Sealed` : `🔒 Cổng Tầng ${floor} Đang Khóa`,
          isEn
            ? `Defeat the Floor ${floor} Boss in the central arena to unlock ${floor < 3 ? `Floor ${floor + 1}` : 'the World Portal'}!`
            : `Hãy hạ gục Boss Tầng ${floor} ở Đấu Trường trung tâm để mở khóa ${floor < 3 ? `Tầng ${floor + 1}` : 'Cổng Thế Giới'}!`
        );
      }
      return true;
    }
    if (rk !== 'SECRET_VOID' && floor < 3) {
      if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
      if (hooks && hooks.onEnterCastleFloor) {
        hooks.onEnterCastleFloor(rk, floor + 1);
      }
      return true;
    }
    if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
    if (hooks && hooks.onOpenWorldHub) hooks.onOpenWorldHub();
    return true;
  }

  function handleFloorSwitchAction(zone, hooks) {
    if (!zone || !zone.isCastleInterior) return false;
    const rk = zone.regionKey;
    const curFloor = zone.castleFloor || 1;
    const maxUnlocked = getHighestUnlockedFloor(rk);
    const isEn = lang() === 'en';
    if (maxUnlocked <= 1) {
      if (hooks && hooks.showToast) {
        hooks.showToast(
          isEn ? '🪜 Citadel Elevator (Floor 1/3)' : '🪜 Thang Tháp Boss (Tầng 1/3)',
          isEn ? 'Defeat Floor 1 Boss to unlock Floor 2 & Floor 3!' : 'Hạ Boss Tầng 1 để mở khóa Tầng 2 và Tầng 3!'
        );
      }
      return true;
    }
    const nextFloor = curFloor >= maxUnlocked ? 1 : (curFloor + 1);
    if (hooks && hooks.onEnterCastleFloor) {
      hooks.onEnterCastleFloor(rk, nextFloor);
    }
    return true;
  }

  window.CASTLE_INTERIORS = {
    CASTLE_KEY_MAP,
    FLOOR_SPECS,
    HERO_RENDER_SCALE,
    CASTLE_SPEED_MUL,
    HALL_ZOOM,
    ARENA_ZOOM,
    getFloorBounds,
    getFloorTitle,
    isFloorBossDefeated,
    getHighestUnlockedFloor,
    gridToUV,
    uvToGrid,
    isCastleFloor,
    isInBossArena,
    getRecommendedZoom,
    getCameraTarget,
    buildCastleInterior,
    renderBackground,
    enforceArenaSeal,
    handlePortalAction,
    handleFloorSwitchAction
  };
})();
