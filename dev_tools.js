(() => {
  'use strict';

  /**
   * DEV TOOLS: FULL-MAP 60 FPS OVERVIEW LOD & MULTI-MODE TELEPORT (dev_tools.js)
   * - Hotkey [F4]: Open/Close bilingual (VI/EN) Dev Teleport & Zoom Panel.
   * - Hotkey [0]: Instant toggle between Normal Zoom (1.05x) and Full-Map Fit Zoom.
   * - Multi-tier LOD when cam.zoom < 0.42:
   *   Bakes a single 512x512 isometric terrain + road + forest-canopy canvas ONCE per zone
   *   and draws all buildings, Town Center, Boss Fortress, 4 Waystones & Hero beacon at locked 60 FPS!
   * - 3 Teleport Modes (always snaps to nearest walkable tile via spiral search -> NEVER stuck!):
   *   1) Full Map [Tab]: Shift + Left-Click OR Double-Click anywhere on the map.
   *   2) Overworld Canvas: Alt + Left-Click (or Left-Click when Click-TP toggle is ON).
   *   3) [F4] Dev Panel: Spawn, Town Center, Boss Fortress, Boss Hall, 4 Waystones, 4 Borders, Custom (tx,ty), 6 Biomes.
   */

  const OVERVIEW_ZOOM_THRESHOLD = 0.42;
  const BIOME_LIST = [
    { key: 'MEADOW',  vi: 'Thảo Nguyên',  en: 'Central Meadow' },
    { key: 'WOODS',   vi: 'Rừng Ngọc',    en: 'Emerald Woods' },
    { key: 'CYBER',   vi: 'Đô Thị Neon',  en: 'Neon Metropolis' },
    { key: 'PYRAMID', vi: 'Kim Tự Tháp',  en: 'Sunken Pyramid' },
    { key: 'FROST',   vi: 'Thành Băng',   en: 'Frost Citadel' },
    { key: 'FOUNDRY', vi: 'Lò Cao Sắt',   en: 'Iron Foundry' }
  ];

  const state = {
    open: false,
    activeTab: 'hero',
    clickTpEnabled: false,
    isOverviewZoom: false,
    savedNormalZoom: 1.05,
    hooks: {}
  };

  let panelEl = null;

  function lang() {
    return (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
  }
  function tr(vi, en) { return lang() === 'en' ? en : vi; }

  // =========================================================================
  // 1. MIN FULL-MAP FIT ZOOM CALCULATION
  // =========================================================================
  function getMinFullMapZoom(zone, canvas) {
    const N = (zone && zone.size) ? zone.size : 1568;
    const b = (zone && !zone.isCave && !zone.isInterior && zone.bounds) ? zone.bounds : { x0: 0, x1: N, y0: 0, y1: N };
    const bw = b.x1 - b.x0, bh = b.y1 - b.y0;
    const cw = (canvas && canvas.width) ? canvas.width : window.innerWidth;
    const ch = (canvas && canvas.height) ? canvas.height : window.innerHeight;
    const spanW = (bw + bh) * 16;
    const spanH = (bw + bh) * 8;
    const fitW = (cw * 0.94) / Math.max(1, spanW);
    const fitH = (ch * 0.90) / Math.max(1, spanH);
    return Math.max(0.020, Math.min(0.055, fitW, fitH));
  }

  function isOverviewMode(zone, zoom) {
    return !!(zone && !zone.isInterior && !zone.isCave && zoom < OVERVIEW_ZOOM_THRESHOLD);
  }

  // =========================================================================
  // 2. SAFE WALKABLE TELEPORT (NEVER STUCK IN WALLS / WATER / LAVA / BORDER!)
  // =========================================================================
  function findNearestWalkable(zone, rawGx, rawGy, zoneWalkable) {
    const N = zone.size || 1568;
    const b = (!zone.isInterior && !zone.isCave && zone.bounds) ? zone.bounds : { x0: 0, x1: N, y0: 0, y1: N };
    const pad = (zone.isInterior || zone.isCave) ? 2 : 18;
    const gx0 = Math.max(b.x0 + pad, Math.min(b.x1 - pad - 1, Math.round(rawGx)));
    const gy0 = Math.max(b.y0 + pad, Math.min(b.y1 - pad - 1, Math.round(rawGy)));
    const check = (tx, ty) => {
      if (tx < b.x0 + pad || ty < b.y0 + pad || tx >= b.x1 - pad || ty >= b.y1 - pad) return false;
      if (typeof zoneWalkable === 'function') return !!zoneWalkable(zone, tx, ty);
      return (zone.flags && (zone.flags[tx * N + ty] & 1) !== 0);
    };
    if (check(gx0, gy0)) return { gx: gx0, gy: gy0, adjusted: false };
    for (let r = 1; r <= 48; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dy = -r; dy <= r; dy++) {
          if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
          const nx = gx0 + dx, ny = gy0 + dy;
          if (check(nx, ny)) return { gx: nx, gy: ny, adjusted: true };
        }
      }
    }
    return { gx: zone.spawn ? zone.spawn.gx : Math.floor(N / 2), gy: zone.spawn ? zone.spawn.gy : Math.floor(N / 2), adjusted: true };
  }

  function safeTeleport(rawGx, rawGy, label = '') {
    const zone = state.hooks.getZone ? state.hooks.getZone() : null;
    const hero = state.hooks.getHero ? state.hooks.getHero() : null;
    if (!zone || !hero) return false;
    const dest = findNearestWalkable(zone, rawGx, rawGy, state.hooks.zoneWalkable);
    hero.gx = dest.gx;
    hero.gy = dest.gy;
    if (Array.isArray(hero.path)) hero.path.length = 0;
    hero.moving = false;
    if (state.hooks.snapCameraToHero) state.hooks.snapCameraToHero();
    if (window.WORLD_FOG && window.WORLD_FOG.revealAround) {
      window.WORLD_FOG.revealAround(zone, dest.gx, dest.gy, 18);
    }
    if (window.MINIMAP_RADAR && window.MINIMAP_RADAR.revealAround) {
      window.MINIMAP_RADAR.revealAround(zone, dest.gx, dest.gy, 22);
    }
    if (window.AudioSFX) window.AudioSFX.play('pickup');
    if (state.hooks.showToast) {
      const title = label || tr('⚡ Dev Teleport', '⚡ Dev Teleport');
      const msg = tr(
        `Đã dịch chuyển tới (${dest.gx}, ${dest.gy})${dest.adjusted ? ' (tự tránh vật cản)' : ''}`,
        `Teleported to (${dest.gx}, ${dest.gy})${dest.adjusted ? ' (snapped to walkable)' : ''}`
      );
      state.hooks.showToast(title, msg);
    }
    if (state.open) renderPanel();
    return true;
  }

  // =========================================================================
  // 3. 60 FPS FULL-MAP OVERVIEW LOD RENDERER (cam.zoom < 0.42)
  // =========================================================================
  function packHex(hex) {
    const n = parseInt(hex.slice(1), 16);
    return (255 << 24) | ((n & 255) << 16) | (((n >> 8) & 255) << 8) | ((n >> 16) & 255);
  }

  function bakeOverviewCanvas(zone, T) {
    const N = zone.size || 1568;
    const b = (!zone.isCave && !zone.isInterior && zone.bounds) ? zone.bounds : { x0: 0, x1: N, y0: 0, y1: N };
    const bw = Math.max(1, b.x1 - b.x0), bh = Math.max(1, b.y1 - b.y0);
    const szW = Math.max(128, Math.round((bw / Math.max(bw, bh)) * 420));
    const szH = Math.max(128, Math.round((bh / Math.max(bw, bh)) * 420));
    const c = document.createElement('canvas');
    c.width = szW; c.height = szH;
    c._bounds = b;
    const g = c.getContext('2d');
    const rk = zone.regionKey || zone.key;

    const baseCols = {
      MEADOW: '#52a357', WOODS: '#2b6a42', CYBER: '#221c44',
      PYRAMID: '#d9a95c', FROST: '#c4e4f7', FOUNDRY: '#43383e'
    };
    const roadCols = {
      MEADOW: '#d6c198', WOODS: '#b59264', CYBER: '#38f8ff',
      PYRAMID: '#f2d08a', FROST: '#8ebad4', FOUNDRY: '#8f848c'
    };
    const forestCols = {
      MEADOW: '#2b6f35', WOODS: '#184429', CYBER: '#3c2a78',
      PYRAMID: '#8a9c46', FROST: '#5b8aa8', FOUNDRY: '#2a2226'
    };
    const borderCols = {
      MEADOW: '#2c4a34', WOODS: '#142e1e', CYBER: '#110d24',
      PYRAMID: '#8c5330', FROST: '#5b7a99', FOUNDRY: '#211618'
    };
    const pBase   = packHex(baseCols[rk] || '#52a357');
    const pRoad   = packHex(roadCols[rk] || '#d6c198');
    const pBorder = packHex(borderCols[rk] || '#1e1b2e');
    const pWater  = packHex('#2486d1');
    const pLava   = packHex('#ff5a1f');
    const pIce    = packHex('#82ecff');
    const roadSet = new Set([
      T.DIRT_PATH, T.STONE_PLAZA, T.ROAD_CYBER, T.SAND_BRICK,
      T.BRIDGE, T.IRON_BRIDGE, T.WOOD_BRIDGE, T.CYBER_BRIDGE, T.RAIL_FLOOR
    ].filter((v) => v != null));

    const imgData = g.createImageData(szW, szH);
    const u32 = new Uint32Array(imgData.data.buffer);
    const stepX = bw / szW, stepY = bh / szH;

    // 1) Terrain, Water, Lava, Roads, Border Belt via direct Uint32Array (<2ms!)
    for (let py = 0; py < szH; py++) {
      const gy = Math.min(N - 1, (b.y0 + py * stepY) | 0);
      const rowOff = py * szW;
      for (let px = 0; px < szW; px++) {
        const gx = Math.min(N - 1, (b.x0 + px * stepX) | 0);
        const tid = zone.tiles[gx * N + gy];
        if (tid === T.VOID) { u32[rowOff + px] = pBorder; continue; }
        if (gx < b.x0 + 16 || gy < b.y0 + 16 || gx >= b.x1 - 16 || gy >= b.y1 - 16) u32[rowOff + px] = pBorder;
        else if (tid === T.WATER_CLEAR || tid === T.CYBER_WATER) u32[rowOff + px] = pWater;
        else if (tid === T.LAVA) u32[rowOff + px] = pLava;
        else if (tid === T.ICE_SLIP) u32[rowOff + px] = pIce;
        else if (roadSet.has(tid)) u32[rowOff + px] = pRoad;
        else u32[rowOff + px] = pBase;
      }
    }
    g.putImageData(imgData, 0, 0);

    // 2) Lightweight Forest Canopy Clusters (1 circle per forested chunk -> ZERO per-tree draw calls!)
    g.fillStyle = forestCols[rk] || '#2b6f35';
    g.globalAlpha = 0.62;
    if (zone.propChunks) {
      for (let ci = 0; ci < zone.propChunks.length; ci++) {
        const ch = zone.propChunks[ci];
        if (!ch || !ch.length) continue;
        let treeCnt = 0, sumX = 0, sumY = 0;
        for (let i = 0; i < ch.length; i++) {
          const p = ch[i];
          if (p && p.choppable && !p.chopped && !p.isBush) {
            treeCnt++;
            sumX += p.gx;
            sumY += p.gy;
          }
        }
        if (treeCnt >= 2) {
          const cx = ((sumX / treeCnt) - b.x0) / stepX;
          const cy = ((sumY / treeCnt) - b.y0) / stepY;
          const rad = Math.min(6, 2.2 + Math.sqrt(treeCnt) * 0.7);
          g.beginPath();
          g.arc(cx, cy, rad, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
    g.globalAlpha = 1;

    zone._overviewCanvas = c;
    return c;
  }

  function renderFullMapOverview(ctx, zone, hero, T, gridToWorld, getGroundScreenY, LAND_ELEV, now, cam) {
    const N = zone.size || 640;
    const ov = zone._overviewCanvas || bakeOverviewCanvas(zone, T);

    // 1) Draw entire 640x640 isometric ground + roads + forest canopy in ONE GPU drawImage call!
    // Affine map from (px, py) in [0..512]^2 to isometric world (wx, wy):
    //   gx = px * (N / 512), gy = py * (N / 512)
    //   wx = (gx - gy) * 16 = px * s * 16 - py * s * 16
    //   wy = (gx + gy) * 8 - LAND_ELEV = px * s * 8 + py * s * 8 - LAND_ELEV
    const ob = ov._bounds || { x0: 0, x1: N, y0: 0, y1: N };
    const sx = (ob.x1 - ob.x0) / ov.width;
    const sy = (ob.y1 - ob.y0) / ov.height;
    const origWX = (ob.x0 - ob.y0) * 16;
    const origWY = (ob.x0 + ob.y0) * 8 - LAND_ELEV;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.transform(16 * sx, 8 * sx, -16 * sy, 8 * sy, origWX, origWY);
    ctx.drawImage(ov, 0, 0);
    ctx.restore();

    // 2) Draw ALL Buildings (Town Buildings, Town Center, Colossal Boss Fortress) crisply!
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const drawStruct = (p) => {
      if (!p || p._removed || !p.sprite || !(p.sprite.width > 0)) return;
      const wx = (p.gx - p.gy) * 16;
      const groundY = (p.gx + p.gy) * 8 - LAND_ELEV;
      const bDraw = (!p.isMegaLandmark && window.BUILDINGS_GEOMETRY && window.BUILDINGS_GEOMETRY.computeBuildingDrawPos)
        ? window.BUILDINGS_GEOMETRY.computeBuildingDrawPos(p, p.sprite, wx, groundY)
        : null;
      if (bDraw) {
        ctx.drawImage(p.sprite, Math.round(bDraw.drawX), Math.round(bDraw.drawY), bDraw.drawW, bDraw.drawH);
      } else if (p.sprite._drawW && p.sprite._drawH) {
        ctx.drawImage(p.sprite, Math.round(wx - p.ox), Math.round(groundY - p.oy), p.sprite._drawW, p.sprite._drawH);
      } else {
        ctx.drawImage(p.sprite, Math.round(wx - p.ox), Math.round(groundY - p.oy));
      }
    };

    if (zone.propChunks) {
      for (let ci = 0; ci < zone.propChunks.length; ci++) {
        const ch = zone.propChunks[ci];
        if (!ch || !ch.length) continue;
        for (let i = 0; i < ch.length; i++) {
          const p = ch[i];
          if (p && !p.isMegaLandmark && (p._isBuilding || p.isTownCenter || p.buildingKey || p.meadowKey)) {
            drawStruct(p);
          }
        }
      }
    }
    if (zone.megaLandmarks) {
      for (let i = 0; i < zone.megaLandmarks.length; i++) drawStruct(zone.megaLandmarks[i]);
    }
    ctx.restore();

    // 3) Crisp Scale-Compensated Overview Markers: Boss Fortress, Town Center, 4 Waystones & Hero!
    const invZ = 1 / Math.max(0.03, cam.zoom);
    const drawBadge = (gx, gy, text, bg, fg, iconDot) => {
      const wx = (gx - gy) * 16;
      const wy = (gx + gy) * 8 - LAND_ELEV;
      ctx.save();
      ctx.translate(wx, wy);
      ctx.scale(invZ, invZ);
      // Glowing pin circle
      ctx.fillStyle = '#110e1c';
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = iconDot;
      ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, Math.PI * 2); ctx.fill();
      // Label pill above pin
      if (text) {
        ctx.font = 'bold 11px Consolas, monospace';
        const tw = Math.ceil(ctx.measureText(text).width) + 12;
        ctx.fillStyle = bg;
        ctx.strokeStyle = iconDot;
        ctx.lineWidth = 1.5;
        ctx.fillRect(-tw / 2, -26, tw, 17);
        ctx.strokeRect(-tw / 2, -26, tw, 17);
        ctx.fillStyle = fg;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, 0, -17.5);
      }
      ctx.restore();
    };

    const rk = zone.regionKey || zone.key;
    const tc = zone.townCenter || { gx: Math.floor(N / 2), gy: Math.floor(N / 2) };
    // Town Center marker
    drawBadge(tc.gx, tc.gy, tr('🏛 Trung Tâm', '🏛 Town Center'), 'rgba(20,17,32,0.88)', '#ffe6a3', '#ffd166');
    // 6 Corridor World Events markers
    if (window.WORLD_EVENTS && window.WORLD_EVENTS.getEventDefs) {
      for (const ev of window.WORLD_EVENTS.getEventDefs(rk)) {
        drawBadge(ev.gx, ev.gy, `${ev.icon} ${lang() === 'en' ? ev.en : ev.vi}`, 'rgba(18,14,32,0.86)', ev.color || '#ffe082', ev.color || '#ffe082');
      }
    }
    // Boss Fortress marker
    const rc = window.WORLD_BORDERS && window.WORLD_BORDERS.ROYAL_CITADEL_POS && window.WORLD_BORDERS.ROYAL_CITADEL_POS[rk];
    if (rc) {
      drawBadge(rc.gx, rc.gy, tr(`👑 ${rc.vi}`, `👑 ${rc.en}`), 'rgba(42,14,24,0.92)', '#ffd2d9', '#ff4d6d');
    }
    // 4 Waystones
    const wsList = zone.fixedWaystones || (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.getWaystones && window.ADVENTURE_WORLD.getWaystones(rk)) || [];
    for (const ws of wsList) {
      drawBadge(ws.gx, ws.gy, `❖ ${lang() === 'en' ? (ws.en || ws.vi) : (ws.vi || ws.en)}`, 'rgba(14,26,38,0.86)', '#b4f8ff', '#38f8ff');
    }
    // Pulsing Hero beacon
    if (hero) {
      const wx = (hero.gx - hero.gy) * 16;
      const wy = (hero.gx + hero.gy) * 8 - LAND_ELEV;
      const pulse = 1 + 0.25 * Math.sin(now * 0.008);
      ctx.save();
      ctx.translate(wx, wy);
      ctx.scale(invZ, invZ);
      ctx.strokeStyle = 'rgba(123, 232, 86, 0.85)';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, 12 * pulse, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#110e1c';
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7be856';
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
      ctx.font = 'bold 11px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#c8ffb0';
      ctx.fillText('HERO', 0, -14);
      ctx.restore();
    }
  }

  // =========================================================================
  // 4. [0] TOGGLE NORMAL <-> FULL-MAP FIT ZOOM
  // =========================================================================
  function toggleFullMapZoom() {
    const zone = state.hooks.getZone ? state.hooks.getZone() : null;
    const cam = state.hooks.getCam ? state.hooks.getCam() : null;
    const canvas = state.hooks.getCanvas ? state.hooks.getCanvas() : null;
    if (!zone || !cam || zone.isInterior || zone.isCave) return false;

    const minZ = getMinFullMapZoom(zone, canvas);
    if (cam.userBaseZoom < OVERVIEW_ZOOM_THRESHOLD) {
      const restoreZ = Math.max(0.85, Math.min(1.6, state.savedNormalZoom || 1.05));
      cam.userBaseZoom = restoreZ;
      cam.targetZoom = restoreZ;
      cam.zoom = restoreZ;
      state.isOverviewZoom = false;
      if (state.hooks.snapCameraToHero) state.hooks.snapCameraToHero();
      if (state.hooks.showToast) state.hooks.showToast(tr('🔍 Zoom Thường', '🔍 Normal Zoom'), `${restoreZ.toFixed(2)}×`);
    } else {
      state.savedNormalZoom = cam.userBaseZoom || 1.05;
      cam.userBaseZoom = minZ;
      cam.targetZoom = minZ;
      cam.zoom = minZ;
      const b = (!zone.isCave && !zone.isInterior && zone.bounds) ? zone.bounds : { x0: 0, x1: zone.size || 1568, y0: 0, y1: zone.size || 1568 };
      const midX = (b.x0 + b.x1) * 0.5, midY = (b.y0 + b.y1) * 0.5;
      cam.x = cam.targetX = (midX - midY) * 16;
      cam.y = cam.targetY = (midX + midY) * 8 - 5;
      state.isOverviewZoom = true;
      if (state.hooks.showToast) state.hooks.showToast(tr('🗺 Zoom Full Map (60 FPS LOD)', '🗺 Full-Map Fit (60 FPS LOD)'), tr('Alt+Click để Teleport • Bấm [0] để quay lại', 'Alt+Click to Teleport • Press [0] to return'));
    }
    if (state.open) renderPanel();
    return true;
  }

  // =========================================================================
  // 5. [F4] DEV CONSOLE v16 — CLEAN 4-TAB OBSIDIAN/BRASS UI
  // =========================================================================
  const ALL_WEAPON_IDS = [
    'wooden_sword', 'stone_sword', 'iron_sword', 'wind_twinblades', 'moss_greatmaul', 'aetherion_blades', 'elder_vinebow', 'spore_staff', 'yggdrathor_scepter', 'anubis_spear', 'desert_chakram', 'ra_amon_scythe', 'starlight_greatsword', 'nebula_scythe', 'blackhole_lance', 'celestial_claymore', 'aeternus_eclipse',
    'emerald_glaive', 'verdant_reaper',
    'solar_blade', 'eclipse_scimitar',
    'crystal_sword', 'frost_battleaxe',
    'magma_hammer', 'supernova_cleaver',
    'neon_katana', 'singularity_edge'
  ];
  const ALL_TOOL_IDS = ['wooden_axe', 'stone_axe', 'iron_axe', 'torch', 'brass_lantern'];
  const ALL_ARMOR_IDS = ['iron_helmet', 'iron_armor', 'iron_leggings', 'swift_boots', 'crystal_shield', 'boss_crown'];
  const ALL_MAT_IDS = [
    'stick', 'fiber', 'stone', 'oak_wood', 'woods_log', 'palm_wood',
    'frost_pine', 'charred_wood', 'holo_timber', 'iron_ore',
    'glow_shroom', 'resin', 'desert_amber', 'ice_shard', 'neon_core',
    'starlight_dust', 'ancient_relic', 'upgrade_stone'
  ];

  function ensureBagCap32() {
    if (window.RPG_SYSTEMS && window.RPG_SYSTEMS.state && window.RPG_SYSTEMS.state.shopItems) {
      window.RPG_SYSTEMS.state.shopItems.bag_expand = true;
      if (window.RPG_SYSTEMS.save) window.RPG_SYSTEMS.save();
    }
  }

  function ensurePanel() {
    if (panelEl) return panelEl;
    const style = document.createElement('style');
    style.textContent = `
      #dev-tools-panel {
        position: fixed; top: 54px; right: 14px; width: 392px; max-width: calc(100vw - 24px);
        max-height: calc(100vh - 118px); display: none; flex-direction: column;
        z-index: 9500; overflow: hidden;
        background: linear-gradient(180deg, rgba(22, 19, 34, 0.97) 0%, rgba(13, 11, 22, 0.98) 100%);
        border: 2px solid #d6a25e;
        box-shadow: 0 0 0 2px #090710, 0 18px 42px rgba(0, 0, 0, 0.82);
        border-radius: 10px; color: #f5ebd4;
        font-family: 'Segoe UI', system-ui, Consolas, monospace;
      }
      #dev-tools-panel.open { display: flex; }

      .dt-head {
        display: flex; align-items: center; justify-content: space-between;
        padding: 10px 13px;
        background: linear-gradient(180deg, rgba(46, 36, 26, 0.92), rgba(24, 20, 36, 0.96));
        border-bottom: 1px solid rgba(214, 162, 94, 0.42);
      }
      .dt-title { color: #ffe08a; font-size: 13px; font-weight: 800; letter-spacing: 0.5px; display: flex; align-items: center; gap: 6px; }
      .dt-ver { font-size: 9.5px; padding: 1px 6px; border-radius: 999px; background: rgba(94, 242, 255, 0.14); border: 1px solid rgba(94, 242, 255, 0.45); color: #8af6ff; }
      .dt-close {
        background: #2b223b; border: 1px solid rgba(255, 115, 130, 0.5); color: #ffb8c0;
        cursor: pointer; padding: 3px 9px; border-radius: 6px; font-size: 12px; font-weight: 800;
      }
      .dt-close:hover { background: #4a2330; color: #fff; }

      .dt-status-bar {
        display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px;
        padding: 7px 11px; background: rgba(9, 8, 16, 0.72);
        border-bottom: 1px solid rgba(255, 255, 255, 0.07);
        font-size: 10.5px; font-family: Consolas, monospace;
      }
      .dt-stat-pill {
        background: rgba(30, 26, 48, 0.75); border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 5px; padding: 3px 5px; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      .dt-stat-pill span { color: #8c96b8; font-size: 9px; display: block; line-height: 1.1; }
      .dt-stat-pill b { color: #67f3ff; font-size: 11px; }

      .dt-tabs {
        display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px;
        padding: 7px 10px; background: rgba(16, 14, 28, 0.9);
        border-bottom: 1px solid rgba(214, 162, 94, 0.25);
      }
      .dt-tab {
        background: #1d1930; border: 1px solid rgba(130, 120, 165, 0.35);
        color: #b7c0dc; padding: 6px 4px; border-radius: 6px; cursor: pointer;
        font-size: 11px; font-weight: 700; text-align: center; transition: all 0.12s;
      }
      .dt-tab:hover { border-color: #d6a25e; color: #fff; }
      .dt-tab.active {
        background: linear-gradient(180deg, #4b3820, #2c2012);
        border-color: #ffd478; color: #ffe8a6;
        box-shadow: 0 0 10px rgba(255, 208, 102, 0.22);
      }

      .dt-body {
        padding: 10px 12px 12px; overflow-y: auto; flex: 1; min-height: 0;
      }
      .dt-card {
        background: rgba(25, 22, 40, 0.72); border: 1px solid rgba(214, 162, 94, 0.22);
        border-radius: 8px; padding: 8px 9px; margin-bottom: 9px;
      }
      .dt-card:last-child { margin-bottom: 0; }
      .dt-sec {
        color: #e6ba73; font-size: 10.5px; font-weight: 800; text-transform: uppercase;
        letter-spacing: 0.6px; margin: 0 0 6px; display: flex; justify-content: space-between; align-items: center;
      }
      .dt-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
      .dt-grid3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 5px; }
      .dt-grid4 { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 5px; }

      .dt-btn {
        background: linear-gradient(180deg, #2a2440, #1e1930);
        border: 1px solid #4e4470; color: #f3ead8;
        padding: 7px 8px; border-radius: 6px; cursor: pointer;
        font-size: 11.5px; font-weight: 700; text-align: left;
        white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
        transition: transform 0.1s, border-color 0.12s, background 0.12s;
      }
      .dt-btn:hover { background: #393059; border-color: #ffd166; color: #fff; transform: translateY(-1px); }
      .dt-btn:active { transform: translateY(0); }
      .dt-btn.center { text-align: center; }
      .dt-btn.span2 { grid-column: span 2; }
      .dt-btn.gold { background: linear-gradient(180deg, #5e4219, #3c2910); border-color: #f3c46b; color: #fff2c4; }
      .dt-btn.on { background: linear-gradient(180deg, #244b38, #163024); border-color: #52e89c; color: #d6ffea; }
      .dt-btn.boss { background: linear-gradient(180deg, #4f1d2c, #31121c); border-color: #ff5d7a; color: #ffd9e0; }
      .dt-btn.ws { background: linear-gradient(180deg, #17364a, #0f2433); border-color: #46e8ff; color: #d1fbff; }
      .dt-btn.dim { opacity: 0.62; }

      .dt-coord { display: flex; gap: 6px; align-items: center; }
      .dt-inp {
        width: 78px; background: #100d1c; border: 1px solid #594a75; color: #5ef2ff;
        padding: 6px 8px; border-radius: 6px; font: 700 12px Consolas, monospace;
      }
      .dt-hint { font-size: 10.5px; color: #9ea8c9; line-height: 1.45; margin-top: 6px; }
    `;
    document.head.appendChild(style);

    panelEl = document.createElement('div');
    panelEl.id = 'dev-tools-panel';
    panelEl.addEventListener('wheel', (e) => e.stopPropagation());
    panelEl.addEventListener('mousedown', (e) => e.stopPropagation());
    panelEl.addEventListener('click', (e) => e.stopPropagation());
    document.body.appendChild(panelEl);
    return panelEl;
  }

  function renderPanel() {
    const el = ensurePanel();
    const zone = state.hooks.getZone ? state.hooks.getZone() : null;
    const hero = state.hooks.getHero ? state.hooks.getHero() : null;
    const cam = state.hooks.getCam ? state.hooks.getCam() : null;
    const rk = zone ? (zone.regionKey || zone.key) : 'MEADOW';
    const N = (zone && zone.size) || 1568;
    const b = (zone && !zone.isCave && !zone.isInterior && zone.bounds) ? zone.bounds : { x0: 0, x1: N, y0: 0, y1: N };
    const tc = (zone && zone.townCenter) || { gx: Math.floor((b.x0 + b.x1) / 2), gy: Math.floor((b.y0 + b.y1) / 2) };
    const C = tc.gx;
    const rc = window.WORLD_BORDERS && window.WORLD_BORDERS.ROYAL_CITADEL_POS && window.WORLD_BORDERS.ROYAL_CITADEL_POS[rk];
    const lmEnt = zone && zone.enterables && zone.enterables.find((e) => e.poiType === 'landmark');
    const wsList = (zone && zone._fixedWaystones) || (zone && zone.fixedWaystones) || (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.getWaystones && window.ADVENTURE_WORLD.getWaystones(rk)) || [];
    const evList = (window.WORLD_EVENTS && window.WORLD_EVENTS.getEventDefs) ? window.WORLD_EVENTS.getEventDefs(rk) : [];

    const curZ = cam ? cam.zoom.toFixed(2) : '1.05';
    const heroCoord = hero ? `${Math.round(hero.gx)},${Math.round(hero.gy)}` : '0,0';
    const curLv = (window.LEVEL_SYSTEM && window.LEVEL_SYSTEM.state) ? window.LEVEL_SYSTEM.state.level : 1;
    const curTime = (window.ATMOSPHERE && window.ATMOSPHERE.getTimeString) ? window.ATMOSPHERE.getTimeString() : '12:00';
    const mobCnt = (zone && window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.getZoneData)
      ? ((window.ADVENTURE_WORLD.getZoneData(zone) || {}).monsters || []).length
      : 0;

    const devKey = (window.KEYBINDS && window.KEYBINDS.getLabel) ? window.KEYBINDS.getLabel('devPanel') : 'F4';
    const zKey = (window.KEYBINDS && window.KEYBINDS.getLabel) ? window.KEYBINDS.getLabel('zoomFullMap') : '0';
    const godOn = !!(window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.state && window.SURVIVAL_REBUILD.state.godMode);
    const freezeOn = !!(window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.state && window.ADVENTURE_WORLD.state.freezeMobs);
    const unlockSk = !!(window.HERO_SKILLS && window.HERO_SKILLS.state && window.HERO_SKILLS.state.devUnlockAll);
    const noCd = !!(window.HERO_SKILLS && window.HERO_SKILLS.state && window.HERO_SKILLS.state.noCdInfMana);
    const tutOn = !!(window.TUTORIAL_SYSTEM && window.TUTORIAL_SYSTEM.isActive && window.TUTORIAL_SYSTEM.isActive());
    const timePaused = !!(window.ATMOSPHERE && window.ATMOSPHERE.worldTime && window.ATMOSPHERE.worldTime.paused);

    let tabBody = '';
    if (state.activeTab === 'hero') {
      tabBody = `
        <div class="dt-card">
          <div class="dt-sec"><span>🗡 Vũ Khí, Trang Bị & Nguyên Liệu</span></div>
          <div class="dt-grid">
            <button class="dt-btn gold span2" id="dt-unlock-weapons">🗡 ${tr('Unlock Full Vũ Khí (13 Vũ Khí + 3 Rìu + Đèn)', 'Unlock ALL Weapons (13 Weapons + 3 Axes + Lantern)')}</button>
            <button class="dt-btn on" id="dt-dev-give-gear">🛡 ${tr('Full Giáp, Khiên & Bình', 'Full Armor, Shield & Pots')}</button>
            <button class="dt-btn ws" id="dt-give-mats">📦 ${tr('+50 Full Nguyên Liệu', '+50 All Materials')}</button>
          </div>
        </div>

        <div class="dt-card">
          <div class="dt-sec"><span>👑 Cấp Độ (Cap LV.500) & Thiên Phú</span><span>LV.${curLv}/500</span></div>
          <div class="dt-grid">
            <button class="dt-btn gold span2" id="dt-max-lv">👑 ${tr('MAX LEVEL (LV. 500) + Hồi Đầy', 'MAX LEVEL (LV. 500) + Full Heal')}</button>
            <button class="dt-btn" id="dt-add-lv10">⬆ +10 LV</button>
            <button class="dt-btn" id="dt-add-lv50">⬆ +50 LV</button>
            <button class="dt-btn ws" id="dt-add-tp">🌳 ${tr('+50 Điểm Thiên Phú', '+50 Talent Points')}</button>
            <button class="dt-btn" id="dt-reset-lv">↺ ${tr('Reset LV. 1', 'Reset LV. 1')}</button>
          </div>
        </div>

        <div class="dt-card">
          <div class="dt-sec"><span>⚡ Chiến Đấu & Bất Tử</span></div>
          <div class="dt-grid">
            <button class="dt-btn ${godOn ? 'on' : ''}" id="dt-god-mode">🛡 God Mode: <b>${godOn ? 'ON' : 'OFF'}</b></button>
            <button class="dt-btn on" id="dt-full-heal">❤ ${tr('Hồi Đầy HP/MP/STA', 'Full HP/MP/STA')}</button>
            <button class="dt-btn ${unlockSk ? 'on' : ''}" id="dt-dev-unlock-skills">🔓 ${tr('Full 15 Skill', 'All 15 Skills')}: <b>${unlockSk ? 'ON' : 'OFF'}</b></button>
            <button class="dt-btn ${noCd ? 'on' : ''}" id="dt-dev-nocd-mana">⚡ ${tr('0s CD & ∞ MP', '0s CD & ∞ MP')}: <b>${noCd ? 'ON' : 'OFF'}</b></button>
            <button class="dt-btn gold span2" id="dt-add-gold">🪙 ${tr('+100,000 Vàng (Test Shop / Rèn)', '+100,000 Gold (Shop / Forge)')}</button>
          </div>
        </div>
      `;
    } else if (state.activeTab === 'combat') {
      tabBody = `
        <div class="dt-card">
          <div class="dt-sec"><span>👹 Quái Hoang Dã</span><span>${mobCnt} con</span></div>
          <div class="dt-grid">
            <button class="dt-btn boss" id="dt-dev-spawn-mobs">👹 ${tr('Spawn 8 Quái (+Elite)', 'Spawn 8 Mobs (+Elite)')}</button>
            <button class="dt-btn ${freezeOn ? 'on' : ''}" id="dt-freeze-mobs">❄ ${tr('Đóng Băng Quái', 'Freeze Mobs')}: <b>${freezeOn ? 'ON' : 'OFF'}</b></button>
            <button class="dt-btn" id="dt-clear-mobs">🧹 ${tr('Xóa Hết Quái Map', 'Clear All Mobs')}</button>
            <button class="dt-btn ws" id="dt-reset-mobs">🔄 ${tr('Reset Phân Bố Quái', 'Respawn Zone Mobs')}</button>
          </div>
        </div>

        <div class="dt-card">
          <div class="dt-sec"><span>👑 Tháp Boss 3 Tầng & Bù Nhìn</span></div>
          <div class="dt-grid3" style="margin-bottom:6px;">
            <button class="dt-btn boss center" id="dt-hall-f1">🏰 Tầng 1</button>
            <button class="dt-btn boss center" id="dt-hall-f2">🏰 Tầng 2</button>
            <button class="dt-btn gold center" id="dt-hall-f3">👑 Tầng 3</button>
          </div>
          <div class="dt-grid">
            <button class="dt-btn boss" id="dt-dev-respawn-boss">🔄 ${tr('Respawn Boss Dạng 1', 'Respawn Boss F1')}</button>
            <button class="dt-btn boss" id="dt-dev-boss-p2">🔥 ${tr('Ép Phase 2 Ngay', 'Force Phase 2')}</button>
          </div>
          <div class="dt-sec" style="margin-top:8px;"><span>🌌 ${tr('Boss Bí Mật (999Sx • Rìa Meadow)', 'Secret Apex Boss (999Sx)')}</span></div>
          <div class="dt-grid">
            <button class="dt-btn gold span2" id="dt-enter-secret-boss">🌌 ${tr('Vào Thẳng Boss Bí Mật — AETERNUS (999Sx)', 'Enter Secret Boss — AETERNUS (999Sx)')}</button>
            <button class="dt-btn ws" id="dt-tp-secret-shrine">📍 ${tr('TP Khe Nứt Rìa Meadow', 'TP Secret Rift (Meadow)')}</button>
            <button class="dt-btn on" id="dt-unlock-9boss">🔓 ${tr('Mở Khóa 9/9 Boss Tầng', 'Unlock 9/9 Floor Bosses')}</button>
            <button class="dt-btn ws span2" id="dt-dev-dummy">🎯 ${tr('TP Bù Nhìn Tập Luyện / Gọi 3 Dummy', 'TP Training Dummy / 3× Dummies')}</button>
          </div>
        </div>

        <div class="dt-card">
          <div class="dt-sec"><span>📖 Hướng Dẫn Tân Thủ (Tutorial)</span><span>${tutOn ? 'ĐANG BẬT' : 'ĐÃ TẮT'}</span></div>
          <div class="dt-grid">
            <button class="dt-btn ${!tutOn ? 'on' : 'gold'}" id="dt-skip-tut">✅ ${tr('Bỏ Qua Tutorial Ngay', 'Skip Tutorial Now')}</button>
            <button class="dt-btn" id="dt-dev-replay-tut">📖 ${tr('Chạy Lại Tutorial', 'Replay Tutorial')}</button>
          </div>
          <div class="dt-hint">${tr('Khi Tutorial đang bật, xung quanh khu vực tân thủ tự động tắt sạch quái.', 'While Tutorial is active, monsters around the starter area are suppressed.')}</div>
        </div>
      `;
    } else if (state.activeTab === 'map') {
      tabBody = `
        <div class="dt-card">
          <div class="dt-sec"><span>📷 Camera & Bản Đồ</span></div>
          <div class="dt-grid">
            <button class="dt-btn ${cam && cam.userBaseZoom < OVERVIEW_ZOOM_THRESHOLD ? 'on' : ''}" id="dt-zoom-fit">🗺 [${zKey}] ${tr('Zoom Full Map', 'Full-Map Fit')}</button>
            <button class="dt-btn" id="dt-zoom-norm">🔍 ${tr('Zoom Chuẩn 1.05×', 'Reset 1.05×')}</button>
            <button class="dt-btn ${state.clickTpEnabled ? 'on' : ''} span2" id="dt-click-tp">⚡ ${tr('Click-TP Trên Map', 'Canvas Click-TP')}: <b>${state.clickTpEnabled ? 'ON' : 'OFF'}</b> (${tr('hoặc Alt+Click', 'or Alt+Click')})</button>
            <button class="dt-btn ws" id="dt-clear-fog">☀ ${tr('Xóa Sương Mù 100%', 'Reveal 100% Map')}</button>
            <button class="dt-btn ws" id="dt-light-ws">❖ ${tr('Thắp 4 Waystone', 'Light 4 Waystones')}</button>
          </div>
        </div>

        <div class="dt-card">
          <div class="dt-sec"><span>📍 Dịch Chuyển Nhanh</span></div>
          <div class="dt-grid">
            <button class="dt-btn" id="dt-tp-spawn">🚩 ${tr('Điểm Spawn', 'Spawn Point')}</button>
            <button class="dt-btn" id="dt-tp-center">🏛 ${tr('Tòa Trung Tâm', 'Town Center')}</button>
            <button class="dt-btn boss" id="dt-tp-boss">🏰 ${tr('Pháo Đài Boss', 'Boss Fortress')}</button>
            <button class="dt-btn boss" id="dt-tp-hall">⚔ ${tr('Vào Khán Phòng Boss', 'Enter Boss Hall')}</button>
          </div>
          <div class="dt-grid" style="margin-top:6px;">
            ${wsList.slice(0, 6).map((ws, i) => `
              <button class="dt-btn ws" data-ws-idx="${i}" title="(${ws.gx},${ws.gy})">❖ ${lang() === 'en' ? (ws.en || ws.vi) : (ws.vi || ws.en)}</button>
            `).join('')}
          </div>
          ${evList.length ? `<div class="dt-grid" style="margin-top:6px;">
            ${evList.map((ev, i) => `
              <button class="dt-btn gold" data-ev-idx="${i}" title="(${ev.gx},${ev.gy})">${ev.icon} ${lang() === 'en' ? ev.en : ev.vi}</button>
            `).join('')}
          </div>` : ''}
          <div class="dt-grid4" style="margin-top:6px;">
            <button class="dt-btn center" data-corner="${b.x0 + 26},${b.y0 + 26}">↖ NW</button>
            <button class="dt-btn center" data-corner="${b.x1 - 26},${b.y0 + 26}">↗ NE</button>
            <button class="dt-btn center" data-corner="${b.x0 + 26},${b.y1 - 26}">↙ SW</button>
            <button class="dt-btn center" data-corner="${b.x1 - 26},${b.y1 - 26}">↘ SE</button>
          </div>
          <div class="dt-coord" style="margin-top:6px;">
            <input class="dt-inp" id="dt-tx" type="number" value="${hero ? Math.round(hero.gx) : tc.gx}" min="${b.x0 + 18}" max="${b.x1 - 18}" />
            <input class="dt-inp" id="dt-ty" type="number" value="${hero ? Math.round(hero.gy) : tc.gy}" min="${b.y0 + 18}" max="${b.y1 - 18}" />
            <button class="dt-btn gold center" id="dt-tp-custom" style="flex:1;">⚡ TP</button>
          </div>
        </div>

        <div class="dt-card">
          <div class="dt-sec"><span>🏝 Chuyển Nhanh Biome</span></div>
          <div class="dt-grid3">
            ${BIOME_LIST.map((b) => {
              const locked = !!(window.WORLD_HUB && window.WORLD_HUB.isLockedRegion && window.WORLD_HUB.isLockedRegion(b.key));
              return `<button class="dt-btn center ${b.key === rk ? 'gold' : (locked ? 'dim' : '')}" data-biome="${b.key}">${locked ? '🔒 ' : ''}${lang() === 'en' ? b.en.split(' ')[0] : b.vi}</button>`;
            }).join('')}
          </div>
        </div>
      `;
    } else {
      tabBody = `
        <div class="dt-card">
          <div class="dt-sec"><span>🌤 Điều Khiển Thời Gian (Test Quái Đêm)</span><span>${curTime}</span></div>
          <div class="dt-grid">
            <button class="dt-btn" id="dt-time-dawn">🌅 ${tr('Sáng (07:00)', 'Morning (07:00)')}</button>
            <button class="dt-btn gold" id="dt-time-noon">☀ ${tr('Trưa (12:00)', 'Noon (12:00)')}</button>
            <button class="dt-btn" id="dt-time-dusk">🌇 ${tr('Hoàng Hôn (18:00)', 'Dusk (18:00)')}</button>
            <button class="dt-btn boss" id="dt-time-night">🌙 ${tr('Đêm (22:00)', 'Night (22:00)')}</button>
            <button class="dt-btn ${timePaused ? 'on' : ''} span2" id="dt-time-pause">⏸ ${tr('Tạm Dừng Thời Gian', 'Pause Day/Night')}: <b>${timePaused ? 'ON' : 'OFF'}</b></button>
          </div>
          <div class="dt-hint">${tr('Bấm Đêm (22:00) để test ngay quái yếu (Slime...) xuất hiện quanh viền vòng tròn trung tâm!', 'Click Night (22:00) to immediately test weak nocturnal rim mobs around Town Ring!')}</div>
        </div>

        <div class="dt-card">
          <div class="dt-sec"><span>🧰 Mở Nhanh Giao Diện</span></div>
          <div class="dt-grid">
            <button class="dt-btn ws" id="dt-dev-open-craft">⚒ ${tr('Bàn Chế Tạo', 'Crafting Bench')}</button>
            <button class="dt-btn gold" id="dt-open-talent">🌳 ${tr('Cây Thiên Phú [U]', 'Talent Tree [U]')}</button>
            <button class="dt-btn" id="dt-open-codex">📖 ${tr('Bách Khoa [B]', 'Codex [B]')}</button>
            <button class="dt-btn" id="dt-open-quest">📜 ${tr('Nhiệm Vụ [L]', 'Quests [L]')}</button>
            <button class="dt-btn boss" id="dt-v25-blood">🩸 ${tr('Kích Đêm Huyết Nguyệt', 'Blood Moon Event')}</button>
            <button class="dt-btn ws" id="dt-v25-meteor">☄️ ${tr('Kích Mưa Sao Băng', 'Meteor Shower')}</button>
            <button class="dt-btn gold" id="dt-v25-bounty">📜 ${tr('Mở Bảng Truy Nã [N]', 'Open Bounty [N]')}</button>
            <button class="dt-btn on" id="dt-v25-reforge">⚒ ${tr('Mở Tẩy Dòng [G]', 'Open Reforge [G]')}</button>
          </div>
        </div>
      `;
    }

    el.innerHTML = `
      <div class="dt-head">
        <span class="dt-title">🛠 DEV CONSOLE [${devKey}] <span class="dt-ver">v16</span></span>
        <button class="dt-close" id="dt-close-btn">✕</button>
      </div>
      <div class="dt-status-bar">
        <div class="dt-stat-pill"><span>BIOME</span><b>${rk}</b></div>
        <div class="dt-stat-pill"><span>HERO</span><b>LV.${curLv}</b></div>
        <div class="dt-stat-pill"><span>POS</span><b id="dt-pos-val">${heroCoord}</b></div>
        <div class="dt-stat-pill"><span>ZOOM</span><b id="dt-zoom-val">${curZ}×</b></div>
      </div>
      <div class="dt-tabs">
        <button class="dt-tab ${state.activeTab === 'hero' ? 'active' : ''}" data-dt-tab="hero">⚔ Hero</button>
        <button class="dt-tab ${state.activeTab === 'combat' ? 'active' : ''}" data-dt-tab="combat">👹 Quái</button>
        <button class="dt-tab ${state.activeTab === 'map' ? 'active' : ''}" data-dt-tab="map">🗺 Map</button>
        <button class="dt-tab ${state.activeTab === 'world' ? 'active' : ''}" data-dt-tab="world">🌤 Giờ</button>
      </div>
      <div class="dt-body">${tabBody}</div>
    `;

    el.querySelector('#dt-close-btn').onclick = () => setOpen(false);
    el.querySelectorAll('[data-dt-tab]').forEach((t) => {
      t.onclick = () => {
        state.activeTab = t.dataset.dtTab;
        renderPanel();
      };
    });

    const bind = (id, fn) => {
      const b = el.querySelector(id);
      if (b) b.onclick = fn;
    };

    // TAB 1: HERO & GEAR
    bind('#dt-unlock-weapons', () => {
      ensureBagCap32();
      if (state.hooks.addItem) {
        ALL_WEAPON_IDS.forEach((id) => state.hooks.addItem(id, 1));
        ALL_TOOL_IDS.forEach((id) => state.hooks.addItem(id, 1));
      }
      if (state.hooks.showToast) {
        state.hooks.showToast(
          tr('🗡 Đã Mở Khóa Full Vũ Khí & Công Cụ!', '🗡 Unlocked All Weapons & Tools!'),
          tr('Đủ 13 vũ khí (T1→T6) + 3 Rìu + Đuốc/Đèn Lồng (tự mở rộng 32 ô túi)!', 'All 13 weapons (T1–T6) + 3 Axes + Torch/Lantern added!')
        );
      }
      renderPanel();
    });

    bind('#dt-dev-give-gear', () => {
      ensureBagCap32();
      if (state.hooks.addItem) {
        ALL_ARMOR_IDS.forEach((id) => state.hooks.addItem(id, 1));
        ['hp_potion', 'mana_potion', 'stamina_potion', 'herb_soup'].forEach((id) => state.hooks.addItem(id, 15));
      }
      if (state.hooks.showToast) {
        state.hooks.showToast(
          tr('🛡 Đã nhận Full Giáp, Khiên & Bình Hồi!', '🛡 Received Full Armor, Shield & Potions!'),
          tr('Mở Túi Đồ [E] rồi Chuột phải để mặc ngay!', 'Open Bag [E] and Right-Click to equip!')
        );
      }
      renderPanel();
    });

    bind('#dt-give-mats', () => {
      ensureBagCap32();
      if (state.hooks.addItem) {
        ALL_MAT_IDS.forEach((id) => state.hooks.addItem(id, 50));
      }
      if (state.hooks.showToast) state.hooks.showToast('📦 +50 Full Nguyên Liệu', tr('Thoải mái chế tạo & cường hóa mọi món!', 'Ready to craft & forge anything!'));
      renderPanel();
    });

    bind('#dt-max-lv', () => {
      if (window.LEVEL_SYSTEM && window.LEVEL_SYSTEM.setLevel) {
        window.LEVEL_SYSTEM.setLevel(window.LEVEL_SYSTEM.MAX_LEVEL || 500);
      }
      if (state.hooks.showToast) state.hooks.showToast('👑 MAX LEVEL 500!', tr('Đã đạt cấp tối đa LV.500 & +499 Điểm Thiên Phú [U]!', 'Reached Max LV.500 & 499 Talent Points [U]!'));
      renderPanel();
    });

    bind('#dt-add-lv10', () => {
      if (window.LEVEL_SYSTEM && window.LEVEL_SYSTEM.setLevel) {
        window.LEVEL_SYSTEM.setLevel((window.LEVEL_SYSTEM.state.level || 1) + 10);
      }
      renderPanel();
    });

    bind('#dt-add-lv50', () => {
      if (window.LEVEL_SYSTEM && window.LEVEL_SYSTEM.setLevel) {
        window.LEVEL_SYSTEM.setLevel((window.LEVEL_SYSTEM.state.level || 1) + 50);
      }
      renderPanel();
    });

    bind('#dt-reset-lv', () => {
      if (window.LEVEL_SYSTEM && window.LEVEL_SYSTEM.setLevel) {
        window.LEVEL_SYSTEM.setLevel(1, { silent: true });
      }
      renderPanel();
    });

    bind('#dt-add-tp', () => {
      if (window.TALENT_TREE && window.TALENT_TREE.addBonusPoints) {
        window.TALENT_TREE.addBonusPoints(50);
        if (state.hooks.showToast) state.hooks.showToast('🌳 +50 Điểm Thiên Phú', tr('Bấm [U] để nâng Cây Thiên Phú 6 nhánh!', 'Press [U] to spend on the 6-Branch Talent Tree!'));
      }
      renderPanel();
    });

    bind('#dt-add-gold', () => {
      if (window.RPG_SYSTEMS && window.RPG_SYSTEMS.addGold) window.RPG_SYSTEMS.addGold(100000);
      if (state.hooks.showToast) state.hooks.showToast('🪙 +100,000 Vàng', '');
      renderPanel();
    });

    bind('#dt-god-mode', () => {
      if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.state) {
        window.SURVIVAL_REBUILD.state.godMode = !window.SURVIVAL_REBUILD.state.godMode;
        if (window.SURVIVAL_REBUILD.state.godMode) {
          window.SURVIVAL_REBUILD.state.hp = window.SURVIVAL_REBUILD.getMaxHp();
          window.SURVIVAL_REBUILD.state.stamina = window.SURVIVAL_REBUILD.getMaxStamina();
          window.SURVIVAL_REBUILD.state.energy = 100;
        }
        if (state.hooks.showToast) state.hooks.showToast(`🛡 God Mode: ${window.SURVIVAL_REBUILD.state.godMode ? 'ON' : 'OFF'}`, '');
      }
      renderPanel();
    });

    bind('#dt-full-heal', () => {
      if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.state) {
        window.SURVIVAL_REBUILD.state.hp = window.SURVIVAL_REBUILD.getMaxHp();
        window.SURVIVAL_REBUILD.state.stamina = window.SURVIVAL_REBUILD.getMaxStamina();
        window.SURVIVAL_REBUILD.state.energy = 100;
        if (window.SURVIVAL_REBUILD.refreshHud) window.SURVIVAL_REBUILD.refreshHud(true);
      }
      if (window.HERO_SKILLS && window.HERO_SKILLS.state) {
        window.HERO_SKILLS.state.mana = window.HERO_SKILLS.getMaxMana ? window.HERO_SKILLS.getMaxMana() : 100;
      }
      if (state.hooks.showToast) state.hooks.showToast('❤ Đã Hồi Đầy 100%', 'HP • Mana • Thể Lực • Năng Lượng');
      renderPanel();
    });

    bind('#dt-dev-unlock-skills', () => {
      if (window.HERO_SKILLS) window.HERO_SKILLS.toggleDevUnlockAll();
      renderPanel();
    });
    bind('#dt-dev-nocd-mana', () => {
      if (window.HERO_SKILLS) window.HERO_SKILLS.toggleNoCdInfMana();
      renderPanel();
    });

    // TAB 2: COMBAT & BOSS
    bind('#dt-dev-spawn-mobs', () => {
      if (!zone || !hero || !window.ADVENTURE_WORLD || !window.ADVENTURE_WORLD.spawnMobPackNearHero) return;
      const n = window.ADVENTURE_WORLD.spawnMobPackNearHero(zone, hero, 8);
      if (state.hooks.showToast) {
        state.hooks.showToast(
          n > 0 ? tr(`👹 Đã gọi ${n} Quái (gồm 1 Elite)!`, `👹 Spawned ${n} Mobs (incl. 1 Elite)!`)
                : tr('Chỉ gọi được quái ngoài trời!', 'Monsters can only spawn outdoors!'),
          ''
        );
      }
      renderPanel();
    });
    bind('#dt-freeze-mobs', () => {
      if (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.toggleFreezeMonsters) {
        const f = window.ADVENTURE_WORLD.toggleFreezeMonsters();
        if (state.hooks.showToast) state.hooks.showToast(`❄ Đóng Băng Quái: ${f ? 'ON' : 'OFF'}`, '');
      }
      renderPanel();
    });
    bind('#dt-clear-mobs', () => {
      if (zone && window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.clearMonsters) {
        const n = window.ADVENTURE_WORLD.clearMonsters(zone);
        if (state.hooks.showToast) state.hooks.showToast(`🧹 Đã xóa ${n} quái trên map`, '');
      }
      renderPanel();
    });
    bind('#dt-reset-mobs', () => {
      if (zone && window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.resetZoneMonsters) {
        window.ADVENTURE_WORLD.resetZoneMonsters(zone);
        if (state.hooks.showToast) state.hooks.showToast('🔄 Đã tạo lại phân bố quái theo độ sâu rừng!', '');
      }
      renderPanel();
    });
    bind('#dt-hall-f1', () => { if (state.hooks.enterBossHall) { state.hooks.enterBossHall(rk, 1); setOpen(false); } });
    bind('#dt-hall-f2', () => { if (state.hooks.enterBossHall) { state.hooks.enterBossHall(rk, 2); setOpen(false); } });
    bind('#dt-hall-f3', () => { if (state.hooks.enterBossHall) { state.hooks.enterBossHall(rk, 3); setOpen(false); } });
    bind('#dt-dev-respawn-boss', () => {
      if (!zone || !hero || !window.BOSS_SYSTEM || !window.BOSS_SYSTEM.respawnBoss) return;
      const b = window.BOSS_SYSTEM.respawnBoss(zone, hero);
      if (b && state.hooks.showToast) {
        const hpStr = window.BOSS_SYSTEM.formatCompact ? window.BOSS_SYSTEM.formatCompact(b.maxHp) : b.maxHp;
        state.hooks.showToast(tr('🔄 Đã Respawn Boss Dạng 1!', '🔄 Boss Form 1 Respawned!'), `${lang() === 'en' ? b.def.en : b.def.vi} — ${hpStr} HP`);
      }
      renderPanel();
    });
    bind('#dt-enter-secret-boss', () => {
      if (state.hooks.enterSecretBoss) {
        state.hooks.enterSecretBoss();
        setOpen(false);
      }
    });
    bind('#dt-tp-secret-shrine', () => {
      const zNow = state.hooks.getZone ? state.hooks.getZone() : null;
      const curRk = zNow ? (zNow.regionKey || zNow.key) : '';
      const sp = (window.SECRET_BOSS && window.SECRET_BOSS.SHRINE_POS) || { gx: 1054, gy: 1518 };
      if (curRk !== 'MEADOW' && state.hooks.enterBiome) {
        state.hooks.enterBiome('MEADOW');
        setTimeout(() => {
          safeTeleport(sp.gx - 6, sp.gy - 4, tr('🌌 Khe Nứt Vũ Trụ Ẩn (Rìa Đông Nam Meadow)', '🌌 Hidden Astral Rift (Meadow SE Edge)'));
        }, 560);
      } else {
        safeTeleport(sp.gx - 6, sp.gy - 4, tr('🌌 Khe Nứt Vũ Trụ Ẩn (Rìa Đông Nam Meadow)', '🌌 Hidden Astral Rift (Meadow SE Edge)'));
      }
      setOpen(false);
    });
    bind('#dt-unlock-9boss', () => {
      if (window.BOSS_SYSTEM && window.BOSS_SYSTEM.markAll9FloorsDefeated) {
        window.BOSS_SYSTEM.markAll9FloorsDefeated();
        if (state.hooks.showToast) {
          state.hooks.showToast(
            tr('🔓 Đã Mở Khóa 9/9 Boss Tầng!', '🔓 All 9/9 Floor Bosses Unlocked!'),
            tr('Khe Nứt Vũ Trụ ở góc Đông Nam Meadow (1054, 1518) đã mở phong ấn!', 'The Astral Rift at Meadow SE Edge (1054, 1518) is now OPEN!')
          );
        }
      }
    });
    bind('#dt-dev-boss-p2', () => {
      if (!zone || !hero || !window.BOSS_SYSTEM || !window.BOSS_SYSTEM.forcePhase2) return;
      window.BOSS_SYSTEM.forcePhase2(zone, hero);
      renderPanel();
    });
    bind('#dt-dev-dummy', () => {
      if (!zone || !window.TRAINING_DUMMY) return;
      const dummies = window.TRAINING_DUMMY.getDummies ? window.TRAINING_DUMMY.getDummies(zone) : [];
      if (dummies && dummies.length > 0) {
        const d0 = dummies[0];
        const nearHero = hero && Math.hypot(hero.gx - d0.gx, hero.gy - d0.gy) <= 5.0;
        if (nearHero && window.TRAINING_DUMMY.handleInteract) {
          window.TRAINING_DUMMY.handleInteract(zone, hero, { showToast: state.hooks.showToast });
        } else {
          safeTeleport(d0.gx, d0.gy + 2.5, tr('🎯 Bù Nhìn Tập Luyện', '🎯 Training Dummy'));
        }
      }
      renderPanel();
    });
    bind('#dt-skip-tut', () => {
      if (window.TUTORIAL_SYSTEM && window.TUTORIAL_SYSTEM.skip) {
        window.TUTORIAL_SYSTEM.skip();
        if (state.hooks.showToast) state.hooks.showToast('✅ Đã tắt Tutorial', tr('Quái ngoài rừng đã kích hoạt bình thường!', 'Wild monsters are now active!'));
      }
      renderPanel();
    });
    bind('#dt-dev-replay-tut', () => {
      if (window.TUTORIAL_SYSTEM) window.TUTORIAL_SYSTEM.replay();
      setOpen(false);
    });

    // TAB 3: MAP & TELEPORT
    bind('#dt-zoom-fit', () => toggleFullMapZoom());
    bind('#dt-zoom-norm', () => {
      if (cam) { cam.userBaseZoom = 1.05; cam.targetZoom = 1.05; state.isOverviewZoom = false; renderPanel(); }
    });
    bind('#dt-click-tp', () => {
      state.clickTpEnabled = !state.clickTpEnabled;
      renderPanel();
    });
    bind('#dt-clear-fog', () => {
      if (zone && window.MINIMAP_RADAR && window.MINIMAP_RADAR.ensureExplored) {
        const exp = window.MINIMAP_RADAR.ensureExplored(zone);
        if (exp) {
          exp.fill(1);
          window.MINIMAP_RADAR.saveExplored(zone, true);
          if (state.hooks.showToast) state.hooks.showToast('☀ Đã Xóa Sương Mù 100%', tr('Toàn bộ bản đồ hiện tại đã sáng rõ!', 'Entire map revealed!'));
        }
      }
      renderPanel();
    });
    bind('#dt-light-ws', () => {
      if (zone && window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.lightAllWaystones) {
        const c = window.ADVENTURE_WORLD.lightAllWaystones(zone);
        if (state.hooks.showToast) state.hooks.showToast(`❖ Đã thắp sáng ${c} Waystone`, tr('Mở [Tab] để dịch chuyển nhanh!', 'Open [Tab] to Fast Travel!'));
      }
      renderPanel();
    });
    bind('#dt-tp-spawn', () => {
      if (zone && zone.spawn) safeTeleport(zone.spawn.gx, zone.spawn.gy, tr('🚩 Điểm Spawn', '🚩 Spawn Point'));
    });
    bind('#dt-tp-center', () => {
      safeTeleport(tc.gx, tc.gy + 12, tr('🏛 Tòa Trung Tâm', '🏛 Town Center'));
    });
    bind('#dt-tp-boss', () => {
      if (lmEnt) safeTeleport(lmEnt.gx, lmEnt.gy + 2, tr('🏰 Pháo Đài Boss', '🏰 Boss Fortress'));
      else if (rc) safeTeleport(rc.gx, rc.gy + 28, tr('🏰 Pháo Đài Boss', '🏰 Boss Fortress'));
    });
    bind('#dt-tp-hall', () => {
      if (state.hooks.enterBossHall) { state.hooks.enterBossHall(rk); setOpen(false); }
    });
    el.querySelectorAll('[data-ws-idx]').forEach((btn) => {
      btn.onclick = () => {
        const ws = wsList[Number(btn.dataset.wsIdx)];
        if (ws) safeTeleport(ws.gx, ws.gy + 2, `❖ ${lang() === 'en' ? (ws.en || ws.vi) : (ws.vi || ws.en)}`);
      };
    });
    el.querySelectorAll('[data-ev-idx]').forEach((btn) => {
      btn.onclick = () => {
        const ev = evList[Number(btn.dataset.evIdx)];
        if (ev) safeTeleport(ev.gx, ev.gy + 4, `${ev.icon} ${lang() === 'en' ? ev.en : ev.vi}`);
      };
    });
    el.querySelectorAll('[data-corner]').forEach((btn) => {
      btn.onclick = () => {
        const [tx, ty] = btn.dataset.corner.split(',').map(Number);
        safeTeleport(tx, ty, btn.textContent.trim());
      };
    });
    bind('#dt-tp-custom', () => {
      const tx = Number(el.querySelector('#dt-tx').value);
      const ty = Number(el.querySelector('#dt-ty').value);
      if (Number.isFinite(tx) && Number.isFinite(ty)) safeTeleport(tx, ty, tr('⚡ Tọa Độ Tự Do', '⚡ Custom TP'));
    });
    el.querySelectorAll('[data-biome]').forEach((btn) => {
      btn.onclick = () => {
        if (state.hooks.enterBiome) {
          state.hooks.enterBiome(btn.dataset.biome);
          setTimeout(() => { if (state.open) renderPanel(); }, 80);
        }
      };
    });

    // TAB 4: WORLD TIME & SHORTCUTS
    const setHr = (h, lbl) => {
      if (window.ATMOSPHERE && window.ATMOSPHERE.setTime) {
        window.ATMOSPHERE.setTime(h, 0);
        if (state.hooks.showToast) state.hooks.showToast(`🕒 Đã chuyển giờ: ${lbl}`, '');
      }
      renderPanel();
    };
    bind('#dt-time-dawn',  () => setHr(7,  '07:00 Sáng'));
    bind('#dt-time-noon',  () => setHr(12, '12:00 Trưa'));
    bind('#dt-time-dusk',  () => setHr(18, '18:00 Hoàng Hôn'));
    bind('#dt-time-night', () => setHr(22, '22:00 Đêm'));
    bind('#dt-time-pause', () => {
      if (window.ATMOSPHERE && window.ATMOSPHERE.setPaused && window.ATMOSPHERE.worldTime) {
        window.ATMOSPHERE.setPaused(!window.ATMOSPHERE.worldTime.paused);
      }
      renderPanel();
    });
    bind('#dt-dev-open-craft', () => { if (window.CRAFTING) window.CRAFTING.openModal(); setOpen(false); });
    bind('#dt-open-talent', () => { if (window.TALENT_TREE) window.TALENT_TREE.open(); setOpen(false); });
    bind('#dt-open-codex',  () => { if (window.CODEX_INDEX) window.CODEX_INDEX.toggle(); setOpen(false); });
    bind('#dt-open-quest',  () => { if (window.QUEST_SYSTEM) window.QUEST_SYSTEM.toggleModal(); setOpen(false); });
    bind('#dt-v25-blood',   () => { if (window.V24_SYSTEMS) window.V24_SYSTEMS.triggerEvent('blood_moon', 90); setOpen(false); });
    bind('#dt-v25-meteor',  () => { if (window.V24_SYSTEMS) window.V24_SYSTEMS.triggerEvent('meteor_shower', 90); setOpen(false); });
    bind('#dt-v25-bounty',  () => { if (window.V25_OVERHAUL) window.V25_OVERHAUL.openModal('bounty'); setOpen(false); });
    bind('#dt-v25-reforge', () => { if (window.V25_OVERHAUL) window.V25_OVERHAUL.openModal('reforge'); setOpen(false); });
  }

  function setOpen(flag) {
    state.open = !!flag;
    const el = ensurePanel();
    el.classList.toggle('open', state.open);
    if (state.open) renderPanel();
  }

  function toggle() { setOpen(!state.open); }

  function refreshZoomReadout() {
    if (!state.open || !panelEl) return;
    const cam = state.hooks.getCam ? state.hooks.getCam() : null;
    const zEl = panelEl.querySelector('#dt-zoom-val');
    if (cam && zEl) zEl.textContent = `${(cam.targetZoom || cam.zoom).toFixed(2)}×`;
  }

  function registerHooks(h) {
    Object.assign(state.hooks, h || {});
  }

  window.DEV_TOOLS = {
    OVERVIEW_ZOOM_THRESHOLD,
    state,
    registerHooks,
    refreshZoomReadout,
    getMinFullMapZoom,
    isOverviewMode,
    safeTeleport,
    findNearestWalkable,
    bakeOverviewCanvas,
    renderFullMapOverview,
    toggleFullMapZoom,
    toggle,
    setOpen,
    isOpen: () => state.open
  };
})();
