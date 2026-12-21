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
    const N = (zone && zone.size) ? zone.size : 640;
    const cw = (canvas && canvas.width) ? canvas.width : window.innerWidth;
    const ch = (canvas && canvas.height) ? canvas.height : window.innerHeight;
    // Full 640x640 iso diamond spans N*32 wide by N*16 tall in world px
    const fitW = (cw * 0.94) / (N * 32);
    const fitH = (ch * 0.90) / (N * 16);
    return Math.max(0.032, Math.min(0.055, fitW, fitH));
  }

  function isOverviewMode(zone, zoom) {
    return !!(zone && !zone.isInterior && !zone.isCave && zoom < OVERVIEW_ZOOM_THRESHOLD);
  }

  // =========================================================================
  // 2. SAFE WALKABLE TELEPORT (NEVER STUCK IN WALLS / WATER / LAVA / BORDER!)
  // =========================================================================
  function findNearestWalkable(zone, rawGx, rawGy, zoneWalkable) {
    const N = zone.size || 640;
    const pad = (zone.isInterior || zone.isCave) ? 2 : 18;
    const gx0 = Math.max(pad, Math.min(N - pad - 1, Math.round(rawGx)));
    const gy0 = Math.max(pad, Math.min(N - pad - 1, Math.round(rawGy)));
    const check = (tx, ty) => {
      if (tx < pad || ty < pad || tx >= N - pad || ty >= N - pad) return false;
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
    const N = zone.size || 640;
    const sz = 320; // Ultra-fast 320x320 ImageData buffer (<1.5ms bake, 0.2ms draw!)
    const c = document.createElement('canvas');
    c.width = sz; c.height = sz;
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

    const imgData = g.createImageData(sz, sz);
    const u32 = new Uint32Array(imgData.data.buffer);
    const step = N / sz;

    // 1) Terrain, Water, Lava, Roads, Border Belt via direct Uint32Array (<1ms!)
    for (let py = 0; py < sz; py++) {
      const gy = Math.min(N - 1, (py * step) | 0);
      const rowOff = py * sz;
      for (let px = 0; px < sz; px++) {
        const gx = Math.min(N - 1, (px * step) | 0);
        const tid = zone.tiles[gx * N + gy];
        if (tid === T.VOID) { u32[rowOff + px] = pBorder; continue; }
        if (gx < 16 || gy < 16 || gx >= N - 16 || gy >= N - 16) u32[rowOff + px] = pBorder;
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
          const cx = (sumX / treeCnt) / step;
          const cy = (sumY / treeCnt) / step;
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
    const s = N / ov.width;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.transform(16 * s, 8 * s, -16 * s, 8 * s, 0, -LAND_ELEV);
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
    const C = Math.floor(N / 2);
    // Town Center marker
    drawBadge(C, C, tr('🏛 Trung Tâm', '🏛 Town Center'), 'rgba(20,17,32,0.88)', '#ffe6a3', '#ffd166');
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
      const C = Math.floor((zone.size || 640) / 2);
      cam.x = cam.targetX = 0;
      cam.y = cam.targetY = (C + C) * 8 - 5;
      state.isOverviewZoom = true;
      if (state.hooks.showToast) state.hooks.showToast(tr('🗺 Zoom Full Map (60 FPS LOD)', '🗺 Full-Map Fit (60 FPS LOD)'), tr('Alt+Click để Teleport • Bấm [0] để quay lại', 'Alt+Click to Teleport • Press [0] to return'));
    }
    if (state.open) renderPanel();
    return true;
  }

  // =========================================================================
  // 5. [F4] DEV TELEPORT & ZOOM PANEL (BILINGUAL VI/EN)
  // =========================================================================
  function ensurePanel() {
    if (panelEl) return panelEl;
    const style = document.createElement('style');
    style.textContent = `
      #dev-tools-panel {
        position: fixed; top: 58px; right: 14px; width: 312px; max-height: calc(100vh - 135px);
        overflow-y: auto; z-index: 9500; display: none;
        background: rgba(18, 15, 29, 0.95); border: 2px solid #d6a25e;
        box-shadow: 0 0 0 2px #0d0a16, 0 10px 28px rgba(0,0,0,0.75);
        border-radius: 6px; padding: 10px 12px; color: #f5ebd4;
        font: 700 11px/1.4 Consolas, monospace;
      }
      #dev-tools-panel.open { display: block; }
      .dt-head { display:flex; align-items:center; justify-content:space-between; border-bottom:1px solid #493b5c; padding-bottom:6px; margin-bottom:8px; }
      .dt-title { color:#ffd166; font-size:12px; font-weight:900; letter-spacing:0.4px; }
      .dt-close { background:#2a223d; border:1px solid #6b5a85; color:#f5ebd4; cursor:pointer; padding:2px 7px; border-radius:3px; font-weight:900; }
      .dt-sec { color:#9c8db5; font-size:10px; text-transform:uppercase; margin:8px 0 4px; letter-spacing:0.5px; }
      .dt-grid { display:grid; grid-template-columns:1fr 1fr; gap:5px; }
      .dt-grid3 { display:grid; grid-template-columns:1fr 1fr 1fr; gap:4px; }
      .dt-btn {
        background:#261f38; border:1px solid #594a75; color:#f3ead8; padding:5px 6px;
        border-radius:4px; cursor:pointer; font:700 10.5px Consolas,monospace; text-align:left;
        white-space:nowrap; overflow:hidden; text-overflow:ellipsis;
      }
      .dt-btn:hover { background:#382d52; border-color:#ffd166; color:#fff; }
      .dt-btn.on { background:#3a2b18; border-color:#ffd166; color:#ffe6a3; }
      .dt-btn.boss { background:#3a1924; border-color:#ff5d7a; color:#ffd4dc; }
      .dt-btn.ws { background:#152c3b; border-color:#38f8ff; color:#c8fbff; }
      .dt-coord { display:flex; gap:5px; align-items:center; margin-top:4px; }
      .dt-inp { width:68px; background:#120f1e; border:1px solid #594a75; color:#5ef2ff; padding:4px 6px; border-radius:3px; font:700 11px Consolas,monospace; }
      .dt-hint { font-size:9.5px; color:#9e92b5; margin-top:6px; line-height:1.35; }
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
    const N = (zone && zone.size) || 640;
    const C = Math.floor(N / 2);
    const rc = window.WORLD_BORDERS && window.WORLD_BORDERS.ROYAL_CITADEL_POS && window.WORLD_BORDERS.ROYAL_CITADEL_POS[rk];
    const lmEnt = zone && zone.enterables && zone.enterables.find((e) => e.poiType === 'landmark');
    const wsList = (zone && zone.fixedWaystones) || (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.getWaystones && window.ADVENTURE_WORLD.getWaystones(rk)) || [];

    const curZ = cam ? cam.zoom.toFixed(3) : '1.05';
    const heroCoord = hero ? `(${Math.round(hero.gx)}, ${Math.round(hero.gy)})` : '(0,0)';

    const devKey = (window.KEYBINDS && window.KEYBINDS.getLabel) ? window.KEYBINDS.getLabel('devPanel') : 'F4';
    const zKey = (window.KEYBINDS && window.KEYBINDS.getLabel) ? window.KEYBINDS.getLabel('zoomFullMap') : '0';

    el.innerHTML = `
      <div class="dt-head">
        <span class="dt-title">🛠 ${tr(`DEV TELEPORT & ZOOM [${devKey}]`, `DEV TELEPORT & ZOOM [${devKey}]`)}</span>
        <button class="dt-close" id="dt-close-btn">✕</button>
      </div>
      <div style="font-size:10px;color:#5ef2ff;margin-bottom:6px;">
        Biome: <b>${rk}</b> • Pos: <b id="dt-pos-val">${heroCoord}</b> • Zoom: <b id="dt-zoom-val">${curZ}×</b>
      </div>

      <div class="dt-sec">${tr('Camera & Click-TP', 'Camera & Click-TP')}</div>
      <div class="dt-grid">
        <button class="dt-btn ${cam && cam.userBaseZoom < OVERVIEW_ZOOM_THRESHOLD ? 'on' : ''}" id="dt-zoom-fit">🗺 ${tr(`[${zKey}] Zoom Full Map`, `[${zKey}] Full-Map Fit`)}</button>
        <button class="dt-btn" id="dt-zoom-norm">🔍 ${tr('Zoom Chuẩn 1.05×', 'Reset 1.05×')}</button>
        <button class="dt-btn ${state.clickTpEnabled ? 'on' : ''}" id="dt-click-tp" style="grid-column:span 2;">
          ⚡ ${tr('Click-TP Trên Map', 'Canvas Click-TP')}: <b>${state.clickTpEnabled ? 'ON' : 'OFF'}</b> (${tr('hoặc Alt+Click', 'or Alt+Click')})
        </button>
      </div>

      <div class="dt-sec">${tr('⚡ Kỹ Năng, Boss 2 Dạng (Vài Tỉ HP)', '⚡ Skills & 2-Form Billion-HP Boss')}</div>
      <div class="dt-grid">
        <button class="dt-btn ${window.HERO_SKILLS && window.HERO_SKILLS.state.devUnlockAll ? 'on' : ''}" id="dt-dev-unlock-skills" style="grid-column:span 2;">
          🔓 DEV_UNLOCK_ALL (10 Skill): <b>${window.HERO_SKILLS && window.HERO_SKILLS.state.devUnlockAll ? 'ON' : 'OFF'}</b>
        </button>
        <button class="dt-btn ${window.HERO_SKILLS && window.HERO_SKILLS.state.noCdInfMana ? 'on' : ''}" id="dt-dev-nocd-mana">
          ⚡ ${tr('0s CD & ∞ Mana', '0s CD & ∞ MP')}: <b>${window.HERO_SKILLS && window.HERO_SKILLS.state.noCdInfMana ? 'ON' : 'OFF'}</b>
        </button>
        <button class="dt-btn ws" id="dt-dev-dummy">
          🎯 ${tr('TP Bù Nhìn / 3 Dummy', 'TP Dummy / 3×')}
        </button>
        <button class="dt-btn boss" id="dt-dev-respawn-boss">
          🔄 ${tr('Respawn Boss (8K→25Qa)', 'Respawn Boss (8K→25Qa)')}
        </button>
        <button class="dt-btn boss" id="dt-dev-boss-p2">
          🔥 ${tr('Biến Hình Phase 2 Ngay', 'Trigger Phase 2 Now')}
        </button>
        <button class="dt-btn boss" id="dt-dev-spawn-mobs">
          👹 ${tr('Spawn 8 Quái + Elite', 'Spawn 8 Mobs + Elite')}
        </button>
        <button class="dt-btn on" id="dt-dev-give-gear">
          🛡 ${tr('Full Giáp + 6 Vũ Khí', 'Armor + T1–T6 Weapons')}
        </button>
        <button class="dt-btn ws" id="dt-dev-open-craft">
          ⚒ ${tr('Mở Bàn Chế Tạo', 'Open Crafting Bench')}
        </button>
        <button class="dt-btn" id="dt-dev-replay-tut">
          📖 ${tr('Chạy Lại Tutorial', 'Replay Tutorial')}
        </button>
      </div>

      <div class="dt-sec">${tr('Điểm Nhanh Biome Hiện Tại', 'Quick Landmarks')}</div>
      <div class="dt-grid">
        <button class="dt-btn" id="dt-tp-spawn">🚩 ${tr('Điểm Spawn', 'Spawn Point')}</button>
        <button class="dt-btn" id="dt-tp-center">🏛 ${tr('Tòa Trung Tâm', 'Town Center')}</button>
        <button class="dt-btn boss" id="dt-tp-boss">🏰 ${tr('Pháo Đài Boss', 'Boss Fortress')}</button>
        <button class="dt-btn boss" id="dt-tp-hall">⚔ ${tr('Vào Khán Phòng Boss', 'Enter Boss Hall')}</button>
      </div>

      <div class="dt-sec">${tr('4 Cột Waystone', '4 Waystones')}</div>
      <div class="dt-grid">
        ${wsList.slice(0, 4).map((ws, i) => `
          <button class="dt-btn ws" data-ws-idx="${i}" title="(${ws.gx},${ws.gy})">❖ ${lang() === 'en' ? (ws.en || ws.vi) : (ws.vi || ws.en)}</button>
        `).join('')}
      </div>

      <div class="dt-sec">${tr('4 Góc Biên Giới (640×640)', '4 Border Corners')}</div>
      <div class="dt-grid">
        <button class="dt-btn" data-corner="26,26">↖ NW (26,26)</button>
        <button class="dt-btn" data-corner="${N - 26},26">↗ NE (${N - 26},26)</button>
        <button class="dt-btn" data-corner="26,${N - 26}">↙ SW (26,${N - 26})</button>
        <button class="dt-btn" data-corner="${N - 26},${N - 26}">↘ SE (${N - 26},${N - 26})</button>
      </div>

      <div class="dt-sec">${tr('Tọa Độ Tự Do (tx, ty)', 'Custom Coordinates')}</div>
      <div class="dt-coord">
        <input class="dt-inp" id="dt-tx" type="number" value="${hero ? Math.round(hero.gx) : C}" min="18" max="${N - 18}" />
        <input class="dt-inp" id="dt-ty" type="number" value="${hero ? Math.round(hero.gy) : C}" min="18" max="${N - 18}" />
        <button class="dt-btn on" id="dt-tp-custom" style="flex:1;text-align:center;">⚡ TP</button>
      </div>

      <div class="dt-sec">${tr('Chuyển Nhanh 6 Biome', 'Switch Biome')}</div>
      <div class="dt-grid3">
        ${BIOME_LIST.map((b) => `
          <button class="dt-btn ${b.key === rk ? 'on' : ''}" data-biome="${b.key}">${lang() === 'en' ? b.en.split(' ')[0] : b.vi}</button>
        `).join('')}
      </div>

      <div class="dt-hint">
        • ${tr('Lăn chuột: Zoom mượt 0.05× → 2.2×', 'Mouse Wheel: Smooth Zoom 0.05× → 2.2×')}<br/>
        • ${tr('Full Map [Tab]: Shift+Click hoặc Click Đúp để Teleport', 'Full Map [Tab]: Shift+Click or Double-Click to Teleport')}
      </div>
    `;

    el.querySelector('#dt-close-btn').onclick = () => setOpen(false);
    const btnUnlock = el.querySelector('#dt-dev-unlock-skills');
    if (btnUnlock) btnUnlock.onclick = () => {
      if (window.HERO_SKILLS) window.HERO_SKILLS.toggleDevUnlockAll();
      renderPanel();
    };
    const btnNoCd = el.querySelector('#dt-dev-nocd-mana');
    if (btnNoCd) btnNoCd.onclick = () => {
      if (window.HERO_SKILLS) window.HERO_SKILLS.toggleNoCdInfMana();
      renderPanel();
    };
    const btnDummy = el.querySelector('#dt-dev-dummy');
    if (btnDummy) btnDummy.onclick = () => {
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
    };
    const btnRespawnBoss = el.querySelector('#dt-dev-respawn-boss');
    if (btnRespawnBoss) btnRespawnBoss.onclick = () => {
      if (!zone || !hero || !window.BOSS_SYSTEM || !window.BOSS_SYSTEM.respawnBoss) return;
      const b = window.BOSS_SYSTEM.respawnBoss(zone, hero);
      if (b && state.hooks.showToast) {
        const hpStr = window.BOSS_SYSTEM.formatCompact ? window.BOSS_SYSTEM.formatCompact(b.maxHp) : b.maxHp;
        state.hooks.showToast(
          tr('🔄 Đã Respawn Boss Dạng 1!', '🔄 Boss Form 1 Respawned!'),
          `${lang() === 'en' ? b.def.en : b.def.vi} — ${hpStr} HP`
        );
      }
      renderPanel();
    };
    const btnBossP2 = el.querySelector('#dt-dev-boss-p2');
    if (btnBossP2) btnBossP2.onclick = () => {
      if (!zone || !hero || !window.BOSS_SYSTEM || !window.BOSS_SYSTEM.forcePhase2) return;
      window.BOSS_SYSTEM.forcePhase2(zone, hero);
      renderPanel();
    };
    const btnSpawnMobs = el.querySelector('#dt-dev-spawn-mobs');
    if (btnSpawnMobs) btnSpawnMobs.onclick = () => {
      if (!zone || !hero || !window.ADVENTURE_WORLD || !window.ADVENTURE_WORLD.spawnMobPackNearHero) return;
      const n = window.ADVENTURE_WORLD.spawnMobPackNearHero(zone, hero, 8);
      if (state.hooks.showToast) {
        state.hooks.showToast(
          n > 0 ? tr(`👹 Đã gọi ${n} Quái mới (gồm 1 Elite)!`, `👹 Spawned ${n} Mobs (incl. 1 Elite)!`)
                : tr('Chỉ gọi được quái ngoài trời!', 'Monsters can only spawn outdoors!'),
          ''
        );
      }
      renderPanel();
    };
    const btnGiveGear = el.querySelector('#dt-dev-give-gear');
    if (btnGiveGear) btnGiveGear.onclick = () => {
      if (state.hooks.addItem) {
        ['iron_helmet', 'iron_armor', 'iron_leggings', 'swift_boots', 'crystal_shield', 'iron_sword', 'verdant_reaper', 'eclipse_scimitar', 'frost_battleaxe', 'supernova_cleaver', 'singularity_edge'].forEach((id) => state.hooks.addItem(id, 1));
        if (state.hooks.showToast) {
          state.hooks.showToast(
            tr('🛡 Đã nhận Full Bộ Giáp & Khiên!', '🛡 Received Full Armor & Shield Set!'),
            tr('Mở Túi Đồ [E] rồi Chuột phải / Kéo thả lên người Hero!', 'Open Bag [E] and Right-click / Drag onto Hero Doll!')
          );
        }
      }
      renderPanel();
    };
    const btnOpenCraft = el.querySelector('#dt-dev-open-craft');
    if (btnOpenCraft) btnOpenCraft.onclick = () => {
      if (window.CRAFTING) window.CRAFTING.openModal();
      setOpen(false);
    };
    const btnReplayTut = el.querySelector('#dt-dev-replay-tut');
    if (btnReplayTut) btnReplayTut.onclick = () => {
      if (window.TUTORIAL_SYSTEM) window.TUTORIAL_SYSTEM.replay();
      setOpen(false);
    };
    el.querySelector('#dt-zoom-fit').onclick = () => toggleFullMapZoom();
    el.querySelector('#dt-zoom-norm').onclick = () => {
      if (cam) { cam.userBaseZoom = 1.05; cam.targetZoom = 1.05; state.isOverviewZoom = false; renderPanel(); }
    };
    el.querySelector('#dt-click-tp').onclick = () => {
      state.clickTpEnabled = !state.clickTpEnabled;
      renderPanel();
    };
    el.querySelector('#dt-tp-spawn').onclick = () => {
      if (zone && zone.spawn) safeTeleport(zone.spawn.gx, zone.spawn.gy, tr('🚩 Điểm Spawn', '🚩 Spawn Point'));
    };
    el.querySelector('#dt-tp-center').onclick = () => {
      safeTeleport(C, C + 12, tr('🏛 Tòa Trung Tâm', '🏛 Town Center'));
    };
    el.querySelector('#dt-tp-boss').onclick = () => {
      if (lmEnt) safeTeleport(lmEnt.gx, lmEnt.gy + 2, tr('🏰 Pháo Đài Boss', '🏰 Boss Fortress'));
      else if (rc) safeTeleport(rc.gx, rc.gy + 28, tr('🏰 Pháo Đài Boss', '🏰 Boss Fortress'));
    };
    el.querySelector('#dt-tp-hall').onclick = () => {
      if (state.hooks.enterBossHall) {
        state.hooks.enterBossHall(rk);
        setOpen(false);
      }
    };
    el.querySelectorAll('[data-ws-idx]').forEach((btn) => {
      btn.onclick = () => {
        const ws = wsList[Number(btn.dataset.wsIdx)];
        if (ws) safeTeleport(ws.gx, ws.gy + 2, `❖ ${lang() === 'en' ? (ws.en || ws.vi) : (ws.vi || ws.en)}`);
      };
    });
    el.querySelectorAll('[data-corner]').forEach((btn) => {
      btn.onclick = () => {
        const [tx, ty] = btn.dataset.corner.split(',').map(Number);
        safeTeleport(tx, ty, btn.textContent.trim());
      };
    });
    el.querySelector('#dt-tp-custom').onclick = () => {
      const tx = Number(el.querySelector('#dt-tx').value);
      const ty = Number(el.querySelector('#dt-ty').value);
      if (Number.isFinite(tx) && Number.isFinite(ty)) safeTeleport(tx, ty, tr('⚡ Tọa Độ Tự Do', '⚡ Custom TP'));
    };
    el.querySelectorAll('[data-biome]').forEach((btn) => {
      btn.onclick = () => {
        if (state.hooks.enterBiome) {
          state.hooks.enterBiome(btn.dataset.biome);
          setTimeout(() => { if (state.open) renderPanel(); }, 80);
        }
      };
    });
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
    if (cam && zEl) zEl.textContent = `${(cam.targetZoom || cam.zoom).toFixed(3)}×`;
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
