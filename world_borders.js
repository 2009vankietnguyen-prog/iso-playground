(() => {
  'use strict';

  /**
   * WORLD BORDERS & 20K×50K RECTANGULAR EXPEDITION CORRIDOR ENGINE (world_borders.js — v28)
   * - Playable Continent: 640 × 1568 tiles = 20,480 × 50,176 world px (20k × 50k rectangle!)
   *   stored cleanly inside N=1568 backing grid: bounds = { x0: 464, x1: 1104, y0: 0, y1: 1568 }.
   * - Start Town & Spawn at South end (gy ≈ 1360..1432).
   * - 1,100-tile Expedition Corridor (gy ≈ 1240..200) packed with 6 Event Zones, 3 scenic crossings,
   *   winding Grand Expedition Highway, 6 Waystones & dense 60 FPS streamed forests (ZERO barren voids!).
   * - Colossal Boss Fortress anchored at the far North end of the map (gx = 784, gy = 92).
   */

  const WORLD_SIZE = 1568;
  const BORDER_WIDTH = 16;
  const MAX_STREAMED_CHUNKS = 420;

  const RECT_BOUNDS = { x0: 464, x1: 1104, y0: 0, y1: 1568 }; // 640 wide × 1568 long (20.48k × 50.18k px!)
  const TOWN_CENTER = { gx: 784, gy: 1360 };

  // Colossal Boss Fortresses anchored at the FAR END (North / NE) of every rectangular 20k×50k map!
  const ROYAL_CITADEL_POS = {
    MEADOW:  { gx: 784, gy: 92,  vi: 'Pháo Đài Thảo Nguyên',  en: 'Meadow Boss Fortress',    col: '#ffe082', borderKey: 'meadow' },
    WOODS:   { gx: 784, gy: 92,  vi: 'Đại Thụ Cổ Boss',       en: 'World Tree Boss Sanctum', col: '#6ef28a', borderKey: 'woods' },
    CYBER:   { gx: 784, gy: 92,  vi: 'Pháo Đài Neon Spire',   en: 'Neon Spire Boss Citadel', col: '#38f8ff', borderKey: 'neon' },
    PYRAMID: { gx: 784, gy: 92,  vi: 'Đại Kim Tự Tháp Boss',  en: 'Sunken Pyramid Fortress', col: '#ffc857', borderKey: 'desert' },
    FROST:   { gx: 784, gy: 92,  vi: 'Pháo Đài Băng Giá',     en: 'Frost Boss Citadel',      col: '#7ce8ff', borderKey: 'frost' },
    FOUNDRY: { gx: 784, gy: 92,  vi: 'Pháo Đài Lò Cao',       en: 'Iron Foundry Fortress',   col: '#ff7b3b', borderKey: 'foundry' }
  };

  // Highway X curve along gy (gy from 1274 at Town North Gate -> 140 at Boss Forecourt)
  function getHighwayX(gy, rk) {
    const t = Math.max(0, Math.min(1, (1274 - gy) / (1274 - 140)));
    const env = Math.sin(t * Math.PI); // 0 at both ends so it joins Town & Boss dead-center!
    const phase = rk === 'WOODS' ? 0.8 : (rk === 'PYRAMID' ? -0.7 : 0.0);
    return Math.round(TOWN_CENTER.gx + Math.sin(t * Math.PI * 3.0 + phase) * 56 * env);
  }

  const BORDER_MSG = {
    MEADOW:  { vi: 'Dãy Núi Ngọc Lục Bảo chắn ngang — không thể vượt qua vách núi dựng đứng.', en: 'The Emerald Mountain Range blocks the way — too steep to climb.' },
    WOODS:   { vi: 'Bức Tường Cổ Thụ Nguyên Sinh đan kín lối đi sâu hơn.', en: 'The Primeval Elder-Tree Wall seals the forest boundary.' },
    CYBER:   { vi: 'Lan can an toàn Vực Sâu Đô Thị chặn bước — phía ngoài là vực mây chọc trời.', en: 'Neon Abyss safety rail reached — skyscraper clouds lie beyond.' },
    PYRAMID: { vi: 'Gió bão cát vĩnh cửu từ Hẻm Núi Đá Đỏ đẩy bạn lùi nhẹ vào trong!', en: 'Eternal Sandstorm winds from the Red Canyon gently push you back!' },
    FROST:   { vi: 'Dãy Núi Băng Hà dựng đứng phủ đầy tuyết gió chắn lối.', en: 'Colossal Glacial Peaks bar the frozen frontier.' },
    FOUNDRY: { vi: 'Vành Đai Hỏa Sơn & Biển Dung Nham nóng rực không thể tiến thêm!', en: 'The Volcanic Rim & Molten Lava Sea prevent going further!' }
  };

  let lastEdgeToastAt = 0;

  function h2(x, y, seed) {
    let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1442695041);
    n = (n ^ (n >>> 13)) | 0;
    n = Math.imul(n, 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function biomeSeed(rk) {
    let s = 17;
    for (let i = 0; i < rk.length; i++) s = (s * 31 + rk.charCodeAt(i)) | 0;
    return s;
  }

  function getBounds(zone) {
    if (zone && zone.bounds) return zone.bounds;
    const N = (zone && zone.size) || WORLD_SIZE;
    if (N >= 1400) return RECT_BOUNDS;
    return { x0: 0, x1: N, y0: 0, y1: N };
  }

  // =========================================================================
  // 1. STAMP RECTANGULAR BORDER, SCENIC CROSSINGS, GRAND EXPEDITION HIGHWAY & EVENT SPURS
  // =========================================================================
  function stampBorderAndSanctum(zone, T) {
    if (!zone || zone.isCave || zone.isInterior) return;
    const N = zone.size;
    const rk = zone.regionKey || zone.key;
    const b = getBounds(zone);
    zone.bounds = { x0: b.x0, x1: b.x1, y0: b.y0, y1: b.y1 };
    const tc = zone.townCenter || (zone.townCenter = { gx: TOWN_CENTER.gx, gy: TOWN_CENTER.gy });
    const coreR = (rk === 'MEADOW') ? 118 : 108;
    zone._coreRadius = coreR;

    const baseTile =
      rk === 'WOODS' ? T.WOODS_GRASS :
      rk === 'PYRAMID' ? T.SAND :
      rk === 'FROST' ? T.SNOW :
      rk === 'FOUNDRY' ? T.FOUNDRY_FLOOR :
      rk === 'CYBER' ? T.CYBER_FLOOR : T.GRASS;

    const borderTile =
      rk === 'FOUNDRY' ? T.LAVA :
      rk === 'FROST' ? T.ICE_SLIP :
      rk === 'PYRAMID' ? T.SAND :
      rk === 'CYBER' ? T.CYBER_WATER :
      rk === 'WOODS' ? T.WOODS_GRASS : T.GRASS;

    const roadTile =
      rk === 'CYBER' ? T.ROAD_CYBER :
      rk === 'PYRAMID' ? T.SAND_BRICK :
      rk === 'FOUNDRY' ? (T.RAIL_FLOOR || T.IRON_BRIDGE) :
      rk === 'FROST' ? T.STONE_PLAZA :
      rk === 'WOODS' ? T.DIRT_PATH : T.STONE_PLAZA;

    const bridgeTile =
      rk === 'CYBER' ? T.CYBER_BRIDGE :
      rk === 'FOUNDRY' ? T.IRON_BRIDGE :
      rk === 'FROST' ? T.BRIDGE : T.WOOD_BRIDGE;

    const roadSet = new Set([
      T.DIRT_PATH, T.STONE_PLAZA, T.ROAD_CYBER, T.SAND_BRICK,
      T.BRIDGE, T.IRON_BRIDGE, T.WOOD_BRIDGE, T.CYBER_BRIDGE, T.RAIL_FLOOR
    ].filter((v) => v != null));

    const rc = ROYAL_CITADEL_POS[rk] || ROYAL_CITADEL_POS.MEADOW;
    const lmSpec = (window.LANDMARK_FOOTPRINTS && window.LANDMARK_FOOTPRINTS.getSpec)
      ? window.LANDMARK_FOOTPRINTS.getSpec(null, rk)
      : null;
    const bossDoorGx = rc.gx + (lmSpec && lmSpec.door ? lmSpec.door.dx : 0);
    const bossDoorGy = rc.gy + (lmSpec && lmSpec.door ? lmSpec.door.dy : 28);
    zone.bossSanctum = { gx: bossDoorGx, gy: bossDoorGy + 6, vi: rc.vi, en: rc.en, col: rc.col, rk };

    // A) Fill Rectangular Playable Continent [x0..x1, y0..y1]; keep outside strictly T.VOID!
    for (let x = 0; x < N; x++) {
      const row = x * N;
      const outX = (x < b.x0 || x >= b.x1);
      if (outX) {
        for (let y = 0; y < N; y++) {
          zone.tiles[row + y] = T.VOID;
          zone.flags[row + y] = 0;
        }
        continue;
      }
      const inEdgeX = (x < b.x0 + BORDER_WIDTH || x >= b.x1 - BORDER_WIDTH);
      for (let y = 0; y < N; y++) {
        const idx = row + y;
        if (y < b.y0 || y >= b.y1) {
          zone.tiles[idx] = T.VOID;
          zone.flags[idx] = 0;
          continue;
        }
        const inEdge = inEdgeX || (y < b.y0 + BORDER_WIDTH || y >= b.y1 - BORDER_WIDTH);
        if (inEdge) {
          zone.tiles[idx] = borderTile;
          zone.flags[idx] = zone.flags[idx] & ~1;
          continue;
        }
        const cur = zone.tiles[idx];
        if (cur === T.VOID) {
          zone.tiles[idx] = baseTile;
          const v = ((x * 7 + y * 13) & 3);
          zone.flags[idx] = 1 | (v << 1) | (1 << 3);
        }
      }
    }

    // B) Carve 3 Scenic Cross-Corridor Rivers / Oasis Streams / Lava Trenches along the 1,100-tile journey!
    const crossingYs = [1050, 710, 360];
    const liqTile =
      rk === 'FOUNDRY' ? T.LAVA :
      rk === 'CYBER' ? T.CYBER_WATER :
      rk === 'FROST' ? T.ICE_SLIP : T.WATER_CLEAR;
    const isWalkLiq = (rk === 'FROST');
    for (let ci = 0; ci < crossingYs.length; ci++) {
      const baseY = crossingYs[ci];
      for (let x = b.x0 + BORDER_WIDTH + 1; x < b.x1 - BORDER_WIDTH - 1; x++) {
        const ry = Math.round(baseY + Math.sin(x * 0.025 + ci * 1.9) * 14);
        for (let dy = -4; dy <= 4; dy++) {
          const ty = ry + dy;
          if (ty < b.y0 + BORDER_WIDTH + 4 || ty >= b.y1 - BORDER_WIDTH - 4) continue;
          const idx = x * N + ty;
          if (rk === 'PYRAMID' && Math.abs(dy) >= 3) {
            zone.tiles[idx] = T.OASIS_GRASS;
            zone.flags[idx] = 1 | (1 << 3);
          } else {
            zone.tiles[idx] = liqTile;
            zone.flags[idx] = isWalkLiq ? (1 | (3 << 3)) : 0;
          }
        }
      }
    }

    // C) Carve 5-tile-wide Grand Expedition Highway (Town North Gate -> Winding North -> Boss Forecourt) + 6 Event Spurs!
    if (!zone._roadMask) zone._roadMask = new Uint8Array(N * N);
    const inSolidLm = (gx, gy) => {
      if (!lmSpec || !lmSpec.solidBoxes) return false;
      const dx = gx - rc.gx, dy = gy - rc.gy;
      return lmSpec.solidBoxes.some((sb) => dx >= sb.x0 && dx <= sb.x1 && dy >= sb.y0 && dy <= sb.y1);
    };
    const stampRoadCell = (gx, gy) => {
      if (gx < b.x0 + BORDER_WIDTH + 1 || gy < b.y0 + BORDER_WIDTH + 1 || gx >= b.x1 - BORDER_WIDTH - 1 || gy >= b.y1 - BORDER_WIDTH - 1) return;
      if (inSolidLm(gx, gy)) return;
      const idx = gx * N + gy;
      const cur = zone.tiles[idx];
      const isLiq = (cur === T.WATER_CLEAR || cur === T.CYBER_WATER || cur === T.LAVA);
      zone.tiles[idx] = isLiq ? bridgeTile : roadTile;
      zone.flags[idx] = 1 | (0 << 1) | (2 << 3);
      if (zone.blockCount) zone.blockCount[idx] = 0;
      zone._roadMask[idx] = 1;
    };
    const carveSeg = (x0, y0, x1, y1, halfW = 2) => {
      const steps = Math.max(1, Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2);
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const rx = Math.round(x0 + (x1 - x0) * t);
        const ry = Math.round(y0 + (y1 - y0) * t);
        for (let dx = -halfW; dx <= halfW; dx++) {
          for (let dy = -halfW; dy <= halfW; dy++) stampRoadCell(rx + dx, ry + dy);
        }
      }
    };

    // Winding Grand Expedition Highway from Town North Gate (gy=1274) up to Boss Approach (gy=152)
    let prevX = tc.gx, prevY = tc.gy - 84;
    for (let gy = tc.gy - 92; gy >= bossDoorGy + 18; gy -= 14) {
      const nx = getHighwayX(gy, rk);
      carveSeg(prevX, prevY, nx, gy, 2);
      prevX = nx; prevY = gy;
    }
    carveSeg(prevX, prevY, bossDoorGx, bossDoorGy + 16, 2);
    carveSeg(bossDoorGx, bossDoorGy + 16, bossDoorGx, bossDoorGy, 2);

    // Paved Boss Approach Forecourt directly in front of the SW gate
    for (let ox = -18; ox <= 18; ox++) {
      for (let oy = 0; oy <= 22; oy++) stampRoadCell(bossDoorGx + ox, bossDoorGy + oy);
    }

    // Event Zone clearings & connecting side spurs (synced with world_events_corridor.js!)
    const evList = (window.WORLD_EVENTS && window.WORLD_EVENTS.getEventDefs)
      ? window.WORLD_EVENTS.getEventDefs(rk)
      : [];
    zone._eventZonesMeta = evList;
    for (const ev of evList) {
      const hx = getHighwayX(ev.gy, rk);
      carveSeg(hx, ev.gy, ev.gx, ev.gy, 1);
      // Clear stone/dirt plaza around each event site (radius 13)
      const r2 = (ev.clearR || 13) * (ev.clearR || 13);
      for (let dx = -15; dx <= 15; dx++) {
        for (let dy = -15; dy <= 15; dy++) {
          if (dx * dx + dy * dy > r2) continue;
          const gx = ev.gx + dx, gy = ev.gy + dy;
          if (gx < b.x0 + BORDER_WIDTH + 2 || gx >= b.x1 - BORDER_WIDTH - 2 || gy < b.y0 + BORDER_WIDTH + 2 || gy >= b.y1 - BORDER_WIDTH - 2) continue;
          const idx = gx * N + gy;
          zone.tiles[idx] = (dx * dx + dy * dy <= 64) ? roadTile : baseTile;
          zone.flags[idx] = 1 | (0 << 1) | (2 << 3);
          if (zone.blockCount) zone.blockCount[idx] = 0;
          zone._roadMask[idx] = 1;
        }
      }
    }

    // Guarantee Boss Sanctum pad is walkable
    for (let ox = -2; ox <= 2; ox++) {
      for (let oy = -2; oy <= 2; oy++) {
        const bx = zone.bossSanctum.gx + ox, by = zone.bossSanctum.gy + oy;
        if (bx >= b.x0 + BORDER_WIDTH && by >= b.y0 + BORDER_WIDTH && bx < b.x1 - BORDER_WIDTH && by < b.y1 - BORDER_WIDTH) {
          zone.flags[bx * N + by] |= 1;
          if (zone.blockCount) zone.blockCount[bx * N + by] = 0;
        }
      }
    }

    if (!zone.sparseChanges) zone.sparseChanges = Object.create(null);
    if (!zone._streamedChunks) zone._streamedChunks = new Map();

    // Strip any stray desert_stairs props in Pyramid & clear trees inside roads/boss forecourt
    if (Array.isArray(zone.propChunks)) {
      for (let ci = 0; ci < zone.propChunks.length; ci++) {
        const ch = zone.propChunks[ci];
        if (!ch || !ch.length) continue;
        zone.propChunks[ci] = ch.filter((p) => {
          if (!p) return false;
          if (rk === 'PYRAMID' && (p.terrainDesertKey === 'desert_stairs' || p.key === 'desert_stairs')) return false;
          if (!p.choppable) return true;
          const idx = p.gx * N + p.gy;
          if (zone._roadMask && zone._roadMask[idx]) return false;
          if (Math.hypot(p.gx - rc.gx, p.gy - rc.gy) < 58) return false;
          if (Math.hypot(p.gx - bossDoorGx, p.gy - (bossDoorGy + 8)) < 20) return false;
          return true;
        });
      }
    }
  }

  // =========================================================================
  // 2. CAMERA-WIDE DENSE LAZY CHUNK STREAMING ACROSS FULL 640×1568 CORRIDOR!
  // =========================================================================
  function recordChop(zone, gx, gy) {
    if (!zone) return;
    if (!zone.sparseChanges) zone.sparseChanges = Object.create(null);
    zone.sparseChanges[`${gx},${gy}`] = 1;
  }

  function ensureWildernessChunks(zone, cMinX, cMaxX, cMinY, cMaxY, SPRITES, T, CHUNK_SIZE) {
    if (!zone || zone.isCave || zone.isInterior || !zone.propChunks) return;
    const N = zone.size;
    if (N < 500) return;
    const b = getBounds(zone);
    const tc = zone.townCenter || TOWN_CENTER;
    const rk = zone.regionKey || zone.key;
    const seed = biomeSeed(rk);
    const coreR = zone._coreRadius || 110;
    const zChunks = zone.chunkCount || Math.ceil(N / CHUNK_SIZE);
    const streamed = zone._streamedChunks || (zone._streamedChunks = new Map());
    const changes = zone.sparseChanges || (zone.sparseChanges = Object.create(null));
    const rc = ROYAL_CITADEL_POS[rk] || ROYAL_CITADEL_POS.MEADOW;
    const evList = zone._eventZonesMeta || [];

    const pickValid = (arr) => Array.isArray(arr) ? arr.filter((s) => s && s.width > 0 && s.height > 0) : (arr && arr.width > 0 ? [arr] : []);
    const rawTrees =
      (SPRITES && SPRITES.biomeTrees && SPRITES.biomeTrees[rk] && SPRITES.biomeTrees[rk].length) ? SPRITES.biomeTrees[rk] :
      rk === 'FROST' ? SPRITES.snowPine :
      rk === 'PYRAMID' ? SPRITES.palm :
      rk === 'CYBER' ? SPRITES.holoTree :
      rk === 'FOUNDRY' ? (SPRITES.foundryTrees || SPRITES.charredTree) : SPRITES.tree;
    const treePool = pickValid(rawTrees).length ? pickValid(rawTrees) : pickValid(SPRITES && SPRITES.tree);
    const bushPool = pickValid(SPRITES && SPRITES.biomeBushes && SPRITES.biomeBushes[rk]).length
      ? pickValid(SPRITES.biomeBushes[rk])
      : pickValid(SPRITES && SPRITES.bush);
    const bp = (SPRITES && SPRITES.BIOME_PROPS && SPRITES.BIOME_PROPS[rk]) || null;
    const rockPool = pickValid(bp && bp.rock);

    const roadSet = new Set([
      T.DIRT_PATH, T.STONE_PLAZA, T.ROAD_CYBER, T.SAND_BRICK,
      T.BRIDGE, T.IRON_BRIDGE, T.WOOD_BRIDGE, T.CYBER_BRIDGE, T.RAIL_FLOOR
    ].filter((v) => v != null));

    const makeProp = (gx, gy, spr, extra) => {
      const p = {
        id: `stream_${rk}_${gx}_${gy}`,
        biome: rk,
        gx, gy, sprite: spr,
        ox: Math.round(spr.width * (spr._anchorX != null ? spr._anchorX : 0.5)),
        oy: Math.round(spr.height * (spr._anchorY != null ? spr._anchorY : 0.88)),
        noShadow: true, isStreamed: true, sortY: gx + gy,
        ...extra
      };
      return window.TREE_GUARD ? window.TREE_GUARD.normalizeNode(p, rk, SPRITES) : p;
    };
    const dropId =
      rk === 'WOODS' ? 'woods_log' :
      rk === 'FROST' ? 'frost_pine' :
      rk === 'PYRAMID' ? 'palm_wood' :
      rk === 'CYBER' ? 'holo_timber' :
      rk === 'FOUNDRY' ? 'charred_wood' : 'oak_wood';

    const cx0 = Math.max(Math.floor(b.x0 / CHUNK_SIZE), cMinX - 2);
    const cx1 = Math.min(Math.ceil(b.x1 / CHUNK_SIZE) - 1, cMaxX + 2);
    const cy0 = Math.max(Math.floor(b.y0 / CHUNK_SIZE), cMinY - 2);
    const cy1 = Math.min(Math.ceil(b.y1 / CHUNK_SIZE) - 1, cMaxY + 2);

    if (zone._exitGraceFrames > 0) zone._exitGraceFrames--;
    let generatedThisFrame = 0;
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cy = cy0; cy <= cy1; cy++) {
        const cIdx = cx * zChunks + cy;
        const midX = cx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        const midY = cy * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        if (Math.hypot(midX - tc.gx, midY - tc.gy) < coreR - 8) continue;
        if (midX < b.x0 + BORDER_WIDTH - 4 || midX > b.x1 - BORDER_WIDTH + 4 || midY < b.y0 + BORDER_WIDTH - 4 || midY > b.y1 - BORDER_WIDTH + 4) continue;

        if (streamed.has(cIdx)) {
          const val = streamed.get(cIdx);
          streamed.delete(cIdx);
          streamed.set(cIdx, val);
          continue;
        }
        const frameCap = (zone._exitGraceFrames && zone._exitGraceFrames > 0) ? 2 : 5;
        if (generatedThisFrame >= frameCap) continue;
        generatedThisFrame++;

        const list = [];
        const step = (rk === 'PYRAMID' || rk === 'CYBER') ? 6 : 5;
        const densityKeep = (rk === 'WOODS' || rk === 'MEADOW' || rk === 'FROST') ? 0.78 : 0.64;
        const xStart = cx * CHUNK_SIZE;
        const yStart = cy * CHUNK_SIZE;

        for (let lx = 1, rowIdx = 0; lx < CHUNK_SIZE; lx += step, rowIdx++) {
          const stagger = (rowIdx & 1) ? 2 : 0;
          for (let ly = 1 + stagger; ly < CHUNK_SIZE; ly += step) {
            const jx = Math.floor((h2(xStart + lx, yStart + ly, seed + 11) - 0.5) * 2);
            const jy = Math.floor((h2(xStart + lx, yStart + ly, seed + 12) - 0.5) * 2);
            const gx = xStart + lx + jx;
            const gy = yStart + ly + jy;
            if (gx < b.x0 + BORDER_WIDTH + 2 || gy < b.y0 + BORDER_WIDTH + 2 || gx >= b.x1 - BORDER_WIDTH - 2 || gy >= b.y1 - BORDER_WIDTH - 2) continue;
            if (Math.hypot(gx - tc.gx, gy - tc.gy) < coreR) continue;
            if (Math.hypot(gx - rc.gx, gy - rc.gy) < 62) continue;

            // Keep Event Zone clearings open!
            let inEv = false;
            for (let ei = 0; ei < evList.length; ei++) {
              if (Math.hypot(gx - evList[ei].gx, gy - evList[ei].gy) < (evList[ei].clearR || 14) + 3) { inEv = true; break; }
            }
            if (inEv) continue;

            const tIdx = gx * N + gy;
            if ((zone.flags[tIdx] & 1) === 0) continue;
            if (roadSet.has(zone.tiles[tIdx])) continue;
            if (zone._roadMask && zone._roadMask[tIdx]) continue;
            if (roadSet.has(zone.tiles[(gx + 2) * N + gy]) || roadSet.has(zone.tiles[(gx - 2) * N + gy]) ||
                roadSet.has(zone.tiles[gx * N + (gy + 2)]) || roadSet.has(zone.tiles[gx * N + (gy - 2)])) continue;

            const key = `${gx},${gy}`;
            if (changes[key]) continue;

            // Organic glade clearings so players can run & fight freely between dense groves
            const grove = Math.sin(gx * 0.032 + seed) * Math.cos(gy * 0.028 - seed * 0.5);
            if (grove < -0.48) continue;

            const roll = h2(gx, gy, seed + 3);
            if (roll > densityKeep) continue;

            const kindRoll = h2(gx, gy, seed + 7);
            if (kindRoll < 0.72 && treePool.length) {
              const spr = treePool[Math.floor(h2(gx, gy, seed + 4) * treePool.length)];
              if (spr) list.push(makeProp(gx, gy, spr, { spriteKey: `tree_${rk}`, nameKey: `prop.tree.${rk}`, choppable: true, isBush: false, hp: 3, maxHp: 3, resourceId: dropId, dropId, dropQty: 2 }));
            } else if (kindRoll < 0.90 && bushPool.length) {
              const spr = bushPool[Math.floor(h2(gx, gy, seed + 5) * bushPool.length)];
              if (spr) list.push(makeProp(gx, gy, spr, { spriteKey: `bush_${rk}`, nameKey: `prop.bush.${rk}`, choppable: true, isBush: true, hp: 10, maxHp: 10, resourceId: 'stick', dropId: 'stick', dropQty: 1 }));
            } else if (rockPool.length) {
              const spr = rockPool[Math.floor(h2(gx, gy, seed + 6) * rockPool.length)];
              if (spr) list.push(makeProp(gx, gy, spr, { spriteKey: `rock_${rk}`, nameKey: `prop.rock.${rk}`, choppable: false }));
            }
          }
        }

        const baseList = zone.propChunks[cIdx] ? zone.propChunks[cIdx].filter((p) => !p.isStreamed) : [];
        zone.propChunks[cIdx] = baseList.concat(list);
        streamed.set(cIdx, true);

        if (streamed.size > MAX_STREAMED_CHUNKS) {
          const oldestIdx = streamed.keys().next().value;
          streamed.delete(oldestIdx);
          if (zone.propChunks[oldestIdx]) {
            zone.propChunks[oldestIdx] = zone.propChunks[oldestIdx].filter((p) => !p.isStreamed);
          }
        }
      }
    }
  }

  // =========================================================================
  // 3. BORDER COLLISION PUSHBACK (RECTANGULAR BOUNDS)
  // =========================================================================
  function enforceBorderBounds(zone, hero, showToast) {
    if (!zone || zone.isCave || zone.isInterior || !hero) return;
    const b = getBounds(zone);
    const minX = b.x0 + BORDER_WIDTH + 0.6;
    const maxX = b.x1 - BORDER_WIDTH - 1.6;
    const minY = b.y0 + BORDER_WIDTH + 0.6;
    const maxY = b.y1 - BORDER_WIDTH - 1.6;
    let touched = false;
    const rk = zone.regionKey || zone.key;
    const push = (rk === 'PYRAMID') ? 0.45 : 0.12;

    if (hero.gx < minX) { hero.gx = minX + push; touched = true; }
    else if (hero.gx > maxX) { hero.gx = maxX - push; touched = true; }
    if (hero.gy < minY) { hero.gy = minY + push; touched = true; }
    else if (hero.gy > maxY) { hero.gy = maxY - push; touched = true; }

    if (touched && showToast) {
      const now = performance.now();
      if (now - lastEdgeToastAt > 4500) {
        lastEdgeToastAt = now;
        const lang = (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
        const m = BORDER_MSG[rk] || BORDER_MSG.MEADOW;
        showToast(lang === 'en' ? '⛰ World Frontier' : '⛰ Biên Giới Thế Giới', m[lang] || m.vi);
      }
    }
  }

  // =========================================================================
  // 4. 4-EDGE SEALED RECTANGULAR WORLD BORDERS (3 STAGGERED ROWS!)
  // =========================================================================
  const BORDER_BASE_COLOR = {
    MEADOW:  '#1d2b22',
    WOODS:   '#13221a',
    CYBER:   '#0f0d1f',
    PYRAMID: '#3b2618',
    FROST:   '#1c2b3d',
    FOUNDRY: '#211415'
  };

  function getBorderPair(rk) {
    const rc = ROYAL_CITADEL_POS[rk] || ROYAL_CITADEL_POS.MEADOW;
    const bmap = window.GAME_ASSETS && window.GAME_ASSETS.borders;
    if (!bmap) return null;
    const s1 = bmap[`border_${rc.borderKey}_1`];
    const s2 = bmap[`border_${rc.borderKey}_2`];
    const out = [];
    if (s1 && s1.img) out.push(s1.img);
    if (s2 && s2.img) out.push(s2.img);
    return out.length ? out : null;
  }

  function renderBorderBase(ctx, zone, gridToWorld, getGroundScreenY, LAND_ELEV, visBounds) {
    if (!zone || zone.isCave || zone.isInterior) return;
    const b = getBounds(zone);
    const rk = zone.regionKey || zone.key;
    const minGX = visBounds ? Math.floor(visBounds.minVisGX) - 18 : b.x0;
    const maxGX = visBounds ? Math.ceil(visBounds.maxVisGX) + 18 : b.x1 - 1;
    const minGY = visBounds ? Math.floor(visBounds.minVisGY) - 18 : b.y0;
    const maxGY = visBounds ? Math.ceil(visBounds.maxVisGY) + 18 : b.y1 - 1;

    const touchesEdge =
      minGX <= b.x0 + BORDER_WIDTH + 6 || maxGX >= b.x1 - BORDER_WIDTH - 6 ||
      minGY <= b.y0 + BORDER_WIDTH + 6 || maxGY >= b.y1 - BORDER_WIDTH - 6;
    if (!touchesEdge) return;

    const pad = 28;
    const fillStrip = (gx0, gy0, gx1, gy1) => {
      const p0 = gridToWorld(gx0, gy0), y0 = getGroundScreenY(gx0, gy0, LAND_ELEV, 0);
      const p1 = gridToWorld(gx1, gy0), y1 = getGroundScreenY(gx1, gy0, LAND_ELEV, 0);
      const p2 = gridToWorld(gx1, gy1), y2 = getGroundScreenY(gx1, gy1, LAND_ELEV, 0);
      const p3 = gridToWorld(gx0, gy1), y3 = getGroundScreenY(gx0, gy1, LAND_ELEV, 0);
      ctx.beginPath();
      ctx.moveTo(p0.wx, y0); ctx.lineTo(p1.wx, y1); ctx.lineTo(p2.wx, y2); ctx.lineTo(p3.wx, y3);
      ctx.closePath();
      ctx.fill();
    };

    ctx.save();
    ctx.fillStyle = BORDER_BASE_COLOR[rk] || '#16132b';
    if (minGY <= b.y0 + BORDER_WIDTH + 6) {
      fillStrip(Math.max(b.x0 - pad, minGX - pad), b.y0 - pad, Math.min(b.x1 + pad, maxGX + pad), b.y0 + BORDER_WIDTH + 2);
    }
    if (maxGY >= b.y1 - BORDER_WIDTH - 6) {
      fillStrip(Math.max(b.x0 - pad, minGX - pad), b.y1 - BORDER_WIDTH - 2, Math.min(b.x1 + pad, maxGX + pad), b.y1 + pad);
    }
    if (minGX <= b.x0 + BORDER_WIDTH + 6) {
      fillStrip(b.x0 - pad, Math.max(b.y0 - pad, minGY - pad), b.x0 + BORDER_WIDTH + 2, Math.min(b.y1 + pad, maxGY + pad));
    }
    if (maxGX >= b.x1 - BORDER_WIDTH - 6) {
      fillStrip(b.x1 - BORDER_WIDTH - 2, Math.max(b.y0 - pad, minGY - pad), b.x1 + pad, Math.min(b.y1 + pad, maxGY + pad));
    }
    ctx.restore();
  }

  function collectBorderDrawables(drawList, ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, visBounds) {
    if (!zone || zone.isCave || zone.isInterior || !drawList) return;
    const b = getBounds(zone);
    const rk = zone.regionKey || zone.key;
    const padTiles = 26;

    const minGX = visBounds ? Math.max(b.x0 - 4, Math.floor(visBounds.minVisGX) - padTiles) : Math.max(b.x0 - 4, Math.floor(hero.gx - 56));
    const maxGX = visBounds ? Math.min(b.x1 + 4, Math.ceil(visBounds.maxVisGX) + padTiles) : Math.min(b.x1 + 4, Math.ceil(hero.gx + 56));
    const minGY = visBounds ? Math.max(b.y0 - 4, Math.floor(visBounds.minVisGY) - padTiles) : Math.max(b.y0 - 4, Math.floor(hero.gy - 56));
    const maxGY = visBounds ? Math.min(b.y1 + 4, Math.ceil(visBounds.maxVisGY) + padTiles) : Math.min(b.y1 + 4, Math.ceil(hero.gy + 56));

    const touchesEdge =
      minGX <= b.x0 + BORDER_WIDTH + 6 || maxGX >= b.x1 - BORDER_WIDTH - 6 ||
      minGY <= b.y0 + BORDER_WIDTH + 6 || maxGY >= b.y1 - BORDER_WIDTH - 6;
    if (!touchesEdge) return;

    const pair = getBorderPair(rk);
    if (!pair) return;

    const seed = biomeSeed(rk);
    const step = 5;
    const targetW = 248;
    const seen = collectBorderDrawables._seen || (collectBorderDrawables._seen = new Set());
    seen.clear();

    const pushStamp = (gx, gy, depthRow) => {
      const k = `${gx},${gy}`;
      if (seen.has(k)) return;
      seen.add(k);
      const hv = h2(gx, gy, seed + depthRow * 97);
      const img = pair[(Math.abs(gx * 3 + gy * 7 + depthRow) + (hv > 0.5 ? 1 : 0)) % pair.length];
      const flipX = hv > 0.5;
      const sc = (targetW / img.width) * (depthRow === 2 ? 1.08 : (depthRow === 1 ? 1.0 : 0.94));
      const dw = Math.round(img.width * sc);
      const dh = Math.round(img.height * sc);

      drawList.push({
        depth: (gx + gy) * 8 + 1.0,
        draw: () => {
          const w = gridToWorld(gx, gy);
          const sy = getGroundScreenY(gx, gy, LAND_ELEV, 0);
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(w.wx), Math.round(sy + 34));
          if (flipX) ctx.scale(-1, 1);
          ctx.drawImage(img, -Math.round(dw / 2), -dh, dw, dh);
          ctx.restore();
        }
      });
    };

    const rowOffsets = [1, 6, 12];

    if (minGX <= b.x0 + BORDER_WIDTH + 6) {
      const gStart = Math.floor(Math.max(b.y0 - 2, minGY) / step) * step;
      const gEnd = Math.min(b.y1 + 2, maxGY);
      for (let d = 0; d < 3; d++) {
        const gx = b.x0 + BORDER_WIDTH - rowOffsets[d];
        const stag = (d % 2) * 2;
        for (let gy = gStart; gy <= gEnd; gy += step) pushStamp(gx, gy + stag, d);
      }
    }
    if (maxGX >= b.x1 - BORDER_WIDTH - 6) {
      const gStart = Math.floor(Math.max(b.y0 - 2, minGY) / step) * step;
      const gEnd = Math.min(b.y1 + 2, maxGY);
      for (let d = 0; d < 3; d++) {
        const gx = b.x1 - BORDER_WIDTH + rowOffsets[d];
        const stag = (d % 2) * 2;
        for (let gy = gStart; gy <= gEnd; gy += step) pushStamp(gx, gy + stag, d);
      }
    }
    if (minGY <= b.y0 + BORDER_WIDTH + 6) {
      const gStart = Math.floor(Math.max(b.x0 - 2, minGX) / step) * step;
      const gEnd = Math.min(b.x1 + 2, maxGX);
      for (let d = 0; d < 3; d++) {
        const gy = b.y0 + BORDER_WIDTH - rowOffsets[d];
        const stag = (d % 2) * 2;
        for (let gx = gStart; gx <= gEnd; gx += step) pushStamp(gx + stag, gy, d);
      }
    }
    if (maxGY >= b.y1 - BORDER_WIDTH - 6) {
      const gStart = Math.floor(Math.max(b.x0 - 2, minGX) / step) * step;
      const gEnd = Math.min(b.x1 + 2, maxGX);
      for (let d = 0; d < 3; d++) {
        const gy = b.y1 - BORDER_WIDTH + rowOffsets[d];
        const stag = (d % 2) * 2;
        for (let gx = gStart; gx <= gEnd; gx += step) pushStamp(gx + stag, gy, d);
      }
    }
  }

  function renderWorld() {}

  window.WORLD_BORDERS = {
    WORLD_SIZE,
    BORDER_WIDTH,
    RECT_BOUNDS,
    TOWN_CENTER,
    ROYAL_CITADEL_POS,
    getBounds,
    getHighwayX,
    stampBorderAndSanctum,
    ensureWildernessChunks,
    recordChop,
    enforceBorderBounds,
    renderBorderBase,
    collectBorderDrawables,
    renderWorld
  };
})();
