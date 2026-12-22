(() => {
  'use strict';

  /**
   * Calibrated Multi-box Hitbox Footprints, SortY Midlines, Door Offsets, Rear Occlusion Zones,
   * Visual Protection Buffers & Strict Spatial Occupancy Checker for ALL 6 Mega Landmarks
   * and ALL secondary buildings across all 6 biomes.
   */
  const BOSS_SCALE = 2.5;
  const _s = (v) => Math.round(v * BOSS_SCALE);
  const _scaleBox = (b) => ({
    x0: _s(b.x0), y0: _s(b.y0), x1: _s(b.x1), y1: _s(b.y1),
    ...(b.label ? { label: b.label } : {})
  });
  const _scaleSpec = (raw) => ({
    ...raw,
    solidBoxes: raw.solidBoxes.map(_scaleBox),
    walkableZones: raw.walkableZones.map(_scaleBox),
    door: { dx: _s(raw.door.dx), dy: _s(raw.door.dy), facing: raw.door.facing, width: 3 },
    sortSum: _s(raw.sortSum),
    occludeZones: raw.occludeZones.map(_scaleBox),
    protectBox: _scaleBox(raw.protectBox)
  });

  const RAW_SPECS = {
    meadow_hub: {
      name: 'Meadow Hub',
      solidBoxes: [
        { x0: -22, y0: -14, x1: -6, y1:  3, label: 'Tháp cối xay' },
        { x0:  -8, y0: -14, x1: -3, y1: -3, label: 'Cụm ống nối' },
        { x0:  -5, y0: -17, x1:  8, y1: -5, label: 'Cổng pha lê & bệ đá' }
      ],
      walkableZones: [
        { x0: -19, y0:  4, x1:  9, y1: 13 },
        { x0:  -4, y0: -4, x1:  9, y1:  5 }
      ],
      door: { dx: -13, dy: 5, facing: 'SW' },
      sortSum: -6,
      occludeZones: [
        { x0: -31, y0: -31, x1: -6, y1: -15 },
        { x0: -13, y0: -32, x1: 10, y1: -18 }
      ],
      protectBox: { x0: -32, y0: -32, x1: 19, y1: 15 },
      spriteBodyMaxV: 0.84
    },

    cyber_castle: {
      name: 'Cyber Castle',
      solidBoxes: [
        { x0: -15, y0: -15, x1: 14, y1:  9, label: 'Tường thành & Tháp chính' },
        { x0:  -1, y0:   9, x1: 14, y1: 13, label: 'Cánh thành Đông Nam' },
        { x0: -15, y0:   9, x1: -8, y1: 13, label: 'Tháp góc Tây Nam' }
      ],
      walkableZones: [
        { x0:  -8, y0: 10, x1: -1, y1: 17 },
        { x0: -15, y0: 14, x1: 15, y1: 19 }
      ],
      door: { dx: -5, dy: 12, facing: 'SW' },
      sortSum: 5,
      occludeZones: [
        { x0: -23, y0: -33, x1: 19, y1: -17 },
        { x0: -26, y0: -20, x1: -17, y1: 5 }
      ],
      protectBox: { x0: -28, y0: -33, x1: 26, y1: 20 },
      spriteBodyMaxV: 0.85
    },

    frost_citadel: {
      name: 'Frost Citadel',
      solidBoxes: [
        { x0: -14, y0: -14, x1: 13, y1:  8, label: 'Sân trên & Pháo đài chính' },
        { x0:  -1, y0:   8, x1: 13, y1: 12, label: 'Tháp băng Đông Nam' },
        { x0: -14, y0:   8, x1: -9, y1: 12, label: 'Vách băng Tây Nam' }
      ],
      walkableZones: [
        { x0:  -9, y0:  9, x1: -1, y1: 15 },
        { x0: -14, y0: 13, x1: 14, y1: 18 }
      ],
      door: { dx: -5, dy: 10, facing: 'SW' },
      sortSum: 4,
      occludeZones: [
        { x0: -22, y0: -32, x1: 19, y1: -15 },
        { x0: -24, y0: -19, x1: -15, y1: 5 }
      ],
      protectBox: { x0: -28, y0: -32, x1: 26, y1: 19 },
      spriteBodyMaxV: 0.86
    },

    sunken_pyramid: {
      name: 'Sunken Pyramid',
      solidBoxes: [
        { x0: -17, y0: -17, x1: 15, y1: 10, label: 'Thân Kim Tự Tháp & Bậc thang' },
        { x0:  -1, y0:  10, x1: 15, y1: 14, label: 'Tường đá Đông Nam' },
        { x0: -17, y0:  10, x1: -9, y1: 14, label: 'Tường đá Tây Nam' }
      ],
      walkableZones: [
        { x0:  -9, y0: 12, x1: -1, y1: 18 },
        { x0: -15, y0: 15, x1: 15, y1: 20 }
      ],
      door: { dx: -5, dy: 13, facing: 'SW' },
      sortSum: 6,
      occludeZones: [
        { x0: -23, y0: -31, x1: 20, y1: -18 },
        { x0: -26, y0: -20, x1: -18, y1: 6 }
      ],
      protectBox: { x0: -29, y0: -32, x1: 27, y1: 22 },
      spriteBodyMaxV: 0.82
    },

    iron_foundry: {
      name: 'Iron Foundry',
      solidBoxes: [
        { x0: -15, y0: -15, x1: 14, y1:  8, label: 'Nhà xưởng & Lò cao chính' },
        { x0:  -8, y0:   8, x1:  8, y1: 12, label: 'Máng dung nham & Bệ lò' },
        { x0: -15, y0:   8, x1: -9, y1: 10, label: 'Bệ ống khói Tây' }
      ],
      walkableZones: [
        { x0:   9, y0:  9, x1: 15, y1: 15 },
        { x0: -15, y0: 13, x1: 15, y1: 18 }
      ],
      door: { dx: 0, dy: 13, facing: 'SW' },
      sortSum: 5,
      occludeZones: [
        { x0: -23, y0: -32, x1: 19, y1: -17 },
        { x0: -24, y0: -19, x1: -17, y1: 5 }
      ],
      protectBox: { x0: -28, y0: -32, x1: 26, y1: 19 },
      spriteBodyMaxV: 0.85
    },

    world_tree: {
      name: 'World Tree',
      solidBoxes: [
        { x0: -13, y0: -13, x1: 12, y1:  5, label: 'Thân & Rễ Đại Thụ' },
        { x0:  -3, y0:   5, x1: 10, y1:  9, label: 'Nhà gỗ dưới gốc cây' }
      ],
      walkableZones: [
        { x0: -10, y0:  6, x1: -3, y1: 14 },
        { x0: -13, y0: 10, x1: 13, y1: 17 }
      ],
      door: { dx: -5, dy: 9, facing: 'SW' },
      sortSum: 3,
      occludeZones: [
        { x0: -20, y0: -31, x1: 18, y1: -14 },
        { x0: -23, y0: -18, x1: -14, y1: 4 }
      ],
      protectBox: { x0: -27, y0: -31, x1: 23, y1: 18 },
      spriteBodyMaxV: 0.86
    }
  };

  const SPECS = Object.fromEntries(
    Object.entries(RAW_SPECS).map(([k, v]) => [k, _scaleSpec(v)])
  );

  /**
   * Calibrated anchorY, occludeDepth and solidBox footprint for ALL enlarged RPG-scale
   * secondary buildings across all 6 biomes (1.65x-2.15x visual scale).
   */
  const BUILDING_SPECS = {
    // 16 Central Meadow Pack Buildings
    guildhall:           { anchorY: 0.88, occludeDepth: 7, box: { x0: -5, y0: -5, x1: 5, y1: 4 } },
    observatory_library: { anchorY: 0.90, occludeDepth: 7, box: { x0: -5, y0: -5, x1: 5, y1: 4 } },
    stone_chapel:        { anchorY: 0.89, occludeDepth: 7, box: { x0: -5, y0: -5, x1: 5, y1: 4 } },
    gazebo:              { anchorY: 0.91, occludeDepth: 5, box: { x0: -4, y0: -4, x1: 4, y1: 3 } },
    market_hall:         { anchorY: 0.84, occludeDepth: 6, box: { x0: -5, y0: -5, x1: 5, y1: 4 } },
    village_tavern:      { anchorY: 0.87, occludeDepth: 6, box: { x0: -5, y0: -5, x1: 5, y1: 4 } },
    village_bakery:      { anchorY: 0.88, occludeDepth: 6, box: { x0: -4, y0: -4, x1: 4, y1: 3 } },
    apothecary_cottage:  { anchorY: 0.88, occludeDepth: 6, box: { x0: -4, y0: -4, x1: 4, y1: 3 } },
    blacksmith_forge:    { anchorY: 0.89, occludeDepth: 6, box: { x0: -5, y0: -5, x1: 5, y1: 4 } },
    carpenter_shed:      { anchorY: 0.87, occludeDepth: 6, box: { x0: -4, y0: -4, x1: 4, y1: 3 } },
    watermill:           { anchorY: 0.89, occludeDepth: 6, box: { x0: -5, y0: -5, x1: 4, y1: 4 } },
    farm_barn:           { anchorY: 0.87, occludeDepth: 6, box: { x0: -5, y0: -5, x1: 5, y1: 4 } },
    horse_stable:        { anchorY: 0.88, occludeDepth: 6, box: { x0: -4, y0: -4, x1: 4, y1: 3 } },
    greenhouse:          { anchorY: 0.88, occludeDepth: 6, box: { x0: -5, y0: -5, x1: 5, y1: 4 } },
    watchtower:          { anchorY: 0.93, occludeDepth: 6, box: { x0: -4, y0: -4, x1: 4, y1: 3 } },
    thatched_farmhouse:  { anchorY: 0.86, occludeDepth: 5, box: { x0: -4, y0: -4, x1: 4, y1: 3 } },
    meadow_windmill:     { anchorY: 0.89, occludeDepth: 6, box: { x0: -4, y0: -4, x1: 4, y1: 3 } },

    // Shared & Other 5 Biomes Secondary Buildings
    cabin:               { anchorY: 0.88, occludeDepth: 5, box: { x0: -4, y0: -4, x1: 4, y1: 3 } },
    stoneCastle:         { anchorY: 0.89, occludeDepth: 7, box: { x0: -5, y0: -5, x1: 5, y1: 4 } },
    marketStall:         { anchorY: 0.89, occludeDepth: 3, box: { x0: -2, y0: -2, x1: 2, y1: 2 } },
    desertTemple:        { anchorY: 0.89, occludeDepth: 6, box: { x0: -4, y0: -4, x1: 4, y1: 4 } },
    tent:                { anchorY: 0.89, occludeDepth: 5, box: { x0: -4, y0: -4, x1: 4, y1: 3 } },
    igloo:               { anchorY: 0.89, occludeDepth: 5, box: { x0: -4, y0: -4, x1: 4, y1: 3 } },
    steamTower:          { anchorY: 0.90, occludeDepth: 6, box: { x0: -4, y0: -4, x1: 4, y1: 4 } },
    cyberTower:          { anchorY: 0.90, occludeDepth: 7, box: { x0: -4, y0: -4, x1: 4, y1: 4 } },
    cyberArcade:         { anchorY: 0.89, occludeDepth: 6, box: { x0: -5, y0: -5, x1: 5, y1: 4 } },
    cyberPlaza:          { anchorY: 0.89, occludeDepth: 6, box: { x0: -5, y0: -5, x1: 5, y1: 4 } },
    fountain:            { anchorY: 0.89, occludeDepth: 3, box: { x0: -2, y0: -2, x1: 2, y1: 2 } },
    // 24 New v25 Grand Overhaul Buildings & Centerpieces
    meadow_clocktower:        { anchorY: 0.96, occludeDepth: 9,  box: { x0: -2, y0: -2, x1: 2, y1: 2 } },
    meadow_cozy_inn:          { anchorY: 0.96, occludeDepth: 9,  box: { x0: -4, y0: -4, x1: 3, y1: 4 } },
    meadow_grand_greenhouse:  { anchorY: 0.96, occludeDepth: 9,  box: { x0: -4, y0: -4, x1: 3, y1: 4 } },
    meadow_guild_lodge:       { anchorY: 0.96, occludeDepth: 9,  box: { x0: -4, y0: -4, x1: 4, y1: 4 } },
    meadow_royal_fountain:    { anchorY: 0.96, occludeDepth: 6,  box: { x0: -3, y0: -3, x1: 3, y1: 3 } },
    meadow_wishing_well:      { anchorY: 0.96, occludeDepth: 4,  box: { x0: -2, y0: -2, x1: 1, y1: 1 } },
    prop_bounty_board:        { anchorY: 0.96, occludeDepth: 4,  box: { x0: -1, y0: -2, x1: 1, y1: 1 } },
    prop_teleport_gazebo:     { anchorY: 0.96, occludeDepth: 6,  box: { x0: -3, y0: -3, x1: 2, y1: 2 } },
    prop_pet_house:           { anchorY: 0.96, occludeDepth: 6,  box: { x0: -3, y0: -3, x1: 2, y1: 2 } },
    prop_open_forge:          { anchorY: 0.96, occludeDepth: 7,  box: { x0: -3, y0: -4, x1: 2, y1: 3 } },
    prop_arena_statue:        { anchorY: 0.96, occludeDepth: 6,  box: { x0: -2, y0: -2, x1: 2, y1: 2 } },
    prop_merchant_wagon:      { anchorY: 0.96, occludeDepth: 6,  box: { x0: -3, y0: -2, x1: 3, y1: 2 } },
    woods_ancient_treehouse:  { anchorY: 0.96, occludeDepth: 10, box: { x0: -4, y0: -4, x1: 3, y1: 3 } },
    woods_glow_shroom_house:  { anchorY: 0.96, occludeDepth: 9,  box: { x0: -4, y0: -4, x1: 3, y1: 3 } },
    woods_moonwell_shrine:    { anchorY: 0.96, occludeDepth: 7,  box: { x0: -3, y0: -3, x1: 3, y1: 3 } },
    woods_ranger_watchtower:  { anchorY: 0.96, occludeDepth: 9,  box: { x0: -3, y0: -3, x1: 3, y1: 3 } },
    woods_spirit_archway:     { anchorY: 0.96, occludeDepth: 8,  box: { x0: -3, y0: -3, x1: 3, y1: 3 } },
    woods_waterwheel_mill:    { anchorY: 0.96, occludeDepth: 9,  box: { x0: -4, y0: -4, x1: 4, y1: 4 } },
    desert_astrolabe_dome:    { anchorY: 0.96, occludeDepth: 10, box: { x0: -4, y0: -5, x1: 4, y1: 4 } },
    desert_oasis_bathhouse:   { anchorY: 0.96, occludeDepth: 8,  box: { x0: -4, y0: -4, x1: 4, y1: 4 } },
    desert_scarab_vault:      { anchorY: 0.96, occludeDepth: 10, box: { x0: -4, y0: -4, x1: 4, y1: 4 } },
    desert_spice_bazaar:      { anchorY: 0.96, occludeDepth: 8,  box: { x0: -4, y0: -5, x1: 4, y1: 4 } },
    desert_windcatcher_villa: { anchorY: 0.96, occludeDepth: 9,  box: { x0: -4, y0: -4, x1: 4, y1: 4 } },
    desert_solar_obelisk:     { anchorY: 0.96, occludeDepth: 8,  box: { x0: -3, y0: -3, x1: 3, y1: 3 } },
    obelisk:             { anchorY: 0.91, occludeDepth: 3, box: { x0: -1, y0: -1, x1: 1, y1: 1 } }
  };

  function getKeyForRegion(regionKey) {
    const map = {
      MEADOW: 'meadow_hub',
      CYBER: 'cyber_castle',
      FROST: 'frost_citadel',
      PYRAMID: 'sunken_pyramid',
      FOUNDRY: 'iron_foundry',
      WOODS: 'world_tree'
    };
    return map[regionKey] || null;
  }

  function getSpec(prop, regionKey) {
    if (prop && prop._footprintKey && SPECS[prop._footprintKey]) return SPECS[prop._footprintKey];
    const k = (prop && prop.buildingKey && SPECS[prop.buildingKey]) ? prop.buildingKey : getKeyForRegion(regionKey);
    return k ? SPECS[k] : null;
  }

  function getBuildingSpec(bKey) {
    if (bKey && window.BUILDINGS_GEOMETRY && window.BUILDINGS_GEOMETRY.getGeometry) {
      const g = window.BUILDINGS_GEOMETRY.getGeometry(bKey);
      const box = window.BUILDINGS_GEOMETRY.getFootprintBox(bKey);
      if (g && box) {
        return { anchorY: g.anchorY, occludeDepth: g.occludeDepth || 6, box };
      }
    }
    return (bKey && BUILDING_SPECS[bKey]) ? BUILDING_SPECS[bKey] : null;
  }

  function inBox(dx, dy, b) {
    return dx >= b.x0 && dx <= b.x1 && dy >= b.y0 && dy <= b.y1;
  }

  function isLiquid(tid, T) {
    return tid === T.VOID || tid === T.WATER_CLEAR || tid === T.CYBER_WATER || tid === T.LAVA;
  }

  /**
   * Strict Spatial Occupancy Checker for building/prop spawning:
   * - Bit 1: Road / Avenue / Ring Road
   * - Bit 2: Occupied by another placed building/prop
   * - Bit 4: Mega Landmark protection zone (footprint + visual roof/spire buffer)
   */
  function createOccupancyGrid(N, T) {
    const grid = new Uint8Array(N * N);

    const markBit = (tx, ty, bit) => {
      if (tx >= 0 && ty >= 0 && tx < N && ty < N) grid[tx * N + ty] |= bit;
    };

    const markRoad = (tx, ty) => markBit(tx, ty, 1);
    const isRoad = (tx, ty) => (tx >= 0 && ty >= 0 && tx < N && ty < N) && ((grid[tx * N + ty] & 1) !== 0);

    const markBox = (gx, gy, box, bit = 2) => {
      const b = box || { x0: -2, y0: -2, x1: 2, y1: 2 };
      for (let dx = b.x0; dx <= b.x1; dx++) {
        for (let dy = b.y0; dy <= b.y1; dy++) {
          markBit(gx + dx, gy + dy, bit);
        }
      }
    };

    const markLandmark = (lmGx, lmGy, regionKey) => {
      const lk = getKeyForRegion(regionKey);
      const spec = lk ? SPECS[lk] : null;
      const pb = (spec && spec.protectBox) ? spec.protectBox : { x0: -22, y0: -24, x1: 20, y1: 16 };
      markBox(lmGx, lmGy, pb, 4);
    };

    const rectB = (N >= 1400 && window.WORLD_BORDERS && window.WORLD_BORDERS.RECT_BOUNDS)
      ? window.WORLD_BORDERS.RECT_BOUNDS
      : { x0: 0, x1: N, y0: 0, y1: N };

    const canPlace = (gx, gy, box, pad = 2, opts = {}) => {
      const b = box || { x0: -2, y0: -2, x1: 2, y1: 2 };
      const checkRoads = opts.checkRoads !== false;
      const getTile = opts.getTile;
      const margin = 16;
      const isBuilding = (b.x1 - b.x0) >= 4 || (b.y1 - b.y0) >= 4;
      const roadPad = opts.roadPad != null ? opts.roadPad : (isBuilding ? Math.max(3, pad) : pad);
      const bldgPad = opts.bldgPad != null ? opts.bldgPad : (isBuilding ? Math.max(5, pad) : pad);
      const maxP = Math.max(roadPad, bldgPad);

      for (let dx = b.x0 - maxP; dx <= b.x1 + maxP; dx++) {
        for (let dy = b.y0 - maxP; dy <= b.y1 + maxP; dy++) {
          const tx = gx + dx;
          const ty = gy + dy;
          if (tx < rectB.x0 + margin || ty < rectB.y0 + margin || tx >= rectB.x1 - margin || ty >= rectB.y1 - margin) return false;
          const cell = grid[tx * N + ty];
          const inBldgPad = dx >= b.x0 - bldgPad && dx <= b.x1 + bldgPad && dy >= b.y0 - bldgPad && dy <= b.y1 + bldgPad;
          const inRoadPad = dx >= b.x0 - roadPad && dx <= b.x1 + roadPad && dy >= b.y0 - roadPad && dy <= b.y1 + roadPad;
          if (inBldgPad && (cell & (2 | 4)) !== 0) return false;
          if (checkRoads && inRoadPad && (cell & 1) !== 0) return false;
          if (getTile && inRoadPad && isLiquid(getTile(tx, ty), T)) return false;
        }
      }
      return true;
    };

    const findSafeSpot = (rawGx, rawGy, box, pad = 2, opts = {}) => {
      const b = box || { x0: -2, y0: -2, x1: 2, y1: 2 };
      if (canPlace(rawGx, rawGy, b, pad, opts)) return { gx: rawGx, gy: rawGy, moved: false };

      const maxRad = opts.maxRad || 26;
      const anchorCX = opts.centerX != null ? opts.centerX : opts.centerC;
      const anchorCY = opts.centerY != null ? opts.centerY : opts.centerC;
      const wantSignX = (anchorCX != null && rawGx !== anchorCX) ? Math.sign(rawGx - anchorCX) : 0;
      const wantSignY = (anchorCY != null && rawGy !== anchorCY) ? Math.sign(rawGy - anchorCY) : 0;

      for (let rad = 1; rad <= maxRad; rad++) {
        let best = null;
        let bestScore = Infinity;
        for (let dx = -rad; dx <= rad; dx++) {
          for (let dy = -rad; dy <= rad; dy++) {
            if (Math.abs(dx) !== rad && Math.abs(dy) !== rad) continue;
            const nx = rawGx + dx;
            const ny = rawGy + dy;
            if (!canPlace(nx, ny, b, pad, opts)) continue;
            // Prefer keeping building in the same quadrant/district
            let penalty = Math.hypot(dx, dy);
            if (wantSignX && Math.sign(nx - anchorCX) !== wantSignX) penalty += 14;
            if (wantSignY && Math.sign(ny - anchorCY) !== wantSignY) penalty += 14;
            if (penalty < bestScore) {
              bestScore = penalty;
              best = { gx: nx, gy: ny, moved: true };
            }
          }
        }
        if (best) return best;
      }
      return null;
    };

    return { grid, markRoad, isRoad, markBox, markLandmark, canPlace, findSafeSpot };
  }

  /**
   * Apply calibrated footprints for:
   *  1) All 6 Mega Landmarks (multi-box solid footprints + guaranteed walkable front terrace)
   *  2) All Secondary Buildings across all 6 biomes (tight base solidBox + guaranteed walkable doorTile)
   */
  function applyToZone(zone, T) {
    if (!zone || zone.isCave || zone.isInterior) return;
    const N = zone.size;
    const rk = zone.regionKey || zone.key;

    const setWalk = (tx, ty, walkable) => {
      if (tx < 2 || ty < 2 || tx >= N - 2 || ty >= N - 2) return;
      const idx = tx * N + ty;
      if (walkable) {
        if (isLiquid(zone.tiles[idx], T)) return;
        zone.flags[idx] |= 1;
        if (zone.blockCount) zone.blockCount[idx] = 0;
      } else {
        zone.flags[idx] &= ~1;
        if (zone.blockCount) zone.blockCount[idx] = Math.max(1, zone.blockCount[idx] + 1);
      }
    };

    // 1) Mega Landmarks
    const lKey = getKeyForRegion(rk);
    const spec = lKey ? SPECS[lKey] : null;
    if (spec && zone.megaLandmarks) {
      for (const lm of zone.megaLandmarks) {
        lm._footprintKey = lKey;
        lm._footprintSpec = spec;
        lm._isBuilding = true;
        const gx = lm.gx, gy = lm.gy;
        const clearR = Math.max(lm.blockRad || 14, 62);

        for (let dx = -clearR; dx <= clearR; dx++) {
          for (let dy = -clearR; dy <= clearR; dy++) {
            if (Math.abs(dx) + Math.abs(dy) > clearR) continue;
            setWalk(gx + dx, gy + dy, true);
          }
        }
        for (const box of spec.solidBoxes) {
          for (let dx = box.x0; dx <= box.x1; dx++) {
            for (let dy = box.y0; dy <= box.y1; dy++) {
              setWalk(gx + dx, gy + dy, false);
            }
          }
        }
        if (spec.walkableZones) {
          for (const wz of spec.walkableZones) {
            for (let dx = wz.x0; dx <= wz.x1; dx++) {
              for (let dy = wz.y0; dy <= wz.y1; dy++) {
                setWalk(gx + dx, gy + dy, true);
              }
            }
          }
        }
        if (spec.door) {
          for (let ox = -2; ox <= 2; ox++) {
            for (let oy = 0; oy <= 3; oy++) {
              const ddx = spec.door.dx + ox, ddy = spec.door.dy + oy;
              setWalk(gx + ddx, gy + ddy, true);
            }
          }
        }
      }
    }

    // 2) Secondary Buildings (all enterable small houses/shops/barns/towers across all 6 biomes)
    if (zone.propChunks) {
      for (const chunk of zone.propChunks) {
        if (!chunk) continue;
        for (const p of chunk) {
          if (p.isMegaLandmark || p.choppable || p.isPortal || p.isCaveEntrance) continue;
          const bKey = p.buildingKey || p.meadowKey;
          const bSpec = getBuildingSpec(bKey);
          if (!bSpec) continue;
          p._isBuilding = true;
          p._buildingBox = bSpec.box;
          p.occludeDepth = bSpec.occludeDepth || 5;

          const oldR = Math.max(p.blockRad || 2, 4);
          for (let dx = -oldR; dx <= oldR; dx++) {
            for (let dy = -oldR; dy <= oldR; dy++) {
              if (Math.abs(dx) + Math.abs(dy) <= oldR) setWalk(p.gx + dx, p.gy + dy, true);
            }
          }
          const b = bSpec.box;
          for (let dx = b.x0; dx <= b.x1; dx++) {
            for (let dy = b.y0; dy <= b.y1; dy++) {
              setWalk(p.gx + dx, p.gy + dy, false);
            }
          }

          // Lock 2 green DOOR tiles + 1-tile walking apron strictly outside the door wall as walkable = true,
          // and sync any matching enterable trigger onto the exact DOOR tile!
          if (window.BUILDINGS_GEOMETRY && window.BUILDINGS_GEOMETRY.computeVisualDoorTiles) {
            const vd = window.BUILDINGS_GEOMETRY.computeVisualDoorTiles(p, zone);
            if (vd && vd.tiles && vd.tiles.length) {
              const outDx = vd.face === 'SE' ? 1 : 0;
              const outDy = vd.face === 'SW' ? 1 : 0;
              for (const dt of vd.tiles) {
                setWalk(dt.gx, dt.gy, true);
                setWalk(dt.gx + outDx, dt.gy + outDy, true);
              }
              if (zone.enterables) {
                let bestEnt = null, bestD = 14;
                for (const e of zone.enterables) {
                  if (e.poiType === 'landmark' || e.poiType === 'portal' || e.poiType === 'cave') continue;
                  const d = Math.hypot(e.gx - p.gx, e.gy - p.gy);
                  if (d < bestD) { bestD = d; bestEnt = e; }
                }
                if (bestEnt) {
                  bestEnt.gx = vd.tiles[0].gx;
                  bestEnt.gy = vd.tiles[0].gy;
                  bestEnt.exitGx = vd.tiles[0].gx + outDx;
                  bestEnt.exitGy = vd.tiles[0].gy + outDy;
                }
              }
            }
          }
        }
      }
    }

    // 3) Re-verify every registered enterable door tile & front step are strictly walkable!
    if (zone.enterables) {
      for (const e of zone.enterables) {
        if (e.poiType === 'portal' || e.poiType === 'cave') continue;
        setWalk(e.gx, e.gy, true);
        if (e.exitGx != null && e.exitGy != null) setWalk(e.exitGx, e.exitGy, true);
      }
    }

    // 3b) Re-verify outdoor Boss Sanctum center (3x3 pad) stays strictly walkable after Mega Landmark footprint expansion!
    if (zone.bossSanctum && zone.bossSanctum.gx != null && zone.bossSanctum.gy != null) {
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          setWalk(zone.bossSanctum.gx + ox, zone.bossSanctum.gy + oy, true);
        }
      }
    }

    // 4) NPC Safe Walkable Anchor Pass: never let any NPC clip into a building wall/porch!
    if (Array.isArray(zone.npcs) && zone.npcs.length) {
      const isTileOpen = (tx, ty) => {
        if (tx < 4 || ty < 4 || tx >= N - 4 || ty >= N - 4) return false;
        const idx = tx * N + ty;
        if ((zone.flags[idx] & 1) === 0 || isLiquid(zone.tiles[idx], T)) return false;
        // Require all 4 cardinal neighbors walkable so NPC never clips a wall/pillar!
        return ((zone.flags[(tx + 1) * N + ty] & 1) !== 0)
          && ((zone.flags[(tx - 1) * N + ty] & 1) !== 0)
          && ((zone.flags[tx * N + (ty + 1)] & 1) !== 0)
          && ((zone.flags[tx * N + (ty - 1)] & 1) !== 0);
      };
      for (const npc of zone.npcs) {
        const ox = Math.round(npc.gx), oy = Math.round(npc.gy);
        if (isTileOpen(ox, oy)) continue;
        let found = null;
        for (let r = 1; r <= 18 && !found; r++) {
          for (let dx = -r; dx <= r && !found; dx++) {
            for (let dy = -r; dy <= r && !found; dy++) {
              if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
              if (isTileOpen(ox + dx, oy + dy)) found = { x: ox + dx, y: oy + dy };
            }
          }
        }
        if (found) {
          npc.gx = found.x; npc.gy = found.y;
          npc.homeX = found.x; npc.homeY = found.y;
          npc.tx = found.x; npc.ty = found.y;
        }
      }
    }
  }

  /**
   * True when Hero is in a rear occlusion zone (behind the landmark's back/side walls).
   */
  function isHeroBehindLandmark(lm, hero, regionKey) {
    const spec = getSpec(lm, regionKey);
    if (!spec || !hero) return false;
    const dx = hero.gx - lm.gx;
    const dy = hero.gy - lm.gy;
    if (spec.occludeZones) {
      for (let i = 0; i < spec.occludeZones.length; i++) {
        if (inBox(dx, dy, spec.occludeZones[i])) return true;
      }
    }
    return false;
  }

  /**
   * Accurate Y-sort check for Mega Landmarks:
   * - If Hero is in front of the landmark's front wall / on the front terrace (`walkableZones`) -> FALSE (Hero draws IN FRONT, zero fade!).
   * - If Hero is inside `occludeZones` OR behind the calibrated base midline (`dx + dy < spec.sortSum`) -> TRUE (Hero draws BEHIND the landmark!).
   */
  function isHeroBehindForSort(lm, hero, regionKey) {
    const spec = getSpec(lm, regionKey);
    if (!spec || !hero) return false;
    const dx = hero.gx - lm.gx;
    const dy = hero.gy - lm.gy;

    // Front doorway / courtyard is ALWAYS in front of the landmark!
    if (spec.walkableZones) {
      for (let i = 0; i < spec.walkableZones.length; i++) {
        if (inBox(dx, dy, spec.walkableZones[i])) return false;
      }
    }
    // Inside explicit rear occlusion zones -> definitely behind!
    if (spec.occludeZones) {
      for (let i = 0; i < spec.occludeZones.length; i++) {
        if (inBox(dx, dy, spec.occludeZones[i])) return true;
      }
    }
    // General isometric base midline comparison (prevents Hero ever drawing on top of castle roofs/walls!)
    const sortSum = (spec.sortSum != null) ? spec.sortSum : 0;
    return (dx + dy) < sortSum;
  }

  /**
   * Upgraded F3 Debug Overlay for ALL 6 Mega Landmarks AND ALL small buildings in viewport:
   * - BLUE:  Rear Occlusion Fade zone (Mega Landmarks)
   * - RED:   Solid Multi-box Hitbox tiles (all 6 landmarks + every secondary building)
   * - GREEN: Interactive front door tile (DOOR)
   */
  function drawDebugOverlay(ctx, zone, gridToWorld, getGroundScreenY, LAND_ELEV, minWX, maxWX, minWY, maxWY) {
    if (!zone) return;
    const rk = zone.regionKey || zone.key;

    const drawTileDiamond = (gx, gy, fill, stroke) => {
      const pos = gridToWorld(gx, gy);
      if (pos.wx < minWX - 40 || pos.wx > maxWX + 40 || pos.wy < minWY - 40 || pos.wy > maxWY + 40) return;
      const elev = window.WORLD_EXT ? window.WORLD_EXT.getElev(zone, gx, gy) : 0;
      const y = getGroundScreenY(gx, gy, LAND_ELEV, elev);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(pos.wx, y - 8);
      ctx.lineTo(pos.wx + 16, y);
      ctx.lineTo(pos.wx, y + 8);
      ctx.lineTo(pos.wx - 16, y);
      ctx.closePath();
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    };

    ctx.save();
    // 1) Mega Landmarks (Blue Occlusion + Red Multi-box Hitbox + Green Door)
    if (zone.megaLandmarks) {
      for (const lm of zone.megaLandmarks) {
        const spec = getSpec(lm, rk);
        if (!spec) continue;
        if (spec.occludeZones) {
          for (const oz of spec.occludeZones) {
            for (let dx = oz.x0; dx <= oz.x1; dx++) {
              for (let dy = oz.y0; dy <= oz.y1; dy++) {
                drawTileDiamond(lm.gx + dx, lm.gy + dy, 'rgba(64, 165, 255, 0.30)', 'rgba(120, 200, 255, 0.58)');
              }
            }
          }
        }
        if (spec.solidBoxes) {
          for (const sb of spec.solidBoxes) {
            for (let dx = sb.x0; dx <= sb.x1; dx++) {
              for (let dy = sb.y0; dy <= sb.y1; dy++) {
                drawTileDiamond(lm.gx + dx, lm.gy + dy, 'rgba(255, 64, 88, 0.44)', 'rgba(255, 130, 145, 0.70)');
              }
            }
          }
        }
        if (spec.door) {
          const dgx = lm.gx + spec.door.dx;
          const dgy = lm.gy + spec.door.dy;
          drawTileDiamond(dgx, dgy, 'rgba(64, 240, 118, 0.68)', '#d2ffe0');
          const dp = gridToWorld(dgx, dgy);
          const de = window.WORLD_EXT ? window.WORLD_EXT.getElev(zone, dgx, dgy) : 0;
          const dyPos = getGroundScreenY(dgx, dgy, LAND_ELEV, de);
          ctx.font = 'bold 8px monospace';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#071a0d';
          ctx.fillText('DOOR', dp.wx + 1, dyPos - 9);
          ctx.fillStyle = '#c8ffd8';
          ctx.fillText('DOOR', dp.wx, dyPos - 10);
        }
      }
    }

    // 2) ALL Small Buildings in viewport (Red Solid Hitbox)
    if (zone.propChunks) {
      for (const chunk of zone.propChunks) {
        if (!chunk) continue;
        for (const p of chunk) {
          if (!p._buildingBox) continue;
          const pos = gridToWorld(p.gx, p.gy);
          if (pos.wx < minWX - 180 || pos.wx > maxWX + 180 || pos.wy < minWY - 180 || pos.wy > maxWY + 180) continue;
          const b = p._buildingBox;
          for (let dx = b.x0; dx <= b.x1; dx++) {
            for (let dy = b.y0; dy <= b.y1; dy++) {
              drawTileDiamond(p.gx + dx, p.gy + dy, 'rgba(255, 64, 88, 0.42)', 'rgba(255, 130, 145, 0.65)');
            }
          }
        }
      }
    }

    // 3) ALL Interactive Doors in viewport (Green Door Tile + crisp tag)
    if (zone.enterables) {
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      for (const e of zone.enterables) {
        if (e.poiType === 'portal' || e.poiType === 'cave') continue;
        const dp = gridToWorld(e.gx, e.gy);
        if (dp.wx < minWX - 60 || dp.wx > maxWX + 60 || dp.wy < minWY - 60 || dp.wy > maxWY + 60) continue;
        drawTileDiamond(e.gx, e.gy, 'rgba(64, 240, 118, 0.62)', '#c8ffd8');
        const de = window.WORLD_EXT ? window.WORLD_EXT.getElev(zone, e.gx, e.gy) : 0;
        const dyPos = getGroundScreenY(e.gx, e.gy, LAND_ELEV, de);
        ctx.fillStyle = '#071a0d';
        ctx.fillText('DOOR', dp.wx + 1, dyPos - 8);
        ctx.fillStyle = '#c2ffd2';
        ctx.fillText('DOOR', dp.wx, dyPos - 9);
      }
    }
    ctx.restore();
  }

  window.LANDMARK_FOOTPRINTS = {
    SPECS,
    BUILDING_SPECS,
    getKeyForRegion,
    getSpec,
    getBuildingSpec,
    createOccupancyGrid,
    applyToZone,
    isHeroBehindLandmark,
    isHeroBehindForSort,
    drawDebugOverlay
  };
})();
