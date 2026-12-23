(() => {
  'use strict';

  // =========================================================================
  // 1. DOOR_CONFIG (doorOffset + doorFacing visually verified against every sprite)
  //    Isometric axes: wx = (gx - gy)*16, wy = (gx + gy)*8
  //    - 'SW' (bottom-left facade):  +gy direction (dy > 0)
  //    - 'SE' (bottom-right facade): +gx direction (dx > 0)
  // =========================================================================
  const DOOR_SPECS = {
    // 6 Colossal Outer Boss Fortresses (synced with 2.5x LANDMARK_FOOTPRINTS.SPECS)
    meadow_hub:          { dx: -32, dy: 13, facing: 'SW', group: 'landmark', label: 'Pháo Đài Thảo Nguyên',    showOnMap: true },
    cyber_castle:        { dx: -12, dy: 30, facing: 'SW', group: 'landmark', label: 'Pháo Đài Neon Spire',     showOnMap: true },
    frost_citadel:       { dx: -12, dy: 25, facing: 'SW', group: 'landmark', label: 'Pháo Đài Băng Giá',       showOnMap: true },
    sunken_pyramid:      { dx: -12, dy: 32, facing: 'SW', group: 'landmark', label: 'Đại Kim Tự Tháp Boss',    showOnMap: true },
    iron_foundry:        { dx:   0, dy: 32, facing: 'SW', group: 'landmark', label: 'Pháo Đài Lò Cao',         showOnMap: true },
    world_tree:          { dx: -12, dy: 22, facing: 'SW', group: 'landmark', label: 'Đại Thụ Cổ Boss',         showOnMap: true },

    // 6 Town Center Halls (center_<biome>)
    center_meadow:       { dx:  -1, dy:  7, facing: 'SW', group: 'civic',    label: 'Trung Tâm Thảo Nguyên',   showOnMap: true },
    center_woods:        { dx:  -1, dy:  7, facing: 'SW', group: 'civic',    label: 'Sảnh Trung Tâm Rừng Cổ',  showOnMap: true },
    center_neon:         { dx:  -1, dy:  7, facing: 'SW', group: 'civic',    label: 'Trung Tâm Đô Thị Neon',   showOnMap: true },
    center_desert:       { dx:  -1, dy:  7, facing: 'SW', group: 'civic',    label: 'Sảnh Thương Hội Sa Mạc',  showOnMap: true },
    center_frost:        { dx:  -1, dy:  7, facing: 'SW', group: 'civic',    label: 'Hội Quán Cực Băng',       showOnMap: true },
    center_foundry:      { dx:  -1, dy:  7, facing: 'SW', group: 'civic',    label: 'Tổng Hành Dinh Lò Rèn',   showOnMap: true },

    // 12 New Extra Biome Houses (houses_extra_<biome>)
    meadow_bakery:            { dx:  0, dy:  4, facing: 'SW', group: 'shop',  label: 'Tiệm Bánh Thảo Nguyên',   showOnMap: false },
    meadow_apothecary:        { dx:  4, dy:  0, facing: 'SE', group: 'shop',  label: 'Hiệu Thuốc Thảo Mộc',     showOnMap: false },
    woods_ranger_lodge:       { dx:  0, dy:  4, facing: 'SW', group: 'lodge', label: 'Trạm Kiểm Lâm Rừng Cổ',   showOnMap: false },
    woods_mushroom_alchemist: { dx:  0, dy:  4, facing: 'SW', group: 'shop',  label: 'Nhà Giả Kim Nấm Rừng',    showOnMap: false },
    neon_ramen_shop:          { dx:  0, dy:  4, facing: 'SW', group: 'shop',  label: 'Quán Ramen Đêm Neon',     showOnMap: false },
    neon_cyber_clinic:        { dx:  5, dy:  0, facing: 'SE', group: 'civic', label: 'Phòng Khám Cyber',        showOnMap: false },
    desert_spice_house:       { dx:  0, dy:  4, facing: 'SW', group: 'shop',  label: 'Tiệm Gia Vị Sa Mạc',      showOnMap: false },
    desert_observatory:       { dx:  0, dy:  4, facing: 'SW', group: 'shrine',label: 'Đài Thiên Văn Sa Mạc',    showOnMap: false },
    frost_arctic_tavern:      { dx:  0, dy:  4, facing: 'SW', group: 'lodge', label: 'Quán Rượu Bắc Cực',       showOnMap: false },
    frost_crystal_workshop:   { dx:  5, dy:  0, facing: 'SE', group: 'forge', label: 'Xưởng Pha Lê Băng',       showOnMap: false },
    foundry_boiler_smelter:   { dx:  0, dy:  4, facing: 'SW', group: 'forge', label: 'Lò Luyện Hơi Nước',       showOnMap: false },
    foundry_clockwork_armory: { dx:  5, dy:  0, facing: 'SE', group: 'forge', label: 'Xưởng Giáp Cơ Khí',       showOnMap: false },
    woods_treehouse_inn:      { dx:  0, dy:  5, facing: 'SW', group: 'lodge', label: 'Quán Trọ Cổ Thụ 2 Tầng',  showOnMap: true },
    neon_holo_tower:          { dx:  0, dy:  5, facing: 'SW', group: 'shop',  label: 'Tháp Cyber Holo-Lounge',  showOnMap: true },
    desert_dome_villa:        { dx:  0, dy:  5, facing: 'SW', group: 'lodge', label: 'Biệt Thự Mái Vòm Ốc Đảo', showOnMap: true },
    frost_nordic_hall:        { dx:  0, dy:  5, facing: 'SW', group: 'lodge', label: 'Đại Sảnh Gỗ Bắc Âu',      showOnMap: true },
    foundry_gear_house:       { dx:  0, dy:  5, facing: 'SW', group: 'forge', label: 'Xưởng Bánh Răng Hơi Nước',showOnMap: true },

    // Central Meadow 16 Pack Buildings + Windmill (synced with enlarged RPG-scale footprints)
    guildhall:           { dx:  0, dy:  5, facing: 'SW', group: 'civic',    label: 'Meadow Guildhall',         showOnMap: true },
    stone_chapel:        { dx:  0, dy:  5, facing: 'SW', group: 'civic',    label: 'Nhà Nguyện Đá',            showOnMap: false },
    market_hall:         { dx:  0, dy:  5, facing: 'SW', group: 'shop',     label: 'Grand Market Hall',        showOnMap: true },
    meadow_windmill:     { dx:  0, dy:  4, facing: 'SW', group: 'farm',     label: 'Cối Xay Gió',              showOnMap: false },
    gazebo:              { dx:  0, dy:  4, facing: 'SW', group: 'civic',    label: 'Vọng Lâu Vườn Hoa',        showOnMap: false },
    village_tavern:      { dx:  6, dy:  0, facing: 'SE', group: 'shop',     label: 'Golden Wheat Tavern',      showOnMap: true },
    village_bakery:      { dx:  5, dy:  0, facing: 'SE', group: 'shop',     label: 'Tiệm Bánh Làng',           showOnMap: false },
    apothecary_cottage:  { dx:  5, dy:  0, facing: 'SE', group: 'shop',     label: 'Forest Apothecary',        showOnMap: true },
    blacksmith_forge:    { dx:  6, dy:  0, facing: 'SE', group: 'forge',    label: 'Meadow Blacksmith',        showOnMap: true },
    carpenter_shed:      { dx:  5, dy:  0, facing: 'SE', group: 'forge',    label: 'Xưởng Mộc',                showOnMap: false },
    farm_barn:           { dx:  6, dy:  0, facing: 'SE', group: 'farm',     label: 'Kho Thóc Nông Trại',       showOnMap: false },
    horse_stable:        { dx:  5, dy:  0, facing: 'SE', group: 'farm',     label: 'Chuồng Ngựa',              showOnMap: false },
    greenhouse:          { dx:  6, dy:  0, facing: 'SE', group: 'farm',     label: 'Nhà Kính Thảo Mộc',        showOnMap: false },
    watermill:           { dx:  5, dy:  0, facing: 'SE', group: 'farm',     label: 'Cối Xay Nước',             showOnMap: false },
    thatched_farmhouse:  { dx:  5, dy:  0, facing: 'SE', group: 'house',    label: 'Nhà Tranh Nông Dân',       showOnMap: false },
    watchtower:          { dx:  5, dy:  0, facing: 'SE', group: 'civic',    label: 'Tháp Canh Cổng',           showOnMap: false },
    observatory_library: { dx:  6, dy:  0, facing: 'SE', group: 'civic',    label: 'Đài Thiên Văn & Thư Viện', showOnMap: true },

    // Shared & Other 5 Biomes Secondary Buildings (synced with enlarged RPG-scale footprints)
    cabin:               { dx:  0, dy:  4, facing: 'SW', group: 'house',    label: 'Nhà Gỗ Dân Cư',            showOnMap: false },
    stoneCastle:         { dx:  6, dy:  0, facing: 'SE', group: 'civic',    label: 'Pháo Đài Đá',              showOnMap: false },
    marketStall:         { dx:  0, dy:  3, facing: 'SW', group: 'shop',     label: 'Gian Hàng Chợ',            showOnMap: false },
    desertTemple:        { dx:  5, dy:  0, facing: 'SE', group: 'civic',    label: 'Đền Thờ Sa Mạc',           showOnMap: false },
    tent:                { dx:  5, dy:  0, facing: 'SE', group: 'house',    label: 'Lều Du Mục',               showOnMap: false },
    igloo:               { dx:  5, dy:  0, facing: 'SE', group: 'house',    label: 'Nhà Tuyết Igloo',          showOnMap: false },
    steamTower:          { dx:  5, dy:  0, facing: 'SE', group: 'forge',    label: 'Xưởng Hơi Nước',           showOnMap: false },
    cyberTower:          { dx:  0, dy:  5, facing: 'SW', group: 'house',    label: 'Cao Ốc Neon',              showOnMap: false },
    cyberArcade:         { dx:  0, dy:  5, facing: 'SW', group: 'shop',     label: 'Neon Arcade Hub',          showOnMap: false },
    cyberPlaza:          { dx:  0, dy:  5, facing: 'SW', group: 'shop',     label: 'Trung Tâm Dữ Liệu',        showOnMap: false },
    // 8 Pack-2 Biome Buildings
    frost_barracks:      { dx:  0, dy:  5, facing: 'SW', group: 'civic',    label: 'Doanh Trại Băng',          showOnMap: true },
    frost_bathhouse:     { dx:  5, dy:  0, facing: 'SE', group: 'lodge',    label: 'Nhà Tắm Suối Nóng',        showOnMap: true },
    desert_pottery:      { dx:  0, dy:  6, facing: 'SW', group: 'shop',     label: 'Xưởng Gốm & Dệt Thảm',     showOnMap: true },
    desert_caravanserai: { dx:  5, dy:  0, facing: 'SE', group: 'lodge',    label: 'Lữ Quán 2 Tầng Sa Mạc',    showOnMap: true },
    foundry_depot:       { dx:  0, dy:  6, facing: 'SW', group: 'forge',    label: 'Nhà Ga Đầu Máy',           showOnMap: true },
    foundry_refinery:    { dx:  5, dy:  0, facing: 'SE', group: 'forge',    label: 'Xưởng Ép Hơi Nước',        showOnMap: true },
    neon_arcade:         { dx:  0, dy:  5, facing: 'SW', group: 'shop',     label: 'Quán Arcade & Hologram',   showOnMap: true },
    // v25 Grand Overhaul Enterable Buildings
    meadow_clocktower:        { dx:  3, dy:  0, facing: 'SE', group: 'civic',  label: 'Tháp Đồng Hồ Hoàng Gia',   showOnMap: true },
    meadow_cozy_inn:          { dx:  4, dy:  0, facing: 'SE', group: 'lodge',  label: 'Quán Trọ Gỗ Thảo Nguyên',  showOnMap: true },
    meadow_grand_greenhouse:  { dx:  0, dy:  5, facing: 'SW', group: 'shop',   label: 'Nhà Kính Thảo Dược',       showOnMap: true },
    meadow_guild_lodge:       { dx:  5, dy:  0, facing: 'SE', group: 'civic',  label: 'Hội Quán Mạo Hiểm Giả',    showOnMap: true },
    woods_ancient_treehouse:  { dx:  0, dy:  4, facing: 'SW', group: 'lodge',  label: 'Tháp Cổ Thụ Xoắn Ốc',      showOnMap: true },
    woods_glow_shroom_house:  { dx:  0, dy:  4, facing: 'SW', group: 'shop',   label: 'Nhà Nấm Phát Quang',       showOnMap: true },
    woods_ranger_watchtower:  { dx:  0, dy:  4, facing: 'SW', group: 'civic',  label: 'Đài Canh Rừng Ngọc',       showOnMap: true },
    woods_waterwheel_mill:    { dx:  0, dy:  5, facing: 'SW', group: 'forge',  label: 'Xưởng Cưa Guồng Nước',     showOnMap: true },
    desert_astrolabe_dome:    { dx:  5, dy:  0, facing: 'SE', group: 'shrine', label: 'Đài Thiên Văn Hoàng Kim',  showOnMap: true },
    desert_scarab_vault:      { dx:  5, dy:  0, facing: 'SE', group: 'civic',  label: 'Kho Báu Bọ Hung Cổ',       showOnMap: true },
    desert_spice_bazaar:      { dx:  0, dy:  5, facing: 'SW', group: 'shop',   label: 'Chợ Hương Liệu Hoàng Gia', showOnMap: true },
    desert_windcatcher_villa: { dx:  0, dy:  5, facing: 'SW', group: 'lodge',  label: 'Biệt Thự Tháp Gió',        showOnMap: true },
    neon_drone_garage:   { dx:  6, dy:  0, facing: 'SE', group: 'forge',    label: 'Gara Sửa Holo-Drone',      showOnMap: true }
  };

  function strHash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0);
  }

  function detectBuildingKey(prop, SPRITES, regionKey) {
    if (prop.meadowKey && DOOR_SPECS[prop.meadowKey]) return prop.meadowKey;
    if (prop.buildingKey && DOOR_SPECS[prop.buildingKey]) return prop.buildingKey;
    if (prop.isMegaLandmark) {
      const map = { MEADOW: 'meadow_hub', CYBER: 'cyber_castle', FROST: 'frost_citadel', PYRAMID: 'sunken_pyramid', FOUNDRY: 'iron_foundry', WOODS: 'world_tree' };
      return map[regionKey] || 'meadow_hub';
    }
    const sp = prop.origSprite || prop.sprite;
    if (!sp || !SPRITES) return null;
    if (Array.isArray(SPRITES.cyberTower) && SPRITES.cyberTower.includes(sp)) return 'cyberTower';
    const checks = [
      ['cabin', SPRITES.cabin],
      ['stoneCastle', SPRITES.stoneCastle],
      ['meadow_windmill', SPRITES.windmillBody],
      ['marketStall', SPRITES.marketStall],
      ['desertTemple', SPRITES.desertTemple],
      ['tent', SPRITES.tent],
      ['igloo', SPRITES.igloo],
      ['steamTower', SPRITES.steamTower],
      ['cyberArcade', SPRITES.cyberArcade],
      ['cyberPlaza', SPRITES.cyberPlaza]
    ];
    for (const [k, ref] of checks) {
      if (ref && sp === ref) return k;
    }
    return null;
  }

  /**
   * Scan ALL buildings across the entire zone and register every single one as enterable: true
   * with calibrated doorTile + doorFacing. Preserves clean minimap (showOnMap: true ONLY for key POIs).
   */
  function autoRegisterAllBuildings(zone, SPRITES) {
    if (!zone || zone.isCave || zone.isInterior) return;
    if (!zone.enterables) zone.enterables = [];
    const N = zone.size;
    const rk = zone.regionKey || zone.key || 'MEADOW';

    // Mark already-registered major POIs (Landmark, Portal, Caves, Key Shops/Forges/Lodges) with showOnMap = true
    for (const ent of zone.enterables) {
      if (ent.showOnMap == null) ent.showOnMap = true;
      if (!ent.doorFacing) ent.doorFacing = 'SW';
    }

    const seen = new Set();
    const allProps = [];
    if (zone.megaLandmarks) {
      for (const p of zone.megaLandmarks) allProps.push(p);
    }
    if (zone.propChunks) {
      for (const chunk of zone.propChunks) {
        if (!chunk) continue;
        for (const p of chunk) {
          if (!p.isMegaLandmark) allProps.push(p);
        }
      }
    }

    let autoIdx = 0;
    for (const p of allProps) {
      if (p.choppable || p.isPortal || p.isCaveEntrance) continue;
      const bKey = detectBuildingKey(p, SPRITES, rk);
      if (!bKey) continue;
      const spec = DOOR_SPECS[bKey];
      if (!spec) continue;

      const dedup = `${p.gx},${p.gy},${bKey}`;
      if (seen.has(dedup)) continue;
      seen.add(dedup);

      p.enterable = true;
      p.buildingKey = bKey;

      // Compute exact 2-tile-wide visual door via BUILDINGS_GEOMETRY (or fallback to DOOR_SPECS)
      const vd = (window.BUILDINGS_GEOMETRY && window.BUILDINGS_GEOMETRY.computeVisualDoorTiles)
        ? window.BUILDINGS_GEOMETRY.computeVisualDoorTiles(p, zone)
        : null;
      const lmDoor = (p.isMegaLandmark && window.LANDMARK_FOOTPRINTS && window.LANDMARK_FOOTPRINTS.SPECS[bKey])
        ? window.LANDMARK_FOOTPRINTS.SPECS[bKey].door
        : null;
      const dDx = lmDoor ? lmDoor.dx : spec.dx;
      const dDy = lmDoor ? lmDoor.dy : spec.dy;
      const doorTiles = vd && vd.tiles ? vd.tiles : [
        { gx: Math.max(4, Math.min(N - 5, p.gx + dDx)), gy: Math.max(4, Math.min(N - 5, p.gy + dDy)) },
        { gx: Math.max(4, Math.min(N - 5, p.gx + dDx + ((lmDoor ? lmDoor.facing : spec.facing) === 'SW' ? 1 : 0))), gy: Math.max(4, Math.min(N - 5, p.gy + dDy + ((lmDoor ? lmDoor.facing : spec.facing) === 'SE' ? 1 : 0))) }
      ];
      const doorGx = doorTiles[0].gx;
      const doorGy = doorTiles[0].gy;
      const facing = (vd && vd.face) ? vd.face : ((lmDoor && lmDoor.facing) ? lmDoor.facing : (spec.facing || 'SW'));

      // Ensure BOTH door tiles AND 1 tile in front of BOTH tiles are ALWAYS walkable!
      const clearWalk = (tx, ty) => {
        if (tx < 2 || ty < 2 || tx >= N - 2 || ty >= N - 2) return;
        const idx = tx * N + ty;
        if (zone.flags && zone.tiles && zone.tiles[idx] !== 0) {
          zone.flags[idx] |= 1;
          if (zone.blockCount) zone.blockCount[idx] = 0;
        }
      };
      for (const dt of doorTiles) {
        clearWalk(dt.gx, dt.gy);
        if (facing === 'SW') clearWalk(dt.gx, dt.gy + 1);
        else if (facing === 'SE') clearWalk(dt.gx + 1, dt.gy);
      }

      // Check if an existing major enterable already belongs to this building
      let existing = null;
      for (const e of zone.enterables) {
        if (e.poiType === 'portal' || e.poiType === 'cave') continue;
        if (p.isMegaLandmark && e.poiType === 'landmark') { existing = e; break; }
        if (Math.hypot(e.gx - doorGx, e.gy - doorGy) <= 3.5 || Math.hypot(e.gx - p.gx, e.gy - p.gy) <= (p.blockRad || 3) + 3) {
          existing = e;
          break;
        }
      }

      if (existing) {
        existing.gx = doorTiles.length === 3 ? doorTiles[1].gx : doorGx;
        existing.gy = doorTiles.length === 3 ? doorTiles[1].gy : doorGy;
        existing.doorTiles = doorTiles;
        existing.exitGx = existing.gx;
        existing.exitGy = existing.gy + (facing === 'SW' ? 1 : 0);
        existing.houseGx = p.gx;
        existing.houseGy = p.gy;
        existing.doorFacing = facing;
        existing.buildingKey = bKey;
        existing.interiorGroup = spec.group;
        existing.showOnMap = true;
      } else {
        autoIdx++;
        zone.enterables.push({
          id: `${rk}_${bKey}_${p.gx}_${p.gy}_${autoIdx}`,
          name: spec.label,
          poiType: spec.group === 'shop' ? 'shop' : (spec.group === 'forge' ? 'forge' : 'house'),
          interiorGroup: spec.group,
          buildingKey: bKey,
          enterable: true,
          showOnMap: false, // Ordinary houses NEVER clutter Minimap / Full Map!
          regionKey: rk,
          gx: doorGx,
          gy: doorGy,
          doorTiles,
          exitGx: doorGx,
          exitGy: doorGy,
          houseGx: p.gx,
          houseGy: p.gy,
          doorFacing: facing,
          desc: `Bên trong ${spec.label}.`
        });
      }
    }
  }

  /**
   * Strict front-door proximity & orientation check:
   * - Standing behind or along the side walls NEVER triggers [F] or allows entry.
   * - Must stand right on/in front of doorTile (dist <= 1.15 tile) on the doorFacing side.
   */
  function isOnFrontSide(hero, ent, tolBack = 0.55, tolSide = 1.15) {
    const f = ent.doorFacing || 'SW';
    const dx = hero.gx - ent.gx;
    const dy = hero.gy - ent.gy;
    if (f === 'SW') return dy >= -tolBack && Math.abs(dx) <= tolSide;
    if (f === 'SE') return dx >= -tolBack && Math.abs(dy) <= tolSide;
    if (f === 'NW') return dx <= tolBack && Math.abs(dy) <= tolSide;
    if (f === 'NE') return dy <= tolBack && Math.abs(dx) <= tolSide;
    return true;
  }

  function findDoorInteraction(zone, hero) {
    const res = { activeDoor: null, nearbyDoors: [], autoCave: null };
    if (!zone || zone.isCave || zone.isInterior || !zone.enterables) return res;

    let bestDist = 99;
    for (const ent of zone.enterables) {
      const tiles = (Array.isArray(ent.doorTiles) && ent.doorTiles.length) ? ent.doorTiles : [{ gx: ent.gx, gy: ent.gy }];
      let d = 99;
      for (const t of tiles) {
        const td = Math.hypot(hero.gx - t.gx, hero.gy - t.gy);
        if (td < d) d = td;
      }
      if (ent.poiType === 'portal') {
        if (d <= 2.4 && d < bestDist) { bestDist = d; res.activeDoor = ent; }
        continue;
      }
      if (ent.poiType === 'cave') {
        if (d <= 3.6 && d < bestDist) { bestDist = d; res.activeDoor = ent; }
        if (d < 1.45) res.autoCave = ent;
        continue;
      }
      // Building 2-tile door: show warm doorstep mat within 4.8 tiles on front side
      if (d <= 4.8 && isOnFrontSide(hero, ent, 1.3, 3.4)) {
        res.nearbyDoors.push(ent);
      }
      // Entry zone: within 1.25 tiles of EITHER of the 2 door tiles on the front side
      if (d <= 1.25 && isOnFrontSide(hero, ent, 0.65, 1.85) && d < bestDist) {
        bestDist = d;
        res.activeDoor = ent;
      }
    }
    return res;
  }

  /**
   * Compute warm lamplight night boost (1.0 daytime -> 1.85 night) from ATMOSPHERE time-of-day.
   */
  function getNightGlowBoost() {
    if (!window.ATMOSPHERE || !window.ATMOSPHERE.worldTime) return 1.15;
    const h = window.ATMOSPHERE.worldTime.hour || 12;
    if (h >= 20 || h < 5) return 1.85;
    if (h >= 17 && h < 20) return 1.0 + ((h - 17) / 3) * 0.85;
    if (h >= 5 && h < 8) return 1.85 - ((h - 5) / 3) * 0.85;
    return 1.0;
  }

  let doorAmberSpr = null;
  function getDoorAmberSpr() {
    if (doorAmberSpr) return doorAmberSpr;
    const c = document.createElement('canvas');
    c.width = 64; c.height = 36;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 18, 2, 32, 18, 30);
    gr.addColorStop(0, 'rgba(255, 214, 130, 0.72)');
    gr.addColorStop(0.55, 'rgba(235, 168, 72, 0.30)');
    gr.addColorStop(1, 'rgba(214, 148, 60, 0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 36);
    doorAmberSpr = c;
    return c;
  }

  /**
   * Draw subtle warm amber RPG doorstep mat & lamplight glow on ent.gx, ent.gy.
   * Uses a pre-baked sprite (zero per-frame gradient allocation, locked 60 FPS!).
   */
  function drawDoorstepGlow(ctx, ent, gridToWorld, getGroundScreenY, LAND_ELEV, zone, now, isActive, isNear = false) {
    const tiles = (Array.isArray(ent.doorTiles) && ent.doorTiles.length >= 2) ? ent.doorTiles : null;
    const midGx = tiles ? (tiles[0].gx + tiles[1].gx) * 0.5 : ent.gx;
    const midGy = tiles ? (tiles[0].gy + tiles[1].gy) * 0.5 : ent.gy;
    const pos = gridToWorld(midGx, midGy);
    const elev = window.WORLD_EXT ? window.WORLD_EXT.getElev(zone, Math.round(midGx), Math.round(midGy)) : 0;
    const gy = getGroundScreenY(midGx, midGy, LAND_ELEV, elev);
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.0045 + ent.gx * 0.7 + ent.gy * 0.4);
    const boost = getNightGlowBoost();

    const baseFillA = isActive ? (0.48 + 0.14 * pulse) : (isNear ? (0.30 + 0.08 * pulse) : (0.16 + 0.05 * pulse));
    const glowA = Math.min(0.75, baseFillA * boost);

    ctx.save();
    // 1) Soft warm amber lamplight pool centered across the 2-tile doorway!
    const spr = getDoorAmberSpr();
    const rw = isActive ? 54 : (isNear ? 44 : 34);
    const rh = Math.round(rw * 0.55);
    ctx.globalAlpha = glowA;
    ctx.drawImage(spr, Math.round(pos.wx - rw / 2), Math.round(gy - rh / 2), rw, rh);

    // 2) Subtle wooden/brass doorstep threshold mat
    ctx.globalAlpha = isActive ? 0.65 : Math.min(0.45, 0.22 * boost);
    ctx.fillStyle = '#e5b368';
    ctx.beginPath();
    ctx.moveTo(pos.wx, gy - 4.5);
    ctx.lineTo(pos.wx + 9, gy);
    ctx.lineTo(pos.wx, gy + 4.5);
    ctx.lineTo(pos.wx - 9, gy);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /**
   * Always-on natural ground cues for ALL enterable doors in viewport (no F3 required!).
   */
  function drawVisibleDoorCues(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, minWX, maxWX, minWY, maxWY, now, activeDoor) {
    if (!zone || zone.isCave || zone.isInterior || !zone.enterables || !hero) return;
    if (window.PERF_PROFILER && !window.PERF_PROFILER.toggles.doors) return;
    // v31: Only draw warm doorstep cue on the SINGLE nearest door within 4.5 tiles (not 20 doors across viewport!)
    let best = (activeDoor && activeDoor.poiType !== 'portal' && activeDoor.poiType !== 'cave') ? activeDoor : null;
    let bestD2 = best ? 0 : 20.25; // 4.5^2
    if (!best) {
      const hgx = hero.gx, hgy = hero.gy;
      for (let i = 0; i < zone.enterables.length; i++) {
        const ent = zone.enterables[i];
        if (ent.poiType === 'portal' || ent.poiType === 'cave') continue;
        const dx = hgx - ent.gx, dy = hgy - ent.gy;
        const d2 = dx * dx + dy * dy;
        if (d2 <= bestD2) { bestD2 = d2; best = ent; }
      }
    }
    if (!best) return;
    const isActive = (best === activeDoor);
    const isNear = isActive || (bestD2 <= 7.84);
    const tiles = (Array.isArray(best.doorTiles) && best.doorTiles.length >= 2) ? best.doorTiles : null;
    const midGx = tiles ? (tiles[0].gx + tiles[1].gx) * 0.5 : best.gx;
    const midGy = tiles ? (tiles[0].gy + tiles[1].gy) * 0.5 : best.gy;
    const wx = (midGx - midGy) * 16;
    const gy = (midGx + midGy) * 8 - LAND_ELEV;
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.0045);
    const spr = getDoorAmberSpr();
    const rw = isActive ? 54 : 42, rh = Math.round(rw * 0.55);
    ctx.globalAlpha = Math.min(0.75, (isActive ? 0.52 : 0.30) + 0.1 * pulse);
    ctx.drawImage(spr, Math.round(wx - rw * 0.5), Math.round(gy - rh * 0.5), rw, rh);
    ctx.globalAlpha = isActive ? 0.65 : 0.38;
    ctx.fillStyle = '#e5b368';
    ctx.beginPath();
    ctx.moveTo(wx, gy - 4.5); ctx.lineTo(wx + 9, gy); ctx.lineTo(wx, gy + 4.5); ctx.lineTo(wx - 9, gy);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
  }

  /**
   * Draw Hi-Bit RPG proximity chevron (▼) + chamfered prompt bubble `[F] Vào <Tên>`
   * when Hero is within ~2.6 tiles of an enterable building door (brightens when ready to press F).
   */
  function drawDoorPrompts(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now, activeDoor) {
    if (!zone || zone.isCave || zone.isInterior || !zone.enterables || !hero) return;

    // Pick closest building door within 2.6 tiles (prefer activeDoor if standing right on doorstep)
    let target = (activeDoor && activeDoor.poiType !== 'portal' && activeDoor.poiType !== 'cave') ? activeDoor : null;
    let targetDist = target ? Math.hypot(hero.gx - target.gx, hero.gy - target.gy) : 99;

    if (!target) {
      for (let i = 0; i < zone.enterables.length; i++) {
        const ent = zone.enterables[i];
        if (ent.poiType === 'portal' || ent.poiType === 'cave') continue;
        const d = Math.hypot(hero.gx - ent.gx, hero.gy - ent.gy);
        if (d <= 2.65 && d < targetDist) {
          targetDist = d;
          target = ent;
        }
      }
    }
    if (!target) return;

    const isActive = (target === activeDoor);
    const pos = gridToWorld(target.gx, target.gy);
    const elev = window.WORLD_EXT ? window.WORLD_EXT.getElev(zone, target.gx, target.gy) : 0;
    const groundY = getGroundScreenY(target.gx, target.gy, LAND_ELEV, elev);
    const bob = Math.sin(now * 0.008) * 2.5;
    const cx = Math.round(pos.wx);
    const chevY = Math.round(groundY - 26 + bob);

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // 1) Bouncing brass pixel chevron (▼) right above the doorway
    ctx.fillStyle = '#0a0810';
    ctx.fillRect(cx - 5, chevY - 5, 10, 3);
    ctx.fillRect(cx - 3, chevY - 2, 6, 3);
    ctx.fillRect(cx - 1, chevY + 1, 2, 2);

    ctx.fillStyle = isActive ? '#ffe794' : '#d6a25e';
    ctx.fillRect(cx - 4, chevY - 4, 8, 2);
    ctx.fillRect(cx - 2, chevY - 2, 4, 2);
    ctx.fillRect(cx - 1, chevY, 2, 1);

    // 2) Compact Hi-Bit RPG prompt bubble (#1c1926 / #d6a25e)
    const label = `[F] Vào ${target.name}`;
    ctx.font = 'bold 9.5px "Segoe UI", Consolas, monospace';
    const tw = Math.ceil(ctx.measureText(label).width);
    const bw = tw + 16;
    const bh = 18;
    const bx = Math.round(cx - bw / 2);
    const by = chevY - 28;
    const cut = 3;

    const traceChamfer = (x, y, w, h, c) => {
      ctx.beginPath();
      ctx.moveTo(x + c, y); ctx.lineTo(x + w - c, y);
      ctx.lineTo(x + w, y + c); ctx.lineTo(x + w, y + h - c);
      ctx.lineTo(x + w - c, y + h); ctx.lineTo(x + c, y + h);
      ctx.lineTo(x, y + h - c); ctx.lineTo(x, y + c);
      ctx.closePath();
    };

    if (isActive) {
      ctx.fillStyle = 'rgba(255, 224, 128, 0.24)';
      traceChamfer(bx - 2, by - 2, bw + 4, bh + 4, cut + 1);
      ctx.fill();
    }

    ctx.fillStyle = '#0a0810';
    traceChamfer(bx - 1, by - 1, bw + 2, bh + 3, cut);
    ctx.fill();

    ctx.fillStyle = isActive ? '#262036' : 'rgba(28, 25, 38, 0.90)';
    traceChamfer(bx, by, bw, bh, cut);
    ctx.fill();

    ctx.strokeStyle = isActive ? '#ffe082' : '#d6a25e';
    ctx.lineWidth = isActive ? 1.5 : 1.0;
    traceChamfer(bx + 0.5, by + 0.5, bw - 1, bh - 1, cut);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isActive ? '#fff6d6' : '#e6d9be';
    ctx.fillText(label, cx, by + bh / 2 + 0.5);
    ctx.restore();
  }

  // =========================================================================
  // 2. CRAFTING BENCH PIXEL SPRITE (for Landmark 16x12 Grand Halls)
  // =========================================================================
  let craftingBenchSpr = null;
  function getCraftingBenchSprite() {
    // Prefer real sprite from assets/props/crafting_bench.png when loaded!
    if (window.GAME_ASSETS && window.GAME_ASSETS.forageProps && window.GAME_ASSETS.forageProps.crafting_bench) {
      const entry = window.GAME_ASSETS.forageProps.crafting_bench;
      if (entry.img) {
        if (craftingBenchSpr && craftingBenchSpr._isRealAsset) return craftingBenchSpr;
        const dw = 68;
        const dh = Math.max(1, Math.round((entry.h / entry.w) * dw));
        const c = window.GAME_ASSETS.scalePixelArt(entry.img, dw, dh);
        c._isRealAsset = true;
        c._anchorOx = Math.round(dw / 2);
        c._anchorOy = Math.round(dh * 0.86);
        craftingBenchSpr = c;
        return c;
      }
    }
    if (craftingBenchSpr) return craftingBenchSpr;
    const c = document.createElement('canvas');
    c.width = 44; c.height = 38;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    // Shadow
    x.fillStyle = 'rgba(10, 8, 18, 0.38)';
    x.fillRect(4, 29, 36, 7);
    // Legs
    x.fillStyle = '#3a2214';
    x.fillRect(6, 20, 5, 13); x.fillRect(33, 20, 5, 13);
    x.fillRect(10, 23, 24, 4);
    // Tabletop (warm oak planks + brass trim)
    x.fillStyle = '#18100c';
    x.fillRect(3, 11, 38, 12);
    x.fillStyle = '#9c6638';
    x.fillRect(5, 13, 34, 8);
    x.fillStyle = '#bd834d';
    x.fillRect(5, 13, 34, 3);
    x.fillStyle = '#d6a25e';
    x.fillRect(4, 12, 36, 1); x.fillRect(4, 21, 36, 1);
    // Blueprint scroll + hammer + glowing crystal on workbench
    x.fillStyle = '#e8f4ff';
    x.fillRect(8, 14, 10, 6);
    x.fillStyle = '#4888d8';
    x.fillRect(10, 15, 6, 4);
    // Mini anvil / tools
    x.fillStyle = '#6c7a8c';
    x.fillRect(22, 13, 8, 5);
    x.fillStyle = '#a8b8cc';
    x.fillRect(23, 13, 6, 2);
    // Glowing cyan shard
    x.fillStyle = '#5ef2ff';
    x.fillRect(33, 11, 4, 6);
    x.fillStyle = '#d8ffff';
    x.fillRect(34, 12, 2, 3);
    craftingBenchSpr = c;
    return c;
  }

  // =========================================================================
  // 3. PIXEL-ART INTERIOR FURNITURE SPRITES (Cached once, imageSmoothingEnabled = false)
  // =========================================================================
  const furnCache = {};
  function getFurnSprite(kind) {
    if (furnCache[kind]) return furnCache[kind];
    const c = document.createElement('canvas');
    c.width = 44; c.height = 44;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;

    if (kind === 'bed') {
      x.fillStyle = '#3b2416'; x.fillRect(6, 18, 32, 20);
      x.fillStyle = '#6e4228'; x.fillRect(8, 16, 28, 6);
      x.fillStyle = '#f2ede4'; x.fillRect(10, 20, 24, 6);
      x.fillStyle = '#c43b4b'; x.fillRect(8, 25, 28, 12);
      x.fillStyle = '#e05868'; x.fillRect(8, 25, 28, 4);
      x.fillStyle = '#d6a25e'; x.fillRect(6, 16, 4, 22); x.fillRect(34, 16, 4, 22);
    } else if (kind === 'anvil') {
      x.fillStyle = '#3b2416'; x.fillRect(14, 28, 16, 12);
      x.fillStyle = '#252836'; x.fillRect(8, 18, 28, 10);
      x.fillStyle = '#5a637a'; x.fillRect(10, 16, 24, 6);
      x.fillStyle = '#9aa8c4'; x.fillRect(12, 16, 18, 2);
      x.fillStyle = '#ff7828'; x.fillRect(18, 13, 8, 3);
    } else if (kind === 'chest') {
      x.fillStyle = '#24140c'; x.fillRect(8, 18, 28, 20);
      x.fillStyle = '#8f582c'; x.fillRect(10, 20, 24, 16);
      x.fillStyle = '#b5743c'; x.fillRect(10, 20, 24, 6);
      x.fillStyle = '#d6a25e'; x.fillRect(9, 26, 26, 3);
      x.fillStyle = '#ffe388'; x.fillRect(20, 25, 4, 5);
    } else if (kind === 'bookshelf') {
      x.fillStyle = '#2e1b10'; x.fillRect(6, 6, 32, 34);
      x.fillStyle = '#5c3820'; x.fillRect(8, 8, 28, 30);
      const cols = ['#d94b4b', '#4b8fd9', '#57b864', '#e0b84b', '#a85bd9'];
      for (let row = 0; row < 3; row++) {
        const ry = 10 + row * 9;
        x.fillStyle = '#24140b'; x.fillRect(9, ry, 26, 7);
        for (let b = 0; b < 6; b++) {
          x.fillStyle = cols[(row * 3 + b) % cols.length];
          x.fillRect(10 + b * 4, ry + 1, 3, 6);
        }
      }
    } else if (kind === 'altar') {
      x.fillStyle = '#5e5a6b'; x.fillRect(6, 22, 32, 16);
      x.fillStyle = '#a49eb3'; x.fillRect(8, 18, 28, 8);
      x.fillStyle = '#d6a25e'; x.fillRect(8, 24, 28, 2);
      x.fillStyle = '#74f2ff'; x.fillRect(18, 8, 8, 12);
      x.fillStyle = '#e0ffff'; x.fillRect(20, 10, 4, 7);
    } else if (kind === 'server') {
      x.fillStyle = '#141224'; x.fillRect(10, 6, 24, 34);
      x.fillStyle = '#252242'; x.fillRect(12, 8, 20, 30);
      for (let r = 0; r < 4; r++) {
        x.fillStyle = '#0e0c1a'; x.fillRect(14, 10 + r * 7, 16, 5);
        x.fillStyle = (r % 2 === 0) ? '#4ef2ff' : '#ff5ee2';
        x.fillRect(16, 12 + r * 7, 4, 2);
        x.fillStyle = '#58f287'; x.fillRect(24, 12 + r * 7, 3, 2);
      }
    } else if (kind === 'board') {
      x.fillStyle = '#3b2416'; x.fillRect(8, 8, 28, 24);
      x.fillStyle = '#8c5f38'; x.fillRect(10, 10, 24, 18);
      x.fillStyle = '#f2e6c9'; x.fillRect(12, 12, 8, 9); x.fillRect(23, 13, 8, 8);
      x.fillStyle = '#d94b4b'; x.fillRect(15, 12, 2, 2); x.fillRect(26, 13, 2, 2);
      x.fillStyle = '#3b2416'; x.fillRect(12, 32, 4, 8); x.fillRect(28, 32, 4, 8);
    } else if (kind === 'hearth') {
      x.fillStyle = '#47424f'; x.fillRect(8, 12, 28, 26);
      x.fillStyle = '#1a1216'; x.fillRect(13, 20, 18, 14);
      x.fillStyle = '#ff6b22'; x.fillRect(15, 24, 14, 9);
      x.fillStyle = '#ffd24c'; x.fillRect(18, 26, 8, 6);
    } else if (kind === 'shard_shelf') {
      x.fillStyle = '#2c233b'; x.fillRect(6, 12, 32, 26);
      x.fillStyle = '#d6a25e'; x.fillRect(6, 12, 32, 2); x.fillRect(6, 24, 32, 2);
      const sc = ['#7be856', '#4ef28a', '#4ef2ff', '#ffd166', '#8bf4ff', '#ff8a3d'];
      for (let i = 0; i < 6; i++) {
        x.fillStyle = sc[i];
        x.fillRect(9 + (i % 3) * 10, i < 3 ? 16 : 28, 5, 5);
      }
    } else if (kind === 'ore_vein') {
      x.fillStyle = '#3a3747'; x.fillRect(8, 18, 28, 20);
      x.fillStyle = '#565269'; x.fillRect(12, 14, 20, 16);
      x.fillStyle = '#5ef2ff'; x.fillRect(14, 18, 5, 5); x.fillRect(24, 22, 5, 5);
      x.fillStyle = '#ffe082'; x.fillRect(20, 15, 4, 4);
    }

    c._anchorOx = 22;
    c._anchorOy = 36;
    furnCache[kind] = c;
    return c;
  }

  function resolveInteriorTemplate(entMeta, rk) {
    const bk = entMeta.buildingKey || '';
    const grp = entMeta.interiorGroup || entMeta.poiType || 'house';
    if (bk === 'meadow_hub' || (rk === 'MEADOW' && grp === 'landmark')) return 'hero_home';
    if (bk === 'village_tavern') return 'tavern';
    if (grp === 'forge' || bk === 'blacksmith_forge' || bk === 'steamTower' || bk === 'carpenter_shed' || bk === 'iron_foundry') return 'forge';
    if (grp === 'shop' || bk === 'market_hall' || bk === 'village_bakery' || bk === 'apothecary_cottage' || bk === 'marketStall') return 'shop';
    if (rk === 'CYBER' && (bk === 'cyber_castle' || bk === 'cyberTower' || bk === 'cyberPlaza' || bk === 'cyberArcade')) return 'cyber_lab';
    if (bk === 'stone_chapel' || bk === 'observatory_library' || bk === 'desertTemple' || grp === 'shrine' || bk === 'world_tree' || bk === 'frost_citadel' || bk === 'sunken_pyramid') return 'sanctuary';
    return 'cozy_hut';
  }

  // =========================================================================
  // 4. 8 FUNCTIONAL INTERIOR TEMPLATES (hero_home, tavern, forge, shop, sanctuary, cyber_lab, cozy_hut, cave_dungeon)
  // =========================================================================
  function buildFunctionalInterior(entMeta, surfaceZone, deps) {
    // Route all 6 Mega Landmarks to the dedicated 3-Zone Banana Castle Interior!
    if (entMeta && entMeta.poiType === 'landmark' && window.CASTLE_INTERIORS && window.CASTLE_INTERIORS.buildCastleInterior) {
      return window.CASTLE_INTERIORS.buildCastleInterior(entMeta, surfaceZone, deps);
    }
    // Route ALL houses, barns, shops, taverns, chapels, guildhalls, cabins, igloos & cyber shops
    // to the 10 unique Banana house_interior_* paintings (ZERO legacy wooden-box rooms!)
    if (window.HOUSE_INTERIORS && window.HOUSE_INTERIORS.buildHouseInterior) {
      return window.HOUSE_INTERIORS.buildHouseInterior(entMeta, surfaceZone, deps);
    }
    const { T, SPRITES, REGIONS, CHUNK_SIZE, MINIMAP_COLORS } = deps;
    const rk = surfaceZone.regionKey || surfaceZone.key || 'MEADOW';
    const tpl = resolveInteriorTemplate(entMeta, rk);
    const seed = strHash(entMeta.id || entMeta.name || 'room');

    const dims = (tpl === 'hero_home' || tpl === 'sanctuary' || tpl === 'cyber_lab') ? [16, 12]
               : (tpl === 'cozy_hut' ? [12, 9] : [14, 10]);
    const RW = dims[0], RH = dims[1];
    const N = 24;
    const x0 = Math.floor((N - RW) / 2);
    const y0 = Math.floor((N - RH) / 2);
    const x1 = x0 + RW - 1;
    const y1 = y0 + RH - 1;
    const cx = Math.floor((x0 + x1) / 2);
    const cy = Math.floor((y0 + y1) / 2);

    const tiles = new Uint8Array(N * N);
    const flags = new Uint8Array(N * N);
    const elevMap = new Uint8Array(N * N);
    const rampMap = new Uint8Array(N * N);
    const chunksWide = Math.ceil(N / CHUNK_SIZE);
    const propChunks = Array.from({ length: chunksWide * chunksWide }, () => []);
    const moverChunks = Array.from({ length: chunksWide * chunksWide }, () => []);

    const floorMap = {
      hero_home: T.WOOD_BRIDGE,
      tavern:    T.WOOD_BRIDGE,
      forge:     T.FOUNDRY_FLOOR,
      shop:      T.WOOD_BRIDGE,
      sanctuary: rk === 'PYRAMID' ? T.SAND_BRICK : T.STONE_PLAZA,
      cyber_lab: T.CYBER_FLOOR,
      cozy_hut:  (seed % 2 === 0) ? T.WOOD_BRIDGE : T.DIRT_PATH
    };
    const floorTile = floorMap[tpl] || T.STONE_PLAZA;
    const borderTile = (tpl === 'forge' || tpl === 'cyber_lab') ? T.ROAD_CYBER : T.STONE_PLAZA;

    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        const isWall = (x === x0 || x === x1 || y === y0 || y === y1);
        const idx = x * N + y;
        tiles[idx] = isWall ? borderTile : floorTile;
        flags[idx] = isWall ? 0 : 1;
        elevMap[idx] = 0; // 100% flat interior!
      }
    }

    // Center decorative carpet strip
    if (tpl === 'hero_home' || tpl === 'sanctuary' || tpl === 'tavern' || tpl === 'shop') {
      for (let y = y0 + 2; y <= y1 - 1; y++) tiles[cx * N + y] = T.PORTAL_TILE;
    }

    // Clear South Exit Rug
    const exitTile = { gx: cx, gy: y1 - 1 };
    tiles[cx * N + y1] = T.PORTAL_TILE;
    flags[cx * N + y1] = 1;

    const addProp = (gx, gy, sprite, ox, oy, blockRad = 0, extra = {}) => {
      if (!sprite) return;
      const chunkX = Math.floor(gx / CHUNK_SIZE), chunkY = Math.floor(gy / CHUNK_SIZE);
      const p = {
        gx, gy, sprite, origSprite: sprite,
        ox: sprite._anchorOx != null ? sprite._anchorOx : ox,
        oy: sprite._anchorOy != null ? sprite._anchorOy : oy,
        shadowRx: 14, shadowRy: 7,
        blockRad, noShadow: true, ...extra
      };
      propChunks[chunkX * chunksWide + chunkY].push(p);
      if (blockRad >= 0) {
        const idx = gx * N + gy;
        if (idx >= 0 && idx < N * N) flags[idx] &= ~1;
      }
    };

    // Warm corner lanterns
    const lampSpr = SPRITES.lamp || SPRITES.crate;
    addProp(x0 + 1, y0 + 1, lampSpr, 10, 42, 0, { lampGlow: true });
    addProp(x1 - 1, y0 + 1, lampSpr, 10, 42, 0, { lampGlow: true });
    addProp(x0 + 1, y1 - 1, lampSpr, 10, 42, 0, { lampGlow: true });
    addProp(x1 - 1, y1 - 1, lampSpr, 10, 42, 0, { lampGlow: true });

    let npcName = 'Cư dân', npcRole = entMeta.name, npcLines = [];

    if (tpl === 'hero_home') {
      const benchSpr = getCraftingBenchSprite();
      addProp(cx - 3, cy - 1, benchSpr, benchSpr._anchorOx || 22, benchSpr._anchorOy || 30, 0, { isCraftingBench: true, interiorAction: 'craft', actionLabel: '[F] Bàn Chế Tạo' });
      addProp(x0 + 2, y0 + 2, getFurnSprite('bed'), 22, 36, 0, { interiorAction: 'sleep', actionLabel: '[F] Giường Ngủ (06:00 / 20:00)' });
      addProp(cx,     y0 + 2, getFurnSprite('shard_shelf'), 22, 36, 0, { interiorAction: 'shard_shelf', actionLabel: '[F] Kệ 6 Mảnh Lõi & Sổ Tay [J]' });
      addProp(x1 - 2, y0 + 2, getFurnSprite('chest'), 22, 36, 0, { interiorAction: 'stash', actionLabel: '[F] Rương Kho Cất Đồ (24 Ô)' });
      addProp(cx + 3, cy,     SPRITES.bench, 16, 17, 0);
      npcName = 'Quản Gia Đại Sảnh';
      npcLines = [
        `Chào mừng trở về ${entMeta.name}!`,
        'Bên trái là Bàn Chế Tạo & Giường Ngủ (chọn ngủ tới 06:00 Sáng hoặc 20:00 Đêm), giữa phòng là Kệ 6 Mảnh Lõi.',
        'Bấm [J] bất cứ lúc nào để mở Sổ Tay Thế Giới xem nhiệm vụ & thành tựu!'
      ];
    } else if (tpl === 'tavern') {
      addProp(cx,     y0 + 2, getFurnSprite('hearth'), 22, 36, 0, { lampGlow: true });
      addProp(x0 + 2, y0 + 2, getFurnSprite('board'), 22, 36, 0, { interiorAction: 'rumor_board', actionLabel: '[F] Bảng Tin Đồn 6 Đảo' });
      addProp(x1 - 2, y0 + 2, SPRITES.barrel, 14, 21, 0);
      addProp(cx - 3, cy + 1, SPRITES.bench, 16, 17, 0);
      addProp(cx + 3, cy + 1, SPRITES.bench, 16, 17, 0);
      npcName = 'Chủ Quán Trọ';
      npcLines = [
        'Mời ly mật ong ấm bên lò sưởi! Ghé Bảng Tin Đồn bên trái để đọc gợi ý bí mật của cả 6 đảo nhé.',
        'Đồn rằng ở Sunken Pyramid có 3 rương kho báu ảo ảnh chỉ hiện rõ nhất vào giờ Hoàng Hôn...'
      ];
    } else if (tpl === 'forge') {
      addProp(cx,     y0 + 2, getFurnSprite('hearth'), 22, 36, 0, { lampGlow: true });
      addProp(cx - 2, cy,     getFurnSprite('anvil'), 22, 36, 0, { interiorAction: 'forge_upgrade', actionLabel: '[F] Đe Rèn — Nâng Cấp Công Cụ' });
      addProp(x1 - 2, y0 + 2, SPRITES.oreCart || SPRITES.crate, 20, 28, 0);
      addProp(x0 + 2, cy,     SPRITES.barrel, 14, 21, 0);
      npcName = 'Thợ Rèn Lão Luyện';
      npcLines = [
        'Lại gần Đe Sắt và bấm [F] để nâng cấp Rìu Gỗ → Rìu Đá → Rìu Sắt → Rìu Thiên Cầu!',
        'Công cụ cấp cao giúp chặt cây & đào mạch quặng trong hang nhanh gấp bội.'
      ];
    } else if (tpl === 'shop') {
      addProp(cx - 2, y0 + 2, getFurnSprite('chest'), 22, 36, 0, { interiorAction: 'shop', actionLabel: '[F] Quầy Mua / Bán (Gold)' });
      addProp(cx + 2, y0 + 2, SPRITES.crate, 16, 24, 0);
      addProp(x0 + 2, cy,     SPRITES.barrel, 14, 21, 0);
      addProp(x1 - 2, cy,     SPRITES.bench, 16, 17, 0);
      npcName = 'Thương Nhân';
      npcLines = [
        `Chào khách quý đến ${entMeta.name}! Lại gần Quầy Hàng bấm [F] để Mua / Bán tài nguyên lấy Gold.`,
        'Ở đây có bán Giày Chạy Nhanh, Đèn Lồng Sáng Rộng, Bùa Hút Đồ và Bản Đồ Kho Báu!'
      ];
    } else if (tpl === 'sanctuary') {
      addProp(cx,     y0 + 2, getFurnSprite('altar'), 22, 36, 0, { lampGlow: true });
      addProp(x0 + 2, y0 + 2, getFurnSprite('bookshelf'), 22, 36, 0, { interiorAction: 'lore', loreKey: rk, actionLabel: '[F] Đọc Sách Cổ (Mở Khóa Lore)' });
      addProp(x1 - 2, y0 + 2, getFurnSprite('chest'), 22, 36, 0, { interiorAction: 'chest', chestId: `sanc_${entMeta.id}`, actionLabel: '[F] Rương Cổ Vật Đền Thờ' });
      addProp(cx - 3, cy + 1, SPRITES.bench, 16, 17, 0);
      addProp(cx + 3, cy + 1, SPRITES.bench, 16, 17, 0);
      npcName = 'Học Giả Giữ Đền';
      npcLines = [
        `Ánh sáng cổ đại tại ${entMeta.name} lưu giữ ký ức của 6 Mảnh Lõi Thiên Cầu.`,
        'Hãy đọc Giá Sách Cổ bên trái để lưu trang Lore vào Sổ Tay [J], và kiểm tra chiếc rương góc phải.'
      ];
    } else if (tpl === 'cyber_lab') {
      addProp(x0 + 2, y0 + 2, getFurnSprite('server'), 22, 36, 0, { lampGlow: true });
      addProp(x1 - 2, y0 + 2, getFurnSprite('server'), 22, 36, 0, { lampGlow: true });
      addProp(cx,     y0 + 2, getFurnSprite('server'), 22, 36, 0, { interiorAction: 'cyber_terminal', actionLabel: '[F] Terminal Nhật Ký AI' });
      addProp(cx - 3, cy,     SPRITES.bench, 16, 17, 0);
      npcName = 'Kỹ Sư Mạng Neon';
      npcLines = [
        'Bật [Q] Cyber-Vision ngoài đường phố sẽ thấy toàn bộ đường dây cáp ngầm nối tới 3 Trạm Biến Áp.',
        'Bạn có thể đọc Nhật Ký AI tại Terminal trung tâm để mở khóa Lore Neon Metropolis!'
      ];
    } else {
      // cozy_hut (Igloo / Cabin / Farmhouse)
      addProp(cx,     y0 + 2, getFurnSprite('hearth'), 22, 36, 0, { lampGlow: true });
      addProp(x0 + 2, y0 + 2, getFurnSprite('bed'), 22, 36, 0, { interiorAction: 'sleep', actionLabel: '[F] Nghỉ Ngơi (06:00 / 20:00)' });
      addProp(x1 - 2, y0 + 2, getFurnSprite('board'), 22, 36, 0, { interiorAction: 'side_quest', questBiome: rk, actionLabel: '[F] Nhận / Trả Nhiệm Vụ Phụ (+Gold)' });
      addProp(cx - 2, cy + 1, SPRITES.bench, 16, 17, 0);
      npcName = rk === 'FROST' ? 'Trưởng Làng Băng' : 'Cư Dân Hiếu Khách';
      npcLines = [
        `Mời vào ${entMeta.name} sưởi ấm bên bếp lửa!`,
        'Xem bảng nhiệm vụ góc phải để nhận việc nhỏ kiếm thêm Gold nhé!'
      ];
    }

    const npcs = [{
      id: 0,
      regionKey: rk,
      name: npcName,
      role: npcRole,
      gx: cx + 1, gy: y0 + 3, homeX: cx + 1, homeY: y0 + 3, tx: cx + 1, ty: y0 + 3,
      radius: 1, facingLeft: false, animT: 0, waitT: 2,
      lines: npcLines
    }];

    const mmC = document.createElement('canvas');
    mmC.width = 64; mmC.height = 64;
    const mmCtx = mmC.getContext('2d');
    mmCtx.fillStyle = '#181424'; mmCtx.fillRect(0, 0, 64, 64);
    mmCtx.fillStyle = MINIMAP_COLORS[floorTile] || '#b8a07a';
    mmCtx.fillRect(12, 16, 40, 32);

    return {
      key: entMeta.id,
      regionKey: rk,
      isCave: true,
      isInterior: true,
      interiorTemplate: tpl,
      roomLabel: `${RW}×${RH}`,
      caveMeta: entMeta,
      surfaceZone,
      region: Object.assign({}, REGIONS[rk], { name: entMeta.name, sub: `${tpl.toUpperCase()} (${RW}×${RH})` }),
      size: N,
      chunkCount: chunksWide,
      tiles, flags, elevMap, rampMap,
      spawn: { gx: cx, gy: y1 - 2 },
      portal: exitTile,
      pois: [{ id: entMeta.id, name: entMeta.name, desc: `Nội thất ${tpl} (${RW}×${RH}).`, gx: cx, gy: cy, cx, cy, found: true }],
      caves: [], enterables: [], npcs,
      propChunks, moverChunks,
      megaLandmarks: [], choppedProps: [], chimneys: [], globalDrones: [],
      minimapBase: mmC
    };
  }

  /**
   * Template #8: Decorate any 48x48 Cave Dungeon with interactive Ore Veins (Stone/Iron/Crystal)
   * and 1 Secret Cave Treasure Chest!
   */
  function decorateCaveDungeon(caveZone, CHUNK_SIZE) {
    if (!caveZone || caveZone._caveDecorated || caveZone._isHugeCaveV13 || !caveZone.propChunks) return;
    caveZone._caveDecorated = true;
    caveZone.interiorTemplate = 'cave_dungeon';
    const N = caveZone.size;
    const chunksWide = caveZone.chunkCount || Math.ceil(N / CHUNK_SIZE);
    const cid = (caveZone.caveMeta && caveZone.caveMeta.id) || caveZone.key || 'cave';

    const pushCaveObj = (gx, gy, spr, extra) => {
      if (gx < 3 || gy < 3 || gx >= N - 3 || gy >= N - 3) return;
      const idx = gx * N + gy;
      if ((caveZone.flags[idx] & 1) === 0) return;
      const cx = Math.floor(gx / CHUNK_SIZE), cy = Math.floor(gy / CHUNK_SIZE);
      const list = caveZone.propChunks[cx * chunksWide + cy];
      if (!list) return;
      list.push({
        gx, gy, sprite: spr, origSprite: spr,
        ox: spr._anchorOx || 22, oy: spr._anchorOy || 36,
        shadowRx: 14, shadowRy: 7, blockRad: 0, noShadow: true, ...extra
      });
    };

    const oreSpr = getFurnSprite('ore_vein');
    const oreSpots = [[18, 26], [28, 22], [22, 16], [32, 18]];
    oreSpots.forEach(([ox, oy], i) => {
      pushCaveObj(ox, oy, oreSpr, {
        interiorAction: 'mine_ore',
        oreId: `${cid}_ore_${i}`,
        mined: false,
        actionLabel: '[F] Đào Mạch Quặng (Đá / Sắt / Pha Lê)'
      });
    });

    // 1 Secret Treasure Chest in the deep chamber (34, 12)
    pushCaveObj(34, 12, getFurnSprite('chest'), {
      interiorAction: 'cave_chest',
      chestId: `cave_chest_${cid}`,
      actionLabel: '[F] Mở Rương Kho Báu Hang Động'
    });
  }

  window.INTERIORS = {
    DOOR_SPECS,
    DOOR_CONFIG: DOOR_SPECS,
    get INTERIOR_HERO_SCALE() { return (window.HOUSE_INTERIORS && window.HOUSE_INTERIORS.HERO_RENDER_SCALE) || 1.56; },
    get INTERIOR_NPC_SCALE() { return (window.HOUSE_INTERIORS && window.HOUSE_INTERIORS.NPC_RENDER_SCALE) || 1.35; },
    get INTERIOR_SPEED_MUL() { return (window.HOUSE_INTERIORS && window.HOUSE_INTERIORS.HOUSE_SPEED_MUL) || 0.72; },
    get INTERIOR_ZOOM() { return (window.HOUSE_INTERIORS && window.HOUSE_INTERIORS.HOUSE_ZOOM) || 1.20; },
    autoRegisterAllBuildings,
    findDoorInteraction,
    drawDoorstepGlow,
    drawVisibleDoorCues,
    drawDoorPrompts,
    resolveInteriorTemplate,
    buildFunctionalInterior,
    decorateCaveDungeon,
    getFurnSprite
  };
})();
