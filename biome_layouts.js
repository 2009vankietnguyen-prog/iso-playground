(() => {
  'use strict';

  /**
   * BIOME LAYOUTS MODULE (biome_layouts.js) — ROAD-FIRST LOCK ARCHITECTURE (640x640)
   * All 5 Biomes (WOODS, CYBER, PYRAMID, FROST, FOUNDRY):
   *  Step 1: Lock full road network + 5-tile Grand Royal Avenue to Outer Boss Fortress into `roadMask`.
   *          All subsequent terrain/district fills are strictly forbidden from overwriting `roadMask`.
   *  Step 2: Place Town Center Hall (`center_<biome>`) at (C, C) & Colossal Boss Fortress (2.5x)
   *          at the outer map edge (WORLD_BORDERS.ROYAL_CITADEL_POS[rk]).
   *  Step 3: Place town buildings + 2 new `houses_extra_<biome>` per biome via strict `canPlaceBuilding`
   *          (min 3-tile road buffer, min 5-tile building gap, spiral search or skip).
   *  Step 4: Place 4 Fixed Waystone stone pads + twin flank street lamps along clear road edges.
   */

  function getZoneGridSize() {
    return 640;
  }

  const CENTER_META = {
    WOODS:   { key: 'center_woods',   label: 'Sảnh Trung Tâm Rừng Cổ',  desc: 'Trung tâm điều hành & nghỉ ngơi của Thảo Mộc Cổ Lâm.' },
    CYBER:   { key: 'center_neon',    label: 'Trung Tâm Đô Thị Neon',   desc: 'Sảnh chỉ huy & khôi phục hạ tầng Đô Thị Neon.' },
    PYRAMID: { key: 'center_desert',  label: 'Sảnh Thương Hội Sa Mạc',  desc: 'Trung tâm thương hội & nghỉ chân giữa Ốc Đảo.' },
    FROST:   { key: 'center_frost',   label: 'Hội Quán Cực Băng',       desc: 'Sảnh sưởi ấm & quản lý thị trấn Băng Giá.' },
    FOUNDRY: { key: 'center_foundry', label: 'Tổng Hành Dinh Lò Rèn',   desc: 'Sảnh chỉ huy kỹ thuật & khôi phục Lò Rèn Sắt.' }
  };

  function makeHelpers(ctx) {
    const {
      regionKey, N, C, T, SPRITES, NPC_ROLES,
      setCell, getTile, isWalk,
      addProp, addTower, addLamp,
      pois, npcs, enterables
    } = ctx;

    const occ = window.LANDMARK_FOOTPRINTS && window.LANDMARK_FOOTPRINTS.createOccupancyGrid
      ? window.LANDMARK_FOOTPRINTS.createOccupancyGrid(N, T)
      : null;
    const roadMask = new Uint8Array(N * N);

    const lockRoadCell = (tx, ty, roadTile, bridgeTile) => {
      if (tx < 18 || ty < 18 || tx >= N - 18 || ty >= N - 18) return;
      const cur = getTile(tx, ty);
      if (cur === T.VOID) return;
      const isLiq = (cur === T.WATER_CLEAR || cur === T.CYBER_WATER || cur === T.LAVA);
      setCell(tx, ty, isLiq ? bridgeTile : roadTile, true, 2);
      roadMask[tx * N + ty] = 1;
      if (occ) occ.markRoad(tx, ty);
    };

    const drawLockedRoad = (x0, y0, x1, y1, halfW, roadTile, bridgeTile) => {
      const steps = Math.max(1, Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const rx = Math.round(x0 + (x1 - x0) * t);
        const ry = Math.round(y0 + (y1 - y0) * t);
        for (let dx = -halfW; dx <= halfW; dx++) {
          for (let dy = -halfW; dy <= halfW; dy++) {
            lockRoadCell(rx + dx, ry + dy, roadTile, bridgeTile);
          }
        }
      }
    };

    const drawLockedRing = (cx, cy, radius, halfW, roadTile, bridgeTile) => {
      for (let deg = 0; deg < 360; deg += 0.5) {
        const rad = (deg * Math.PI) / 180;
        const rx = Math.round(cx + Math.cos(rad) * radius);
        const ry = Math.round(cy + Math.sin(rad) * radius);
        for (let ox = -halfW; ox <= halfW; ox++) {
          for (let oy = -halfW; oy <= halfW; oy++) {
            lockRoadCell(rx + ox, ry + oy, roadTile, bridgeTile);
          }
        }
      }
    };

    // Road-safe terrain fillers: NEVER overwrite any locked roadMask tile!
    const safeFillRect = (x0, y0, w, h, tid, walk, elev) => {
      for (let x = x0; x < x0 + w; x++) {
        for (let y = y0; y < y0 + h; y++) {
          if (x < 18 || y < 18 || x >= N - 18 || y >= N - 18) continue;
          if (roadMask[x * N + y]) continue;
          setCell(x, y, tid, walk, elev);
        }
      }
    };

    const safeFillCircle = (cx, cy, r, tid, walk, elev) => {
      const r2 = r * r;
      for (let x = cx - r; x <= cx + r; x++) {
        for (let y = cy - r; y <= cy + r; y++) {
          if (x < 18 || y < 18 || x >= N - 18 || y >= N - 18) continue;
          if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > r2) continue;
          if (roadMask[x * N + y]) continue;
          setCell(x, y, tid, walk, elev);
        }
      }
    };

    const registerEnterable = (id, name, poiType, gx, gy, exitGx, exitGy, desc = '', showOnMap = true) => {
      const item = { id, name, poiType, enterable: true, showOnMap, regionKey, gx, gy, exitGx, exitGy, desc };
      if (enterables) enterables.push(item);
      if (poiType !== 'portal') {
        pois.push({ id, name, desc: desc || `${poiType.toUpperCase()} — bấm [F] để vào.`, gx, gy, cx: gx, cy: gy, found: poiType === 'landmark' || poiType === 'town_center', poiType, enterable: true });
      }
      return item;
    };

    const spawnNpcAt = (gx, gy, roleIdx, homeRad = 3) => {
      const pool = NPC_ROLES[regionKey] || NPC_ROLES.MEADOW;
      const tpl = pool[roleIdx % pool.length];
      if (!isWalk(gx, gy)) return;
      npcs.push({
        id: npcs.length,
        regionKey,
        name: tpl.name, role: tpl.role,
        gx, gy, homeX: gx, homeY: gy, tx: gx, ty: gy,
        radius: homeRad, facingLeft: false, animT: 0, waitT: 1.2 + (roleIdx % 3),
        lines: tpl.lines
      });
    };

    const getExtraSpr = (key, fallbackSpr) => {
      if (SPRITES.housesExtra && SPRITES.housesExtra[key]) return SPRITES.housesExtra[key];
      return fallbackSpr;
    };

    // Place Town Center Hall (`center_<biome>`) right at (C, C)
    const placeTownCenter = (fallbackSpr) => {
      const meta = CENTER_META[regionKey] || CENTER_META.WOODS;
      const spr = (SPRITES.centerHalls && SPRITES.centerHalls[regionKey]) || fallbackSpr;
      const bSpec = window.LANDMARK_FOOTPRINTS && window.LANDMARK_FOOTPRINTS.getBuildingSpec(meta.key);
      const box = bSpec ? bSpec.box : { x0: -7, y0: -6, x1: 6, y1: 5 };
      addProp(C, C, spr, spr._anchorOx || 280, spr._anchorOy || 480, 7, {
        buildingKey: meta.key,
        isTownCenter: true,
        enterable: true,
        poiType: 'town_center',
        diamondCollision: true,
        force: true
      });
      if (occ) occ.markBox(C, C, { x0: box.x0 - 3, y0: box.y0 - 3, x1: box.x1 + 3, y1: box.y1 + 3 }, 4);
      const dGx = C - 1, dGy = C + 7;
      registerEnterable(`${regionKey}_town_center`, meta.label, 'town_center', dGx, dGy, dGx, dGy + 1, meta.desc, true);
      return { doorGx: dGx, doorGy: dGy };
    };

    // Place Colossal Outer Boss Fortress (2.5x scale) at ROYAL_CITADEL_POS[regionKey] + Grand Royal Avenue
    const placeOuterBossFortress = (spr, name, desc, roadTile, bridgeTile, extra = {}) => {
      const rc = (window.WORLD_BORDERS && window.WORLD_BORDERS.ROYAL_CITADEL_POS && window.WORLD_BORDERS.ROYAL_CITADEL_POS[regionKey])
        || { gx: C, gy: 82 };
      const spec = window.LANDMARK_FOOTPRINTS && window.LANDMARK_FOOTPRINTS.getSpec(null, regionKey);
      const dGx = rc.gx + (spec && spec.door ? spec.door.dx : 0);
      const dGy = rc.gy + (spec && spec.door ? spec.door.dy : 28);

      // Lock 5-tile-wide Grand Royal Avenue straight to the Boss Fortress SW stairs (stop cleanly outside solidBoxes!)
      const appY = dGy + 16;
      if (rc.gx > C + 60) {
        // NE Boss Fortress: run East from East Town Gate then straight North to Boss Approach
        const startX = C + 86, startY = C - 66;
        drawLockedRoad(startX, startY, dGx, startY, 2, roadTile, bridgeTile);
        drawLockedRoad(dGx, startY, dGx, appY, 2, roadTile, bridgeTile);
      } else if (rc.gx < C - 60) {
        // NW Boss Fortress (Sunken Pyramid): run West from West Town Gate then straight North to Boss Approach
        const startX = C - 86, startY = C;
        drawLockedRoad(startX, startY, dGx, startY, 2, roadTile, bridgeTile);
        drawLockedRoad(dGx, startY, dGx, appY, 2, roadTile, bridgeTile);
      } else {
        // North Boss Fortress: run North from North Town Gate -> elbow -> straight into SW gate
        const startY = C - 86;
        const elbowY = Math.round((startY + appY) * 0.5);
        drawLockedRoad(C, startY, C, elbowY, 2, roadTile, bridgeTile);
        drawLockedRoad(C, elbowY, dGx, elbowY, 2, roadTile, bridgeTile);
        drawLockedRoad(dGx, elbowY, dGx, appY, 2, roadTile, bridgeTile);
      }
      drawLockedRoad(dGx, appY, dGx, dGy + 3, 2, roadTile, bridgeTile);

      safeFillCircle(rc.gx, rc.gy, 46, roadTile, true, 2);
      const lmProp = addProp(rc.gx, rc.gy, spr, spr._anchorOx || 1200, spr._anchorOy || 2100, 26, {
        ...extra,
        isMegaLandmark: true,
        diamondCollision: true,
        enterable: true,
        poiType: 'landmark',
        shadowRx: 520,
        shadowRy: 240,
        force: true
      });
      if (occ) occ.markLandmark(rc.gx, rc.gy, regionKey);
      registerEnterable(`${regionKey}_landmark`, name, 'landmark', dGx, dGy, dGx, dGy + 2, desc, true);

      // Avenue lamps flanking the Grand Royal Avenue approach
      for (let gy = appY + 12; gy <= Math.min(C - 90, appY + 110); gy += 22) {
        addLamp(dGx - 4, gy);
        addLamp(dGx + 4, gy);
      }
      return { prop: lmProp, rc, doorGx: dGx, doorGy: dGy };
    };

    const placeWaystonePads = (wsList, padTile) => {
      for (const ws of wsList) {
        safeFillCircle(ws.gx, ws.gy, 4, padTile, true, 2);
        addLamp(ws.gx - 3, ws.gy);
        addLamp(ws.gx + 3, ws.gy);
        if (occ) occ.markBox(ws.gx, ws.gy, { x0: -4, y0: -4, x1: 4, y1: 4 }, 4);
      }
      return wsList;
    };

    const placePortal = (px, py) => {
      ctx.portal.gx = px;
      ctx.portal.gy = py;
    };

    const placeBuilding = (bKey, rawGx, rawGy, fallbackSpr, ox, oy, rad = 4, opts = {}) => {
      const bSpec = window.LANDMARK_FOOTPRINTS ? window.LANDMARK_FOOTPRINTS.getBuildingSpec(bKey) : null;
      const box = bSpec ? bSpec.box : { x0: -rad, y0: -rad, x1: rad, y1: rad };
      let gx = rawGx, gy = rawGy;
      if (occ) {
        const safe = occ.findSafeSpot(rawGx, rawGy, box, 3, {
          checkRoads: opts.checkRoads !== false,
          roadPad: opts.roadPad != null ? opts.roadPad : 3,
          bldgPad: opts.bldgPad != null ? opts.bldgPad : 5,
          getTile,
          centerC: C,
          maxRad: opts.maxRad || 48
        });
        if (!safe) return null; // NEVER place on roads or overlapping another building!
        gx = safe.gx;
        gy = safe.gy;
        occ.markBox(gx, gy, box);
      }
      const spr = getExtraSpr(bKey, fallbackSpr);
      const p = addProp(gx, gy, spr, spr._anchorOx || ox, spr._anchorOy || oy, rad, {
        buildingKey: bKey,
        enterable: !!opts.enterable,
        poiType: opts.poiType || null,
        force: true
      });
      if (p && opts.enterable && opts.poiType) {
        const dCfg = window.INTERIORS && window.INTERIORS.DOOR_CONFIG && window.INTERIORS.DOOR_CONFIG[bKey];
        const dGx = dCfg ? (gx + dCfg.dx) : gx;
        const dGy = dCfg ? (gy + dCfg.dy) : (gy + rad + 1);
        const fDx = dCfg && dCfg.facing === 'SE' ? 1 : 0;
        const fDy = dCfg && dCfg.facing === 'SW' ? 1 : 0;
        registerEnterable(`${regionKey}_${bKey}_${gx}_${gy}`, opts.label || bKey, opts.poiType, dGx, dGy, dGx + fDx, dGy + fDy, opts.desc || '', opts.showOnMap !== false);
      }
      return p;
    };

    const placeTowerSafe = (rawGx, rawGy, tv) => {
      const bSpec = window.LANDMARK_FOOTPRINTS ? window.LANDMARK_FOOTPRINTS.getBuildingSpec('cyberTower') : null;
      const box = bSpec ? bSpec.box : { x0: -4, y0: -4, x1: 4, y1: 4 };
      let gx = rawGx, gy = rawGy;
      if (occ) {
        const safe = occ.findSafeSpot(rawGx, rawGy, box, 3, { checkRoads: true, roadPad: 3, bldgPad: 5, getTile, centerC: C, maxRad: 36 });
        if (!safe) return null;
        gx = safe.gx;
        gy = safe.gy;
        occ.markBox(gx, gy, box);
      }
      const p = addTower(gx, gy, tv, 4);
      if (p) p.buildingKey = 'cyberTower';
      return p;
    };

    return {
      occ, roadMask, lockRoadCell, drawLockedRoad, drawLockedRing,
      safeFillRect, safeFillCircle, registerEnterable, spawnNpcAt,
      placeTownCenter, placeOuterBossFortress, placeWaystonePads,
      placePortal, placeBuilding, placeTowerSafe
    };
  }

  // =========================================================================
  // 1. EMERALD WOODS — Center Hall + Outer North World Tree + Ranger/Mushroom Houses
  // =========================================================================
  function buildEmeraldWoods(ctx) {
    const { N, C, T, SPRITES, setCell, getTile, isWalk, addChoppable, addLamp, hash2, smoothNoise, spawn } = ctx;
    const h = makeHelpers(ctx);

    // 0) Wide Emerald River south of town (carved BEFORE Road-First Lock so Ancient Wooden Bridge auto-places!)
    for (let x = Math.max(22, C - 126); x < Math.min(N - 22, C + 126); x++) {
      const ry = Math.round(C + 54 + Math.sin(x * 0.028) * 6);
      for (let dy = -4; dy <= 4; dy++) {
        const ty = ry + dy;
        if (getTile(x, ty) !== T.VOID) setCell(x, ty, T.WATER_CLEAR, false, 1);
      }
    }

    // 1) ROAD-FIRST LOCK: South Wooden Ferry Pier + Firefly Wooden Bridge + 360° Ring Road + 4 Cardinal Trails
    h.safeFillCircle(C, C, 20, T.DIRT_PATH, true, 2);
    h.safeFillRect(C - 8, C + 65, 16, 10, T.WOOD_BRIDGE, true, 2); // Bến Đò gỗ (Ferry Pier)
    h.drawLockedRing(C, C, 84, 2, T.DIRT_PATH, T.WOOD_BRIDGE);
    h.drawLockedRoad(C, C + 14, C, C + 106, 2, T.DIRT_PATH, T.WOOD_BRIDGE);
    h.drawLockedRoad(C, C - 14, C, C - 96,  2, T.DIRT_PATH, T.WOOD_BRIDGE);
    h.drawLockedRoad(C - 14, C, C - 116, C, 2, T.DIRT_PATH, T.WOOD_BRIDGE);
    h.drawLockedRoad(C + 14, C, C + 116, C, 2, T.DIRT_PATH, T.WOOD_BRIDGE);

    // 2) Town Center Hall (`center_woods`) at (C, C) & Colossal Outer Boss Fortress (`world_tree`) at North edge
    h.placeTownCenter(SPRITES.cabin);
    const lm = h.placeOuterBossFortress(SPRITES.worldTree, 'Đại Thụ Cổ Boss', 'Pháo Đài Đại Thụ Thế Giới khổng lồ ở rìa Bắc Rừng Cổ.', T.DIRT_PATH, T.WOOD_BRIDGE, { isWorldTree: true });

    // SIGNATURE SPAWN ENTRANCE: Wooden Ferry Pier on South bank -> cross Firefly Wooden Bridge into Town Clearing!
    spawn.gx = C; spawn.gy = C + 70;
    h.placePortal(lm.doorGx, lm.doorGy);
    h.spawnNpcAt(C - 6, C + 68, 0, 3);
    h.spawnNpcAt(C + 6, C + 68, 1, 3);
    for (const [lx, ly] of [[C - 16, C - 16], [C + 16, C - 16], [C - 16, C + 16], [C + 16, C + 16]]) addLamp(lx, ly);
    // Firefly bridge lanterns flanking the Ancient Wooden Bridge & Ferry Pier
    for (let gy = C + 44; gy <= C + 72; gy += 7) {
      addLamp(C - 4, gy);
      addLamp(C + 4, gy);
    }

    // 2b) 4 Fixed Waystones
    const fixedWaystones = h.placeWaystonePads([
      { id: 'WOODS_ws_0', vi: 'Waystone Bến Đò Ngọc',        en: 'Emerald Pier Waystone',  gx: C - 9,        gy: C + 70,         defaultLit: true },
      { id: 'WOODS_ws_1', vi: 'Waystone Rừng Tây',           en: 'West Forest Waystone',   gx: C - 108,      gy: C - 7,          defaultLit: false },
      { id: 'WOODS_ws_2', vi: 'Waystone Rừng Đông',          en: 'East Forest Waystone',   gx: C + 108,      gy: C - 7,          defaultLit: false },
      { id: 'WOODS_ws_3', vi: 'Waystone Cổng Pháo Đài Boss', en: 'Boss Fortress Waystone', gx: lm.doorGx + 8, gy: lm.doorGy + 16, defaultLit: false }
    ], T.DIRT_PATH);

    // 3) Forest Glades & Town Buildings (Ranger Lodge, Mushroom Alchemist & 3 Ancient Tree Shrines!)
    h.safeFillCircle(C - 42, C + 26, 22, T.WOODS_GRASS, true, 1);
    h.safeFillCircle(C + 42, C + 26, 22, T.WOODS_GRASS, true, 1);
    h.safeFillCircle(C - 42, C - 40, 22, T.WOODS_GRASS, true, 1);
    h.safeFillCircle(C + 42, C - 40, 22, T.WOODS_GRASS, true, 1);

    // v25 EMERALD WOODS GRAND ARCHITECTURE OVERHAUL (+6 Unique Forest Buildings + Centerpieces!)
    h.placeBuilding('woods_ancient_treehouse', C - 38, C - 36, SPRITES.cabin, 42, 70, 5, { enterable: true, poiType: 'lodge', label: 'Tháp Cổ Thụ Xoắn Ốc', desc: 'Ngôi nhà gỗ đôi bắc cầu treo trên cổ thụ ngàn năm.' });
    h.placeBuilding('woods_glow_shroom_house', C + 38, C + 28, SPRITES.cabin, 42, 70, 5, { enterable: true, poiType: 'shop', label: 'Nhà Nấm Phát Quang', desc: 'Tiệm pha chế độc dược & bào tử ánh sáng kỳ ảo.' });
    h.placeBuilding('woods_moonwell_shrine', C + 36, C - 36, SPRITES.fountain, 42, 70, 4, { frontTile: T.DIRT_PATH });
    h.placeBuilding('woods_ranger_watchtower', C - 38, C + 28, SPRITES.cabin, 42, 70, 4, { enterable: true, poiType: 'civic', label: 'Đài Canh Rừng Ngọc', desc: 'Tháp gác gỗ phủ dây leo canh giữ cửa rừng sâu.' });
    h.placeBuilding('woods_spirit_archway', C + 58, C - 16, SPRITES.cabin, 42, 70, 4, { frontTile: T.DIRT_PATH });
    h.placeBuilding('woods_waterwheel_mill', C - 58, C - 16, SPRITES.cabin, 42, 70, 5, { enterable: true, poiType: 'forge', label: 'Xưởng Cưa Guồng Nước', desc: 'Xưởng chế biến gỗ quý & rèn trang bị rừng sâu.' });
    h.placeBuilding('prop_bounty_board', C - 16, C + 36, SPRITES.cabin, 42, 70, 2, { roadPad: 2, bldgPad: 3 });
    h.placeBuilding('prop_pet_house', C + 18, C - 22, SPRITES.cabin, 42, 70, 3, { roadPad: 2, bldgPad: 3 });
    h.placeBuilding('prop_merchant_wagon', C + 18, C + 36, SPRITES.marketStall, 42, 70, 3, { roadPad: 2, bldgPad: 3 });
    h.spawnNpcAt(C - 26, C + 36, 2, 3);
    h.spawnNpcAt(C + 26, C + 36, 3, 3);
    h.spawnNpcAt(C - 26, C - 28, 4, 3);
    h.spawnNpcAt(C + 26, C - 28, 5, 3);

    // 4) Optimized Staggered Forest outside town & roads (~60% fewer draw calls, 1.3x lush canopies)
    const wMin = Math.max(22, C - 134), wMax = Math.min(N - 22, C + 134);
    for (let x = wMin, rowIdx = 0; x < wMax; x += 5, rowIdx++) {
      const stagger = (rowIdx & 1) ? 2 : 0;
      for (let y = wMin + stagger; y < wMax; y += 5) {
        const tx = x + Math.floor((hash2(x, y, 513) - 0.5) * 2);
        const ty = y + Math.floor((hash2(x, y, 521) - 0.5) * 2);
        if (tx < wMin || ty < wMin || tx >= wMax || ty >= wMax) continue;
        if (!isWalk(tx, ty) || h.roadMask[tx * N + ty] || getTile(tx, ty) !== T.WOODS_GRASS) continue;
        if (Math.hypot(tx - C, ty - C) < 92) continue;
        if (Math.hypot(tx - lm.rc.gx, ty - lm.rc.gy) < 58) continue;
        if (h.occ && !h.occ.canPlace(tx, ty, { x0: -1, y0: -1, x1: 1, y1: 1 }, 2, { checkRoads: true, roadPad: 2, bldgPad: 2, getTile })) continue;
        const r = hash2(tx, ty, 509);
        const fbm = smoothNoise(tx * 0.05, ty * 0.05, 31);
        if (r < 0.24 - (fbm - 0.5) * 0.14) continue;
        if (r > 0.84) addChoppable(tx, ty, 'mushroom', r > 0.92 ? 1 : 0);
        else addChoppable(tx, ty, 'tree', Math.floor(r * 9) % 3);
      }
    }

    return {
      roadMask: h.roadMask,
      fixedWaystones,
      fogClearZones: [
        { gx: C, gy: C, r: 44 },
        { gx: lm.rc.gx, gy: lm.rc.gy, r: 36 }
      ]
    };
  }

  // =========================================================================
  // 2. NEON METROPOLIS — Center Neon Hall + Outer NE Cyber Citadel + Ramen/Clinic
  // =========================================================================
  function buildNeonMetropolis(ctx) {
    const { N, C, T, SPRITES, setCell, getTile, isWalk, addChoppable, addLamp, hash2, spawn, globalDrones } = ctx;
    const h = makeHelpers(ctx);

    // 0) Clean Cyber Floor inside city footprint + outer canal
    const wallMin = C - 104, wallMax = C + 104;
    for (let x = wallMin - 4; x <= wallMax + 4; x++) {
      for (let y = wallMin - 4; y <= wallMax + 4; y++) {
        if (getTile(x, y) === T.VOID) continue;
        const onCanal = (x < wallMin || x > wallMax || y < wallMin || y > wallMax);
        setCell(x, y, onCanal ? T.CYBER_WATER : T.CYBER_FLOOR, !onCanal, 1);
      }
    }

    // 1) ROAD-FIRST LOCK: Octagonal Sky-Transit Pad + Orthogonal Cyber Night-Market Grid + NE Laser Avenue
    h.safeFillCircle(C, C, 20, T.CYBER_FLOOR, true, 2);
    // Octagonal Hologram Sky-Transit Pad at South Entrance
    h.safeFillCircle(C, C + 78, 11, T.CYBER_BRIDGE, true, 2);
    const avenues = [C - 72, C, C + 72];
    for (const ax of [C - 72, C + 72]) h.drawLockedRoad(ax, wallMin - 12, ax, wallMax + 12, 2, T.ROAD_CYBER, T.CYBER_BRIDGE);
    for (const ay of [C - 72, C + 72]) h.drawLockedRoad(wallMin - 12, ay, wallMax + 12, ay, 2, T.ROAD_CYBER, T.CYBER_BRIDGE);
    // Central cardinal avenues stop cleanly outside Town Center Hall footprint (C±14)
    h.drawLockedRoad(C, C + 14, C, wallMax + 12, 2, T.ROAD_CYBER, T.CYBER_BRIDGE);
    h.drawLockedRoad(C, C - 14, C, wallMin - 12, 2, T.ROAD_CYBER, T.CYBER_BRIDGE);
    h.drawLockedRoad(C - 14, C, C - 124, C, 2, T.ROAD_CYBER, T.CYBER_BRIDGE);
    h.drawLockedRoad(C + 14, C, C + 124, C, 2, T.ROAD_CYBER, T.CYBER_BRIDGE);

    // 2) Town Center Hall (`center_neon`) at (C, C) & Colossal NE Boss Fortress (`cyber_castle`)
    h.placeTownCenter(SPRITES.cyberArcade);
    const lm = h.placeOuterBossFortress(SPRITES.cyberCastle, 'Pháo Đài Neon Spire', 'Đại Pháo Đài Công Nghệ Neon khổng lồ ở rìa Đông Bắc.', T.ROAD_CYBER, T.CYBER_BRIDGE);

    // SIGNATURE SPAWN ENTRANCE: Octagonal Neon Sky-Transit Pad at South Boulevard!
    spawn.gx = C; spawn.gy = C + 78;
    h.placePortal(lm.doorGx, lm.doorGy);
    h.spawnNpcAt(C - 6, C + 74, 0, 3);
    h.spawnNpcAt(C + 6, C + 74, 1, 3);
    for (const [lx, ly] of [[C - 18, C - 18], [C + 18, C - 18], [C - 18, C + 18], [C + 18, C + 18], [C - 9, C + 72], [C + 9, C + 72], [C - 9, C + 84], [C + 9, C + 84]]) addLamp(lx, ly);
    for (let gy = C + 24; gy <= C + 66; gy += 12) { addLamp(C - 4, gy); addLamp(C + 4, gy); }

    // 2b) 4 Fixed Waystones
    const fixedWaystones = h.placeWaystonePads([
      { id: 'CYBER_ws_0', vi: 'Waystone Sân Đáp Sky-Pad',    en: 'Sky-Pad Waystone',       gx: C - 12,        gy: C + 78,         defaultLit: true },
      { id: 'CYBER_ws_1', vi: 'Waystone Khu Tây',            en: 'West Sector Waystone',   gx: C - 116,       gy: C - 7,          defaultLit: false },
      { id: 'CYBER_ws_2', vi: 'Waystone Khu Đông',           en: 'East Sector Waystone',   gx: C + 116,       gy: C - 7,          defaultLit: false },
      { id: 'CYBER_ws_3', vi: 'Waystone Cổng Pháo Đài Boss', en: 'Boss Fortress Waystone', gx: lm.doorGx + 8, gy: lm.doorGy + 16, defaultLit: false }
    ], T.ROAD_CYBER);

    // 3) Checkerboard Night-Market Districts: Ramen Shop, Cyber Clinic, Neon Arcade & Drone Garage!
    h.placeBuilding('neon_ramen_shop', C - 34, C + 44, SPRITES.cyberArcade, 62, 96, 5, { enterable: true, poiType: 'shop', label: 'Quán Ramen Đêm Neon', desc: 'Mì ramen nóng hổi dưới ánh đèn neon ngay đại lộ Chợ Đêm.' });
    h.placeBuilding('neon_cyber_clinic', C + 34, C + 44, SPRITES.cyberArcade, 62, 96, 5, { enterable: true, poiType: 'lodge', label: 'Phòng Khám Cyber', desc: 'Trạm hồi phục & nâng cấp sinh học ngay đại lộ Chợ Đêm.' });
    h.placeBuilding('neon_arcade', C - 36, C - 36, SPRITES.cyberArcade, 62, 96, 5, { enterable: true, poiType: 'shop', label: 'Quán Arcade & Hologram Lounge', desc: 'Khu giải trí thực tế ảo & quầy đổi quà neon.' });
    h.placeBuilding('neon_drone_garage', C + 36, C - 36, SPRITES.cyberArcade, 62, 96, 5, { enterable: true, poiType: 'forge', label: 'Gara Sửa Holo-Drone', desc: 'Trạm bảo trì & nâng cấp công nghệ Holo-Drone.' });
    h.placeBuilding('neon_holo_tower', C + 58, C + 18, SPRITES.cyberArcade, 62, 96, 5, { enterable: true, poiType: 'shop', label: 'Tháp Cyber Holo-Lounge', desc: 'Tòa tháp giải trí hologram cao tầng bậc nhất Neon.' });
    h.spawnNpcAt(C - 24, C + 44, 2, 3);
    h.spawnNpcAt(C + 24, C + 44, 3, 3);
    h.spawnNpcAt(C - 24, C - 26, 4, 3);
    h.spawnNpcAt(C + 24, C - 26, 5, 3);

    const towerCoords = [
      [C - 54, C + 54, 0], [C + 54, C + 54, 1],
      [C - 54, C - 54, 2], [C + 54, C - 54, 3],
      [C - 90, C - 36, 1], [C - 90, C + 36, 2],
      [C + 90, C - 36, 3], [C + 90, C + 36, 0]
    ];
    for (const [tx, ty, tv] of towerCoords) h.placeTowerSafe(tx, ty, tv);

    const cMin = Math.max(22, C - 134), cMax = Math.min(N - 22, C + 134);
    for (let x = cMin, rowIdx = 0; x < cMax; x += 5, rowIdx++) {
      const stagger = (rowIdx & 1) ? 2 : 0;
      for (let y = cMin + stagger; y < cMax; y += 5) {
        if (!isWalk(x, y) || h.roadMask[x * N + y] || getTile(x, y) !== T.CYBER_FLOOR) continue;
        if (x > wallMin - 6 && x < wallMax + 6 && y > wallMin - 6 && y < wallMax + 6) continue;
        if (Math.hypot(x - lm.rc.gx, y - lm.rc.gy) < 58) continue;
        if (h.occ && !h.occ.canPlace(x, y, { x0: -1, y0: -1, x1: 1, y1: 1 }, 2, { checkRoads: true, roadPad: 2, bldgPad: 2, getTile })) continue;
        const r = hash2(x, y, 613);
        if (r < 0.45) continue;
        if (r > 0.82) addChoppable(x, y, 'foundryCrate', 0);
        else addChoppable(x, y, 'holoTree', r > 0.65 ? 1 : 0);
      }
    }

    for (let i = 0; i < 12; i++) {
      globalDrones.push({
        axis: i % 2 === 0 ? 'x' : 'y',
        lane: avenues[i % avenues.length],
        pos: 60 + i * 16,
        dir: i % 2 ? 1 : -1,
        col: i % 2 ? '#4ef7ff' : '#ff5ee2'
      });
    }

    return {
      roadMask: h.roadMask,
      fixedWaystones,
      fogClearZones: [
        { gx: C, gy: C, r: 44 },
        { gx: lm.rc.gx, gy: lm.rc.gy, r: 36 }
      ]
    };
  }

  // =========================================================================
  // 3. SUNKEN PYRAMID — Center Hall + Outer North Pyramid + Spice House/Observatory
  // =========================================================================
  function buildSunkenPyramid(ctx) {
    const { N, C, T, SPRITES, getTile, isWalk, addChoppable, addLamp, hash2, spawn } = ctx;
    const h = makeHelpers(ctx);

    // 0) Sparkling South Oasis Lagoon carved BEFORE Road-First Lock (with lush palm shore & wooden footbridge!)
    h.safeFillCircle(C - 18, C + 66, 14, T.OASIS_GRASS, true, 1);
    h.safeFillCircle(C - 18, C + 66, 7, T.WATER_CLEAR, false, 1);

    // 1) ROAD-FIRST LOCK: 360° Sandstone Ring Road + 4 Cardinal Avenues + Grand Royal Avenue to NW Sunken Pyramid
    h.safeFillCircle(C, C, 20, T.SAND_BRICK, true, 2);
    h.drawLockedRing(C, C, 84, 2, T.SAND_BRICK, T.WOOD_BRIDGE);
    h.drawLockedRoad(C, C + 14, C, C + 106, 2, T.SAND_BRICK, T.WOOD_BRIDGE);
    h.drawLockedRoad(C, C - 14, C, C - 96,  2, T.SAND_BRICK, T.WOOD_BRIDGE);
    h.drawLockedRoad(C - 14, C, C - 116, C, 2, T.SAND_BRICK, T.WOOD_BRIDGE);
    h.drawLockedRoad(C + 14, C, C + 116, C, 2, T.SAND_BRICK, T.WOOD_BRIDGE);

    // 2) Town Center Hall (`center_desert`) at (C, C) & Colossal NW Boss Fortress (`sunken_pyramid`)
    h.placeTownCenter(SPRITES.desertTemple);
    const lm = h.placeOuterBossFortress(SPRITES.pyramid, 'Đại Kim Tự Tháp Boss', 'Đại Kim Tự Tháp Hoàng Gia khổng lồ ở rìa Tây Bắc Sa Mạc.', T.SAND_BRICK, T.BRIDGE);

    // SIGNATURE SPAWN ENTRANCE: Caravan Oasis Lagoon & Sandstone Gate!
    spawn.gx = C; spawn.gy = C + 74;
    h.placePortal(lm.doorGx, lm.doorGy);
    h.spawnNpcAt(C - 6, C + 70, 0, 3);
    h.spawnNpcAt(C + 6, C + 70, 1, 3);
    // 4 Mirror Obelisks framing the Central Desert Plaza symmetrically!
    for (const [ox, oy] of [[C - 18, C - 18], [C + 18, C - 18], [C - 18, C + 18], [C + 18, C + 18]]) {
      h.placeBuilding('obelisk', ox, oy, SPRITES.obelisk, 16, 48, 1, { checkRoads: true, roadPad: 2, bldgPad: 2 });
      addLamp(ox + (ox < C ? -3 : 3), oy);
    }
    // Palm rows framing the Oasis shore
    for (const [px, py] of [[C - 28, C + 60], [C - 28, C + 72], [C - 10, C + 76], [C - 10, C + 56]]) {
      if (isWalk(px, py) && !h.roadMask[px * N + py]) addChoppable(px, py, 'palm', 0);
    }

    // 2b) 4 Fixed Waystones
    const fixedWaystones = h.placeWaystonePads([
      { id: 'PYRAMID_ws_0', vi: 'Waystone Ốc Đảo Thương Đoàn', en: 'Caravan Oasis Waystone', gx: C + 10,        gy: C + 72,         defaultLit: true },
      { id: 'PYRAMID_ws_1', vi: 'Waystone Cồn Cát Tây',        en: 'West Dune Waystone',     gx: C - 108,       gy: C - 7,          defaultLit: false },
      { id: 'PYRAMID_ws_2', vi: 'Waystone Cồn Cát Đông',       en: 'East Dune Waystone',     gx: C + 108,       gy: C - 7,          defaultLit: false },
      { id: 'PYRAMID_ws_3', vi: 'Waystone Cổng Pháo Đài Boss', en: 'Boss Fortress Waystone', gx: lm.doorGx + 8, gy: lm.doorGy + 16, defaultLit: false }
    ], T.SAND_BRICK);

    // 3) v25 SUNKEN PYRAMID GRAND EMPIRE OVERHAUL (+6 Unique Desert Architectures + Centerpieces!)
    h.placeBuilding('desert_spice_bazaar', C - 38, C + 32, SPRITES.tent, 41, 60, 5, { enterable: true, poiType: 'shop', label: 'Chợ Hương Liệu Hoàng Gia', desc: 'Khu lều thảm Ba Tư rực rỡ hương liệu & báu vật sa mạc.' });
    h.placeBuilding('desert_oasis_bathhouse', C - 54, C + 58, SPRITES.desertTemple, 64, 92, 5, { frontTile: T.SAND_BRICK });
    h.spawnNpcAt(C - 24, C + 40, 2, 3);

    // SE Royal Caravan & Villa District
    h.safeFillRect(C + 20, C + 20, 52, 52, T.SAND_BRICK, true, 2);
    h.placeBuilding('desert_windcatcher_villa', C + 38, C + 56, SPRITES.tent, 41, 60, 5, { enterable: true, poiType: 'lodge', label: 'Biệt Thự Tháp Gió', desc: 'Dinh thự sa mạc nhiều tầng đón gió mát cực chill.' });
    h.placeBuilding('desert_scarab_vault', C + 58, C + 30, SPRITES.desertTemple, 64, 92, 5, { enterable: true, poiType: 'civic', label: 'Kho Báu Bọ Hung Cổ', desc: 'Ngân khố linh thiêng canh giữ bởi tượng Anubis hắc diện thạch.' });
    h.placeBuilding('desert_solar_obelisk', C + 28, C + 26, SPRITES.obelisk, 41, 60, 4, { roadPad: 2, bldgPad: 3 });
    h.spawnNpcAt(C + 44, C + 42, 3, 3);

    // NW & NE Astrolabe Dome & Interactive Centerpieces
    h.placeBuilding('desert_astrolabe_dome', C - 40, C - 40, SPRITES.desertTemple, 64, 92, 5, { enterable: true, poiType: 'shrine', label: 'Đài Thiên Văn Hoàng Kim', desc: 'Vòm thiên cầu xanh lam khắc cổ tự đo quỹ đạo mặt trời.' });
    h.placeBuilding('desertTemple', C + 40, C - 40, SPRITES.desertTemple, 64, 92, 5, { enterable: true, poiType: 'shrine', label: 'Đền Gương Đông Bắc' });
    h.placeBuilding('prop_bounty_board', C - 16, C + 54, SPRITES.tent, 41, 60, 2, { roadPad: 2, bldgPad: 3 });
    h.placeBuilding('prop_teleport_gazebo', C + 18, C - 22, SPRITES.desertTemple, 41, 60, 3, { roadPad: 2, bldgPad: 3 });
    h.placeBuilding('prop_merchant_wagon', C + 18, C + 54, SPRITES.marketStall, 41, 60, 3, { roadPad: 2, bldgPad: 3 });
    h.spawnNpcAt(C - 26, C - 26, 4, 3);
    h.spawnNpcAt(C + 26, C - 26, 5, 3);

    // 4) Outer Desert Cacti & Palms
    const pMin = Math.max(22, C - 134), pMax = Math.min(N - 22, C + 134);
    for (let x = pMin; x < pMax; x += 5) {
      for (let y = pMin; y < pMax; y += 5) {
        if (!isWalk(x, y) || h.roadMask[x * N + y] || getTile(x, y) !== T.SAND) continue;
        if (Math.hypot(x - C, y - C) < 92) continue;
        if (Math.hypot(x - lm.rc.gx, y - lm.rc.gy) < 58) continue;
        if (h.occ && !h.occ.canPlace(x, y, { x0: -1, y0: -1, x1: 1, y1: 1 }, 2, { checkRoads: true, roadPad: 2, bldgPad: 2, getTile })) continue;
        const r = hash2(x, y, 719);
        if (r < 0.72) continue;
        if (r > 0.90) addChoppable(x, y, 'cactus', Math.floor(r * 10) % 2);
        else addChoppable(x, y, 'palm', r > 0.80 ? 1 : 0);
      }
    }

    return {
      roadMask: h.roadMask,
      fixedWaystones,
      fogClearZones: [
        { gx: C, gy: C, r: 44 },
        { gx: lm.rc.gx, gy: lm.rc.gy, r: 36 }
      ]
    };
  }

  // =========================================================================
  // 4. FROST CITADEL — Center Hall + Outer North Frost Citadel + Tavern/Crystal Workshop
  // =========================================================================
  function buildFrostCitadel(ctx) {
    const { N, C, T, SPRITES, setCell, getTile, isWalk, addProp, addChoppable, addLamp, hash2, smoothNoise, spawn } = ctx;
    const h = makeHelpers(ctx);

    for (let x = 18; x < N - 18; x++) {
      for (let y = 18; y < N - 18; y++) {
        if (getTile(x, y) === T.ICE_SLIP) setCell(x, y, T.SNOW, true, 0);
      }
    }

    // 0b) Glacial Fissure Moat at South Approach (y = C+44..C+49) -> Royal Ice-Stone Bridge auto-spans it!
    for (let x = Math.max(22, C - 76); x <= Math.min(N - 22, C + 76); x++) {
      for (let ty = C + 44; ty <= C + 49; ty++) {
        if (getTile(x, ty) !== T.VOID) setCell(x, ty, T.WATER_CLEAR, false, 1);
      }
    }

    // 1) ROAD-FIRST LOCK: 360° Frost Ring Road + Royal Ice-Stone Bridge + Imperial Ice Avenue to North Frost Citadel
    h.safeFillCircle(C, C, 20, T.STONE_PLAZA, true, 2);
    h.safeFillCircle(C, C + 68, 12, T.STONE_PLAZA, true, 2); // Arctic Waystation Forecourt
    h.drawLockedRing(C, C, 84, 2, T.STONE_PLAZA, T.BRIDGE);
    h.drawLockedRoad(C, C + 14, C, C + 106, 2, T.STONE_PLAZA, T.BRIDGE);
    h.drawLockedRoad(C, C - 14, C, C - 96,  2, T.STONE_PLAZA, T.BRIDGE);
    h.drawLockedRoad(C - 14, C, C - 116, C, 2, T.STONE_PLAZA, T.BRIDGE);
    h.drawLockedRoad(C + 14, C, C + 116, C, 2, T.STONE_PLAZA, T.BRIDGE);

    // 2) Town Center Hall (`center_frost`) at (C, C) & Colossal Outer Boss Fortress (`frost_citadel`)
    h.placeTownCenter(SPRITES.igloo);
    const lm = h.placeOuterBossFortress(SPRITES.frostCitadel, 'Pháo Đài Băng Giá', 'Pháo Đài Băng Hoàng Gia khổng lồ ở rìa Bắc Tuyết Nguyên.', T.STONE_PLAZA, T.BRIDGE);

    // SIGNATURE SPAWN ENTRANCE: South Arctic Waystation -> Royal Ice-Stone Bridge -> Imperial Ice Avenue!
    spawn.gx = C; spawn.gy = C + 72;
    h.placePortal(lm.doorGx, lm.doorGy);
    h.spawnNpcAt(C - 6, C + 68, 0, 3);
    h.spawnNpcAt(C + 6, C + 68, 1, 3);
    for (const [lx, ly] of [[C - 18, C - 18], [C + 18, C - 18], [C - 18, C + 18], [C + 18, C + 18], [C - 4, C + 43], [C + 4, C + 43], [C - 4, C + 51], [C + 4, C + 51]]) addLamp(lx, ly);

    // 2b) 4 Fixed Waystones
    const fixedWaystones = h.placeWaystonePads([
      { id: 'FROST_ws_0', vi: 'Waystone Trạm Gác Tuyết',     en: 'Arctic Waystation',      gx: C - 9,         gy: C + 70,         defaultLit: true },
      { id: 'FROST_ws_1', vi: 'Waystone Tuyết Nguyên Tây',   en: 'West Tundra Waystone',   gx: C - 108,       gy: C - 7,          defaultLit: false },
      { id: 'FROST_ws_2', vi: 'Waystone Tuyết Nguyên Đông',  en: 'East Tundra Waystone',   gx: C + 108,       gy: C - 7,          defaultLit: false },
      { id: 'FROST_ws_3', vi: 'Waystone Cổng Pháo Đài Boss', en: 'Boss Fortress Waystone', gx: lm.doorGx + 8, gy: lm.doorGy + 16, defaultLit: false }
    ], T.STONE_PLAZA);

    // 3) South Arctic Waystation (Tavern, Crystal Workshop & 2 Cozy Igloos) + North Frost Barracks & Bathhouse
    h.placeBuilding('frost_arctic_tavern', C - 32, C + 64, SPRITES.igloo, 44, 58, 5, { enterable: true, poiType: 'lodge', label: 'Quán Trọ Gỗ Tuyết', desc: 'Lò sưởi ấm áp & súp nóng ngay Trạm Dừng Chân Bắc Cực.' });
    h.placeBuilding('frost_crystal_workshop', C + 32, C + 64, SPRITES.igloo, 44, 58, 5, { enterable: true, poiType: 'forge', label: 'Xưởng Pha Lê Băng', desc: 'Chế tác vũ khí & tinh thể băng vĩnh cửu.' });
    h.placeBuilding('frost_nordic_hall', C - 56, C + 62, SPRITES.igloo, 44, 58, 5, { enterable: true, poiType: 'lodge', label: 'Đại Sảnh Gỗ Bắc Âu', desc: 'Đại sảnh đầu rồng gỗ thông ấm áp giữa bão tuyết.' });
    h.placeBuilding('igloo', C + 56, C + 62, SPRITES.igloo, 44, 58, 4, { enterable: true, poiType: 'shop', label: 'Igloo Tiếp Tế Đông' });
    h.placeBuilding('frost_barracks', C - 32, C + 24, SPRITES.igloo, 44, 58, 4, { enterable: true, poiType: 'civic', label: 'Doanh Trại Băng', desc: 'Doanh trại đội cận vệ Hoàng Thành Băng.' });
    h.placeBuilding('frost_bathhouse', C + 32, C + 24, SPRITES.igloo, 44, 58, 5, { enterable: true, poiType: 'lodge', label: 'Nhà Tắm Suối Nóng', desc: 'Suối nước nóng tự nhiên — ngâm mình hồi 100% HP & Thể Lực!' });
    h.spawnNpcAt(C - 22, C + 64, 2, 3);
    h.spawnNpcAt(C + 22, C + 64, 3, 3);

    // 4) TWO compact Ice-Slide Puzzle Arenas cleanly on East & West wings
    const arenas = [
      { cx: C - 48, cy: C - 38, stoppers: [[-3, -3], [3, -3], [3, 2], [-3, 3]] },
      { cx: C + 48, cy: C - 38, stoppers: [[-3, -3], [3, -2], [-3, 3], [3, 3]] }
    ];
    for (let ai = 0; ai < arenas.length; ai++) {
      const ar = arenas[ai];
      h.safeFillRect(ar.cx - 7, ar.cy - 7, 14, 14, T.ICE_SLIP, true, 3);
      if (h.occ) h.occ.markBox(ar.cx, ar.cy, { x0: -8, y0: -8, x1: 8, y1: 8 }, 4);
      for (const [sx, sy] of ar.stoppers) {
        if (!h.roadMask[(ar.cx + sx) * N + (ar.cy + sy)]) {
          addProp(ar.cx + sx, ar.cy + sy, SPRITES.iceCrystal, 23, 50, 0, { force: true, noShadow: true });
        }
      }
      h.spawnNpcAt(ar.cx + (ai === 0 ? 8 : -8), ar.cy, ai + 4, 2);
    }

    // 5) Optimized Staggered Snow-Pine Forest (~60% fewer draw calls, 1.3x canopies)
    const fMin = Math.max(22, C - 134), fMax = Math.min(N - 22, C + 134);
    for (let x = fMin, rowIdx = 0; x < fMax; x += 5, rowIdx++) {
      const stagger = (rowIdx & 1) ? 2 : 0;
      for (let y = fMin + stagger; y < fMax; y += 5) {
        const tx = x + Math.floor((hash2(x, y, 829) - 0.5) * 2);
        const ty = y + Math.floor((hash2(x, y, 839) - 0.5) * 2);
        if (tx < fMin || ty < fMin || tx >= fMax || ty >= fMax) continue;
        if (!isWalk(tx, ty) || h.roadMask[tx * N + ty] || getTile(tx, ty) !== T.SNOW) continue;
        if (Math.hypot(tx - C, ty - C) < 92) continue;
        if (Math.hypot(tx - lm.rc.gx, ty - lm.rc.gy) < 58) continue;
        if (h.occ && !h.occ.canPlace(tx, ty, { x0: -1, y0: -1, x1: 1, y1: 1 }, 2, { checkRoads: true, roadPad: 2, bldgPad: 2, getTile })) continue;
        const r = hash2(tx, ty, 823);
        const fbm = smoothNoise(tx * 0.05, ty * 0.05, 41);
        if (r < 0.24 - (fbm - 0.5) * 0.14) continue;
        if (r > 0.84) addChoppable(tx, ty, 'iceCrystal', 0);
        else addChoppable(tx, ty, 'snowPine', r > 0.56 ? 1 : 0);
      }
    }

    return {
      roadMask: h.roadMask,
      fixedWaystones,
      fogClearZones: [
        { gx: C, gy: C, r: 44 },
        { gx: lm.rc.gx, gy: lm.rc.gy, r: 36 }
      ]
    };
  }

  // =========================================================================
  // 5. IRON FOUNDRY — Center Hall + Outer NE Blast Furnace + Boiler/Clockwork Houses
  // =========================================================================
  function buildIronFoundry(ctx) {
    const { N, C, T, SPRITES, setCell, getTile, isWalk, addChoppable, addLamp, addMover, hash2, spawn } = ctx;
    const h = makeHelpers(ctx);

    // 0) Volcanic ash floor + 2 Lava Trenches (carved BEFORE Road-First Lock so Iron Bridges auto-place!)
    for (let x = Math.max(20, C - 128); x < Math.min(N - 20, C + 128); x++) {
      for (let y = Math.max(20, C - 128); y < Math.min(N - 20, C + 128); y++) {
        if (getTile(x, y) === T.VOID) continue;
        const inLava = (y >= C - 48 && y <= C - 44) || (y >= C + 48 && y <= C + 52);
        setCell(x, y, inLava ? T.LAVA : T.FOUNDRY_FLOOR, !inLava, 1);
      }
    }

    // 1) ROAD-FIRST LOCK: South Minecart Rail Depot + Riveted Steel Bridge over Lava + 3 Parallel Rail Workshops
    h.safeFillCircle(C, C, 20, T.RAIL_FLOOR, true, 2);
    h.safeFillRect(C - 14, C + 64, 28, 14, T.RAIL_FLOOR, true, 2); // Nhà Ga Xe Goòng (Minecart Rail Depot)
    h.drawLockedRoad(C, C + 14, C, C + 106, 2, T.RAIL_FLOOR, T.IRON_BRIDGE);
    h.drawLockedRoad(C, C - 14, C, C - 96,  2, T.RAIL_FLOOR, T.IRON_BRIDGE);
    h.drawLockedRoad(C - 116, C, C - 14, C, 2, T.RAIL_FLOOR, T.IRON_BRIDGE);
    h.drawLockedRoad(C + 14, C, C + 116, C, 2, T.RAIL_FLOOR, T.IRON_BRIDGE);
    h.drawLockedRoad(C - 86, C + 74, C + 86, C + 74, 2, T.RAIL_FLOOR, T.IRON_BRIDGE);
    h.drawLockedRoad(C - 86, C - 66, C + 86, C - 66, 2, T.RAIL_FLOOR, T.IRON_BRIDGE);
    h.drawLockedRoad(C - 74, C + 76, C - 74, C - 68, 2, T.RAIL_FLOOR, T.IRON_BRIDGE);
    h.drawLockedRoad(C + 74, C + 76, C + 74, C - 68, 2, T.RAIL_FLOOR, T.IRON_BRIDGE);

    // 2) Town Center Hall (`center_foundry`) at (C, C) & Colossal NE Boss Fortress (`iron_foundry`)
    h.placeTownCenter(SPRITES.steamTower);
    const lm = h.placeOuterBossFortress(SPRITES.foundry, 'Pháo Đài Lò Cao', 'Tổ Hợp Lò Cao Hoàng Gia khổng lồ ở rìa Đông Bắc.', T.RAIL_FLOOR, T.IRON_BRIDGE);

    // SIGNATURE SPAWN ENTRANCE: Minecart Rail Depot -> Riveted Steel Bridge over Blazing Lava Trench!
    spawn.gx = C; spawn.gy = C + 70;
    h.placePortal(lm.doorGx, lm.doorGy);
    h.spawnNpcAt(C - 6, C + 68, 0, 3);
    h.spawnNpcAt(C + 6, C + 68, 1, 3);
    for (const [lx, ly] of [[C - 18, C - 18], [C + 18, C - 18], [C - 18, C + 18], [C + 18, C + 18], [C - 4, C + 47], [C + 4, C + 47], [C - 4, C + 54], [C + 4, C + 54]]) addLamp(lx, ly);

    // 2b) 4 Fixed Waystones
    const fixedWaystones = h.placeWaystonePads([
      { id: 'FOUNDRY_ws_0', vi: 'Waystone Nhà Ga Xe Goòng',    en: 'Rail Depot Waystone',    gx: C - 10,        gy: C + 68,         defaultLit: true },
      { id: 'FOUNDRY_ws_1', vi: 'Waystone Xưởng Tây',          en: 'West Yard Waystone',     gx: C - 108,       gy: C - 7,          defaultLit: false },
      { id: 'FOUNDRY_ws_2', vi: 'Waystone Xưởng Đông',         en: 'East Yard Waystone',     gx: C + 108,       gy: C - 7,          defaultLit: false },
      { id: 'FOUNDRY_ws_3', vi: 'Waystone Cổng Pháo Đài Boss', en: 'Boss Fortress Waystone', gx: lm.doorGx + 8, gy: lm.doorGy + 16, defaultLit: false }
    ], T.RAIL_FLOOR);

    // 3) 3 Parallel Industrial Workshops (Boiler Smelter, Clockwork Armory, Refinery & Rail Depot)
    h.placeBuilding('foundry_boiler_smelter', C - 38, C + 26, SPRITES.steamTower, 39, 102, 5, { enterable: true, poiType: 'forge', label: 'Nhà Lò Hơi Áp Suất', desc: 'Lò nấu quặng áp suất cao của khu công nghiệp.' });
    h.placeBuilding('foundry_clockwork_armory', C + 38, C + 26, SPRITES.steamTower, 39, 102, 5, { enterable: true, poiType: 'shop', label: 'Kho Vũ Khí Bánh Răng', desc: 'Chế tạo bánh răng & giáp trụ cơ khí.' });
    h.placeBuilding('foundry_refinery', C - 38, C - 24, SPRITES.steamTower, 39, 102, 5, { enterable: true, poiType: 'forge', label: 'Xưởng Ép Hơi Nước', desc: 'Phân xưởng luyện kim & nâng cấp trang bị áp suất cao.' });
    h.placeBuilding('foundry_gear_house', C + 38, C - 24, SPRITES.steamTower, 39, 102, 5, { enterable: true, poiType: 'forge', label: 'Xưởng Bánh Răng Hơi Nước', desc: 'Phân xưởng gạch đỏ lắp bánh răng đồng khổng lồ.' });
    h.placeBuilding('foundry_depot', C - 30, C + 64, SPRITES.steamTower, 39, 102, 5, { enterable: true, poiType: 'forge', label: 'Nhà Ga Đầu Máy', desc: 'Nhà ga đầu máy đặt dọc trục đường ray xe goòng chính.' });
    h.placeBuilding('steamTower', C + 44, C + 64, SPRITES.steamTower, 39, 102, 4, { enterable: true, poiType: 'forge', label: 'Xưởng Đúc Ga Nam' });
    for (const [gx, gy, sp] of [[C - 56, C + 18, 1.1], [C + 56, C + 18, -1.1]]) addMover({ type: 'gear', gx, gy, speed: sp });
    h.spawnNpcAt(C - 26, C + 36, 2, 3);
    h.spawnNpcAt(C + 26, C + 36, 3, 3);
    h.spawnNpcAt(C - 56, C - 12, 4, 3);
    h.spawnNpcAt(C + 56, C - 12, 5, 3);

    const iMin = Math.max(22, C - 134), iMax = Math.min(N - 22, C + 134);
    for (let x = iMin, rowIdx = 0; x < iMax; x += 5, rowIdx++) {
      const stagger = (rowIdx & 1) ? 2 : 0;
      for (let y = iMin + stagger; y < iMax; y += 5) {
        if (!isWalk(x, y) || h.roadMask[x * N + y] || getTile(x, y) !== T.FOUNDRY_FLOOR) continue;
        if (Math.hypot(x - C, y - C) < 92) continue;
        if (Math.hypot(x - lm.rc.gx, y - lm.rc.gy) < 58) continue;
        if (h.occ && !h.occ.canPlace(x, y, { x0: -1, y0: -1, x1: 1, y1: 1 }, 2, { checkRoads: true, roadPad: 2, bldgPad: 2, getTile })) continue;
        const r = hash2(x, y, 911);
        if (r < 0.42) continue;
        if (r > 0.78) addChoppable(x, y, 'foundryCrate', 0);
        else addChoppable(x, y, 'charredTree', Math.floor(r * 9) % 3);
      }
    }

    return {
      roadMask: h.roadMask,
      fixedWaystones,
      fogClearZones: [
        { gx: C, gy: C, r: 44 },
        { gx: lm.rc.gx, gy: lm.rc.gy, r: 36 }
      ]
    };
  }

  function populateBiome(ctx) {
    switch (ctx.regionKey) {
      case 'WOODS':   return buildEmeraldWoods(ctx);
      case 'CYBER':   return buildNeonMetropolis(ctx);
      case 'PYRAMID': return buildSunkenPyramid(ctx);
      case 'FROST':   return buildFrostCitadel(ctx);
      case 'FOUNDRY': return buildIronFoundry(ctx);
      default:        return null;
    }
  }

  window.BIOME_LAYOUTS = {
    getZoneGridSize,
    populateBiome
  };
})();
