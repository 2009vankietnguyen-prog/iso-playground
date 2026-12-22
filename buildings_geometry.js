(() => {
  'use strict';

  /**
   * BUILDINGS GEOMETRY — EXACT 2:1 ISOMETRIC P_BOTTOM ANCHORING, HITBOXES,
   * Y-SORT / OCCLUSION LOCK & 2-TILE VISUAL DOOR PROJECTION (buildings_geometry.js)
   *
   * 2:1 Isometric coordinate system (TW = 32, TH = 16; +tx = SE down-right, +ty = SW down-left):
   *   wx(tx, ty) = (tx - ty) * 16
   *   wy(tx, ty) = (tx + ty) * 8
   *
   * For a building footprint rectangle [bx, bx + isoW] x [by, by + isoH]:
   *   P_top    = iso(bx,        by)
   *   P_right  = iso(bx + isoW, by)
   *   P_bottom = iso(bx + isoW, by + isoH)
   *   P_left   = iso(bx,        by + isoH)
   *
   * Sprite draw position is mathematically LOCKED to P_bottom:
   *   drawX = P_bottom.x - drawW * baseBottomU
   *   drawY = P_bottom.y - drawH * baseBottomV
   * where (isoW + isoH) * 16 ≈ drawW * baseCoverageRatio (0.86 - 0.94),
   * guaranteeing the red solid footprint hugs all 4 walls with ZERO drift.
   */

  const BOSS_FORTRESS_SCALE = 2.5;

  // =========================================================================
  // 1. CALIBRATED BUILDING GEOMETRY TABLE (ALL BIOMES, CENTERS, BOSSES & EXTRA HOUSES)
  //    isoW = SE (+tx) tiles | isoH = SW (+ty) tiles
  //    baseBottomU = horizontal fraction of bottom-most corner tip in PNG
  //    baseBottomV = vertical fraction of bottom-most corner tip in PNG (~0.96-0.98)
  //    doorFace    = 'SW' | 'SE' | null
  //    doorPosRatio = normalized position along the door wall (0..1)
  // =========================================================================
  const BUILDING_GEOMETRY = {
    // 6 Colossal Outer Boss Fortresses (2.5x scale, 3-tile SW gate)
    meadow_hub: {
      isoW: Math.round(24 * BOSS_FORTRESS_SCALE), isoH: Math.round(18 * BOSS_FORTRESS_SCALE),
      baseBottomU: 0.50, baseBottomV: 0.96, anchorX: 0.50, anchorY: 0.89,
      occludeDepth: 34, doorWidth: 3, doorFace: 'SW', doorPosRatio: 0.45,
      doorVisual: { u: 0.29, v: 0.82, face: 'SW' }
    },
    world_tree: {
      isoW: Math.round(22 * BOSS_FORTRESS_SCALE), isoH: Math.round(18 * BOSS_FORTRESS_SCALE),
      baseBottomU: 0.54, baseBottomV: 0.96, anchorX: 0.50, anchorY: 0.89,
      occludeDepth: 34, doorWidth: 3, doorFace: 'SW', doorPosRatio: 0.46,
      doorVisual: { u: 0.30, v: 0.81, face: 'SW' }
    },
    cyber_castle: {
      isoW: Math.round(26 * BOSS_FORTRESS_SCALE), isoH: Math.round(20 * BOSS_FORTRESS_SCALE),
      baseBottomU: 0.50, baseBottomV: 0.96, anchorX: 0.50, anchorY: 0.88,
      occludeDepth: 38, doorWidth: 3, doorFace: 'SW', doorPosRatio: 0.44,
      doorVisual: { u: 0.28, v: 0.82, face: 'SW' }
    },
    sunken_pyramid: {
      isoW: Math.round(28 * BOSS_FORTRESS_SCALE), isoH: Math.round(22 * BOSS_FORTRESS_SCALE),
      baseBottomU: 0.50, baseBottomV: 0.96, anchorX: 0.50, anchorY: 0.88,
      occludeDepth: 38, doorWidth: 3, doorFace: 'SW', doorPosRatio: 0.44,
      doorVisual: { u: 0.28, v: 0.83, face: 'SW' }
    },
    frost_citadel: {
      isoW: Math.round(24 * BOSS_FORTRESS_SCALE), isoH: Math.round(20 * BOSS_FORTRESS_SCALE),
      baseBottomU: 0.50, baseBottomV: 0.96, anchorX: 0.50, anchorY: 0.89,
      occludeDepth: 38, doorWidth: 3, doorFace: 'SW', doorPosRatio: 0.45,
      doorVisual: { u: 0.29, v: 0.82, face: 'SW' }
    },
    iron_foundry: {
      isoW: Math.round(26 * BOSS_FORTRESS_SCALE), isoH: Math.round(20 * BOSS_FORTRESS_SCALE),
      baseBottomU: 0.50, baseBottomV: 0.96, anchorX: 0.50, anchorY: 0.88,
      occludeDepth: 38, doorWidth: 3, doorFace: 'SW', doorPosRatio: 0.50,
      doorVisual: { u: 0.31, v: 0.83, face: 'SW' }
    },

    // 6 Town Center Halls (center_<biome>, drawW = 540-580px -> diamondW = 464-480px)
    center_meadow:  { isoW: 15, isoH: 14, baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 14 },
    center_woods:   { isoW: 15, isoH: 14, baseBottomU: 0.51, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 14 },
    center_neon:    { isoW: 15, isoH: 14, baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 14 },
    center_desert:  { isoW: 16, isoH: 14, baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 14 },
    center_frost:   { isoW: 15, isoH: 14, baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 14 },
    center_foundry: { isoW: 15, isoH: 14, baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 14 },

    // 12 New Extra Biome Houses (houses_extra_<biome>, h = 330px, drawW = 294-403px)
    meadow_bakery:            { isoW: 9,  isoH: 9,  baseBottomU: 0.49, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 9 },
    meadow_apothecary:        { isoW: 9,  isoH: 9,  baseBottomU: 0.49, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 9 },
    woods_ranger_lodge:       { isoW: 9,  isoH: 9,  baseBottomU: 0.49, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 9 },
    woods_mushroom_alchemist: { isoW: 9,  isoH: 9,  baseBottomU: 0.48, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 9 },
    neon_ramen_shop:          { isoW: 9,  isoH: 9,  baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 9 },
    neon_cyber_clinic:        { isoW: 9,  isoH: 9,  baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 9 },
    desert_spice_house:       { isoW: 9,  isoH: 9,  baseBottomU: 0.51, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 9 },
    desert_observatory:       { isoW: 8,  isoH: 8,  baseBottomU: 0.51, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 8 },
    frost_arctic_tavern:      { isoW: 9,  isoH: 9,  baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 9 },
    frost_crystal_workshop:   { isoW: 10, isoH: 9,  baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 9 },
    foundry_boiler_smelter:   { isoW: 9,  isoH: 9,  baseBottomU: 0.49, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 9 },
    foundry_clockwork_armory: { isoW: 11, isoH: 11, baseBottomU: 0.51, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 11 },

    // 8 New Pack-2 Biome Houses (houses_pack2_* — exact PNG-measured 2:1 Iso diamond plinths!)
    frost_barracks:           { isoW: 8,  isoH: 8,  baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 8 },
    frost_bathhouse:          { isoW: 9,  isoH: 9,  baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 9 },
    desert_pottery:           { isoW: 11, isoH: 11, baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 11 },
    desert_caravanserai:      { isoW: 9,  isoH: 9,  baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 9 },
    foundry_depot:            { isoW: 10, isoH: 10, baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 10 },
    foundry_refinery:         { isoW: 9,  isoH: 10, baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 10 },
    neon_arcade:              { isoW: 9,  isoH: 9,  baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 9 },
    neon_drone_garage:        { isoW: 10, isoH: 10, baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 10 },

    // 5 New v9 Signature Biome Houses (exact 2:1 Iso diamond plinths, SW front door!)
    woods_treehouse_inn:      { isoW: 10, isoH: 10, baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.48, occludeDepth: 11 },
    neon_holo_tower:          { isoW: 9,  isoH: 9,  baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.48, occludeDepth: 12 },
    desert_dome_villa:        { isoW: 11, isoH: 11, baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.48, occludeDepth: 11 },
    frost_nordic_hall:        { isoW: 11, isoH: 9,  baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.46, occludeDepth: 10 },
    foundry_gear_house:       { isoW: 10, isoH: 10, baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.48, occludeDepth: 10 },

    // 16 Central Meadow Pack Buildings — mathematically matched to drawW * 0.88 / 16
    guildhall:           { isoW: 11, isoH: 10, baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.52, occludeDepth: 10 },
    observatory_library: { isoW: 12, isoH: 11, baseBottomU: 0.52, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 11 },
    stone_chapel:        { isoW: 12, isoH: 10, baseBottomU: 0.48, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.48, occludeDepth: 10 },
    gazebo:              { isoW: 7,  isoH: 6,  baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 6 },
    market_hall:         { isoW: 12, isoH: 11, baseBottomU: 0.48, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 11 },
    village_tavern:      { isoW: 11, isoH: 9,  baseBottomU: 0.53, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.52, occludeDepth: 9 },
    village_bakery:      { isoW: 9,  isoH: 9,  baseBottomU: 0.48, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 9 },
    apothecary_cottage:  { isoW: 9,  isoH: 9,  baseBottomU: 0.46, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 9 },
    blacksmith_forge:    { isoW: 9,  isoH: 10, baseBottomU: 0.49, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.54, occludeDepth: 10 },
    carpenter_shed:      { isoW: 9,  isoH: 10, baseBottomU: 0.47, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 10 },
    watermill:           { isoW: 10, isoH: 11, baseBottomU: 0.45, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 11 },
    farm_barn:           { isoW: 13, isoH: 10, baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 10 },
    horse_stable:        { isoW: 11, isoH: 9,  baseBottomU: 0.52, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 9 },
    greenhouse:          { isoW: 11, isoH: 9,  baseBottomU: 0.48, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 9 },
    watchtower:          { isoW: 7,  isoH: 7,  baseBottomU: 0.51, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 7 },
    thatched_farmhouse:  { isoW: 9,  isoH: 9,  baseBottomU: 0.47, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 9 },
    meadow_windmill:     { isoW: 8,  isoH: 8,  baseBottomU: 0.48, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 8 },

    // Shared & Other 5 Biomes Secondary Buildings
    cabin:               { isoW: 7,  isoH: 7,  baseBottomU: 0.46, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 7 },
    stoneCastle:         { isoW: 12, isoH: 12, baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 12 },
    cyberArcade:         { isoW: 11, isoH: 9,  baseBottomU: 0.55, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 9 },
    cyberPlaza:          { isoW: 11, isoH: 9,  baseBottomU: 0.55, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 9 },
    steamTower:          { isoW: 9,  isoH: 8,  baseBottomU: 0.54, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 8 },
    desertTemple:        { isoW: 10, isoH: 9,  baseBottomU: 0.49, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 9 },
    igloo:               { isoW: 8,  isoH: 7,  baseBottomU: 0.48, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 7 },
    tent:                { isoW: 9,  isoH: 9,  baseBottomU: 0.46, baseBottomV: 0.97, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 9 },
    cyberTower:          { isoW: 7,  isoH: 6,  baseBottomU: 0.50, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 7 },
    marketStall:         { isoW: 7,  isoH: 6,  baseBottomU: 0.53, baseBottomV: 0.97, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 6 },
    fountain:            { isoW: 6,  isoH: 5,  baseBottomU: 0.50, baseBottomV: 0.97, doorFace: null, doorPosRatio: 0.50, occludeDepth: 5 },
    // 24 New v25 Grand Overhaul Buildings & Centerpieces (PNG-Measured Exact 2:1 Iso Hitboxes!)
    meadow_clocktower:        { isoW: 5,  isoH: 5,  baseBottomU: 0.490, baseBottomV: 0.985, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 9 },
    meadow_cozy_inn:          { isoW: 8,  isoH: 9,  baseBottomU: 0.498, baseBottomV: 0.985, doorFace: 'SE', doorPosRatio: 0.52, occludeDepth: 9 },
    meadow_grand_greenhouse:  { isoW: 8,  isoH: 9,  baseBottomU: 0.498, baseBottomV: 0.985, doorFace: 'SW', doorPosRatio: 0.48, occludeDepth: 9 },
    meadow_guild_lodge:       { isoW: 9,  isoH: 9,  baseBottomU: 0.494, baseBottomV: 0.985, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 9 },
    meadow_royal_fountain:    { isoW: 7,  isoH: 7,  baseBottomU: 0.497, baseBottomV: 0.985, doorFace: null, doorPosRatio: 0.50, occludeDepth: 6 },
    meadow_wishing_well:      { isoW: 4,  isoH: 4,  baseBottomU: 0.498, baseBottomV: 0.985, doorFace: null, doorPosRatio: 0.50, occludeDepth: 4 },
    prop_bounty_board:        { isoW: 3,  isoH: 4,  baseBottomU: 0.360, baseBottomV: 0.985, doorFace: null, doorPosRatio: 0.50, occludeDepth: 4 },
    prop_teleport_gazebo:     { isoW: 6,  isoH: 6,  baseBottomU: 0.500, baseBottomV: 0.985, doorFace: null, doorPosRatio: 0.50, occludeDepth: 6 },
    prop_pet_house:           { isoW: 6,  isoH: 6,  baseBottomU: 0.520, baseBottomV: 0.985, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 6 },
    prop_open_forge:          { isoW: 6,  isoH: 8,  baseBottomU: 0.430, baseBottomV: 0.985, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 7 },
    prop_arena_statue:        { isoW: 5,  isoH: 5,  baseBottomU: 0.500, baseBottomV: 0.985, doorFace: null, doorPosRatio: 0.50, occludeDepth: 6 },
    prop_merchant_wagon:      { isoW: 7,  isoH: 5,  baseBottomU: 0.595, baseBottomV: 0.985, doorFace: null, doorPosRatio: 0.50, occludeDepth: 6 },
    woods_ancient_treehouse:  { isoW: 8,  isoH: 8,  baseBottomU: 0.495, baseBottomV: 0.985, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 10 },
    woods_glow_shroom_house:  { isoW: 8,  isoH: 8,  baseBottomU: 0.496, baseBottomV: 0.985, doorFace: 'SW', doorPosRatio: 0.48, occludeDepth: 9 },
    woods_moonwell_shrine:    { isoW: 7,  isoH: 7,  baseBottomU: 0.498, baseBottomV: 0.985, doorFace: null, doorPosRatio: 0.50, occludeDepth: 7 },
    woods_ranger_watchtower:  { isoW: 7,  isoH: 7,  baseBottomU: 0.498, baseBottomV: 0.985, doorFace: 'SW', doorPosRatio: 0.48, occludeDepth: 9 },
    woods_spirit_archway:     { isoW: 7,  isoH: 7,  baseBottomU: 0.494, baseBottomV: 0.985, doorFace: null, doorPosRatio: 0.50, occludeDepth: 8 },
    woods_waterwheel_mill:    { isoW: 9,  isoH: 9,  baseBottomU: 0.497, baseBottomV: 0.985, doorFace: 'SW', doorPosRatio: 0.46, occludeDepth: 9 },
    desert_astrolabe_dome:    { isoW: 9,  isoH: 10, baseBottomU: 0.498, baseBottomV: 0.985, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 10 },
    desert_oasis_bathhouse:   { isoW: 9,  isoH: 9,  baseBottomU: 0.498, baseBottomV: 0.985, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 8 },
    desert_scarab_vault:      { isoW: 9,  isoH: 9,  baseBottomU: 0.498, baseBottomV: 0.985, doorFace: 'SE', doorPosRatio: 0.50, occludeDepth: 10 },
    desert_spice_bazaar:      { isoW: 9,  isoH: 10, baseBottomU: 0.498, baseBottomV: 0.985, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 8 },
    desert_windcatcher_villa: { isoW: 9,  isoH: 9,  baseBottomU: 0.498, baseBottomV: 0.985, doorFace: 'SW', doorPosRatio: 0.50, occludeDepth: 9 },
    desert_solar_obelisk:     { isoW: 7,  isoH: 7,  baseBottomU: 0.498, baseBottomV: 0.985, doorFace: null, doorPosRatio: 0.50, occludeDepth: 8 },
    obelisk:             { isoW: 2,  isoH: 2,  baseBottomU: 0.52, baseBottomV: 0.97, doorFace: null, doorPosRatio: 0.50, occludeDepth: 3 }
  };

  // Backwards-compatible defaults for anchorX/anchorY/doorVisual
  for (const [k, g] of Object.entries(BUILDING_GEOMETRY)) {
    if (g.baseBottomU == null) g.baseBottomU = g.isoW / (g.isoW + g.isoH);
    if (g.baseBottomV == null) g.baseBottomV = 0.97;
    if (g.anchorX == null) g.anchorX = g.baseBottomU;
    if (g.anchorY == null) g.anchorY = g.baseBottomV;
    if (g.doorPosRatio == null) g.doorPosRatio = 0.50;
    if (!g.doorVisual && g.doorFace) {
      g.doorVisual = {
        u: g.doorFace === 'SW' ? 0.30 : 0.70,
        v: 0.82,
        face: g.doorFace
      };
    }
  }

  const PROP_GEOMETRY = {
    tree:     { isoW: 2, isoH: 2, anchorY: 0.92 },
    bush:     { isoW: 1, isoH: 1, anchorY: 0.90 },
    obelisk:  { isoW: 2, isoH: 2, anchorY: 0.92 },
    brazier:  { isoW: 1, isoH: 1, anchorY: 0.92 },
    oreCart:  { isoW: 2, isoH: 1, anchorY: 0.90 },
    fence:    { isoW: 2, isoH: 1, anchorY: 0.90 },
    rock:     { isoW: 1, isoH: 1, anchorY: 0.88 },
    npc:      { isoW: 1, isoH: 1, anchorY: 0.96 },
    monster:  { isoW: 1, isoH: 1, anchorY: 0.94 }
  };

  function getGeometry(key) {
    return (key && BUILDING_GEOMETRY[key]) ? BUILDING_GEOMETRY[key] : null;
  }

  function getFootprintBox(key) {
    const g = getGeometry(key);
    if (!g) return null;
    const x0 = -Math.floor(g.isoW / 2);
    const x1 = x0 + g.isoW - 1;
    const y0 = -Math.floor(g.isoH / 2);
    const y1 = y0 + g.isoH - 1;
    return { x0, y0, x1, y1 };
  }

  /**
   * EXACT 2:1 ISOMETRIC P_BOTTOM DRAW-POSITION LOCK:
   * Returns exact world-space (drawX, drawY, drawW, drawH) for any secondary/center building
   * by locking (drawW * baseBottomU, drawH * baseBottomV) directly onto P_bottom = iso(bx + isoW, by + isoH).
   * Returns null for Mega Landmarks (which use multi-box specs) or non-building props.
   */
  function computeBuildingDrawPos(p, drawSpr, wx, groundY) {
    if (!p || !drawSpr || p.isMegaLandmark) return null;
    const key = p.buildingKey || p.meadowKey || p._footprintKey;
    const g = getGeometry(key);
    if (!g) return null;
    const box = p._buildingBox || getFootprintBox(key);
    if (!box) return null;

    const drawW = drawSpr._drawW || drawSpr.width || 0;
    const drawH = drawSpr._drawH || drawSpr.height || 0;
    if (!drawW || !drawH) return null;

    // 4 diamond vertices in tile space relative to (p.gx, p.gy):
    // bx = p.gx + box.x0 - 0.5,  bx + isoW = p.gx + box.x1 + 0.5
    // by = p.gy + box.y0 - 0.5,  by + isoH = p.gy + box.y1 + 0.5
    const dxBot = box.x1 + 0.5;
    const dyBot = box.y1 + 0.5;
    const pBottomX = wx + (dxBot - dyBot) * 16;
    const pBottomY = groundY + (dxBot + dyBot) * 8;

    const u = g.baseBottomU != null ? g.baseBottomU : (g.isoW / (g.isoW + g.isoH));
    const v = g.baseBottomV != null ? g.baseBottomV : 0.97;

    return {
      drawX: pBottomX - drawW * u,
      drawY: pBottomY - drawH * v,
      drawW,
      drawH,
      pBottomX,
      pBottomY,
      box,
      geom: g
    };
  }

  /**
   * EXACT Y-SORT & OCCLUSION TEST FOR NON-MEGA BUILDINGS:
   * Hero is strictly BEHIND a building ONLY if hero.tx < (bx + isoW) AND hero.ty < (by + isoH).
   * If Hero stands outside either front wall (SW: hero.ty >= by + isoH  OR  SE: hero.tx >= bx + isoW),
   * Hero is strictly IN FRONT of the building -> Hero draws on top AND building NEVER fades!
   */
  function isHeroBehindBuilding(p, hero) {
    if (!p || !hero || p.isMegaLandmark) return null;
    const key = p.buildingKey || p.meadowKey || p._footprintKey;
    const box = p._buildingBox || getFootprintBox(key);
    if (!box) return null;
    const frontX = p.gx + box.x1 + 0.5;
    const frontY = p.gy + box.y1 + 0.5;
    // Standing outside SW front wall or outside SE front wall -> IN FRONT!
    if (hero.gx >= frontX - 0.05 || hero.gy >= frontY - 0.05) return false;
    return true;
  }

  // =========================================================================
  // 2. EXACT 2-TILE (OR 3-TILE BOSS) DOOR PLACEMENT LOCKED TO WALL EXTERIOR
  // =========================================================================
  function computeVisualDoorTiles(entity, zone, gridToWorld, getGroundScreenY, LAND_ELEV = 5) {
    if (!entity) return null;
    const key = entity.buildingKey || entity.meadowKey || entity._footprintKey;
    const geom = getGeometry(key);
    if (!geom || (!geom.doorFace && !geom.doorVisual)) return null;

    const face = geom.doorFace || (geom.doorVisual && geom.doorVisual.face) || 'SW';
    const ratio = geom.doorPosRatio != null ? geom.doorPosRatio : 0.50;
    const N = zone ? zone.size : 640;

    let dtx = entity.gx;
    let dty = entity.gy;
    let doorW = (entity.isMegaLandmark || geom.doorWidth === 3) ? 3 : 2;

    const lmSpec = (entity.isMegaLandmark && window.LANDMARK_FOOTPRINTS && window.LANDMARK_FOOTPRINTS.SPECS)
      ? window.LANDMARK_FOOTPRINTS.SPECS[key] : null;

    if (lmSpec && lmSpec.door) {
      // Colossal Boss Fortress: lock 3-tile SW gate strictly outside solidBoxes at foot of stairs
      const boxMaxY = Math.max(...lmSpec.solidBoxes.map((b) => b.y1));
      const boxMinX = Math.min(...lmSpec.solidBoxes.map((b) => b.x0));
      const boxMaxX = Math.max(...lmSpec.solidBoxes.map((b) => b.x1));
      dtx = entity.gx + lmSpec.door.dx;
      dty = entity.gy + lmSpec.door.dy;
      dtx = Math.max(entity.gx + boxMinX, Math.min(entity.gx + boxMaxX - 1, dtx));
      let guard = 0;
      while (guard++ < 28 && lmSpec.solidBoxes.some((b) =>
        (dtx - entity.gx) >= b.x0 && (dtx - entity.gx) <= b.x1 &&
        (dty - entity.gy) >= b.y0 && (dty - entity.gy) <= b.y1
      )) {
        dty++;
      }
      if (dty < entity.gy + 8) dty = entity.gy + Math.min(boxMaxY + 1, lmSpec.door.dy);
    } else {
      const box = entity._buildingBox || getFootprintBox(key) || { x0: -4, y0: -4, x1: 4, y1: 4 };
      const isoW = box.x1 - box.x0 + 1;
      const isoH = box.y1 - box.y0 + 1;
      if (face === 'SW') {
        // Immediately OUTSIDE SW wall (ty = p.gy + box.y1 + 1), centered at doorPosRatio along [x0..x1-1]
        dtx = entity.gx + box.x0 + Math.round((isoW - doorW) * ratio);
        dtx = Math.max(entity.gx + box.x0, Math.min(entity.gx + box.x1 - (doorW - 1), dtx));
        dty = entity.gy + box.y1 + 1;
      } else {
        // Immediately OUTSIDE SE wall (tx = p.gx + box.x1 + 1), centered at doorPosRatio along [y0..y1-1]
        dtx = entity.gx + box.x1 + 1;
        dty = entity.gy + box.y0 + Math.round((isoH - doorW) * ratio);
        dty = Math.max(entity.gy + box.y0, Math.min(entity.gy + box.y1 - (doorW - 1), dty));
      }
    }

    dtx = Math.max(4, Math.min(N - 6, dtx));
    dty = Math.max(4, Math.min(N - 6, dty));

    let tiles;
    if (doorW === 3 && face === 'SW') {
      tiles = [
        { gx: Math.max(4, dtx - 1), gy: dty },
        { gx: dtx, gy: dty },
        { gx: Math.min(N - 5, dtx + 1), gy: dty }
      ];
    } else {
      const tileA = { gx: dtx, gy: dty };
      const tileB = (face === 'SW')
        ? { gx: Math.min(N - 4, dtx + 1), gy: dty }
        : { gx: dtx, gy: Math.min(N - 4, dty + 1) };
      tiles = [tileA, tileB];
    }

    const midGx = tiles.reduce((acc, t) => acc + t.gx, 0) / tiles.length;
    const midGy = tiles.reduce((acc, t) => acc + t.gy, 0) / tiles.length;
    const midWorld = gridToWorld ? gridToWorld(midGx, midGy) : { wx: (midGx - midGy) * 16, wy: (midGx + midGy) * 8 };
    const midGroundY = getGroundScreenY ? getGroundScreenY(midGx, midGy, LAND_ELEV, 0) : ((midGx + midGy) * 8 - LAND_ELEV);

    return {
      face,
      tiles,
      midGx,
      midGy,
      doorWX: midWorld.wx,
      doorWY: midGroundY,
      u: geom.baseBottomU,
      v: geom.baseBottomV
    };
  }

  // =========================================================================
  // 3. F3 LIVE CALIBRATOR (ONLY ACTIVE WHEN debugCollision === true!)
  // =========================================================================
  const calState = {
    selectedProp: null,
    selectedEnt: null,
    hudEl: null
  };

  function ensureCalHud() {
    if (calState.hudEl) return calState.hudEl;
    const el = document.createElement('div');
    el.id = 'f3-calibrator-hud';
    el.style.cssText = [
      'position:fixed;bottom:78px;left:14px;z-index:9600;display:none;',
      'background:rgba(20,17,32,0.94);border:2px solid #d6a25e;',
      'box-shadow:0 0 0 2px #110e1c;padding:9px 12px;min-width:265px;',
      'font:700 11px/1.45 Consolas,monospace;color:#f5ebd4;'
    ].join('');
    document.body.appendChild(el);
    calState.hudEl = el;
    return el;
  }

  function updateCalHud() {
    const el = ensureCalHud();
    const p = calState.selectedProp;
    if (!p) { el.style.display = 'none'; return; }
    const key = p.buildingKey || p.meadowKey || p._footprintKey || 'unknown';
    const g = getGeometry(key);
    if (!g) { el.style.display = 'none'; return; }
    el.style.display = 'block';
    el.innerHTML = `
      <div style="color:#ffd166;font-weight:900;margin-bottom:4px;">⚙ F3 ISO 2:1 CALIBRATOR</div>
      <div>key: <span style="color:#5ef2ff">${key}</span></div>
      <div>isoW × isoH: <span style="color:#7be856">${g.isoW} × ${g.isoH}</span> (${(g.isoW + g.isoH) * 16}px)</div>
      <div>baseBottom: u=<span style="color:#ffd166">${g.baseBottomU.toFixed(3)}</span> v=<span style="color:#ffd166">${g.baseBottomV.toFixed(3)}</span></div>
      <div>door: <span style="color:#ff8ae2">${g.doorFace || 'none'}</span> ratio=<span style="color:#ffe082">${g.doorPosRatio.toFixed(2)}</span></div>
      <div style="color:#a99ec2;font-size:10px;margin-top:4px;">[←↑↓→] nudge baseBottom ±0.005 • [Shift] ±0.02</div>
      <div style="display:flex;gap:6px;margin-top:6px;">
        <button id="f3-copy-cfg" style="flex:1;background:#3a2b1d;border:1.5px solid #d6a25e;color:#ffe6a3;font:800 10.5px Consolas,monospace;padding:4px 8px;cursor:pointer;">📋 Copy Config</button>
        <button id="f3-close-cal" style="background:#261f38;border:1.5px solid #5c4e7a;color:#d6cceb;font:800 10.5px Consolas,monospace;padding:4px 8px;cursor:pointer;">✕</button>
      </div>
    `;
    el.querySelector('#f3-copy-cfg').onclick = () => {
      const snippet = `${key}: { isoW: ${g.isoW}, isoH: ${g.isoH}, baseBottomU: ${Number(g.baseBottomU.toFixed(3))}, baseBottomV: ${Number(g.baseBottomV.toFixed(3))}, doorFace: '${g.doorFace}', doorPosRatio: ${g.doorPosRatio}, occludeDepth: ${g.occludeDepth} }`;
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(snippet).catch(() => {});
      const btn = el.querySelector('#f3-copy-cfg');
      if (btn) { btn.textContent = '✓ Copied!'; setTimeout(() => { btn.textContent = '📋 Copy Config'; }, 1200); }
    };
    el.querySelector('#f3-close-cal').onclick = () => {
      calState.selectedProp = null;
      calState.selectedEnt = null;
      el.style.display = 'none';
    };
  }

  function hideHud() {
    if (calState.hudEl) calState.hudEl.style.display = 'none';
    calState.selectedProp = null;
    calState.selectedEnt = null;
  }

  function drawIsoTile(ctx, gx, gy, gridToWorld, getGroundScreenY, LAND_ELEV, fillCol, strokeCol, label) {
    const p = gridToWorld(gx, gy);
    const sy = getGroundScreenY(gx, gy, LAND_ELEV, 0);
    ctx.beginPath();
    ctx.moveTo(p.wx, sy - 8);
    ctx.lineTo(p.wx + 16, sy);
    ctx.lineTo(p.wx, sy + 8);
    ctx.lineTo(p.wx - 16, sy);
    ctx.closePath();
    if (fillCol) { ctx.fillStyle = fillCol; ctx.fill(); }
    if (strokeCol) { ctx.strokeStyle = strokeCol; ctx.lineWidth = 1.4; ctx.stroke(); }
    if (label) {
      ctx.font = 'bold 7.5px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#110e1c';
      ctx.fillText(label, Math.round(p.wx + 1), Math.round(sy + 1));
      ctx.fillStyle = '#b6ffc9';
      ctx.fillText(label, Math.round(p.wx), Math.round(sy));
    }
  }

  function drawIsoBoxOutline(ctx, gx, gy, box, gridToWorld, getGroundScreenY, LAND_ELEV, fillCol, strokeCol) {
    const p0 = gridToWorld(gx + box.x0 - 0.5, gy + box.y0 - 0.5);
    const y0 = getGroundScreenY(gx + box.x0 - 0.5, gy + box.y0 - 0.5, LAND_ELEV, 0);
    const p1 = gridToWorld(gx + box.x1 + 0.5, gy + box.y0 - 0.5);
    const y1 = getGroundScreenY(gx + box.x1 + 0.5, gy + box.y0 - 0.5, LAND_ELEV, 0);
    const p2 = gridToWorld(gx + box.x1 + 0.5, gy + box.y1 + 0.5);
    const y2 = getGroundScreenY(gx + box.x1 + 0.5, gy + box.y1 + 0.5, LAND_ELEV, 0);
    const p3 = gridToWorld(gx + box.x0 - 0.5, gy + box.y1 + 0.5);
    const y3 = getGroundScreenY(gx + box.x0 - 0.5, gy + box.y1 + 0.5, LAND_ELEV, 0);
    ctx.beginPath();
    ctx.moveTo(p0.wx, y0); ctx.lineTo(p1.wx, y1);
    ctx.lineTo(p2.wx, y2); ctx.lineTo(p3.wx, y3);
    ctx.closePath();
    if (fillCol) { ctx.fillStyle = fillCol; ctx.fill(); }
    if (strokeCol) { ctx.strokeStyle = strokeCol; ctx.lineWidth = 2.0; ctx.stroke(); }
    return { pTop: { x: p0.wx, y: y0 }, pRight: { x: p1.wx, y: y1 }, pBottom: { x: p2.wx, y: y2 }, pLeft: { x: p3.wx, y: y3 } };
  }

  function renderF3Overlay(ctx, zone, gridToWorld, getGroundScreenY, LAND_ELEV, minWX, maxWX, minWY, maxWY) {
    if (!zone || zone.isCave || zone.isInterior) return;
    ctx.save();

    const drawBuildingDebug = (p) => {
      const key = p.buildingKey || p.meadowKey || p._footprintKey;
      const g = getGeometry(key);
      if (!g) return;
      const w = gridToWorld(p.gx, p.gy);
      if (w.wx < minWX - 500 || w.wx > maxWX + 500 || w.wy < minWY - 500 || w.wy > maxWY + 500) return;

      const isSel = (calState.selectedProp === p);
      // 1) Red solid isometric footprint diamond
      if (p.isMegaLandmark && window.LANDMARK_FOOTPRINTS && window.LANDMARK_FOOTPRINTS.SPECS[key]) {
        for (const b of window.LANDMARK_FOOTPRINTS.SPECS[key].solidBoxes) {
          drawIsoBoxOutline(ctx, p.gx, p.gy, b, gridToWorld, getGroundScreenY, LAND_ELEV,
            isSel ? 'rgba(94, 242, 255, 0.22)' : 'rgba(255, 72, 96, 0.16)',
            isSel ? '#5ef2ff' : '#ff4d6d');
        }
      } else {
        const box = p._buildingBox || getFootprintBox(key);
        if (box) {
          const verts = drawIsoBoxOutline(ctx, p.gx, p.gy, box, gridToWorld, getGroundScreenY, LAND_ELEV,
            isSel ? 'rgba(94, 242, 255, 0.22)' : 'rgba(255, 72, 96, 0.18)',
            isSel ? '#5ef2ff' : '#ff4d6d');
          // Yellow anchor pin at P_bottom so visual alignment is 100% verifiable
          ctx.fillStyle = '#ffe066';
          ctx.beginPath(); ctx.arc(Math.round(verts.pBottom.x), Math.round(verts.pBottom.y), 3.5, 0, Math.PI * 2); ctx.fill();
        }
      }

      // 2) Green 2-tile (or 3-tile Boss) DOOR tiles strictly outside the front wall
      const vd = computeVisualDoorTiles(p, zone, gridToWorld, getGroundScreenY, LAND_ELEV);
      if (vd) {
        for (const dt of vd.tiles) {
          drawIsoTile(ctx, dt.gx, dt.gy, gridToWorld, getGroundScreenY, LAND_ELEV,
            'rgba(76, 230, 128, 0.36)', '#4ce680', 'DOOR');
        }
      }
    };

    if (zone.megaLandmarks) {
      for (const lm of zone.megaLandmarks) drawBuildingDebug(lm);
    }
    if (zone.propChunks) {
      for (const chunk of zone.propChunks) {
        if (!chunk) continue;
        for (const p of chunk) {
          if (!p.isMegaLandmark && (p.buildingKey || p.meadowKey)) drawBuildingDebug(p);
        }
      }
    }
    ctx.restore();
  }

  function handleF3Click(zone, tileGx, tileGy) {
    if (!zone || zone.isCave || zone.isInterior) return false;
    let best = null, bestD = 12;
    const scan = (p) => {
      const key = p.buildingKey || p.meadowKey || p._footprintKey;
      if (!getGeometry(key)) return;
      const d = Math.hypot(tileGx - p.gx, tileGy - p.gy);
      if (d < bestD) { bestD = d; best = p; }
    };
    if (zone.megaLandmarks) zone.megaLandmarks.forEach(scan);
    if (zone.propChunks) {
      for (const chunk of zone.propChunks) {
        if (!chunk) continue;
        for (const p of chunk) { if (!p.isMegaLandmark) scan(p); }
      }
    }
    if (!best) return false;
    calState.selectedProp = best;
    updateCalHud();
    return true;
  }

  function handleF3Key(e, zone) {
    const p = calState.selectedProp;
    if (!p) return false;
    const key = p.buildingKey || p.meadowKey || p._footprintKey;
    const g = getGeometry(key);
    if (!g) return false;
    const step = e.shiftKey ? 0.02 : 0.005;
    let changed = false;
    if (e.key === 'ArrowLeft')  { g.baseBottomU = Math.max(0.05, +(g.baseBottomU - step).toFixed(4)); changed = true; }
    if (e.key === 'ArrowRight') { g.baseBottomU = Math.min(0.95, +(g.baseBottomU + step).toFixed(4)); changed = true; }
    if (e.key === 'ArrowUp')    { g.baseBottomV = Math.max(0.50, +(g.baseBottomV - step).toFixed(4)); changed = true; }
    if (e.key === 'ArrowDown')  { g.baseBottomV = Math.min(1.05, +(g.baseBottomV + step).toFixed(4)); changed = true; }
    if (!changed) return false;
    e.preventDefault();
    updateCalHud();
    return true;
  }

  window.BUILDINGS_GEOMETRY = {
    BUILDING_GEOMETRY,
    PROP_GEOMETRY,
    getGeometry,
    getFootprintBox,
    computeBuildingDrawPos,
    isHeroBehindBuilding,
    computeVisualDoorTiles,
    renderF3Overlay,
    handleF3Click,
    handleF3Key,
    hideHud
  };
})();
