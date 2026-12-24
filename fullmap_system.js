(() => {
  'use strict';

  /**
   * FULL MAP PRO (Pan & Zoom 0.6x-5.0x + POI Sidebar) & UNIFIED BOTTOM RPG ACTION DOCK
   * (fullmap_system.js)
   */

  const state = {
    open: false,
    zoom: 1.0,
    targetZoom: 1.0,
    camX: 320,      // map grid coords (0..640)
    camY: 320,
    targetX: 320,
    targetY: 320,
    dragging: false,
    lastMx: 0,
    lastMy: 0,
    ping: null,     // { gx, gy, t }
    hooks: {}
  };

  let modalEl = null, canvasEl = null, ctx = null, stageEl = null, sidebarEl = null;
  let dockEl = null;
  let terrainCache = null, terrainCacheKey = '';

  function lang() {
    return (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
  }
  function tr(vi, en) {
    return lang() === 'en' ? en : vi;
  }

  // =========================================================================
  // 1. UNIFIED BOTTOM-CENTER RPG ACTION DOCK
  // =========================================================================
  function ensureDock() {
    if (dockEl) return dockEl;
    dockEl = document.createElement('div');
    dockEl.id = 'rpg-action-dock';
    dockEl.innerHTML = `
      <div id="dock-hotbar-8" class="dock-hotbar-8"></div>
      <div class="dock-sep"></div>
      <button class="dock-slot q-slot" id="dock-q">
        <span class="dock-key">Q</span>
        <span class="dock-ico" id="dock-q-ico"><img class="rpg-ui-ico" src="assets/ui/ui_wind_dash.png?v=34" alt="Q" /></span>
        <div class="dock-q-meta">
          <span class="dock-q-name" id="dock-q-name">Wind Dash</span>
          <span class="dock-q-cd" id="dock-q-cd">READY</span>
        </div>
      </button>
      <div class="dock-sep"></div>
      <button class="dock-slot" id="dock-bag"><span class="dock-key">E</span><span class="dock-ico"><img class="rpg-ui-ico" src="assets/ui/ui_bag.png?v=34" alt="Bag" /></span><span class="dock-qty" id="dock-bag-q">0</span></button>
      <button class="dock-slot" id="dock-quests"><span class="dock-key">L</span><span class="dock-ico"><img class="rpg-ui-ico" src="assets/ui/ui_quest.png?v=34" alt="Quests" /></span></button>
      <button class="dock-slot" id="dock-journal"><span class="dock-key">J</span><span class="dock-ico"><img class="rpg-ui-ico" src="assets/ui/ui_journal.png?v=34" alt="Journal" /></span></button>
      <button class="dock-slot" id="dock-map"><span class="dock-key">Tab</span><span class="dock-ico"><img class="rpg-ui-ico" src="assets/ui/ui_map.png?v=34" alt="Map" /></span></button>
      <button class="dock-slot" id="dock-hub"><span class="dock-key">M</span><span class="dock-ico"><img class="rpg-ui-ico" src="assets/ui/ui_hub.png?v=34" alt="Hub" /></span></button>
      <button class="dock-slot" id="dock-hide"><span class="dock-key">H</span><span class="dock-ico"><img class="rpg-ui-ico" src="assets/ui/ui_hide.png?v=34" alt="Hide" /></span></button>
      <button class="dock-slot" id="dock-set"><span class="dock-key">O</span><span class="dock-ico"><img class="rpg-ui-ico" src="assets/ui/ui_settings.png?v=34" alt="Settings" /></span></button>
    `;
    document.body.appendChild(dockEl);

    dockEl.querySelector('#dock-q').onclick = () => { if (window.__GAME_BIOME_Q_TRIGGER__) window.__GAME_BIOME_Q_TRIGGER__(); };
    dockEl.querySelector('#dock-bag').onclick = () => { if (state.hooks.onToggleBag) state.hooks.onToggleBag(); };
    dockEl.querySelector('#dock-quests').onclick = () => { if (window.QUEST_SYSTEM) window.QUEST_SYSTEM.toggleModal(); };
    dockEl.querySelector('#dock-journal').onclick = () => { if (window.RPG_SYSTEMS) window.RPG_SYSTEMS.toggleJournalModal(); };
    dockEl.querySelector('#dock-map').onclick = () => toggleModal();
    dockEl.querySelector('#dock-hub').onclick = () => { if (state.hooks.onWorldHub) state.hooks.onWorldHub(); };
    dockEl.querySelector('#dock-hide').onclick = () => { if (window.UI_SETTINGS) window.UI_SETTINGS.toggleUiHidden(); };
    dockEl.querySelector('#dock-set').onclick = () => { if (window.UI_SETTINGS) window.UI_SETTINGS.toggleModal(); };

    refreshDockLabels();
    return dockEl;
  }

  function refreshDockLabels() {
    const d = ensureDock();
    d.querySelector('#dock-bag').title = tr('Túi đồ [E]', 'Inventory [E]');
    const qBtn = d.querySelector('#dock-quests');
    if (qBtn) qBtn.title = tr('Nhật Ký Nhiệm Vụ [L]', 'Quest Journal [L]');
    d.querySelector('#dock-journal').title = tr('Sổ Tay Thế Giới [J]', 'World Journal [J]');
    d.querySelector('#dock-map').title = tr('Bản Đồ Lớn [Tab]', 'Full Map [Tab]');
    d.querySelector('#dock-hub').title = tr('World Hub [M]', 'World Hub [M]');
    d.querySelector('#dock-hide').title = tr('Ẩn / Hiện UI [H]', 'Hide / Show UI [H]');
    d.querySelector('#dock-set').title = tr('Cài đặt [O]', 'Settings [O]');
  }

  let _dkRefs = null, _dkLastMs = 0, _dkLastQ = '', _dkLastBag = -1;
  function updateDock(zone, inventory) {
    if (!zone) return;
    const nowMs = performance.now();
    if (nowMs - _dkLastMs < 180) return;
    _dkLastMs = nowMs;
    const d = ensureDock();
    if (!_dkRefs) {
      _dkRefs = {
        qBtn:  d.querySelector('#dock-q'),
        qIco:  d.querySelector('#dock-q-ico'),
        qName: d.querySelector('#dock-q-name'),
        qCd:   d.querySelector('#dock-q-cd'),
        bagQ:  d.querySelector('#dock-bag-q')
      };
    }

    if (window.HOTBAR_SYSTEM && window.HOTBAR_SYSTEM.renderDockHotbar) {
      window.HOTBAR_SYSTEM.renderDockHotbar(false);
    }

    const rk = zone.regionKey || zone.key;
    const bm = window.BIOME_MECHANICS;
    const sk = bm && bm.SKILLS && bm.SKILLS[rk];
    if (sk) {
      const cd = (bm.rt && bm.rt.cd && bm.rt.cd[rk]) || 0;
      const cdTxt = cd > 0 ? `${cd.toFixed(1)}s` : 'READY';
      const qSig = `${rk}|${cdTxt}`;
      if (qSig !== _dkLastQ) {
        _dkLastQ = qSig;
        if (rk === 'MEADOW') _dkRefs.qIco.innerHTML = '<img class="rpg-ui-ico" src="assets/ui/ui_wind_dash.png?v=34" alt="Q" />'; else _dkRefs.qIco.textContent = sk.icon;
        _dkRefs.qName.textContent = sk.name;
        _dkRefs.qBtn.classList.toggle('is-cd', cd > 0);
        _dkRefs.qCd.textContent = cdTxt;
      }
    }

    let used = 0;
    if (inventory && Array.isArray(inventory.slots)) {
      for (let i = 0; i < inventory.slots.length; i++) {
        const s = inventory.slots[i];
        if (s && s.qty > 0) used++;
      }
    }
    if (used !== _dkLastBag) { _dkLastBag = used; _dkRefs.bagQ.textContent = used; }
  }

  // =========================================================================
  // 2. FULL MAP PRO MODAL (0.6x - 5.0x Zoom, Pan, Progressive Labels & POI Sidebar)
  // =========================================================================
  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'fm-pro-modal';
    modalEl.innerHTML = `
      <div class="fm-pro-window">
        <div class="fm-pro-head">
          <div>
            <span class="fm-pro-title" id="fm-pro-title">🗺 BẢN ĐỒ THẾ GIỚI</span>
            <span class="fm-pro-sub" id="fm-pro-sub">Cuộn chuột: Zoom (0.6x–5.0x) • Kéo thả: Di chuyển</span>
          </div>
          <button class="fm-pro-close" id="fm-pro-close">✕ Đóng [Tab / Esc]</button>
        </div>
        <div class="fm-pro-body">
          <div class="fm-pro-stage" id="fm-pro-stage">
            <canvas id="fm-pro-canvas" width="760" height="620"></canvas>
            <div class="fm-pro-ctrls">
              <button class="fm-ctrl-btn" id="fm-zoom-out">−</button>
              <span class="fm-zoom-val" id="fm-zoom-val">1.0x</span>
              <button class="fm-ctrl-btn" id="fm-zoom-in">+</button>
              <button class="fm-ctrl-btn" id="fm-reset-hero">◎ Hero</button>
            </div>
          </div>
          <div class="fm-pro-sidebar" id="fm-pro-sidebar"></div>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);

    stageEl = modalEl.querySelector('#fm-pro-stage');
    canvasEl = modalEl.querySelector('#fm-pro-canvas');
    ctx = canvasEl.getContext('2d');
    sidebarEl = modalEl.querySelector('#fm-pro-sidebar');

    modalEl.addEventListener('mousedown', (e) => { if (e.target === modalEl) closeModal(); });
    modalEl.querySelector('#fm-pro-close').onclick = closeModal;
    modalEl.querySelector('#fm-zoom-in').onclick = () => setZoom(state.targetZoom * 1.35);
    modalEl.querySelector('#fm-zoom-out').onclick = () => setZoom(state.targetZoom / 1.35);
    modalEl.querySelector('#fm-reset-hero').onclick = () => centerOnHero();

    // Mouse Wheel Zoom (0.6x .. 5.0x)
    stageEl.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
      setZoom(state.targetZoom * factor);
    }, { passive: false });

    // Drag to Pan (1:1 exact match with renderFrame & strict bounds clamp!)
    const stageToGrid = (clientX, clientY) => {
      const z = state.hooks.getZone ? state.hooks.getZone() : null;
      if (!z || !canvasEl) return null;
      const rect = canvasEl.getBoundingClientRect();
      const sx = (clientX - rect.left) * (canvasEl.width / Math.max(1, rect.width));
      const sy = (clientY - rect.top) * (canvasEl.height / Math.max(1, rect.height));
      const N = z.size || 1568;
      const pxPerTile = (Math.min(canvasEl.width, canvasEl.height) / N) * state.zoom;
      const gx = state.camX + (sx - canvasEl.width / 2) / pxPerTile;
      const gy = state.camY + (sy - canvasEl.height / 2) / pxPerTile;
      return { gx: Math.round(gx), gy: Math.round(gy) };
    };

    stageEl.addEventListener('mousedown', (e) => {
      if (e.target.closest('.fm-pro-ctrls')) return;
      // Dev Teleport on Full Map: Shift + Left-Click teleports immediately to exact walkable tile!
      if (e.button === 0 && e.shiftKey && window.DEV_TOOLS && window.DEV_TOOLS.safeTeleport) {
        e.preventDefault();
        const pos = stageToGrid(e.clientX, e.clientY);
        if (pos) {
          window.DEV_TOOLS.safeTeleport(pos.gx, pos.gy, lang() === 'en' ? '🗺 Full-Map Teleport' : '🗺 Dịch Chuyển Full Map');
          closeModal();
        }
        return;
      }
      state.dragging = true;
      state.lastMx = e.clientX;
      state.lastMy = e.clientY;
      stageEl.classList.add('dragging');
    });
    // Dev Teleport on Full Map: Double-Click anywhere on the map!
    stageEl.addEventListener('dblclick', (e) => {
      if (e.target.closest('.fm-pro-ctrls')) return;
      if (window.DEV_TOOLS && window.DEV_TOOLS.safeTeleport) {
        e.preventDefault();
        const pos = stageToGrid(e.clientX, e.clientY);
        if (pos) {
          window.DEV_TOOLS.safeTeleport(pos.gx, pos.gy, lang() === 'en' ? '🗺 Full-Map Teleport' : '🗺 Dịch Chuyển Full Map');
          closeModal();
        }
      }
    });
    window.addEventListener('mousemove', (e) => {
      if (!state.dragging || !state.open) return;
      const dx = e.clientX - state.lastMx;
      const dy = e.clientY - state.lastMy;
      state.lastMx = e.clientX;
      state.lastMy = e.clientY;
      const z = state.hooks.getZone ? state.hooks.getZone() : null;
      const rect = canvasEl.getBoundingClientRect();
      const sx = canvasEl.width / Math.max(1, rect.width);
      const sy = canvasEl.height / Math.max(1, rect.height);
      const N = (z && z.size) || 1568;
      const pxPerTile = (Math.min(canvasEl.width, canvasEl.height) / N) * state.zoom;
      state.camX -= (dx * sx) / pxPerTile;
      state.camY -= (dy * sy) / pxPerTile;
      state.targetX = state.camX;
      state.targetY = state.camY;
      clampMapCamera(z);
    });
    window.addEventListener('mouseup', () => {
      if (!state.dragging) return;
      state.dragging = false;
      if (stageEl) stageEl.classList.remove('dragging');
    });

    // v32 Mobile Touch Pan & Pinch Zoom on Full Map Pro!
    let fmPinch0 = 0, fmLastTapMs = 0;
    stageEl.addEventListener('touchstart', (e) => {
      if (e.target.closest('.fm-pro-ctrls')) return;
      if (e.touches.length === 2) {
        e.preventDefault();
        state.dragging = false;
        fmPinch0 = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        return;
      }
      if (e.touches.length === 1) {
        e.preventDefault();
        const t = e.touches[0];
        const nowTap = performance.now();
        if (nowTap - fmLastTapMs < 310 && window.DEV_TOOLS && window.DEV_TOOLS.safeTeleport) {
          fmLastTapMs = 0;
          const pos = stageToGrid(t.clientX, t.clientY);
          if (pos) {
            window.DEV_TOOLS.safeTeleport(pos.gx, pos.gy, lang() === 'en' ? '🗺 Full-Map Teleport' : '🗺 Dịch Chuyển Full Map');
            closeModal();
          }
          return;
        }
        fmLastTapMs = nowTap;
        state.dragging = true;
        state.lastMx = t.clientX;
        state.lastMy = t.clientY;
      }
    }, { passive: false });
    stageEl.addEventListener('touchmove', (e) => {
      if (!state.open) return;
      if (e.touches.length === 2 && fmPinch0 > 10) {
        e.preventDefault();
        const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        const ratio = d / fmPinch0;
        if (Math.abs(ratio - 1) > 0.03) { setZoom(state.targetZoom * ratio); fmPinch0 = d; }
        return;
      }
      if (state.dragging && e.touches.length === 1) {
        e.preventDefault();
        const t = e.touches[0];
        const dx = t.clientX - state.lastMx, dy = t.clientY - state.lastMy;
        state.lastMx = t.clientX; state.lastMy = t.clientY;
        const z = state.hooks.getZone ? state.hooks.getZone() : null;
        const rect = canvasEl.getBoundingClientRect();
        const sx = canvasEl.width / Math.max(1, rect.width);
        const sy = canvasEl.height / Math.max(1, rect.height);
        const N = (z && z.size) || 1568;
        const pxPerTile = (Math.min(canvasEl.width, canvasEl.height) / N) * state.zoom;
        state.camX -= (dx * sx) / pxPerTile;
        state.camY -= (dy * sy) / pxPerTile;
        state.targetX = state.camX;
        state.targetY = state.camY;
        clampMapCamera(z);
      }
    }, { passive: false });
    stageEl.addEventListener('touchend', (e) => {
      if (e.touches.length < 2) fmPinch0 = 0;
      if (e.touches.length === 0) state.dragging = false;
    }, { passive: true });

    return modalEl;
  }

  function getZoomBounds(zone) {
    const z = zone || (state.hooks.getZone ? state.hooks.getZone() : null);
    if (!z || z.isCave || z.isInterior || z.size < 500) {
      return { min: 1.4, def: 2.0, max: 4.5 };
    }
    const N = z.size;
    const b = z.bounds || { x0: 0, x1: N, y0: 0, y1: N };
    const bw = Math.max(64, b.x1 - b.x0);
    const bh = Math.max(64, b.y1 - b.y0);
    const W = canvasEl ? canvasEl.width : 760;
    const H = canvasEl ? canvasEl.height : 620;
    const baseScale = Math.min(W, H) / N;
    // Strictly prevent zooming out to see full map width (>92%) OR full corridor height (>44%)!
    const minForW = W / (bw * 0.92 * baseScale);
    const minForH = H / (bh * 0.44 * baseScale);
    const minZ = Math.max(3.2, Number(Math.max(minForW, minForH).toFixed(2)));
    const defZ = Math.max(minZ + 0.6, 4.4);
    return { min: minZ, def: defZ, max: 6.5 };
  }

  function clampMapCamera(zone) {
    const z = zone || (state.hooks.getZone ? state.hooks.getZone() : null);
    if (!z || !canvasEl) return;
    const N = z.size || 1568;
    const b = (!z.isCave && !z.isInterior && z.bounds) ? z.bounds : { x0: 0, x1: N, y0: 0, y1: N };
    const zb = getZoomBounds(z);
    if (state.targetZoom < zb.min) state.targetZoom = zb.min;
    if (state.zoom < zb.min) state.zoom = zb.min;
    const pxPerTile = (Math.min(canvasEl.width, canvasEl.height) / N) * Math.max(zb.min, state.zoom);
    const halfW = (canvasEl.width * 0.5) / pxPerTile;
    const halfH = (canvasEl.height * 0.5) / pxPerTile;
    const minX = b.x0 + halfW;
    const maxX = b.x1 - halfW;
    const minY = b.y0 + halfH;
    const maxY = b.y1 - halfH;
    const clampAxis = (v, lo, hi, fbLo, fbHi) => (lo <= hi) ? Math.max(lo, Math.min(hi, v)) : (fbLo + fbHi) * 0.5;
    state.camX    = clampAxis(state.camX,    minX, maxX, b.x0, b.x1);
    state.targetX = clampAxis(state.targetX, minX, maxX, b.x0, b.x1);
    state.camY    = clampAxis(state.camY,    minY, maxY, b.y0, b.y1);
    state.targetY = clampAxis(state.targetY, minY, maxY, b.y0, b.y1);
  }

  function setZoom(z) {
    const zb = getZoomBounds();
    state.targetZoom = Math.max(zb.min, Math.min(zb.max, z));
    clampMapCamera();
  }

  function centerOnHero() {
    const z = state.hooks.getZone ? state.hooks.getZone() : null;
    const h = state.hooks.getHero ? state.hooks.getHero() : null;
    const zb = getZoomBounds(z);
    if (h) { state.targetX = h.gx; state.targetY = h.gy; }
    state.targetZoom = zb.def;
    clampMapCamera(z);
  }

  function bakeTerrainSnapshot(zone, T) {
    const N = zone.size;
    const b = (!zone.isCave && !zone.isInterior && zone.bounds) ? zone.bounds : { x0: 0, x1: N, y0: 0, y1: N };
    const bw = Math.max(1, b.x1 - b.x0), bh = Math.max(1, b.y1 - b.y0);
    const maxDim = 480;
    const cw = Math.max(64, Math.round((bw / Math.max(bw, bh)) * maxDim));
    const ch = Math.max(64, Math.round((bh / Math.max(bw, bh)) * maxDim));
    const c = document.createElement('canvas');
    c.width = cw; c.height = ch;
    c._bounds = b;
    const g = c.getContext('2d');
    g.fillStyle = '#050408';
    g.fillRect(0, 0, cw, ch);

    const explored = (window.MINIMAP_RADAR && window.MINIMAP_RADAR.ensureExplored)
      ? window.MINIMAP_RADAR.ensureExplored(zone) : zone.explored;
    const stepX = bw / cw, stepY = bh / ch;
    const rk = zone.regionKey || zone.key;
    const baseCols = {
      MEADOW: '#4b9e59', WOODS: '#2f6f46', CYBER: '#2a2250',
      PYRAMID: '#d6a456', FROST: '#b8dff0', FOUNDRY: '#4c3f46'
    };
    const roadCols = {
      MEADOW: '#c2a878', WOODS: '#9e7c52', CYBER: '#38f8ff',
      PYRAMID: '#e8c47a', FROST: '#85b2c9', FOUNDRY: '#85777e'
    };
    const roadSet = new Set([T.DIRT_PATH, T.STONE_PLAZA, T.ROAD_CYBER, T.SAND_BRICK, T.BRIDGE, T.IRON_BRIDGE, T.WOOD_BRIDGE, T.CYBER_BRIDGE, T.RAIL_FLOOR].filter((v) => v != null));

    for (let px = 0; px < cw; px++) {
      const gx = Math.min(N - 1, Math.floor(b.x0 + px * stepX));
      const row = gx * N;
      for (let py = 0; py < ch; py++) {
        const gy = Math.min(N - 1, Math.floor(b.y0 + py * stepY));
        const idx = row + gy;
        if (explored && !(window.MINIMAP_RADAR && window.MINIMAP_RADAR.isExplored ? window.MINIMAP_RADAR.isExplored(zone, gx, gy) : explored[idx])) continue;
        const tid = zone.tiles[idx];
        if (tid === T.VOID) continue;
        if (gx < b.x0 + 16 || gy < b.y0 + 16 || gx >= b.x1 - 16 || gy >= b.y1 - 16) g.fillStyle = '#231e36';
        else if (tid === T.WATER_CLEAR || tid === T.CYBER_WATER) g.fillStyle = '#2482c9';
        else if (tid === T.LAVA) g.fillStyle = '#ff591c';
        else if (tid === T.ICE_SLIP) g.fillStyle = '#7ce8ff';
        else if (roadSet.has(tid)) g.fillStyle = roadCols[rk] || '#c2a878';
        else g.fillStyle = baseCols[rk] || '#4b9e59';
        g.fillRect(px, py, 1, 1);
      }
    }
    terrainCache = c;
    terrainCacheKey = `${zone.key}_${Date.now()}`;
  }

  function buildSidebar(zone) {
    if (!sidebarEl || !zone) return;
    const rk = zone.regionKey || zone.key;
    const isExp = (gx, gy) => !window.MINIMAP_RADAR || window.MINIMAP_RADAR.isExplored(zone, gx, gy);

    const items = [];
    // 1) Royal Citadel & Boss
    const lm = zone.enterables && zone.enterables.find((e) => e.poiType === 'landmark');
    const bossDef = !!(window.BOSS_SYSTEM && window.BOSS_SYSTEM.state && window.BOSS_SYSTEM.state.defeated[rk]);
    if (lm) {
      const citEn = { MEADOW: 'Meadow Citadel', WOODS: 'Ancient World Tree', PYRAMID: 'Sunken Pyramid', FROST: 'Frost Citadel', FOUNDRY: 'Iron Foundry', CYBER: 'Neon Citadel' };
      const citName = lang() === 'en' ? (citEn[rk] || lm.name) : lm.name;
      items.push({
        sec: 'citadel', name: citName, gx: lm.gx, gy: lm.gy, known: true,
        badge: bossDef ? tr('Đã Hạ Boss ✓', 'Boss Down ✓') : tr('Đấu Trường ⚔', 'Boss Arena ⚔'),
        badgeCls: bossDef ? 'ok' : 'warn'
      });
    }

    // 2) 3 Town Restoration Facilities
    if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.getZoneFacilities) {
      const facs = window.SURVIVAL_REBUILD.getZoneFacilities(zone);
      for (const f of facs) {
        const done = !!window.SURVIVAL_REBUILD.state.restored[f.id];
        items.push({
          sec: 'fac', name: lang() === 'en' ? f.en : f.vi, gx: f.gx, gy: f.gy, known: true,
          badge: done ? tr('Đã sửa ✓', 'Restored ✓') : tr('Cần sửa 🔨', 'Repair 🔨'),
          badgeCls: done ? 'ok' : 'warn'
        });
      }
    }

    // 2b) 4 Teleport Waystones (Click lit Waystone to Fast Travel!)
    if (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.getZoneData) {
      const adv = window.ADVENTURE_WORLD.getZoneData(zone);
      if (adv && adv.waystones) {
        for (const ws of adv.waystones) {
          const lit = !!window.ADVENTURE_WORLD.state.waystonesLit[ws.id];
          items.push({
            sec: 'ws', name: lang() === 'en' ? ws.en : ws.vi, gx: ws.gx, gy: ws.gy,
            known: lit, fastTravel: lit,
            badge: lit ? tr('Dịch chuyển ❖', 'Fast Travel ❖') : tr('Chưa thắp', 'Unlit'),
            badgeCls: lit ? 'ok' : 'dim'
          });
        }
      }
    }

    // 2c) 6 World Corridor Events along the 20k×50k journey!
    if (!zone.isCave && !zone.isInterior && window.WORLD_EVENTS && window.WORLD_EVENTS.getEventDefs) {
      for (const ev of window.WORLD_EVENTS.getEventDefs(rk)) {
        const clears = (window.WORLD_EVENTS.state && window.WORLD_EVENTS.state.cleared && window.WORLD_EVENTS.state.cleared[ev.id]) || 0;
        items.push({
          sec: 'ev', name: `${ev.icon} ${lang() === 'en' ? ev.en : ev.vi}`, gx: ev.gx, gy: ev.gy, known: true,
          badge: clears > 0 ? tr(`Đã dọn ×${clears}`, `Cleared ×${clears}`) : tr('Sự Kiện ★', 'Event ★'),
          badgeCls: clears > 0 ? 'ok' : 'warn'
        });
      }
    }

    // 3) Discovered Buildings, Districts & Caves
    if (zone.enterables) {
      for (const e of zone.enterables) {
        if (e.poiType === 'landmark' || e.poiType === 'portal') continue;
        const disc = !!(e.discovered || isExp(e.gx, e.gy));
        items.push({
          sec: 'poi', name: disc ? e.name : tr('??? (Chưa khám phá)', '??? (Unexplored)'),
          gx: e.gx, gy: e.gy, known: disc,
          badge: disc ? tr('Đã mở ✓', 'Found ✓') : '?',
          badgeCls: disc ? 'ok' : 'dim'
        });
      }
    }

    const renderGroup = (sec, title) => {
      const sub = items.filter((i) => i.sec === sec);
      if (!sub.length) return '';
      return `<div class="fm-sec-title">${title}</div>` + sub.map((it) => `
        <button class="fm-poi-item ${it.known ? '' : 'locked'}" data-gx="${it.gx}" data-gy="${it.gy}" data-known="${it.known ? '1' : '0'}" data-ft="${it.fastTravel ? '1' : '0'}">
          <span>${it.name}</span>
          <span class="fm-poi-badge ${it.badgeCls}">${it.badge}</span>
        </button>`).join('');
    };

    sidebarEl.innerHTML =
      renderGroup('citadel', tr('👑 Tòa Nhà Chính & Boss', '👑 Royal Citadel & Boss')) +
      renderGroup('ev', tr('⚔ 6 Sự Kiện Hành Lang Viễn Chinh', '⚔ 6 Corridor World Events')) +
      renderGroup('ws', tr('❖ Cột Dịch Chuyển (Fast Travel)', '❖ Waystones (Fast Travel)')) +
      renderGroup('fac', tr('🔨 Hạ Tầng Thị Trấn (3)', '🔨 Town Restoration (3)')) +
      renderGroup('poi', tr('🏘 Công Trình & Hang Động', '🏘 Landmarks & Caverns'));

    sidebarEl.querySelectorAll('.fm-poi-item').forEach((btn) => {
      btn.onclick = () => {
        if (btn.dataset.known !== '1') return;
        const gx = Number(btn.dataset.gx), gy = Number(btn.dataset.gy);
        if (btn.dataset.ft === '1') {
          const h = state.hooks.getHero ? state.hooks.getHero() : null;
          if (h) {
            h.gx = gx; h.gy = gy; h.path = [];
            if (window.AudioSFX) window.AudioSFX.play('door');
            closeModal();
            if (window.RPG_SYSTEMS && window.RPG_SYSTEMS.state.hooks.showToast) {
              window.RPG_SYSTEMS.state.hooks.showToast('❖ ' + tr('Dịch Chuyển Nhanh!', 'Fast Travel!'), tr('Đã dịch chuyển tới Cột Waystone!', 'Arrived at Waystone!'));
            }
            return;
          }
        }
        state.targetX = gx; state.targetY = gy;
        state.targetZoom = Math.max(getZoomBounds(zone).def, state.targetZoom);
        state.ping = { gx, gy, t: 1.6 };
        if (window.AudioSFX) window.AudioSFX.play('ui_open');
      };
    });
  }

  function openModal() {
    const zone = state.hooks.getZone ? state.hooks.getZone() : null;
    const hero = state.hooks.getHero ? state.hooks.getHero() : null;
    const T = state.hooks.getT ? state.hooks.getT() : null;
    if (!zone || !T) return;
    if (state.hooks.onBeforeOpen) state.hooks.onBeforeOpen();

    ensureModal();
    state.open = true;
    const zb = getZoomBounds(zone);
    state.zoom = state.targetZoom = zb.def;
    state.camX = state.targetX = hero ? hero.gx : zone.size / 2;
    state.camY = state.targetY = hero ? hero.gy : zone.size / 2;
    clampMapCamera(zone);
    state.ping = null;

    const rk = zone.regionKey || zone.key;
    const bName = window.I18N ? window.I18N.t(`biome.${rk}.name`) : (zone.region ? zone.region.name : rk);
    const pct = (window.MINIMAP_RADAR && window.MINIMAP_RADAR.getExploredPercent) ? window.MINIMAP_RADAR.getExploredPercent(zone) : 0;
    modalEl.querySelector('#fm-pro-title').textContent = `🗺 ${bName.toUpperCase()} • ${pct}%`;
    const isMobFm = document.body.classList.contains('is-mobile');
    modalEl.querySelector('#fm-pro-sub').textContent = isMobFm
      ? tr(`Chụm 2 ngón: Zoom (${zb.min.toFixed(1)}x–${zb.max.toFixed(1)}x) • Kéo: Di chuyển`, `Pinch: Zoom (${zb.min.toFixed(1)}x–${zb.max.toFixed(1)}x) • Drag: Pan`)
      : tr(`Cuộn chuột: Zoom (${zb.min.toFixed(1)}x–${zb.max.toFixed(1)}x) • Kéo thả: Di chuyển`, `Scroll: Zoom (${zb.min.toFixed(1)}x–${zb.max.toFixed(1)}x) • Drag: Pan`);
    modalEl.querySelector('#fm-pro-close').textContent = isMobFm ? tr('✕ Đóng', '✕ Close') : tr('✕ Đóng [Tab / Esc]', '✕ Close [Tab / Esc]');
    modalEl.querySelector('#fm-reset-hero').textContent = tr('◎ Về Hero', '◎ Hero');

    bakeTerrainSnapshot(zone, T);
    buildSidebar(zone);
    modalEl.classList.add('show');
    if (window.AudioSFX) window.AudioSFX.play('ui_open');
  }

  function closeModal() {
    if (state.open && window.AudioSFX) window.AudioSFX.play('ui_close');
    state.open = false;
    state.dragging = false;
    if (modalEl) modalEl.classList.remove('show');
  }

  function toggleModal() {
    if (state.open) closeModal();
    else openModal();
  }

  function renderFrame(zone, hero, now) {
    if (!state.open || !ctx || !canvasEl || !zone) return;
    // Smooth zoom & pan lerp + strict map-boundary clamping (NEVER shows outside map or full layout!)
    const zb = getZoomBounds(zone);
    state.targetZoom = Math.max(zb.min, Math.min(zb.max, state.targetZoom));
    state.zoom += (state.targetZoom - state.zoom) * 0.22;
    state.camX += (state.targetX - state.camX) * 0.18;
    state.camY += (state.targetY - state.camY) * 0.18;
    clampMapCamera(zone);

    const W = canvasEl.width, H = canvasEl.height;
    const N = zone.size;
    const pxPerTile = (Math.min(W, H) / N) * state.zoom;
    const toScrX = (gx) => W / 2 + (gx - state.camX) * pxPerTile;
    const toScrY = (gy) => H / 2 + (gy - state.camY) * pxPerTile;

    const zLbl = modalEl && modalEl.querySelector('#fm-zoom-val');
    if (zLbl) zLbl.textContent = `${state.zoom.toFixed(1)}x`;

    ctx.fillStyle = '#07050f';
    ctx.fillRect(0, 0, W, H);
    ctx.imageSmoothingEnabled = false;

    // 1) Draw cached terrain snapshot (rectangular playable bounds)
    if (terrainCache) {
      const tb = terrainCache._bounds || { x0: 0, x1: N, y0: 0, y1: N };
      const x0 = toScrX(tb.x0), y0 = toScrY(tb.y0);
      const mapW = (tb.x1 - tb.x0) * pxPerTile;
      const mapH = (tb.y1 - tb.y0) * pxPerTile;
      ctx.drawImage(terrainCache, Math.round(x0), Math.round(y0), Math.round(mapW), Math.round(mapH));
      ctx.strokeStyle = 'rgba(214, 162, 94, 0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(Math.round(x0), Math.round(y0), Math.round(mapW), Math.round(mapH));
    }

    const isExp = (gx, gy) => !window.MINIMAP_RADAR || window.MINIMAP_RADAR.isExplored(zone, gx, gy);

    // 2) Draw 3 Restoration Facilities
    if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.getZoneFacilities) {
      const facs = window.SURVIVAL_REBUILD.getZoneFacilities(zone);
      for (const f of facs) {
        const sx = toScrX(f.gx), sy = toScrY(f.gy);
        const done = !!window.SURVIVAL_REBUILD.state.restored[f.id];
        ctx.fillStyle = '#16132b';
        ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = done ? '#6ef28a' : '#ffb74d';
        ctx.beginPath(); ctx.arc(sx, sy, 4, 0, Math.PI * 2); ctx.fill();
        if (state.zoom >= 1.35) {
          ctx.font = 'bold 10px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fff3d6';
          ctx.fillText(lang() === 'en' ? f.en : f.vi, sx, sy - 9);
        }
      }
    }

    // 3) Draw Enterables (Royal Citadel always visible; others when discovered)
    if (zone.enterables) {
      for (const e of zone.enterables) {
        if (e.poiType === 'portal') continue;
        const isLm = e.poiType === 'landmark';
        if (!isLm && !e.discovered && !isExp(e.gx, e.gy)) continue;
        const sx = toScrX(e.gx), sy = toScrY(e.gy);
        ctx.fillStyle = '#16132b';
        ctx.beginPath(); ctx.arc(sx, sy, isLm ? 9 : 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = isLm ? '#ffe082' : (e.poiType === 'cave' ? '#b388ff' : '#7ce8ff');
        ctx.beginPath(); ctx.arc(sx, sy, isLm ? 6.5 : 3.5, 0, Math.PI * 2); ctx.fill();
        if (isLm || state.zoom >= 1.7) {
          ctx.font = isLm ? '900 11px Consolas, monospace' : 'bold 9.5px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = isLm ? '#ffe082' : '#e6dcf2';
          ctx.fillText(isLm ? `👑 ${e.name}` : e.name, sx, sy - (isLm ? 12 : 8));
        }
      }
    }

    // 3b) Adventure POIs: Waystones, Lairs, Trials, Merchant & Treasure Map Dig Spots!
    if (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.getZoneData && !zone.isCave && !zone.isInterior) {
      const adv = window.ADVENTURE_WORLD.getZoneData(zone);
      const hasTMap = !!window.ADVENTURE_WORLD.state.treasureMapOwned[adv.rk];
      for (const ws of adv.waystones) {
        const lit = !!window.ADVENTURE_WORLD.state.waystonesLit[ws.id];
        const sx = toScrX(ws.gx), sy = toScrY(ws.gy);
        ctx.fillStyle = '#16132b';
        ctx.beginPath(); ctx.arc(sx, sy, 7.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = lit ? '#38f8ff' : '#8a829e';
        ctx.beginPath(); ctx.arc(sx, sy, 5.2, 0, Math.PI * 2); ctx.fill();
        ctx.font = 'bold 9.5px Consolas, monospace';
        ctx.textAlign = 'center';
        const wName = `❖ ${lang() === 'en' ? ws.en : ws.vi}`;
        ctx.fillStyle = '#0e0c18';
        ctx.fillText(wName, sx + 1, sy - 9);
        ctx.fillStyle = lit ? '#74faff' : '#c6bdd9';
        ctx.fillText(wName, sx, sy - 10);
      }
      if (window.TRAINING_DUMMY && window.TRAINING_DUMMY.getDummies) {
        const dummies = window.TRAINING_DUMMY.getDummies(zone);
        if (dummies && dummies.length) {
          const d0 = dummies[0];
          const dsx = toScrX(d0.gx), dsy = toScrY(d0.gy);
          ctx.fillStyle = '#ff4d6d';
          ctx.beginPath(); ctx.arc(dsx, dsy, 6.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(dsx, dsy, 4.0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ff4d6d';
          ctx.beginPath(); ctx.arc(dsx, dsy, 1.8, 0, Math.PI * 2); ctx.fill();
          ctx.font = 'bold 9.5px Consolas, monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffe6a3';
          ctx.fillText(lang() === 'en' ? '🎯 Training Dummy' : '🎯 Hình Nộm Tập', dsx, dsy - 10);
        }
      }
      if (hasTMap) {
        for (const l of adv.lairs) {
          if (window.ADVENTURE_WORLD.state.lairsOpened[l.id]) continue;
          const sx = toScrX(l.gx), sy = toScrY(l.gy);
          ctx.fillStyle = '#ff5964'; ctx.beginPath(); ctx.arc(sx, sy, 4.5, 0, Math.PI * 2); ctx.fill();
        }
        for (const d of adv.digs) {
          if (window.ADVENTURE_WORLD.state.digsOpened[d.id]) continue;
          const sx = toScrX(d.gx), sy = toScrY(d.gy);
          ctx.fillStyle = '#ffe082'; ctx.beginPath(); ctx.arc(sx, sy, 3.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      if (adv.merchant) {
        const sx = toScrX(adv.merchant.gx), sy = toScrY(adv.merchant.gy);
        ctx.fillStyle = '#e08cff'; ctx.beginPath(); ctx.arc(sx, sy, 5, 0, Math.PI * 2); ctx.fill();
      }
    }

    // 3c) 6 World Corridor Events along the 20k×50k journey
    if (!zone.isCave && !zone.isInterior && window.WORLD_EVENTS && window.WORLD_EVENTS.getEventDefs) {
      const rkEv = zone.regionKey || zone.key;
      for (const ev of window.WORLD_EVENTS.getEventDefs(rkEv)) {
        const sx = toScrX(ev.gx), sy = toScrY(ev.gy);
        ctx.fillStyle = '#141026';
        ctx.beginPath(); ctx.arc(sx, sy, 8, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = ev.color || '#ffd166';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.font = 'bold 10px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = ev.color || '#ffd166';
        ctx.fillText(ev.icon, sx, sy + 3.5);
        if (state.zoom >= 1.15) {
          const nm = lang() === 'en' ? ev.en : ev.vi;
          ctx.fillStyle = '#0e0c18';
          ctx.fillText(nm, sx + 1, sy - 11);
          ctx.fillStyle = '#fff3d6';
          ctx.fillText(nm, sx, sy - 12);
        }
      }
    }

    // 4) Ping Ring when clicking a sidebar POI
    if (state.ping) {
      state.ping.t -= 0.025;
      if (state.ping.t <= 0) state.ping = null;
      else {
        const px = toScrX(state.ping.gx), py = toScrY(state.ping.gy);
        const r = 8 + (1.6 - state.ping.t) * 26;
        ctx.strokeStyle = `rgba(255, 224, 130, ${Math.min(1, state.ping.t)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.stroke();
      }
    }

    // 5) Hero Marker
    if (hero) {
      const hx = toScrX(hero.gx), hy = toScrY(hero.gy);
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.008);
      ctx.fillStyle = '#0e0c14';
      ctx.beginPath(); ctx.arc(hx, hy, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pulse > 0.45 ? '#ffffff' : '#ff477e';
      ctx.beginPath(); ctx.arc(hx, hy, 4.8, 0, Math.PI * 2); ctx.fill();
    }
  }

  if (window.I18N && window.I18N.onChange) {
    window.I18N.onChange(() => {
      refreshDockLabels();
      if (state.open) openModal();
    });
  }

  window.FULLMAP_SYSTEM = {
    state,
    openModal,
    closeModal,
    toggleModal,
    setZoom,
    centerOnHero,
    updateDock,
    renderFrame,
    isOpen: () => state.open,
    registerHooks(h) { state.hooks = Object.assign(state.hooks, h || {}); ensureDock(); }
  };
})();
