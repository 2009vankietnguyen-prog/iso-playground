(() => {
  'use strict';

  /**
   * WORLD BORDERS (12 BANANA SPRITES), ROYAL CITADEL POSITIONS & DENSE 60 FPS LAZY STREAMING
   * - All 6 worlds are 640x640 tiles (~20,480 x 20,480 world px).
   * - Camera-wide Lazy Chunk Streaming (camera bounds +/- 3 chunks, LRU 360, dense step-3 forest).
   * - Eliminates ALL Farland water/ellipse artifacts outside the town core.
   * - Replaces procedural borders with all 12 pre-sliced Banana sprites (border_*_1/2) in 2 staggered Y-sorted layers.
   * - Relocates Boss Sanctum directly into each biome's Royal Mega Landmark Plaza near the N/NE border.
   */

  const WORLD_SIZE = 640;
  const BORDER_WIDTH = 16;
  const MAX_STREAMED_CHUNKS = 360; // Large LRU prevents thrashing even at max zoom-out!

  // Colossal Boss Fortresses relocated to the outer map edge (North / NE, ~30-40 tiles inside mountain border!)
  const ROYAL_CITADEL_POS = {
    MEADOW:  { gx: 320, gy: 82,  vi: 'Pháo Đài Thảo Nguyên',  en: 'Meadow Boss Fortress',    col: '#ffe082', borderKey: 'meadow' },
    WOODS:   { gx: 320, gy: 82,  vi: 'Đại Thụ Cổ Boss',       en: 'World Tree Boss Sanctum', col: '#6ef28a', borderKey: 'woods' },
    CYBER:   { gx: 530, gy: 86,  vi: 'Pháo Đài Neon Spire',   en: 'Neon Spire Boss Citadel', col: '#38f8ff', borderKey: 'neon' },
    PYRAMID: { gx: 112, gy: 86,  vi: 'Đại Kim Tự Tháp Boss',  en: 'Sunken Pyramid Fortress', col: '#ffc857', borderKey: 'desert' },
    FROST:   { gx: 320, gy: 82,  vi: 'Pháo Đài Băng Giá',     en: 'Frost Boss Citadel',      col: '#7ce8ff', borderKey: 'frost' },
    FOUNDRY: { gx: 530, gy: 86,  vi: 'Pháo Đài Lò Cao',       en: 'Iron Foundry Fortress',   col: '#ff7b3b', borderKey: 'foundry' }
  };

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

  // =========================================================================
  // 1. STAMP BORDER BELT, CLEAN FARLAND WATER & LINK BOSS SANCTUM TO CITADEL
  // =========================================================================
  function stampBorderAndSanctum(zone, T) {
    if (!zone || zone.isCave || zone.isInterior) return;
    const N = zone.size;
    const C = Math.floor(N / 2);
    const rk = zone.regionKey || zone.key;
    const coreR = (rk === 'MEADOW') ? 168 : 132;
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
    // Boss Sanctum sits on the grand paved approach plaza right in front of the outer Boss Fortress SW gate!
    zone.bossSanctum = { gx: bossDoorGx, gy: bossDoorGy + 6, vi: rc.vi, en: rc.en, col: rc.col, rk };
    for (let ox = -2; ox <= 2; ox++) {
      for (let oy = -2; oy <= 2; oy++) {
        const bx = zone.bossSanctum.gx + ox, by = zone.bossSanctum.gy + oy;
        if (bx >= BORDER_WIDTH && by >= BORDER_WIDTH && bx < N - BORDER_WIDTH && by < N - BORDER_WIDTH) {
          zone.flags[bx * N + by] |= 1;
          if (zone.blockCount) zone.blockCount[bx * N + by] = 0;
        }
      }
    }

    for (let x = 0; x < N; x++) {
      const row = x * N;
      const inEdgeX = (x < BORDER_WIDTH || x >= N - BORDER_WIDTH);
      for (let y = 0; y < N; y++) {
        const idx = row + y;
        const inEdge = inEdgeX || (y < BORDER_WIDTH || y >= N - BORDER_WIDTH);
        if (inEdge) {
          zone.tiles[idx] = borderTile;
          zone.flags[idx] = zone.flags[idx] & ~1; // Unwalkable solid border belt
          continue;
        }
        const cur = zone.tiles[idx];
        const distC = Math.hypot(x - C, y - C);
        // Clean ALL Farland VOID or stray outer liquid rectangles outside the inner town core!
        const isStrayOuterLiquid = (distC > coreR) && (cur === T.WATER_CLEAR || cur === T.CYBER_WATER || cur === T.LAVA);
        if (cur === T.VOID || isStrayOuterLiquid) {
          if (!roadSet.has(cur)) {
            zone.tiles[idx] = baseTile;
            const v = ((x * 7 + y * 13) & 3);
            zone.flags[idx] = 1 | (v << 1) | (1 << 3);
          }
        }
      }
    }

    if (!zone.sparseChanges) zone.sparseChanges = Object.create(null);
    if (!zone._streamedChunks) zone._streamedChunks = new Map();

    // Sunken Pyramid cleanup: strip any stray desert_stairs / ramp props cluttering the flat desert floor!
    if (rk === 'PYRAMID') {
      if (zone.rampMap) zone.rampMap.fill(0);
      if (Array.isArray(zone.propChunks)) {
        for (let ci = 0; ci < zone.propChunks.length; ci++) {
          const ch = zone.propChunks[ci];
          if (!ch || !ch.length) continue;
          zone.propChunks[ci] = ch.filter((p) => p && p.terrainDesertKey !== 'desert_stairs' && p.key !== 'desert_stairs');
        }
      }
    }

    // Carve clean, obstacle-free 5-tile-wide Grand Royal Avenue from Town North Gate -> Outer Boss Fortress SW Gate!
    const lmEnt = zone.enterables && zone.enterables.find((e) => e.poiType === 'landmark');
    if (lmEnt) {
      const roadTile =
        rk === 'CYBER' ? T.ROAD_CYBER :
        rk === 'PYRAMID' ? T.SAND_BRICK :
        rk === 'FOUNDRY' ? (T.RAIL_FLOOR || T.IRON_BRIDGE) :
        rk === 'FROST' ? T.STONE_PLAZA :
        rk === 'WOODS' ? T.DIRT_PATH : T.STONE_PLAZA;
      const inSolidLm = (gx, gy) => {
        if (!lmSpec || !lmSpec.solidBoxes) return false;
        const dx = gx - rc.gx, dy = gy - rc.gy;
        return lmSpec.solidBoxes.some((b) => dx >= b.x0 && dx <= b.x1 && dy >= b.y0 && dy <= b.y1);
      };
      const carveSeg = (x0, y0, x1, y1) => {
        const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2;
        for (let s = 0; s <= steps; s++) {
          const t = steps === 0 ? 0 : s / steps;
          const rx = Math.round(x0 + (x1 - x0) * t);
          const ry = Math.round(y0 + (y1 - y0) * t);
          for (let dx = -2; dx <= 2; dx++) {
            for (let dy = -2; dy <= 2; dy++) {
              const gx = rx + dx, gy = ry + dy;
              if (gx < BORDER_WIDTH + 1 || gy < BORDER_WIDTH + 1 || gx >= N - BORDER_WIDTH - 1 || gy >= N - BORDER_WIDTH - 1) continue;
              if (inSolidLm(gx, gy) && Math.hypot(gx - lmEnt.gx, gy - lmEnt.gy) > 2) continue;
              const idx = gx * N + gy;
              zone.tiles[idx] = roadTile;
              zone.flags[idx] = 1 | (0 << 1) | (2 << 3);
              if (zone.blockCount) zone.blockCount[idx] = 0;
              if (zone._roadMask) zone._roadMask[idx] = 1;
            }
          }
        }
      };
      // Paved Boss Approach Forecourt directly in front of the 3-tile SW gate
      for (let ox = -14; ox <= 14; ox++) {
        for (let oy = 0; oy <= 18; oy++) {
          const gx = lmEnt.gx + ox, gy = lmEnt.gy + oy;
          if (gx < BORDER_WIDTH + 1 || gy < BORDER_WIDTH + 1 || gx >= N - BORDER_WIDTH - 1 || gy >= N - BORDER_WIDTH - 1) continue;
          if (inSolidLm(gx, gy)) continue;
          const idx = gx * N + gy;
          zone.tiles[idx] = roadTile;
          zone.flags[idx] = 1 | (0 << 1) | (2 << 3);
          if (zone.blockCount) zone.blockCount[idx] = 0;
        }
      }
      // Straight 5-tile Royal Avenue from Town North/NE/NW Edge -> Boss Approach Point -> Boss SW Gate!
      const appX = lmEnt.gx;
      const appY = lmEnt.gy + 16;
      if (rc.gx > C + 60) {
        // NE Boss Fortress: go East along C-66/NE corridor then straight North to Boss Approach
        const startX = C + 82, startY = C - 66;
        carveSeg(startX, startY, appX, startY);
        carveSeg(appX, startY, appX, appY);
      } else if (rc.gx < C - 60) {
        // NW Boss Fortress (Sunken Pyramid): go West from West Town Gate then straight North to Boss Approach
        const startX = C - 82, startY = C;
        carveSeg(startX, startY, appX, startY);
        carveSeg(appX, startY, appX, appY);
      } else {
        // North Boss Fortress: straight North from Town North Gate -> shift gently to SW gate X -> straight into SW gate
        const startX = C, startY = C - 82;
        const elbowY = Math.round((startY + appY) * 0.5);
        carveSeg(startX, startY, startX, elbowY);
        carveSeg(startX, elbowY, appX, elbowY);
        carveSeg(appX, elbowY, appX, appY);
      }
      carveSeg(appX, appY, lmEnt.gx, lmEnt.gy);
      // Clear any choppable trees/bushes that happened to be placed inside the new 5-tile Grand Royal Avenue or Boss Forecourt
      if (Array.isArray(zone.propChunks)) {
        for (let ci = 0; ci < zone.propChunks.length; ci++) {
          const ch = zone.propChunks[ci];
          if (!ch || !ch.length) continue;
          zone.propChunks[ci] = ch.filter((p) => {
            if (!p || !p.choppable) return true;
            const idx = p.gx * N + p.gy;
            if (zone._roadMask && zone._roadMask[idx]) return false;
            if (Math.hypot(p.gx - rc.gx, p.gy - rc.gy) < 56) return false;
            if (Math.hypot(p.gx - lmEnt.gx, p.gy - (lmEnt.gy + 8)) < 18) return false;
            return true;
          });
        }
      }
    }
  }

  // =========================================================================
  // 2. CAMERA-WIDE DENSE LAZY CHUNK STREAMING (Zero Farland, Locked 60 FPS!)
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
    const C = Math.floor(N / 2);
    const rk = zone.regionKey || zone.key;
    const seed = biomeSeed(rk);
    const coreR = zone._coreRadius || 134;
    const zChunks = zone.chunkCount || Math.ceil(N / CHUNK_SIZE);
    const streamed = zone._streamedChunks || (zone._streamedChunks = new Map());
    const changes = zone.sparseChanges || (zone.sparseChanges = Object.create(null));
    const rc = ROYAL_CITADEL_POS[rk] || ROYAL_CITADEL_POS.MEADOW;

    const pickValid = (arr) => Array.isArray(arr) ? arr.filter((s) => s && s.width > 0 && s.height > 0) : (arr && arr.width > 0 ? [arr] : []);
    const rawTrees =
      (SPRITES && SPRITES.biomeTrees && SPRITES.biomeTrees[rk] && SPRITES.biomeTrees[rk].length) ? SPRITES.biomeTrees[rk] :
      rk === 'FROST' ? SPRITES.snowPine :
      rk === 'PYRAMID' ? SPRITES.palm :
      rk === 'CYBER' ? SPRITES.holoTree :
      rk === 'FOUNDRY' ? (SPRITES.foundryTrees || SPRITES.charredTree) : SPRITES.tree;
    const treePool = pickValid(rawTrees).length ? pickValid(rawTrees) : pickValid(SPRITES && SPRITES.tree);
    const stumpSpr = (SPRITES && SPRITES.biomeStumps && SPRITES.biomeStumps[rk]) || SPRITES.stumpWood;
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
      rk === 'WOODS' ? 'oak_wood' :
      rk === 'FROST' ? 'frost_pine' :
      rk === 'PYRAMID' ? 'palm_wood' :
      rk === 'CYBER' ? 'holo_timber' :
      rk === 'FOUNDRY' ? 'charred_wood' : 'oak_wood';

    // Pad camera chunk bounds by +/- 2 chunks (tight culling, smooth edge streaming)
    const cx0 = Math.max(0, cMinX - 2);
    const cx1 = Math.min(zChunks - 1, cMaxX + 2);
    const cy0 = Math.max(0, cMinY - 2);
    const cy1 = Math.min(zChunks - 1, cMaxY + 2);

    let generatedThisFrame = 0;
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cy = cy0; cy <= cy1; cy++) {
        const cIdx = cx * zChunks + cy;
        const midX = cx * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        const midY = cy * CHUNK_SIZE + CHUNK_SIZE * 0.5;
        if (Math.hypot(midX - C, midY - C) < coreR - 10) continue;
        if (midX < BORDER_WIDTH - 4 || midX > N - BORDER_WIDTH + 4 || midY < BORDER_WIDTH - 4 || midY > N - BORDER_WIDTH + 4) continue;

        if (streamed.has(cIdx)) {
          const val = streamed.get(cIdx);
          streamed.delete(cIdx);
          streamed.set(cIdx, val);
          continue;
        }
        if (generatedThisFrame >= 4) continue;
        generatedThisFrame++;

        const list = [];
        // Staggered step-5/6 forest grid (~60% fewer draw calls, paired with 1.3x tree canopy scale)
        const step = (rk === 'PYRAMID' || rk === 'CYBER') ? 6 : 5;
        const densityKeep = (rk === 'WOODS' || rk === 'MEADOW' || rk === 'FROST') ? 0.78 : 0.62;
        const xStart = cx * CHUNK_SIZE;
        const yStart = cy * CHUNK_SIZE;

        for (let lx = 1, rowIdx = 0; lx < CHUNK_SIZE; lx += step, rowIdx++) {
          const stagger = (rowIdx & 1) ? 2 : 0;
          for (let ly = 1 + stagger; ly < CHUNK_SIZE; ly += step) {
            const jx = Math.floor((h2(xStart + lx, yStart + ly, seed + 11) - 0.5) * 2);
            const jy = Math.floor((h2(xStart + lx, yStart + ly, seed + 12) - 0.5) * 2);
            const gx = xStart + lx + jx;
            const gy = yStart + ly + jy;
            if (gx < BORDER_WIDTH + 2 || gy < BORDER_WIDTH + 2 || gx >= N - BORDER_WIDTH - 2 || gy >= N - BORDER_WIDTH - 2) continue;
            if (Math.hypot(gx - C, gy - C) < coreR) continue;
            // Keep Colossal Outer Boss Fortress Plaza & approach clear
            if (Math.hypot(gx - rc.gx, gy - rc.gy) < 60) continue;

            const tIdx = gx * N + gy;
            if ((zone.flags[tIdx] & 1) === 0) continue;
            // Never plant trees on Royal Avenues or stone plazas!
            if (roadSet.has(zone.tiles[tIdx])) continue;
            // Check 1-tile road shoulder clearance so avenues stay wide & crisp
            if (roadSet.has(zone.tiles[(gx + 2) * N + gy]) || roadSet.has(zone.tiles[(gx - 2) * N + gy]) ||
                roadSet.has(zone.tiles[gx * N + (gy + 2)]) || roadSet.has(zone.tiles[gx * N + (gy - 2)])) continue;

            const key = `${gx},${gy}`;
            if (changes[key]) continue;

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
  // 3. BORDER COLLISION PUSHBACK + BILINGUAL TOAST
  // =========================================================================
  function enforceBorderBounds(zone, hero, showToast) {
    if (!zone || zone.isCave || zone.isInterior || !hero) return;
    const N = zone.size;
    const minB = BORDER_WIDTH + 0.6;
    const maxB = N - BORDER_WIDTH - 1.6;
    let touched = false;
    const rk = zone.regionKey || zone.key;
    const push = (rk === 'PYRAMID') ? 0.45 : 0.12;

    if (hero.gx < minB) { hero.gx = minB + push; touched = true; }
    else if (hero.gx > maxB) { hero.gx = maxB - push; touched = true; }
    if (hero.gy < minB) { hero.gy = minB + push; touched = true; }
    else if (hero.gy > maxB) { hero.gy = maxB - push; touched = true; }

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
  // 4. 4-EDGE SEALED + 4-CORNER Y-SORTED WORLD BORDERS (3 STAGGERED ROWS!)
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

  // Draw a solid biome-colored dark stone/mist foundation apron beneath the 4 border edges
  // so SW / SE / NW / NE & all 4 corners NEVER expose empty sky/void!
  function renderBorderBase(ctx, zone, gridToWorld, getGroundScreenY, LAND_ELEV, visBounds) {
    if (!zone || zone.isCave || zone.isInterior) return;
    const N = zone.size;
    const rk = zone.regionKey || zone.key;
    const minGX = visBounds ? Math.floor(visBounds.minVisGX) - 18 : 0;
    const maxGX = visBounds ? Math.ceil(visBounds.maxVisGX) + 18 : N - 1;
    const minGY = visBounds ? Math.floor(visBounds.minVisGY) - 18 : 0;
    const maxGY = visBounds ? Math.ceil(visBounds.maxVisGY) + 18 : N - 1;

    const touchesEdge =
      minGX <= BORDER_WIDTH + 6 || maxGX >= N - BORDER_WIDTH - 6 ||
      minGY <= BORDER_WIDTH + 6 || maxGY >= N - BORDER_WIDTH - 6;
    if (!touchesEdge) return;

    const pad = 28; // Outer apron extending 28 tiles beyond map edge -> zero void gap!
    const fillStrip = (gx0, gy0, gx1, gy1) => {
      const p0 = gridToWorld(gx0, gy0), y0 = getGroundScreenY(gx0, gy0, LAND_ELEV, 0);
      const p1 = gridToWorld(gx1, gy0), y1 = getGroundScreenY(gx1, gy0, LAND_ELEV, 0);
      const p2 = gridToWorld(gx1, gy1), y2 = getGroundScreenY(gx1, gy1, LAND_ELEV, 0);
      const p3 = gridToWorld(gx0, gy1), y3 = getGroundScreenY(gx0, gy1, LAND_ELEV, 0);
      ctx.beginPath();
      ctx.moveTo(p0.wx, y0);
      ctx.lineTo(p1.wx, y1);
      ctx.lineTo(p2.wx, y2);
      ctx.lineTo(p3.wx, y3);
      ctx.closePath();
      ctx.fill();
    };

    ctx.save();
    ctx.fillStyle = BORDER_BASE_COLOR[rk] || '#16132b';
    // NW top-left edge (gy <= BORDER_WIDTH)
    if (minGY <= BORDER_WIDTH + 6) {
      fillStrip(Math.max(-pad, minGX - pad), -pad, Math.min(N + pad, maxGX + pad), BORDER_WIDTH + 2);
    }
    // SE bottom-right edge (gy >= N - BORDER_WIDTH)
    if (maxGY >= N - BORDER_WIDTH - 6) {
      fillStrip(Math.max(-pad, minGX - pad), N - BORDER_WIDTH - 2, Math.min(N + pad, maxGX + pad), N + pad);
    }
    // SW bottom-left edge (gx <= BORDER_WIDTH)
    if (minGX <= BORDER_WIDTH + 6) {
      fillStrip(-pad, Math.max(-pad, minGY - pad), BORDER_WIDTH + 2, Math.min(N + pad, maxGY + pad));
    }
    // NE top-right edge (gx >= N - BORDER_WIDTH)
    if (maxGX >= N - BORDER_WIDTH - 6) {
      fillStrip(N - BORDER_WIDTH - 2, Math.max(-pad, minGY - pad), N + pad, Math.min(N + pad, maxGY + pad));
    }
    ctx.restore();
  }

  /**
   * Collect all visible 3-row staggered border sprites (all 4 edges + 4 corners,
   * culled to camera bounds + ~400px margin) and push into the main Y-sort drawList!
   */
  function collectBorderDrawables(drawList, ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, visBounds) {
    if (!zone || zone.isCave || zone.isInterior || !drawList) return;
    const N = zone.size;
    const rk = zone.regionKey || zone.key;
    const padTiles = 26; // ~416px world margin beyond screen edge

    const minGX = visBounds ? Math.max(-4, Math.floor(visBounds.minVisGX) - padTiles) : Math.max(-4, Math.floor(hero.gx - 56));
    const maxGX = visBounds ? Math.min(N + 4, Math.ceil(visBounds.maxVisGX) + padTiles) : Math.min(N + 4, Math.ceil(hero.gx + 56));
    const minGY = visBounds ? Math.max(-4, Math.floor(visBounds.minVisGY) - padTiles) : Math.max(-4, Math.floor(hero.gy - 56));
    const maxGY = visBounds ? Math.min(N + 4, Math.ceil(visBounds.maxVisGY) + padTiles) : Math.min(N + 4, Math.ceil(hero.gy + 56));

    const touchesEdge =
      minGX <= BORDER_WIDTH + 6 || maxGX >= N - BORDER_WIDTH - 6 ||
      minGY <= BORDER_WIDTH + 6 || maxGY >= N - BORDER_WIDTH - 6;
    if (!touchesEdge) return;

    const pair = getBorderPair(rk);
    if (!pair) return;

    const seed = biomeSeed(rk);
    const step = 5; // Tight 5-tile step along each edge for 100% sealed wall!
    const targetW = 248;
    const seen = new Set();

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

    // 3 staggered rows (depth = 0 inner, 1 mid, 2 outer) on ALL 4 EDGES + 4 CORNERS
    const rowOffsets = [1, 6, 12];

    // 1) SW Edge (gx = 0..BORDER_WIDTH)
    if (minGX <= BORDER_WIDTH + 6) {
      const gStart = Math.floor(Math.max(-2, minGY) / step) * step;
      const gEnd = Math.min(N + 2, maxGY);
      for (let d = 0; d < 3; d++) {
        const gx = BORDER_WIDTH - rowOffsets[d];
        const stag = (d % 2) * 2;
        for (let gy = gStart; gy <= gEnd; gy += step) pushStamp(gx, gy + stag, d);
      }
    }

    // 2) NE Edge (gx = N - BORDER_WIDTH..N)
    if (maxGX >= N - BORDER_WIDTH - 6) {
      const gStart = Math.floor(Math.max(-2, minGY) / step) * step;
      const gEnd = Math.min(N + 2, maxGY);
      for (let d = 0; d < 3; d++) {
        const gx = N - BORDER_WIDTH + rowOffsets[d];
        const stag = (d % 2) * 2;
        for (let gy = gStart; gy <= gEnd; gy += step) pushStamp(gx, gy + stag, d);
      }
    }

    // 3) NW Edge (gy = 0..BORDER_WIDTH)
    if (minGY <= BORDER_WIDTH + 6) {
      const gStart = Math.floor(Math.max(-2, minGX) / step) * step;
      const gEnd = Math.min(N + 2, maxGX);
      for (let d = 0; d < 3; d++) {
        const gy = BORDER_WIDTH - rowOffsets[d];
        const stag = (d % 2) * 2;
        for (let gx = gStart; gx <= gEnd; gx += step) pushStamp(gx + stag, gy, d);
      }
    }

    // 4) SE Edge (gy = N - BORDER_WIDTH..N)
    if (maxGY >= N - BORDER_WIDTH - 6) {
      const gStart = Math.floor(Math.max(-2, minGX) / step) * step;
      const gEnd = Math.min(N + 2, maxGX);
      for (let d = 0; d < 3; d++) {
        const gy = N - BORDER_WIDTH + rowOffsets[d];
        const stag = (d % 2) * 2;
        for (let gx = gStart; gx <= gEnd; gx += step) pushStamp(gx + stag, gy, d);
      }
    }
  }

  // Fallback no-op when borders are submitted into the Y-sort drawList
  function renderWorld() {}

  window.WORLD_BORDERS = {
    WORLD_SIZE,
    BORDER_WIDTH,
    ROYAL_CITADEL_POS,
    stampBorderAndSanctum,
    ensureWildernessChunks,
    recordChop,
    enforceBorderBounds,
    renderBorderBase,
    collectBorderDrawables,
    renderWorld
  };
})();
