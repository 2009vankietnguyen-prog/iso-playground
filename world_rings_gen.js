(() => {
  'use strict';

  // Dynamic 4-Ring boundaries as fractions of R_CONT (with ±3.5% angle-warped organic noise)
  const RING_BOUNDS = {
    R0: 0.14, // 0% -> 14% (~30 tiles): Central Core
    R1: 0.36, // 14% -> 36% (~77 tiles): Compact Town & Buildings
    R2: 0.82, // 36% -> 82% (~175 tiles): Wide Dense 3x3 Choppable Belt
    R3: 0.96  // 82% -> 96% (~205 tiles): Mountains, Caves & Deep Exploration
  };

  function getWarpedRatio(x, y, C, R_CONT, seed = 1) {
    const dx = x - C, dy = y - C;
    const dist = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const warp = Math.sin(ang * 3 + seed * 1.7) * 0.028
               + Math.cos(ang * 5 - seed * 2.3) * 0.018
               + Math.sin(ang * 7 + seed * 0.9) * 0.010;
    return (dist / R_CONT) + warp;
  }

  function populateConcentricZone(ctx) {
    const {
      regionKey, N, C, R_CONT,
      T, SPRITES, NPC_ROLES,
      setCell, getTile, isWalk, fillRect, fillCircle, drawRoad,
      addProp, addTower, addChoppable, addLamp, addMover,
      hash2, smoothNoise, gridToWorld,
      spawn, portal, pois, npcs, chimneys, globalDrones, enterables
    } = ctx;

    const seedMap = { CYBER: 1, WOODS: 2, PYRAMID: 3, MEADOW: 4, FROST: 5, FOUNDRY: 6 };
    const bSeed = seedMap[regionKey] || 1;
    const isFrost = regionKey === 'FROST';

    const roadTile = regionKey === 'CYBER'   ? T.ROAD_CYBER :
                     regionKey === 'WOODS'   ? T.DIRT_PATH :
                     regionKey === 'PYRAMID' ? T.SAND_BRICK :
                     regionKey === 'MEADOW'  ? T.STONE_PLAZA :
                     regionKey === 'FROST'   ? T.STONE_PLAZA : T.RAIL_FLOOR;
    const bridgeTile = regionKey === 'CYBER'   ? T.CYBER_BRIDGE :
                       regionKey === 'WOODS'   ? T.WOOD_BRIDGE :
                       regionKey === 'FOUNDRY' ? T.IRON_BRIDGE :
                       regionKey === 'MEADOW'  ? T.WOOD_BRIDGE : T.BRIDGE;

    const r0 = Math.round(R_CONT * RING_BOUNDS.R0); // ~26
    const r1 = Math.round(R_CONT * RING_BOUNDS.R1); // ~60
    const rRing = Math.round(R_CONT * 0.31);        // ~44 (Town Ring Road)
    const rGate = r1 - 2;                           // ~58 (4 Town Gates)

    let houseCount = 0;
    let choppableCount = 0;

    // Strict Spatial Occupancy Guard: prevents ANY building/igloo/tower from clipping Mega Landmark or other buildings
    const occ = window.LANDMARK_FOOTPRINTS && window.LANDMARK_FOOTPRINTS.createOccupancyGrid
      ? window.LANDMARK_FOOTPRINTS.createOccupancyGrid(N, T)
      : null;

    const inferBuildingKey = (spr) => {
      if (spr === SPRITES.igloo) return 'igloo';
      if (spr === SPRITES.cabin) return 'cabin';
      if (spr === SPRITES.tent) return 'tent';
      if (spr === SPRITES.desertTemple) return 'desertTemple';
      if (spr === SPRITES.steamTower) return 'steamTower';
      if (spr === SPRITES.cyberArcade) return 'cyberArcade';
      if (spr === SPRITES.stoneCastle) return 'stoneCastle';
      if (spr === SPRITES.marketStall) return 'marketStall';
      if (spr === SPRITES.fountain) return 'fountain';
      if (spr === SPRITES.obelisk) return 'obelisk';
      if (spr === SPRITES.windmillBody) return 'meadow_windmill';
      return null;
    };

    const addTownBuilding = (rawGx, rawGy, spr, ox, oy, rad = 2, extra = {}) => {
      const bKey = extra.buildingKey || inferBuildingKey(spr);
      const bSpec = window.LANDMARK_FOOTPRINTS && bKey ? window.LANDMARK_FOOTPRINTS.getBuildingSpec(bKey) : null;
      const box = bSpec ? bSpec.box : { x0: -rad, y0: -rad, x1: rad, y1: rad };
      let gx = rawGx, gy = rawGy;
      if (occ) {
        const safe = occ.findSafeSpot(rawGx, rawGy, box, 2, { checkRoads: true, getTile, centerC: C });
        if (!safe) return null;
        gx = safe.gx;
        gy = safe.gy;
        occ.markBox(gx, gy, box);
      }
      const p = addProp(gx, gy, spr, ox, oy, rad, { enterable: false, buildingKey: bKey, ...extra });
      if (p) houseCount++;
      return p;
    };
    const registerEnterable = (id, name, poiType, gx, gy, exitGx, exitGy, desc = '') => {
      const item = { id, name, poiType, enterable: true, regionKey, gx, gy, exitGx, exitGy, desc };
      if (enterables) enterables.push(item);
      if (poiType !== 'portal') {
        pois.push({ id, name, desc: desc || `${poiType.toUpperCase()} — bấm [F] để vào.`, gx, gy, cx: gx, cy: gy, found: poiType === 'landmark', poiType, enterable: true });
      }
      return item;
    };
    const addTownTower = (rawGx, rawGy, tv, rad = 2) => {
      const box = { x0: -2, y0: -2, x1: 2, y1: 2 };
      let gx = rawGx, gy = rawGy;
      if (occ) {
        const safe = occ.findSafeSpot(rawGx, rawGy, box, 2, { checkRoads: true, getTile, centerC: C });
        if (!safe) return null;
        gx = safe.gx;
        gy = safe.gy;
        occ.markBox(gx, gy, box);
      }
      const p = addTower(gx, gy, tv, rad);
      if (p) {
        p.buildingKey = 'cyberTower';
        houseCount++;
      }
      return p;
    };
    const addBeltChop = (gx, gy, kind, variant = 0) => {
      const p = addChoppable(gx, gy, kind, variant);
      if (p) choppableCount++;
      return p;
    };

    const spawnNpcAt = (gx, gy, roleIdx, homeRad = 4) => {
      const pool = NPC_ROLES[regionKey];
      const tpl = pool[roleIdx % pool.length];
      if (!isWalk(gx, gy)) return;
      npcs.push({
        id: npcs.length,
        regionKey,
        name: tpl.name,
        role: tpl.role,
        gx, gy, homeX: gx, homeY: gy, tx: gx, ty: gy,
        radius: homeRad, facingLeft: false, animT: 0, waitT: 1.2 + (roleIdx % 3),
        lines: tpl.lines
      });
    };

    // =========================================================================
    // VÒNG 0 — CENTRAL CORE (0% -> 18% R_CONT): Mega Landmark + Portal + 2 Guide NPCs
    // ZERO wild forest trees or wild boulders!
    // =========================================================================
    spawn.gx = C; spawn.gy = C + 17;
    portal.gx = C; portal.gy = C + 23;

    const coreMeta = {
      CYBER:   { name: 'Cyber Citadel Core',   desc: 'Lõi thành phố Neon với Đại Lâu Đài 5 tháp.',      spr: SPRITES.cyberCastle,  R: 11, sRx: 280, sRy: 132 },
      WOODS:   { name: 'Heartwood Glade',      desc: 'Quảng trường Đại Thụ Thế Giới tỏa sáng.',         spr: SPRITES.worldTree,    R: 10, sRx: 266, sRy: 126, extra: { isWorldTree: true } },
      PYRAMID: { name: 'Grand Sunken Pyramid', desc: 'Đại Kim Tự Tháp trung tâm thung lũng cát.',       spr: SPRITES.pyramid,      R: 12, sRx: 295, sRy: 140 },
      MEADOW:  { name: 'Meadow Citadel Hub',   desc: 'Trung tâm Thảo Nguyên với Đền Cộng Hưởng cổ.',    spr: SPRITES.meadowHub,    R: 9,  sRx: 252, sRy: 118 },
      FROST:   { name: 'Grand Frost Citadel',  desc: 'Lâu đài pha lê băng nguy nga giữa lòng thị trấn.',spr: SPRITES.frostCitadel, R: 10, sRx: 274, sRy: 128 },
      FOUNDRY: { name: 'Great Blast Furnace',  desc: 'Tổ hợp Lò Cao trung tâm vùng Iron Foundry.',      spr: SPRITES.foundry,      R: 11, sRx: 280, sRy: 132 }
    }[regionKey];

    // Snug central plaza matching landmark base + 3-4 tile promenade
    if (regionKey === 'CYBER') {
      fillRect(C - 15, C - 16, 30, 30, T.ROAD_CYBER, true, 2);
      fillRect(C - 13, C - 14, 26, 26, T.CYBER_FLOOR, true, 2);
      fillRect(C - 13, C - 14, 26, 1, T.CYBER_BRIDGE, true, 2);
      fillRect(C - 13, C + 11, 26, 1, T.CYBER_BRIDGE, true, 2);
      fillRect(C - 13, C - 14, 1, 26, T.CYBER_BRIDGE, true, 2);
      fillRect(C + 12, C - 14, 1, 26, T.CYBER_BRIDGE, true, 2);
    } else if (regionKey === 'PYRAMID') {
      fillRect(C - 16, C - 17, 32, 32, T.SAND_BRICK, true, 2);
    } else if (regionKey === 'FOUNDRY') {
      fillRect(C - 15, C - 16, 30, 30, T.FOUNDRY_FLOOR, true, 2);
      fillRect(C - 14, C + 11, 28, 3, T.RAIL_FLOOR, true, 2);
    } else if (regionKey === 'WOODS') {
      fillCircle(C, C - 1, 15, T.DIRT_PATH, true, 2);
    } else {
      fillCircle(C, C - 1, 15, T.STONE_PLAZA, true, 2);
    }

    addProp(C, C - 2, coreMeta.spr, 128, 242, coreMeta.R, {
      ...(coreMeta.extra || {}),
      isMegaLandmark: true,
      diamondCollision: true,
      enterable: true,
      poiType: 'landmark',
      shadowRx: coreMeta.sRx,
      shadowRy: coreMeta.sRy,
      force: true
    });

    const lmSpec = window.LANDMARK_FOOTPRINTS && window.LANDMARK_FOOTPRINTS.getSpec(null, regionKey);
    const doorGx = lmSpec && lmSpec.door ? (C + lmSpec.door.dx) : C;
    const doorGy = lmSpec && lmSpec.door ? (C - 2 + lmSpec.door.dy) : (C + coreMeta.R + 1);
    registerEnterable(`${regionKey}_landmark`, coreMeta.name, 'landmark', doorGx, doorGy, doorGx, doorGy + 2, coreMeta.desc);
    if (occ) occ.markLandmark(C, C - 2, regionKey);

    // World Portal + South Grand Axis + 2 Guide NPCs + Streetlamps
    drawRoad(C, C + 12, C, C + rGate, 2, roadTile, bridgeTile, isFrost);
    drawRoad(C, C - 14, C, C - rGate, 2, roadTile, bridgeTile, isFrost);
    drawRoad(C + 14, C, C + rGate, C, 2, roadTile, bridgeTile, isFrost);
    drawRoad(C - 14, C, C - rGate, C, 2, roadTile, bridgeTile, isFrost);
    if (occ) {
      for (let d = 12; d <= rGate; d++) {
        for (let w = -2; w <= 2; w++) {
          occ.markRoad(C + w, C + d);
          occ.markRoad(C + w, C - d);
          occ.markRoad(C + d, C + w);
          occ.markRoad(C - d, C + w);
        }
      }
    }

    // Town Ring Road at rRing (~44 tiles) connecting all 4 avenues & town quarters
    for (let deg = 0; deg < 360; deg += 2) {
      const rad = (deg * Math.PI) / 180;
      const rx = Math.round(C + Math.cos(rad) * rRing);
      const ry = Math.round(C + Math.sin(rad) * rRing);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const tx = rx + ox, ty = ry + oy;
          if (tx < 8 || ty < 8 || tx >= N - 8 || ty >= N - 8) continue;
          const cur = getTile(tx, ty);
          if (cur === T.VOID) continue;
          const isLiq = cur === T.WATER_CLEAR || cur === T.CYBER_WATER || cur === T.LAVA;
          setCell(tx, ty, isLiq ? bridgeTile : roadTile, true, 2);
          if (occ) occ.markRoad(tx, ty);
        }
      }
    }

    // World Portal placed cleanly on South Main Gate axis inside Vòng 0
    fillCircle(spawn.gx, spawn.gy, 3, roadTile, true, 2);
    fillCircle(portal.gx, portal.gy, 3, roadTile, true, 2);
    setCell(portal.gx, portal.gy, T.PORTAL_TILE, true, 1);
    addProp(portal.gx, portal.gy + 2, SPRITES.portalGate, 43, 82, 1, { isPortal: true, enterable: true, poiType: 'portal', force: true });
    registerEnterable(`${regionKey}_portal`, 'World Portal', 'portal', portal.gx, portal.gy, portal.gx, portal.gy - 2, 'Cổng dịch chuyển về bản đồ 6 đảo.');
    if (occ) occ.markBox(portal.gx, portal.gy, { x0: -3, y0: -3, x1: 3, y1: 4 });

    for (let gy = C + 14; gy <= C + 24; gy += 5) {
      addLamp(C - 4, gy);
      addLamp(C + 4, gy);
    }
    spawnNpcAt(C - 4, C + 15, 0, 3);
    spawnNpcAt(C + 4, C + 15, 1, 3);

    // =========================================================================
    // VÒNG 1 — TOWN & BUILDINGS (18% -> 42% R_CONT): Logical Quarters + 4 Town Gates
    // ALL secondary buildings, stalls, towers, fountains, lamps, crates stay here!
    // =========================================================================
    const quarters = [
      { id: 'nw', name: 'Market & Guild Quarter',   qx: C - 34, qy: C - 32 },
      { id: 'ne', name: 'Residential Terrace',      qx: C + 34, qy: C - 32 },
      { id: 'sw', name: 'Craft & Workshop Ward',    qx: C - 34, qy: C + 34 },
      { id: 'se', name: 'Grand Square & Garrison',  qx: C + 34, qy: C + 34 }
    ];

    for (let qi = 0; qi < quarters.length; qi++) {
      const q = quarters[qi];
      fillCircle(q.qx, q.qy, 11, roadTile, true, 2);

      if (regionKey === 'MEADOW') {
        if (qi === 0) {
          addTownBuilding(q.qx, q.qy - 1, SPRITES.fountain, 28, 44, 1);
          for (const [ox, oy] of [[-7,-5],[7,-5],[-7,6],[7,6]]) addTownBuilding(q.qx + ox, q.qy + oy, SPRITES.marketStall, 26, 40, 1);
          registerEnterable('MEADOW_shop', 'Sunpetal Market Guild', 'shop', q.qx - 7, q.qy + 8, q.qx - 7, q.qy + 10, 'Cửa hàng nông sản & vật phẩm Thảo Nguyên.');
          for (const [ox, oy] of [[-4,5],[4,5]]) addProp(q.qx + ox, q.qy + oy, SPRITES.bench, 16, 17, 0);
        } else if (qi === 1) {
          for (const [ox, oy] of [[-6,-5],[6,-5],[-6,6],[6,6]]) addTownBuilding(q.qx + ox, q.qy + oy, SPRITES.cabin, 42, 70, 2);
        } else if (qi === 2) {
          for (const [ox, oy] of [[-6,-5],[6,-5],[0,6]]) {
            addTownBuilding(q.qx + ox, q.qy + oy, SPRITES.windmillBody, 43, 116, 2);
            addMover({ type: 'windmill', gx: q.qx + ox, gy: q.qy + oy, phase: ox + oy });
          }
          registerEnterable('MEADOW_lodge', 'Highland Windmill Tower', 'lodge', q.qx, q.qy + 9, q.qx, q.qy + 11, 'Tháp cối xay gió & xưởng chế biến ngũ cốc.');
          addProp(q.qx - 7, q.qy + 6, SPRITES.barrel, 14, 21, 0);
          addProp(q.qx + 7, q.qy + 6, SPRITES.crate, 16, 24, 0);
        } else {
          addTownBuilding(q.qx, q.qy - 2, SPRITES.stoneCastle, 116, 202, 3, { enterable: true, poiType: 'shrine' });
          registerEnterable('MEADOW_shrine', 'Azure Castle Keep', 'shrine', q.qx, q.qy + 3, q.qx, q.qy + 5, 'Pháo đài đá cổ bảo vệ Thảo Nguyên.');
          for (const [ox, oy] of [[-8,6],[8,6]]) addTownBuilding(q.qx + ox, q.qy + oy, SPRITES.cabin, 42, 70, 2);
        }
      } else if (regionKey === 'WOODS') {
        if (qi === 0) {
          addTownBuilding(q.qx, q.qy - 1, SPRITES.fountain, 28, 44, 1);
          for (const [ox, oy] of [[-7,-5],[7,-5],[-7,6],[7,6]]) addTownBuilding(q.qx + ox, q.qy + oy, SPRITES.marketStall, 26, 40, 1);
          registerEnterable('WOODS_shop', 'Timberheart Trading Post', 'shop', q.qx - 7, q.qy + 8, q.qx - 7, q.qy + 10, 'Trạm trao đổi gỗ quý và nấm rừng.');
          addProp(q.qx - 4, q.qy + 6, SPRITES.barrel, 14, 21, 0);
          addProp(q.qx + 4, q.qy + 6, SPRITES.crate, 16, 24, 0);
        } else {
          for (const [ox, oy] of [[-6,-5],[6,-5],[-6,6],[6,6]]) addTownBuilding(q.qx + ox, q.qy + oy, SPRITES.cabin, 42, 70, 2);
          if (qi === 1) registerEnterable('WOODS_lodge', 'Elder Ranger Lodge', 'lodge', q.qx - 6, q.qy + 9, q.qx - 6, q.qy + 11, 'Nhà kiểm lâm cổ thụ của Emerald Woods.');
          addProp(q.qx, q.qy + 5, SPRITES.bench, 16, 17, 0);
        }
      } else if (regionKey === 'PYRAMID') {
        if (qi === 0 || qi === 2) {
          addTownBuilding(q.qx, q.qy - 2, SPRITES.desertTemple, 64, 92, 2, { enterable: true, poiType: 'shrine' });
          registerEnterable(`PYRAMID_shrine_${qi}`, qi === 0 ? 'Temple of the Sun' : 'West Obelisk Sanctum', 'shrine', q.qx, q.qy + 2, q.qx, q.qy + 4, 'Đền thờ cổ đại giữa sa mạc.');
          for (const [ox, oy] of [[-7,-6],[7,-6],[-7,6],[7,6]]) addTownBuilding(q.qx + ox, q.qy + oy, SPRITES.obelisk, 19, 64, 1);
        } else {
          for (const [ox, oy] of [[-6,-5],[6,-5],[-6,6],[6,6]]) addTownBuilding(q.qx + ox, q.qy + oy, SPRITES.tent, 41, 60, 2);
          for (const [ox, oy] of [[-3,2],[3,2]]) addTownBuilding(q.qx + ox, q.qy + oy, SPRITES.marketStall, 26, 40, 1);
          if (qi === 1) registerEnterable('PYRAMID_shop', 'Nomad Grand Bazaar', 'shop', q.qx - 6, q.qy + 9, q.qx - 6, q.qy + 11, 'Lều chợ thương nhân sa mạc.');
          addProp(q.qx, q.qy + 8, SPRITES.crate, 16, 24, 0);
        }
      } else if (regionKey === 'FROST') {
        if (qi === 0 || qi === 1) {
          for (const [ox, oy] of [[-6,-5],[6,-5],[-6,6],[6,6]]) addTownBuilding(q.qx + ox, q.qy + oy, SPRITES.igloo, 44, 58, 2);
          if (qi === 0) registerEnterable('FROST_lodge', 'Snowcap Elder Igloo', 'lodge', q.qx - 6, q.qy + 9, q.qx - 6, q.qy + 11, 'Nhà tuyết lớn sưởi ấm của trưởng làng băng.');
          addProp(q.qx, q.qy + 6, SPRITES.barrel, 14, 21, 0);
        } else {
          addTownBuilding(q.qx, q.qy - 1, SPRITES.fountain, 28, 44, 1);
          for (const [ox, oy] of [[-7,-5],[7,-5],[-7,6],[7,6]]) addTownBuilding(q.qx + ox, q.qy + oy, SPRITES.igloo, 44, 58, 2);
          if (qi === 3) registerEnterable('FROST_shrine', 'Crystal Plaza Watchtower', 'shrine', q.qx + 7, q.qy + 9, q.qx + 7, q.qy + 11, 'Đài canh pha lê băng vùng cực.');
          for (const [ox, oy] of [[-4,5],[4,5]]) addProp(q.qx + ox, q.qy + oy, SPRITES.iceCrystal, 23, 50, 1);
        }
      } else if (regionKey === 'FOUNDRY') {
        if (qi === 0) {
          for (const [ox, oy, sp] of [[-4,-3,1.1],[4,-2,-1.1],[-4,4,-1.1],[4,4,1.1]]) addMover({ type: 'gear', gx: q.qx + ox, gy: q.qy + oy, speed: sp });
          for (const [ox, oy] of [[-7,-6],[7,-6],[-7,6],[7,6]]) addTownBuilding(q.qx + ox, q.qy + oy, SPRITES.steamTower, 39, 102, 2);
          registerEnterable('FOUNDRY_forge_0', 'Clockwork Gear Hall', 'forge', q.qx - 7, q.qy + 9, q.qx - 7, q.qy + 11, 'Xưởng bánh răng cơ khí hơi nước.');
        } else {
          for (const [ox, oy] of [[-6,-5],[6,-5],[0,5]]) addTownBuilding(q.qx + ox, q.qy + oy, SPRITES.steamTower, 39, 102, 2);
          if (qi === 2) registerEnterable('FOUNDRY_forge_1', 'Iron Smelter Shed', 'forge', q.qx, q.qy + 8, q.qx, q.qy + 10, 'Lò luyện quặng & rèn công cụ.');
          for (const [ox, oy] of [[-7,5],[7,5]]) addProp(q.qx + ox, q.qy + oy, SPRITES.oreCart, 20, 28, 0);
          for (const [ox, oy] of [[-4,-7],[4,-7]]) addProp(q.qx + ox, q.qy + oy, SPRITES.pipeSegment, 22, 32, 0);
        }
      } else if (regionKey === 'CYBER') {
        if (qi === 0 || qi === 2) {
          addTownBuilding(q.qx, q.qy - 2, SPRITES.cyberArcade, 62, 96, 2, { enterable: true, poiType: qi === 0 ? 'shop' : 'forge' });
          registerEnterable(`CYBER_hub_${qi}`, qi === 0 ? 'Neon Arcade Hub' : 'Cyber Tech Workshop', qi === 0 ? 'shop' : 'forge', q.qx, q.qy + 2, q.qx, q.qy + 4, qi === 0 ? 'Khu giải trí & cửa hàng công nghệ Neon.' : 'Xưởng nâng cấp mạch điện tử.');
          for (const [ox, oy, tv] of [[-7,-6,0],[7,-6,1],[-7,6,2],[7,6,3]]) addTownTower(q.qx + ox, q.qy + oy, tv, 2);
          for (const [ox, oy] of [[-4,7],[4,7]]) addProp(q.qx + ox, q.qy + oy, SPRITES.cyberSign, 16, 42, 0);
        } else {
          addTownBuilding(q.qx, q.qy - 1, SPRITES.fountain, 28, 44, 1);
          for (const [ox, oy, tv] of [[-7,-5,1],[7,-5,3],[-7,6,0],[7,6,2]]) addTownTower(q.qx + ox, q.qy + oy, tv, 2);
          if (qi === 1) registerEnterable('CYBER_lodge', 'Data Spire Lounge', 'lodge', q.qx - 7, q.qy + 9, q.qx - 7, q.qy + 11, 'Sảnh dữ liệu & trạm nghỉ trung tâm Neon.');
          addProp(q.qx - 4, q.qy + 6, SPRITES.bench, 16, 17, 0);
          addProp(q.qx + 4, q.qy + 6, SPRITES.cyberSign, 16, 42, 0);
        }
      }

      // Streetlamps framing each town quarter + 1 Town NPC
      addLamp(q.qx - 9, q.qy); addLamp(q.qx + 9, q.qy);
      addLamp(q.qx, q.qy + 9);
      spawnNpcAt(q.qx, q.qy + 7, qi + 2, 4);
    }

    // 4 Town Gates opening outward at N, S, E, W (r = rGate)
    const gates = [
      { gx: C, gy: C - rGate, dx: 0, dy: -1 },
      { gx: C, gy: C + rGate, dx: 0, dy: 1 },
      { gx: C + rGate, gy: C, dx: 1, dy: 0 },
      { gx: C - rGate, gy: C, dx: -1, dy: 0 }
    ];
    for (const g of gates) {
      const px = g.dy !== 0 ? 4 : 0, py = g.dx !== 0 ? 4 : 0;
      addLamp(g.gx - px, g.gy - py);
      addLamp(g.gx + px, g.gy + py);
      if (regionKey === 'CYBER') {
        addProp(g.gx - px * 1.5, g.gy - py * 1.5, SPRITES.cyberSign, 16, 42, 0);
        addProp(g.gx + px * 1.5, g.gy + py * 1.5, SPRITES.cyberSign, 16, 42, 0);
      } else if (regionKey === 'PYRAMID') {
        addProp(g.gx - px * 1.5, g.gy - py * 1.5, SPRITES.obelisk, 19, 64, 1);
        addProp(g.gx + px * 1.5, g.gy + py * 1.5, SPRITES.obelisk, 19, 64, 1);
      }
    }

    // =========================================================================
    // VÒNG 2 — DENSE 3x3 CHOPPABLE WILDERNESS BELT (36% -> 82% R_CONT, step=3)
    // ~35% fewer trees for 60 FPS + 3x3 solid hitbox so players MUST chop to pass!
    // =========================================================================
    for (let x = 18; x < N - 18; x += 3) {
      for (let y = 18; y < N - 18; y += 3) {
        if (!isWalk(x, y)) continue;
        const tid = getTile(x, y);
        if (tid === T.VOID || tid === T.WATER_CLEAR || tid === T.CYBER_WATER || tid === T.LAVA || tid === T.ICE_SLIP) continue;

        const wr = getWarpedRatio(x, y, C, R_CONT, bSeed);
        if (wr < RING_BOUNDS.R1 || wr >= RING_BOUNDS.R2) continue;

        // Short 6-tile entry trail right outside each of the 4 town gates leading to the first choppable wall
        let inGateClearing = false;
        for (const g of gates) {
          const along = (x - g.gx) * g.dx + (y - g.gy) * g.dy;
          const across = Math.abs((x - g.gx) * g.dy - (y - g.gy) * g.dx);
          if (along >= -2 && along <= 6 && across <= 2) { inGateClearing = true; break; }
        }
        if (inGateClearing) continue;

        const fbm = smoothNoise(x * 0.05, y * 0.05, 23 + bSeed * 7) * 0.65
                  + smoothNoise(x * 0.12, y * 0.12, 71 + bSeed * 11) * 0.35;
        const r = hash2(x, y, 509 + bSeed * 13);

        // Dense ~74% fill on step=3 grid -> zero squeeze-through gaps!
        const threshold = 0.25 - (fbm - 0.5) * 0.18;
        if (r < threshold) continue;

        if (regionKey === 'MEADOW') {
          if (r > 0.84) addBeltChop(x, y, 'bush', r > 0.92 ? 1 : 0);
          else addBeltChop(x, y, 'tree', Math.floor(r * 9) % 3);
        } else if (regionKey === 'WOODS') {
          if (r > 0.80) addBeltChop(x, y, 'mushroom', r > 0.90 ? 1 : 0);
          else addBeltChop(x, y, 'tree', Math.floor(r * 9) % 3);
        } else if (regionKey === 'PYRAMID') {
          if (r > 0.82) addBeltChop(x, y, 'foundryCrate', 0);
          else if (r > 0.68) addBeltChop(x, y, 'cactus', Math.floor(r * 10) % 2);
          else addBeltChop(x, y, 'palm', r > 0.5 ? 1 : 0);
        } else if (regionKey === 'FROST') {
          if (r > 0.78) addBeltChop(x, y, 'iceCrystal', 0);
          else addBeltChop(x, y, 'snowPine', r > 0.6 ? 1 : 0);
        } else if (regionKey === 'FOUNDRY') {
          if (r > 0.72) addBeltChop(x, y, 'foundryCrate', 0);
          else addBeltChop(x, y, 'charredTree', Math.floor(r * 9) % 3);
        } else if (regionKey === 'CYBER') {
          if (r > 0.78) addBeltChop(x, y, 'foundryCrate', 0);
          else addBeltChop(x, y, 'holoTree', r > 0.6 ? 1 : 0);
        }
      }
    }

    // =========================================================================
    // VÒNG 3 — MOUNTAINS, HIDDEN RELICS & RARE NODES (72% -> 95% R_CONT)
    // (Caves + Elev 1-3 cliffs are placed right after by WORLD_EXT!)
    // =========================================================================
    const r3Dist = Math.round(R_CONT * 0.83); // ~118 tiles out
    const r3Spots = [
      { gx: C + Math.round(r3Dist * 0.74), gy: C + Math.round(r3Dist * 0.64), name: 'SE Highland Ruins' },
      { gx: C - Math.round(r3Dist * 0.74), gy: C - Math.round(r3Dist * 0.64), name: 'NW Ancient Ridge' }
    ];
    for (let i = 0; i < r3Spots.length; i++) {
      const sp = r3Spots[i];
      fillCircle(sp.gx, sp.gy, 7, roadTile, true, 2);
      pois.push({ id: `${regionKey}_r3_${i}`, name: sp.name, desc: 'Vùng khám phá ẩn sâu sau vành đai rừng Vòng 2.', gx: sp.gx, gy: sp.gy + 3, cx: sp.gx, cy: sp.gy, found: false });
      spawnNpcAt(sp.gx, sp.gy + 2, i + 4, 3);
      // Rare biome-appropriate harvestable nodes in Ring 3 clearing
      const r3NodeA = regionKey === 'FROST' ? 'iceCrystal' : (regionKey === 'PYRAMID' ? 'cactus' : (regionKey === 'WOODS' ? 'mushroom' : 'foundryCrate'));
      const r3NodeB = regionKey === 'FROST' ? 'iceCrystal' : (regionKey === 'WOODS' ? 'mushroom' : (regionKey === 'PYRAMID' ? 'palm' : (regionKey === 'CYBER' ? 'holoTree' : 'foundryCrate')));
      addBeltChop(sp.gx - 4, sp.gy - 3, r3NodeA, 0);
      addBeltChop(sp.gx + 4, sp.gy - 3, r3NodeB, 0);
    }

    // Sparse scenic biome-matched rocks/props in Ring 3 outside caves (strictly per-biome!)
    const biomeRocks = (SPRITES.BIOME_PROPS && SPRITES.BIOME_PROPS[regionKey] && SPRITES.BIOME_PROPS[regionKey].rock) || SPRITES.rock;
    for (let x = 16; x < N - 16; x += 4) {
      for (let y = 16; y < N - 16; y += 4) {
        if (!isWalk(x, y)) continue;
        const wr = getWarpedRatio(x, y, C, R_CONT, bSeed);
        if (wr < RING_BOUNDS.R2 || wr > RING_BOUNDS.R3) continue;
        const r = hash2(x, y, 919 + bSeed);
        if (r > 0.88 && biomeRocks && biomeRocks.length) {
          const sp = biomeRocks[r > 0.94 ? (1 % biomeRocks.length) : 0];
          addProp(x, y, sp, 14, 17, 0, { organic: true, isBiomeRock: true, noShadow: true });
        }
      }
    }

    // Cyber hover-drones patrolling Ring 1 & Ring 2
    if (regionKey === 'CYBER') {
      const laneStep = Math.round(R_CONT * 0.28);
      for (let i = 0; i < 16; i++) {
        globalDrones.push({
          axis: i % 2 === 0 ? 'x' : 'y',
          lane: C + ((i % 5) - 2) * laneStep,
          pos: 40 + i * 16,
          dir: i % 2 ? 1 : -1,
          col: i % 2 ? '#4ef7ff' : '#ff5ee2'
        });
      }
    }

    return {
      radii: { r0, r1, r2: Math.round(R_CONT * RING_BOUNDS.R2), r3: Math.round(R_CONT * RING_BOUNDS.R3) },
      houses: houseCount,
      choppables: choppableCount
    };
  }

  window.WORLD_RINGS = {
    RING_BOUNDS,
    getWarpedRatio,
    populateConcentricZone
  };
})();
