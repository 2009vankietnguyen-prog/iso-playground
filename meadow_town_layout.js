(() => {
  'use strict';

  /**
   * Central Meadow Layout (640x640, C=320) — ROAD-FIRST LOCK ARCHITECTURE:
   *  Step 1: Lock full 360° Ring Road (r=86), 4 Cardinal Avenues, and 5-tile Grand Royal Avenue
   *          to the outer North Boss Fortress into `roadMask` (strictly immutable afterwards).
   *  Step 2: Place Town Center Hall (`center_meadow`) at (C, C) and Colossal Boss Fortress (`meadow_hub`, 2.5x)
   *          at the North map frontier (WORLD_BORDERS.ROYAL_CITADEL_POS.MEADOW).
   *  Step 3: Place town districts + new extra houses (`meadow_bakery`, `meadow_apothecary`) via strict
   *          canPlaceBuilding (min 3-tile road buffer, min 5-tile building gap, spiral fallback or skip).
   *  Step 4: Place 4 fixed Waystone stone pads + twin street lamps at clear roadside junctions.
   */
  function populateCentralMeadow(ctx) {
    const {
      N, C, R_CONT,
      T, SPRITES, NPC_ROLES,
      setCell, getTile, isWalk, fillRect, fillCircle,
      addProp, addChoppable, addLamp, addMover,
      hash2, smoothNoise,
      spawn, portal, pois, npcs, enterables
    } = ctx;

    const getMeadowSpr = (key, fallbackSpr) => {
      if (SPRITES.housesExtra && SPRITES.housesExtra[key]) return SPRITES.housesExtra[key];
      if (SPRITES.meadow && SPRITES.meadow[key]) return SPRITES.meadow[key];
      return fallbackSpr;
    };

    const roadTile = T.STONE_PLAZA;
    const bridgeTile = T.WOOD_BRIDGE;
    const rRing = 86;
    const rGate = 104;

    const occ = window.LANDMARK_FOOTPRINTS && window.LANDMARK_FOOTPRINTS.createOccupancyGrid
      ? window.LANDMARK_FOOTPRINTS.createOccupancyGrid(N, T)
      : null;
    const roadMask = new Uint8Array(N * N);

    const lockRoadCell = (tx, ty, tileId) => {
      if (tx < 18 || ty < 18 || tx >= N - 18 || ty >= N - 18) return;
      const cur = getTile(tx, ty);
      if (cur === T.VOID) return;
      const finalTile = (cur === T.WATER_CLEAR || cur === T.CYBER_WATER || cur === T.LAVA) ? bridgeTile : tileId;
      setCell(tx, ty, finalTile, true, 2);
      roadMask[tx * N + ty] = 1;
      if (occ) occ.markRoad(tx, ty);
    };

    const drawLockedRoad = (x0, y0, x1, y1, halfW, tileId = roadTile) => {
      const steps = Math.max(1, Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const rx = Math.round(x0 + (x1 - x0) * t);
        const ry = Math.round(y0 + (y1 - y0) * t);
        for (let dx = -halfW; dx <= halfW; dx++) {
          for (let dy = -halfW; dy <= halfW; dy++) {
            lockRoadCell(rx + dx, ry + dy, tileId);
          }
        }
      }
    };

    // Road-safe terrain fillers: NEVER overwrite any tile locked in roadMask!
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

    const placedBuildings = [];
    const hiddenForestBuildings = [];
    let choppableCount = 0;

    const registerEnterable = (id, name, poiType, gx, gy, exitGx, exitGy, desc = '') => {
      const item = { id, name, poiType, enterable: true, regionKey: 'MEADOW', gx, gy, exitGx, exitGy, desc };
      if (enterables) enterables.push(item);
      if (poiType !== 'portal') {
        pois.push({ id, name, desc: desc || `${poiType.toUpperCase()} — bấm [F] để vào.`, gx, gy, cx: gx, cy: gy, found: poiType === 'landmark' || poiType === 'town_center', poiType, enterable: true });
      }
      return item;
    };

    const spawnNpcAt = (gx, gy, roleIdx, homeRad = 3) => {
      const pool = NPC_ROLES.MEADOW;
      const tpl = pool[roleIdx % pool.length];
      if (!isWalk(gx, gy)) return;
      npcs.push({
        id: npcs.length,
        regionKey: 'MEADOW',
        name: tpl.name, role: tpl.role,
        gx, gy, homeX: gx, homeY: gy, tx: gx, ty: gy,
        radius: homeRad, facingLeft: false, animT: 0, waitT: 1.2 + (roleIdx % 3),
        lines: tpl.lines
      });
    };

    const placeBuilding = (district, key, rawGx, rawGy, footR, fallbackSpr, opts = {}) => {
      const bSpec = window.LANDMARK_FOOTPRINTS && window.LANDMARK_FOOTPRINTS.getBuildingSpec(key);
      const box = bSpec ? bSpec.box : { x0: -footR, y0: -footR, x1: footR, y1: footR };
      let gx = rawGx, gy = rawGy;
      if (occ) {
        const safe = occ.findSafeSpot(rawGx, rawGy, box, 3, {
          checkRoads: !opts.skipRoadGuard,
          roadPad: opts.roadPad != null ? opts.roadPad : 3,
          bldgPad: opts.bldgPad != null ? opts.bldgPad : 5,
          getTile,
          centerC: C,
          maxRad: opts.maxRad || 48
        });
        if (!safe) return null; // NEVER place on top of roads or overlapping another building!
        gx = safe.gx;
        gy = safe.gy;
        occ.markBox(gx, gy, box);
      }
      const spr = getMeadowSpr(key, fallbackSpr);
      const isEnter = !!opts.enterable;
      const prop = addProp(gx, gy, spr, 64, 96, footR, {
        meadowKey: key,
        buildingKey: key,
        enterable: isEnter,
        poiType: opts.poiType || null,
        diamondCollision: true,
        force: true
      });
      const doorCfg = window.INTERIORS && window.INTERIORS.DOOR_CONFIG && window.INTERIORS.DOOR_CONFIG[key];
      const ddx = doorCfg ? (doorCfg.facing === 'SE' ? 1 : 0) : (opts.doorDx || 0);
      const ddy = doorCfg ? (doorCfg.facing === 'SW' ? 1 : 0) : (opts.doorDy != null ? opts.doorDy : 1);
      const baseDoorGx = doorCfg ? (gx + doorCfg.dx) : (gx + ddx * (footR + 1));
      const baseDoorGy = doorCfg ? (gy + doorCfg.dy) : (gy + ddy * (footR + 1));
      for (let s = 0; s <= 1; s++) {
        const fx = baseDoorGx + ddx * s;
        const fy = baseDoorGy + ddy * s;
        if (fx > 18 && fy > 18 && fx < N - 18 && fy < N - 18 && !roadMask[fx * N + fy]) {
          setCell(fx, fy, opts.frontTile || roadTile, true, 2);
        }
      }
      if (isEnter && opts.poiType) {
        registerEnterable(`MEADOW_${key}_${gx}_${gy}`, opts.label || key, opts.poiType, baseDoorGx, baseDoorGy, baseDoorGx + ddx, baseDoorGy + ddy, opts.desc || '');
      }
      const rec = { district, key, gx, gy, footR, enterable: isEnter, poiType: opts.poiType || null };
      placedBuildings.push(rec);
      if (opts.hiddenInForest) hiddenForestBuildings.push(rec);
      return prop;
    };

    // =========================================================================
    // STEP 0: CLEAR NATURAL WATER INSIDE TOWN + CARVE NW WATERMILL STREAM
    // =========================================================================
    for (let x = C - 96; x <= C + 96; x++) {
      for (let y = C - 96; y <= C + 96; y++) {
        if (getTile(x, y) === T.WATER_CLEAR) setCell(x, y, T.GRASS, true, 1);
      }
    }
    const streamPts = [
      [C - 152, C - 88], [C - 132, C - 72], [C - 118, C - 61],
      [C - 111, C - 53], [C - 114, C - 34], [C - 126, C - 16]
    ];
    for (let i = 0; i < streamPts.length - 1; i++) {
      const [x0, y0] = streamPts[i], [x1, y1] = streamPts[i + 1];
      const steps = Math.max(1, Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2);
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const sx = Math.round(x0 + (x1 - x0) * t);
        const sy = Math.round(y0 + (y1 - y0) * t);
        for (let ox = -1; ox <= 1; ox++) {
          for (let oy = -1; oy <= 1; oy++) {
            setCell(sx + ox, sy + oy, T.WATER_CLEAR, false, 1);
          }
        }
      }
    }

    // =========================================================================
    // STEP 1 (ROAD-FIRST LOCK): LOCK FULL 360° RING ROAD, 4 AVENUES & BOSS ROYAL AVENUE
    // =========================================================================
    const rc = (window.WORLD_BORDERS && window.WORLD_BORDERS.ROYAL_CITADEL_POS && window.WORLD_BORDERS.ROYAL_CITADEL_POS.MEADOW)
      || { gx: C, gy: 82 };
    const lmSpec = window.LANDMARK_FOOTPRINTS ? window.LANDMARK_FOOTPRINTS.getSpec(null, 'MEADOW') : null;
    const bossDoorGx = rc.gx + (lmSpec && lmSpec.door ? lmSpec.door.dx : -32);
    const bossDoorGy = rc.gy + (lmSpec && lmSpec.door ? lmSpec.door.dy : 13);

    // 1a) Central Plaza apron (not roadMask so center_meadow can sit cleanly inside, except avenues radiating out)
    fillCircle(C, C, 20, T.STONE_PLAZA, true, 2);

    // 1b) 4 Cardinal Main Avenues (5 tiles wide: halfW = 2) + Welcoming South Village Gate Entrance
    drawLockedRoad(C, C + 14, C, C + rGate + 18, 2, roadTile); // South Entrance Avenue
    drawLockedRoad(C, C - 14, C, C - rGate - 16, 2, roadTile); // North Avenue
    drawLockedRoad(C + 14, C, C + rGate + 26, C, 2, roadTile); // East Avenue
    drawLockedRoad(C - 14, C, C - rGate - 26, C, 2, roadTile); // West Avenue
    // Welcoming cobbled South Village Gate forecourt
    safeFillCircle(C, C + 74, 9, T.STONE_PLAZA, true, 2);

    // 1c) Seamless 360° Closed Ring Road (deg step = 0.5° -> ZERO broken segments!)
    for (let deg = 0; deg < 360; deg += 0.5) {
      const rad = (deg * Math.PI) / 180;
      const rx = Math.round(C + Math.cos(rad) * rRing);
      const ry = Math.round(C + Math.sin(rad) * rRing);
      for (let ox = -2; ox <= 2; ox++) {
        for (let oy = -2; oy <= 2; oy++) {
          lockRoadCell(rx + ox, ry + oy, roadTile);
        }
      }
    }

    // 1d) 5-Tile-Wide Grand Royal Avenue from North Town Gate straight to Outer Boss Fortress SW Gate!
    const elbowY = Math.round((C - rGate + bossDoorGy + 16) * 0.5);
    drawLockedRoad(C, C - rGate, C, elbowY, 2, roadTile);
    drawLockedRoad(C, elbowY, bossDoorGx, elbowY, 2, roadTile);
    drawLockedRoad(bossDoorGx, elbowY, bossDoorGx, bossDoorGy + 3, 2, roadTile);

    // =========================================================================
    // STEP 2: TOWN CENTER HALL (`center_meadow`) AT (C, C) + COLOSSAL BOSS FORTRESS AT NORTH EDGE
    // =========================================================================
    const centerBox = (window.LANDMARK_FOOTPRINTS && window.LANDMARK_FOOTPRINTS.getBuildingSpec('center_meadow'))
      ? window.LANDMARK_FOOTPRINTS.getBuildingSpec('center_meadow').box
      : { x0: -7, y0: -6, x1: 6, y1: 5 };
    const centerSpr = (SPRITES.centerHalls && SPRITES.centerHalls.MEADOW) || SPRITES.stoneCastle;
    addProp(C, C, centerSpr, centerSpr._anchorOx || 280, centerSpr._anchorOy || 480, 7, {
      buildingKey: 'center_meadow',
      isTownCenter: true,
      enterable: true,
      poiType: 'town_center',
      diamondCollision: true,
      force: true
    });
    if (occ) occ.markBox(C, C, { x0: centerBox.x0 - 3, y0: centerBox.y0 - 3, x1: centerBox.x1 + 3, y1: centerBox.y1 + 3 }, 4);
    const centerDoorX = C - 1, centerDoorY = C + 7;
    registerEnterable('MEADOW_town_center', 'Trung Tâm Thảo Nguyên', 'town_center', centerDoorX, centerDoorY, centerDoorX, centerDoorY + 1, 'Sảnh quản lý thị trấn, khôi phục hạ tầng & nghỉ ngơi.');
    placedBuildings.push({ district: 'Quảng trường Trung Tâm', key: 'center_meadow', gx: C, gy: C, footR: 7, enterable: true, poiType: 'town_center' });

    for (const [cx, cy] of [[C - 16, C - 16], [C + 16, C - 16], [C - 16, C + 16], [C + 16, C + 16]]) {
      addLamp(cx, cy);
    }

    // SIGNATURE SPAWN ENTRANCE: South Village Gate Avenue lined with twin lantern rows -> Central Fountain Plaza!
    spawn.gx = C; spawn.gy = C + 72;
    portal.gx = bossDoorGx; portal.gy = bossDoorGy;

    // Colossal Boss Fortress (2.5x scale) at North Frontier!
    safeFillCircle(rc.gx, rc.gy, 46, T.STONE_PLAZA, true, 2);
    addProp(rc.gx, rc.gy, SPRITES.meadowHub, SPRITES.meadowHub._anchorOx || 1175, SPRITES.meadowHub._anchorOy || 2000, 26, {
      buildingKey: 'meadow_hub',
      isMegaLandmark: true,
      diamondCollision: true,
      enterable: true,
      poiType: 'landmark',
      shadowRx: 520,
      shadowRy: 240,
      force: true
    });
    registerEnterable('MEADOW_landmark', 'Pháo Đài Thảo Nguyên', 'landmark', bossDoorGx, bossDoorGy, bossDoorGx, bossDoorGy + 2, 'Pháo Đài Boss Thảo Nguyên khổng lồ ở rìa Bắc bản đồ.');
    placedBuildings.push({ district: 'Quảng Trường Boss Rìa Bắc', key: 'meadow_hub', gx: rc.gx, gy: rc.gy, footR: 26, enterable: true, poiType: 'landmark' });
    if (occ) occ.markLandmark(rc.gx, rc.gy, 'MEADOW');

    // Twin lantern rows along South Entrance Avenue (C+76 -> C+22) & North Grand Royal Avenue to Boss Fortress
    for (let gy = C - rGate - 10; gy >= elbowY + 8; gy -= 18) {
      addLamp(C - 4, gy);
      addLamp(C + 4, gy);
    }
    for (let gy = elbowY - 8; gy >= bossDoorGy + 12; gy -= 18) {
      addLamp(bossDoorGx - 4, gy);
      addLamp(bossDoorGx + 4, gy);
    }
    for (let gy = C + 22; gy <= C + 78; gy += 11) {
      addLamp(C - 4, gy);
      addLamp(C + 4, gy);
    }

    spawnNpcAt(C - 6, C + 68, 0, 3);
    spawnNpcAt(C + 6, C + 68, 1, 3);

    // =========================================================================
    // STEP 2b: 4 FIXED WAYSTONE PADS (stone circle + 2 flanking street lamps!)
    // =========================================================================
    const fixedWaystones = [
      { id: 'MEADOW_ws_0', vi: 'Waystone Cổng Làng',           en: 'Village Gate Waystone',   gx: C - 9,        gy: C + 68,          defaultLit: true },
      { id: 'MEADOW_ws_1', vi: 'Waystone Rừng Tây',           en: 'West Forest Waystone',    gx: C - rGate - 16, gy: C - 6,         defaultLit: false },
      { id: 'MEADOW_ws_2', vi: 'Waystone Rừng Đông',          en: 'East Forest Waystone',    gx: C + rGate + 16, gy: C - 6,         defaultLit: false },
      { id: 'MEADOW_ws_3', vi: 'Waystone Cổng Pháo Đài Boss', en: 'Boss Fortress Waystone',  gx: bossDoorGx + 8, gy: bossDoorGy + 16, defaultLit: false }
    ];
    for (const ws of fixedWaystones) {
      safeFillCircle(ws.gx, ws.gy, 4, T.STONE_PLAZA, true, 2);
      addLamp(ws.gx - 3, ws.gy);
      addLamp(ws.gx + 3, ws.gy);
      if (occ) occ.markBox(ws.gx, ws.gy, { x0: -4, y0: -4, x1: 4, y1: 4 }, 4);
    }

    // =========================================================================
    // STEP 3: 4 SPACIOUS TOWN DISTRICTS (spaced generously for exact 2:1 Iso hitboxes!)
    // =========================================================================
    // Gate Watchtowers cleanly outside road shoulders
    placeBuilding('4 Cổng Thị Trấn', 'watchtower', C + 16, C - rGate + 6, 4, SPRITES.stoneCastle);
    placeBuilding('4 Cổng Thị Trấn', 'watchtower', C - 16, C + rGate - 6, 4, SPRITES.stoneCastle);
    placeBuilding('4 Cổng Thị Trấn', 'watchtower', C + rGate - 6, C - 16, 4, SPRITES.stoneCastle);
    placeBuilding('4 Cổng Thị Trấn', 'watchtower', C - rGate + 6, C + 16, 4, SPRITES.stoneCastle);

    // Welcoming Entrance Pair: Meadow Bakery (West) & Meadow Apothecary (East) flanking the South Avenue!
    placeBuilding('Đại Lộ Cổng Làng (Nam)', 'meadow_bakery', C - 28, C + 58, 5, SPRITES.cabin, {
      enterable: true, poiType: 'shop', label: 'Tiệm Bánh Thảo Nguyên', desc: 'Tiệm bánh mì nóng giòn thơm lừng đón khách ngay cổng làng.'
    });
    placeBuilding('Đại Lộ Cổng Làng (Nam)', 'meadow_apothecary', C + 28, C + 58, 5, SPRITES.cabin, {
      enterable: true, poiType: 'shop', label: 'Hiệu Thuốc Thảo Mộc', desc: 'Nhà thảo dược tươi mát nằm ngay đại lộ cổng làng.'
    });

    // v25 ROYAL TOWN SQUARE CENTERPIECES (Surrounding Center Meadow Hall!)
    placeBuilding('Quảng Trường Hoàng Gia', 'meadow_royal_fountain', C + 22, C - 22, 4, SPRITES.fountain, { frontTile: T.STONE_PLAZA, roadPad: 2, bldgPad: 3 });
    placeBuilding('Đấu Trường Vô Tận', 'prop_arena_statue', C + 22, C + 24, 3, SPRITES.fountain, { frontTile: T.STONE_PLAZA, roadPad: 2, bldgPad: 3 });
    placeBuilding('Nhà Tinh Linh', 'prop_pet_house', C - 22, C + 22, 3, SPRITES.cabin, { frontTile: T.STONE_PLAZA, roadPad: 2, bldgPad: 3 });
    placeBuilding('Đe Rèn Tẩy Dòng', 'prop_open_forge', C - 22, C - 22, 4, SPRITES.steamTower, { frontTile: T.STONE_PLAZA, roadPad: 2, bldgPad: 3 });
    placeBuilding('Bảng Truy Nã', 'prop_bounty_board', C - 12, C + 54, 2, SPRITES.cabin, { frontTile: T.STONE_PLAZA, roadPad: 2, bldgPad: 3 });
    placeBuilding('Đài Dịch Chuyển', 'prop_teleport_gazebo', C + 16, C - 58, 3, SPRITES.fountain, { frontTile: T.STONE_PLAZA, roadPad: 2, bldgPad: 3 });
    placeBuilding('Xe Thương Nhân', 'prop_merchant_wagon', C + 16, C + 56, 3, SPRITES.marketStall, { frontTile: T.STONE_PLAZA, roadPad: 2, bldgPad: 3 });
    placeBuilding('Giếng Ước Thảo Nguyên', 'meadow_wishing_well', C - 16, C - 58, 2, SPRITES.fountain, { frontTile: T.FLOWER_GRASS, roadPad: 2, bldgPad: 3 });

    // East Quarter: Royal Clocktower, Adventurers Guild Lodge & Stone Chapel (v25)
    safeFillRect(C + 24, C - 68, 48, 48, T.STONE_PLAZA, true, 2);
    placeBuilding('Khu Tháp Đồng Hồ & Hội Quán (Đông)', 'meadow_clocktower', C + 36, C - 54, 3, SPRITES.stoneCastle, {
      enterable: true, poiType: 'civic', label: 'Tháp Đồng Hồ Hoàng Gia', desc: 'Biểu tượng thời gian uy nghi của Central Meadow.'
    });
    placeBuilding('Khu Tháp Đồng Hồ & Hội Quán (Đông)', 'meadow_guild_lodge', C + 60, C - 32, 5, SPRITES.stoneCastle, {
      enterable: true, poiType: 'lodge', label: 'Hội Quán Mạo Hiểm Giả', desc: 'Nơi tụ họp thợ săn & nhận hợp đồng truy nã.'
    });
    placeBuilding('Khu Tháp Đồng Hồ & Hội Quán (Đông)', 'stone_chapel', C + 58, C - 58, 5, SPRITES.stoneCastle, {
      enterable: true, poiType: 'shrine', label: 'Nhà Nguyện Đá'
    });
    spawnNpcAt(C + 44, C - 34, 2, 3);

    // South-East Quarter: Grand Market Hall, Cozy Timber Inn & Glass Greenhouse (v25)
    safeFillRect(C + 24, C + 22, 52, 52, T.STONE_PLAZA, true, 2);
    placeBuilding('Khu Chợ & Quán Trọ (Đông Nam)', 'meadow_cozy_inn', C + 44, C + 34, 5, SPRITES.cabin, {
      enterable: true, poiType: 'lodge', label: 'Quán Trọ Gỗ Thảo Nguyên', desc: 'Quán trọ ấm áp ngập tràn hoa ban công & đèn vàng.'
    });
    placeBuilding('Khu Chợ & Quán Trọ (Đông Nam)', 'meadow_grand_greenhouse', C + 62, C + 58, 5, SPRITES.cabin, {
      enterable: true, poiType: 'shop', label: 'Nhà Kính Thảo Dược', desc: 'Vòm kính sắt nghệ thuật trồng thảo mộc phát sáng.'
    });
    placeBuilding('Khu Chợ & Quán Trọ (Đông Nam)', 'market_hall', C + 40, C + 62, 5, SPRITES.marketStall, {
      enterable: true, poiType: 'shop', label: 'Grand Market Hall', desc: 'Nhà lồng chợ sầm uất ngay đại lộ Nam.'
    });
    spawnNpcAt(C + 44, C + 42, 3, 3);

    // West Quarter: Blacksmith Forge, Farm Barn, Horse Stable & Windmill
    safeFillRect(C - 70, C + 16, 52, 52, T.DIRT_PATH, true, 1);
    placeBuilding('Khu Nông Trại & Lò Rèn (Tây)', 'blacksmith_forge', C - 30, C + 28, 5, SPRITES.steamTower, {
      enterable: true, poiType: 'forge', label: 'Meadow Blacksmith Forge', desc: 'Lò rèn sát khu nông trại.'
    });
    placeBuilding('Khu Nông Trại & Lò Rèn (Tây)', 'farm_barn', C - 58, C + 28, 6, SPRITES.cabin, { frontTile: T.DIRT_PATH });
    placeBuilding('Khu Nông Trại & Lò Rèn (Tây)', 'horse_stable', C - 56, C + 54, 6, SPRITES.cabin, { frontTile: T.DIRT_PATH });
    placeBuilding('Khu Nông Trại & Lò Rèn (Tây)', 'meadow_windmill', C - 56, C - 26, 4, SPRITES.windmillBody, { frontTile: T.DIRT_PATH });
    addMover({ type: 'windmill', gx: C - 56, gy: C - 26, phase: 0.7 });
    spawnNpcAt(C - 42, C + 40, 4, 3);

    // North-West Quarter: Carpenter Shed, Cottage & Farmhouse
    safeFillCircle(C - 44, C - 44, 18, T.FLOWER_GRASS, true, 1);
    placeBuilding('Khu Vườn Cổ & Xưởng Mộc (Bắc)', 'carpenter_shed', C - 32, C - 30, 5, SPRITES.cabin, { frontTile: T.DIRT_PATH });
    placeBuilding('Khu Vườn Cổ & Xưởng Mộc (Bắc)', 'cabin', C - 30, C - 56, 4, SPRITES.cabin, { frontTile: T.DIRT_PATH });
    placeBuilding('Khu Vườn Cổ & Xưởng Mộc (Bắc)', 'thatched_farmhouse', C - 58, C - 54, 5, SPRITES.cabin, { frontTile: T.DIRT_PATH });

    // =========================================================================
    // STEP 4: SECRET FOREST CLEARINGS (Ring 2)
    // =========================================================================
    const secretClearings = [
      { gx: C + 74,  gy: C - 118, r: 10 },
      { gx: C + 108, gy: C + 78,  r: 10 },
      { gx: C - 114, gy: C - 54,  r: 10 },
      { gx: C + 86,  gy: C - 84,  r: 9 }
    ];
    safeFillCircle(C + 74, C - 118, 8, T.FLOWER_GRASS, true, 1);
    placeBuilding('Ẩn trong Rừng (Vòng 2)', 'observatory_library', C + 74, C - 118, 4, SPRITES.stoneCastle, {
      enterable: true, poiType: 'shrine', label: 'Hidden Observatory', desc: 'Đài thiên văn bí mật ẩn trên đồi rừng phía Bắc.',
      frontTile: T.DIRT_PATH, hiddenInForest: true
    });
    safeFillCircle(C + 108, C + 78, 8, T.FLOWER_GRASS, true, 1);
    placeBuilding('Ẩn trong Rừng (Vòng 2)', 'apothecary_cottage', C + 108, C + 78, 4, SPRITES.cabin, {
      enterable: true, poiType: 'shop', label: 'Forest Apothecary', desc: 'Nhà thuốc thảo mộc ẩn sâu giữa rừng Đông Nam.',
      frontTile: T.FLOWER_GRASS, hiddenInForest: true
    });
    placeBuilding('Ẩn trong Rừng (Vòng 2)', 'watermill', C - 114, C - 54, 4, SPRITES.cabin, {
      frontTile: T.DIRT_PATH, hiddenInForest: true
    });
    safeFillCircle(C + 86, C - 84, 7, T.FLOWER_GRASS, true, 1);
    placeBuilding('Ẩn trong Rừng (Vòng 2)', 'greenhouse', C + 86, C - 84, 4, SPRITES.cabin, {
      frontTile: T.FLOWER_GRASS, hiddenInForest: true
    });

    // =========================================================================
    // STEP 5: OPTIMIZED LUSH CHOPPABLE FOREST (staggered step-5 grid: ~62% fewer draw calls, 1.3x lush canopies!)
    // =========================================================================
    for (let x = 22, rowIdx = 0; x < N - 22; x += 5, rowIdx++) {
      const stagger = (rowIdx & 1) ? 2 : 0;
      for (let y = 22 + stagger; y < N - 22; y += 5) {
        const jx = Math.floor((hash2(x, y, 571) - 0.5) * 2);
        const jy = Math.floor((hash2(x, y, 577) - 0.5) * 2);
        const tx = x + jx;
        const ty = y + jy;
        if (tx < 22 || ty < 22 || tx >= N - 22 || ty >= N - 22) continue;
        if (!isWalk(tx, ty)) continue;
        if (roadMask[tx * N + ty]) continue;
        const tid = getTile(tx, ty);
        if (tid === T.VOID || tid === T.WATER_CLEAR) continue;
        if (Math.hypot(tx - C, ty - C) < rGate + 4) continue;
        if (Math.hypot(tx - rc.gx, ty - rc.gy) < 58) continue;
        if (Math.hypot(tx - bossDoorGx, ty - (bossDoorGy + 12)) < 22) continue;
        if (occ && !occ.canPlace(tx, ty, { x0: -1, y0: -1, x1: 1, y1: 1 }, 2, { checkRoads: true, roadPad: 2, bldgPad: 2, getTile })) continue;

        let inSecret = false;
        for (const sc of secretClearings) {
          if (Math.hypot(tx - sc.gx, ty - sc.gy) < sc.r) { inSecret = true; break; }
        }
        if (inSecret) continue;
        let nearWs = false;
        for (const ws of fixedWaystones) {
          if (Math.hypot(tx - ws.gx, ty - ws.gy) < 7) { nearWs = true; break; }
        }
        if (nearWs) continue;

        const wr = window.WORLD_RINGS ? window.WORLD_RINGS.getWarpedRatio(tx, ty, C, R_CONT, 4) : (Math.hypot(tx - C, ty - C) / R_CONT);
        if (wr >= 0.86) continue;
        const fbm = smoothNoise(tx * 0.045, ty * 0.045, 51) * 0.65 + smoothNoise(tx * 0.11, ty * 0.11, 115) * 0.35;
        const r = hash2(tx, ty, 561);
        if (r < 0.22 - (fbm - 0.5) * 0.14) continue;
        const p = (r > 0.88) ? addChoppable(tx, ty, 'bush', r > 0.94 ? 1 : 0) : addChoppable(tx, ty, 'tree', Math.floor(r * 9) % 3);
        if (p) choppableCount++;
      }
    }

    return {
      radii: { r0: 28, r1: 86, r2: 184, r3: 210 },
      buildings: placedBuildings,
      hiddenInForest: hiddenForestBuildings,
      houses: placedBuildings.length,
      choppables: choppableCount,
      roadMask,
      fixedWaystones,
      fogClearZones: [
        { gx: C, gy: C, r: 44 },
        { gx: rc.gx, gy: rc.gy, r: 36 }
      ]
    };
  }

  window.MEADOW_TOWN = { populateCentralMeadow };
})();
