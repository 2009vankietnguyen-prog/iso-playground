(() => {
  'use strict';

  const ELEV_STEP = 14; // screenY = baseIsoY - elev * 14

  const CLIFF_PALETTES = {
    MEADOW:  { left1: '#7e6348', left2: '#634c36', right1: '#594433', right2: '#423125', rim: '#a5d975' },
    WOODS:   { left1: '#5c5448', left2: '#474237', right1: '#3c3830', right2: '#2b2822', rim: '#5eb862' },
    PYRAMID: { left1: '#c48d4f', left2: '#a67138', right1: '#8f5f2e', right2: '#6e4620', rim: '#f2cf88' },
    FROST:   { left1: '#7ab0d9', left2: '#5d91bd', right1: '#49749e', right2: '#33577a', rim: '#e8f8ff' },
    FOUNDRY: { left1: '#59484d', left2: '#423438', right1: '#36292d', right2: '#261b1e', rim: '#ff8a3d' },
    CYBER:   { left1: '#313254', left2: '#222340', right1: '#1a1b36', right2: '#111226', rim: '#5ef2ff' },
    CAVE:    { left1: '#3b3c4d', left2: '#2b2c3b', right1: '#232433', right2: '#171824', rim: '#6b7094' }
  };

  const CAVE_NAMES = {
    MEADOW:  ['Mossy Mine Shaft', 'Hilltop Grotto'],
    WOODS:   ['Rootbound Hollow', 'Luminous Spore Cavern'],
    PYRAMID: ['Sunken Pharaoh Tomb', 'Sandstone Catacombs'],
    FROST:   ['Glacier Crystal Cavern', 'Permafrost Vault'],
    FOUNDRY: ['Deep Magma Shaft', 'Abandoned Ore Tunnel'],
    CYBER:   ['Sub-Level 09 Metro', 'Undergrid Data Vault']
  };

  const CAVE_ASSET_KEY = {
    MEADOW:  'meadow',
    WOODS:   'woods',
    PYRAMID: 'desert',
    FROST:   'frost',
    FOUNDRY: 'foundry',
    CYBER:   'neon'
  };

  function getElev(zone, x, y) {
    return 0;
  }

  function isRamp(zone, x, y) {
    return false;
  }

  /**
   * Flat 100% terrain (elev === 0 everywhere) -> smooth unobstructed WASD & A* movement!
   */
  function canStepElevation(zone, fx, fy, tx, ty) {
    return true;
  }

  /**
   * Flat world elevation (elev = 0, ramp = 0 everywhere across all 6 biomes).
   */
  function buildElevationAndRamps(zone, regionKey, T, smoothNoise) {
    const N = zone.size;
    zone.elevMap = new Uint8Array(N * N);
    zone.rampMap = new Uint8Array(N * N);
    return;
    const C = Math.floor(N / 2);
    const elevMap = new Uint8Array(N * N);
    const rampMap = new Uint8Array(N * N);
    const tiles = zone.tiles;

    for (let x = 0; x < N; x++) {
      for (let y = 0; y < N; y++) {
        const idx = x * N + y;
        const tid = tiles[idx];
        if (tid === T.VOID) { elevMap[idx] = 0; continue; }

        const isLiq = tid === T.WATER_CLEAR || tid === T.CYBER_WATER || tid === T.LAVA;
        if (isLiq) { elevMap[idx] = 0; continue; }

        const dx = x - C, dy = y - C;
        const distC = Math.hypot(dx, dy);
        const R_EST = Math.round(N * 0.44375); // ~142 for 320x320
        const wr = window.WORLD_RINGS ? window.WORLD_RINGS.getWarpedRatio(x, y, C, R_EST, 1) : (distC / R_EST);

        // Keep Vòng 0 (Core) & Vòng 1 (Town) smooth at elev 1 so streets & town quarters never clip into cliffs
        if (wr < 0.42) {
          elevMap[idx] = 1;
          continue;
        }

        const n1 = smoothNoise(x * 0.035, y * 0.035, 11);
        const n2 = smoothNoise(x * 0.075, y * 0.075, 29);
        const h = n1 * 0.72 + n2 * 0.28;
        const inRing3 = wr >= 0.72;

        let e = 1;
        if (regionKey === 'MEADOW') {
          e = inRing3 ? (h > 0.56 ? 2 : (h < 0.26 ? 0 : 1)) : (h > 0.74 ? 2 : 1);
        } else if (regionKey === 'WOODS') {
          e = inRing3 ? (h > 0.66 ? 3 : (h > 0.40 ? 2 : 1)) : (h > 0.68 ? 2 : 1);
        } else if (regionKey === 'PYRAMID') {
          if (tid === T.OASIS_GRASS) e = 0;
          else e = inRing3 ? (h > 0.64 ? 3 : (h > 0.38 ? 2 : 1)) : (h > 0.72 ? 2 : 1);
        } else if (regionKey === 'FROST') {
          if (tid === T.ICE_SLIP) e = 0;
          else e = inRing3 ? (h > 0.62 ? 3 : (h > 0.36 ? 2 : 1)) : (h > 0.70 ? 2 : 1);
        } else if (regionKey === 'FOUNDRY') {
          e = inRing3 ? (h > 0.62 ? 3 : (h > 0.38 ? 2 : 1)) : (h > 0.72 ? 2 : 1);
        } else if (regionKey === 'CYBER') {
          const bx = Math.floor(x / 18), by = Math.floor(y / 18);
          const blockH = ((bx * 73 + by * 137) & 15) / 15;
          e = inRing3 ? (blockH > 0.62 ? 3 : 2) : (blockH > 0.72 ? 2 : 1);
        }
        elevMap[idx] = e;
      }
    }

    // Flatten each district center locally so buildings sit on clean level terraces
    if (zone.pois) {
      for (let i = 1; i < zone.pois.length; i++) {
        const p = zone.pois[i];
        const baseE = elevMap[p.cx * N + p.cy];
        for (let dx = -16; dx <= 16; dx++) {
          for (let dy = -16; dy <= 16; dy++) {
            if (dx * dx + dy * dy > 16 * 16) continue;
            const nx = p.cx + dx, ny = p.cy + dy;
            if (nx < 4 || ny < 4 || nx >= N - 4 || ny >= N - 4) continue;
            const idx = nx * N + ny;
            const tid = tiles[idx];
            if (tid === T.VOID || tid === T.WATER_CLEAR || tid === T.CYBER_WATER || tid === T.LAVA || tid === T.ICE_SLIP) continue;
            elevMap[idx] = baseE;
          }
        }
      }
    }

    // Smooth road/bridge transitions (no >=2 jumps on roads) and carve stairs/ramps where Δelev === 1
    const isRoadLike = (tid) => (
      tid === T.ROAD_CYBER || tid === T.DIRT_PATH || tid === T.SAND_BRICK ||
      tid === T.STONE_PLAZA || tid === T.RAIL_FLOOR || tid === T.BRIDGE ||
      tid === T.WOOD_BRIDGE || tid === T.CYBER_BRIDGE || tid === T.IRON_BRIDGE
    );

    // 2 relaxation passes on road tiles to prevent cliff walls across highways
    for (let pass = 0; pass < 2; pass++) {
      for (let x = 6; x < N - 6; x++) {
        for (let y = 6; y < N - 6; y++) {
          const idx = x * N + y;
          if (!isRoadLike(tiles[idx])) continue;
          const e = elevMap[idx];
          const eL = elevMap[(x - 1) * N + y], eR = elevMap[(x + 1) * N + y];
          const eU = elevMap[x * N + (y - 1)], eD = elevMap[x * N + (y + 1)];
          const minN = Math.min(eL, eR, eU, eD);
          if (e - minN >= 2) elevMap[idx] = minN + 1;
        }
      }
    }

    // Mark RAMP/STAIR tiles on all Δelev === 1 road crossings + periodic natural staircases,
    // widened to 2-3 tiles across (no narrow 1-tile slits!)
    for (let x = 6; x < N - 6; x++) {
      for (let y = 6; y < N - 6; y++) {
        const idx = x * N + y;
        const tid = tiles[idx];
        if (tid === T.VOID || !(zone.flags[idx] & 1)) continue;
        const e = elevMap[idx];
        let stepAxis = 0; // 1 = X step, 2 = Y step
        if ((zone.flags[(x + 1) * N + y] & 1) && Math.abs(elevMap[(x + 1) * N + y] - e) === 1) stepAxis = 1;
        else if ((zone.flags[(x - 1) * N + y] & 1) && Math.abs(elevMap[(x - 1) * N + y] - e) === 1) stepAxis = 1;
        else if ((zone.flags[x * N + (y + 1)] & 1) && Math.abs(elevMap[x * N + (y + 1)] - e) === 1) stepAxis = 2;
        else if ((zone.flags[x * N + (y - 1)] & 1) && Math.abs(elevMap[x * N + (y - 1)] - e) === 1) stepAxis = 2;
        if (!stepAxis) continue;

        const isNaturalPass = ((x % 15 === 0) && stepAxis === 2) || ((y % 15 === 0) && stepAxis === 1);
        if (isRoadLike(tid) || isNaturalPass) {
          // Widen ramp to 3 tiles perpendicular to climb axis
          for (let w = -1; w <= 1; w++) {
            const rx = stepAxis === 2 ? x + w : x;
            const ry = stepAxis === 1 ? y + w : y;
            if (rx < 5 || ry < 5 || rx >= N - 5 || ry >= N - 5) continue;
            const rIdx = rx * N + ry;
            if (tiles[rIdx] === T.VOID) continue;
            const isLiq = tiles[rIdx] === T.WATER_CLEAR || tiles[rIdx] === T.CYBER_WATER || tiles[rIdx] === T.LAVA;
            if (isLiq) continue;
            rampMap[rIdx] = 1;
            zone.flags[rIdx] |= 1; // Guarantee ramp tile is walkable
          }
        }
      }
    }

    // Clear colliding props (rocks/trees/lamps/crates) from every RAMP tile & its 1-tile landing buffer
    if (zone.propChunks) {
      for (const chunk of zone.propChunks) {
        for (let i = chunk.length - 1; i >= 0; i--) {
          const p = chunk[i];
          if (p.isMegaLandmark || p.isPortal || p.isCaveEntrance || p.isWorldTree) continue;
          let nearRamp = false;
          for (let dx = -1; dx <= 1 && !nearRamp; dx++) {
            for (let dy = -1; dy <= 1; dy++) {
              const nx = p.gx + dx, ny = p.gy + dy;
              if (nx >= 0 && ny >= 0 && nx < N && ny < N && rampMap[nx * N + ny] === 1) {
                nearRamp = true; break;
              }
            }
          }
          if (nearRamp) {
            chunk.splice(i, 1);
            zone.flags[p.gx * N + p.gy] |= 1;
          }
        }
      }
    }

    zone.elevMap = elevMap;
    zone.rampMap = rampMap;
  }

  /**
   * Draw isometric cliff strata walls when a tile is higher than its front neighbors (gx+1, gy) or (gx, gy+1),
   * plus crisp stair treads on RAMP tiles.
   */
  function drawTileCliffAndRamp(ctx, zone, gx, gy, wx, groundY, elev, regionKey) {
    // Elevation & ramps removed (100% flat terrain) -> no-op
    return;
    if (!zone.elevMap) return;
    const pal = CLIFF_PALETTES[zone.isCave ? 'CAVE' : regionKey] || CLIFF_PALETTES.MEADOW;

    const eFrontR = getElev(zone, gx + 1, gy);
    const eFrontL = getElev(zone, gx, gy + 1);
    const dropR = Math.max(0, elev - eFrontR) * ELEV_STEP;
    const dropL = Math.max(0, elev - eFrontL) * ELEV_STEP;

    // Front-left cliff face: from (wx - 16, groundY) -> (wx, groundY + 8)
    if (dropL > 0) {
      ctx.fillStyle = pal.left1;
      ctx.beginPath();
      ctx.moveTo(wx - 16, groundY);
      ctx.lineTo(wx, groundY + 8);
      ctx.lineTo(wx, groundY + 8 + dropL);
      ctx.lineTo(wx - 16, groundY + dropL);
      ctx.closePath();
      ctx.fill();

      // Horizontal geological strata bands
      ctx.fillStyle = pal.left2;
      for (let d = 5; d < dropL; d += 7) {
        ctx.beginPath();
        ctx.moveTo(wx - 16, groundY + d);
        ctx.lineTo(wx, groundY + 8 + d);
        ctx.lineTo(wx, groundY + 10 + d);
        ctx.lineTo(wx - 16, groundY + 2 + d);
        ctx.closePath();
        ctx.fill();
      }

      // Soft Contact AO Shadow at cliff foot + small mossy/rocky base tufts
      ctx.fillStyle = 'rgba(8, 10, 24, 0.34)';
      ctx.beginPath();
      ctx.moveTo(wx - 16, groundY + dropL);
      ctx.lineTo(wx, groundY + 8 + dropL);
      ctx.lineTo(wx, groundY + 12 + dropL);
      ctx.lineTo(wx - 17, groundY + 4 + dropL);
      ctx.closePath();
      ctx.fill();

      if (((gx + gy) & 1) === 0) {
        ctx.fillStyle = pal.rim;
        ctx.fillRect(Math.round(wx - 10), Math.round(groundY + 3 + dropL), 4, 2);
      }
    }

    // Front-right cliff face: from (wx, groundY + 8) -> (wx + 16, groundY)
    if (dropR > 0) {
      ctx.fillStyle = pal.right1;
      ctx.beginPath();
      ctx.moveTo(wx, groundY + 8);
      ctx.lineTo(wx + 16, groundY);
      ctx.lineTo(wx + 16, groundY + dropR);
      ctx.lineTo(wx, groundY + 8 + dropR);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.right2;
      for (let d = 5; d < dropR; d += 7) {
        ctx.beginPath();
        ctx.moveTo(wx, groundY + 8 + d);
        ctx.lineTo(wx + 16, groundY + d);
        ctx.lineTo(wx + 16, groundY + 2 + d);
        ctx.lineTo(wx, groundY + 10 + d);
        ctx.closePath();
        ctx.fill();
      }

      // Soft Contact AO Shadow at cliff foot
      ctx.fillStyle = 'rgba(8, 10, 24, 0.36)';
      ctx.beginPath();
      ctx.moveTo(wx, groundY + 8 + dropR);
      ctx.lineTo(wx + 16, groundY + dropR);
      ctx.lineTo(wx + 17, groundY + 4 + dropR);
      ctx.lineTo(wx, groundY + 12 + dropR);
      ctx.closePath();
      ctx.fill();

      if (((gx + gy) & 1) === 1) {
        ctx.fillStyle = pal.rim;
        ctx.fillRect(Math.round(wx + 6), Math.round(groundY + 3 + dropR), 4, 2);
      }
    }

    // Crisp stair treads aligned 100% inside the logical RAMP diamond (oriented cleanly on tile)
    if (isRamp(zone, gx, gy)) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(wx, groundY - 7.5);
      ctx.lineTo(wx + 15, groundY);
      ctx.lineTo(wx, groundY + 7.5);
      ctx.lineTo(wx - 15, groundY);
      ctx.closePath();
      ctx.clip();

      ctx.fillStyle = 'rgba(255, 248, 220, 0.48)';
      ctx.fillRect(Math.round(wx - 11), Math.round(groundY - 4), 22, 2);
      ctx.fillRect(Math.round(wx - 13), Math.round(groundY),     26, 2);
      ctx.fillRect(Math.round(wx - 9),  Math.round(groundY + 4), 18, 2);
      ctx.fillStyle = 'rgba(18, 22, 42, 0.38)';
      ctx.fillRect(Math.round(wx - 11), Math.round(groundY - 2), 22, 1);
      ctx.fillRect(Math.round(wx - 13), Math.round(groundY + 2), 26, 1);
      ctx.restore();
    }
  }

  /**
   * 4-way (N/E/S/W) Road & Plaza Auto-tiling + Soft Edge Transition:
   * - Draws subtle stone curb / grass-dirt blend tufts along every edge meeting natural ground.
   * - Chamfers/rounds outer corners where 2 perpendicular edges meet natural terrain so roads never look sawtooth.
   */
  const ROAD_EDGE_STYLE = {
    MEADOW:  { curb: 'rgba(138, 130, 114, 0.55)', blend: '#4ca846' },
    WOODS:   { curb: 'rgba(125, 92, 58, 0.55)',   blend: '#388c42' },
    PYRAMID: { curb: 'rgba(196, 152, 88, 0.55)',  blend: '#d9b06a' },
    FROST:   { curb: 'rgba(136, 184, 218, 0.55)', blend: '#d4eefc' },
    FOUNDRY: { curb: 'rgba(110, 92, 98, 0.60)',   blend: '#544e5c' },
    CYBER:   { curb: 'rgba(94, 242, 255, 0.38)',  blend: '#2b2847' }
  };

  function drawRoadAutoTileAndEdge(ctx, zone, gx, gy, wx, groundY, tid, T, regionKey) {
    const isRoad = (t) => (
      t === T.ROAD_CYBER || t === T.DIRT_PATH || t === T.SAND_BRICK ||
      t === T.STONE_PLAZA || t === T.RAIL_FLOOR || t === T.PORTAL_TILE
    );
    if (!isRoad(tid)) return;

    const N = zone.size;
    const tiles = zone.tiles;
    const tN = gy > 0     ? tiles[gx * N + (gy - 1)] : tid; // top-right edge
    const tS = gy < N - 1 ? tiles[gx * N + (gy + 1)] : tid; // bottom-left edge
    const tW = gx > 0     ? tiles[(gx - 1) * N + gy] : tid; // top-left edge
    const tE = gx < N - 1 ? tiles[(gx + 1) * N + gy] : tid; // bottom-right edge

    const openN = !isRoad(tN) && tN !== T.VOID;
    const openS = !isRoad(tS) && tS !== T.VOID;
    const openW = !isRoad(tW) && tW !== T.VOID;
    const openE = !isRoad(tE) && tE !== T.VOID;
    if (!openN && !openS && !openW && !openE) return;

    const st = ROAD_EDGE_STYLE[regionKey] || ROAD_EDGE_STYLE.MEADOW;

    // 1) Chamfer outer corners where 2 perpendicular edges meet natural terrain
    ctx.fillStyle = st.blend;
    if (openN && openW) {
      ctx.beginPath(); ctx.moveTo(wx, groundY - 8.5); ctx.lineTo(wx + 6, groundY - 5.5); ctx.lineTo(wx, groundY - 4); ctx.lineTo(wx - 6, groundY - 5.5); ctx.closePath(); ctx.fill();
    }
    if (openS && openE) {
      ctx.beginPath(); ctx.moveTo(wx, groundY + 8.5); ctx.lineTo(wx + 6, groundY + 5.5); ctx.lineTo(wx, groundY + 4); ctx.lineTo(wx - 6, groundY + 5.5); ctx.closePath(); ctx.fill();
    }
    if (openW && openS) {
      ctx.beginPath(); ctx.moveTo(wx - 16.5, groundY); ctx.lineTo(wx - 10, groundY - 3); ctx.lineTo(wx - 9, groundY); ctx.lineTo(wx - 10, groundY + 3); ctx.closePath(); ctx.fill();
    }
    if (openN && openE) {
      ctx.beginPath(); ctx.moveTo(wx + 16.5, groundY); ctx.lineTo(wx + 10, groundY - 3); ctx.lineTo(wx + 9, groundY); ctx.lineTo(wx + 10, groundY + 3); ctx.closePath(); ctx.fill();
    }

    // 2) Thin soft curb / grass-dirt transition line on open edges
    ctx.strokeStyle = st.curb;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    if (openW) { ctx.moveTo(wx - 15, groundY); ctx.lineTo(wx, groundY - 7.5); }
    if (openN) { ctx.moveTo(wx, groundY - 7.5); ctx.lineTo(wx + 15, groundY); }
    if (openE) { ctx.moveTo(wx + 15, groundY); ctx.lineTo(wx, groundY + 7.5); }
    if (openS) { ctx.moveTo(wx, groundY + 7.5); ctx.lineTo(wx - 15, groundY); }
    ctx.stroke();
  }

  /**
   * Place 2 Cave Entrances per biome (using assets/caves/cave_*.png when loaded) + desert terrain overlays.
   */
  function placeBiomeCavesAndTerrain(zone, regionKey, addProp, SPRITES, T) {
    const N = zone.size;
    const tc = zone.townCenter || (N >= 1400 && window.WORLD_BORDERS && window.WORLD_BORDERS.TOWN_CENTER) || { gx: Math.floor(N / 2), gy: Math.floor(N / 2) };
    const caves = [];
    const names = CAVE_NAMES[regionKey] || ['Ancient Cavern', 'Deep Hollow'];
    const assetKey = CAVE_ASSET_KEY[regionKey] || 'meadow';

    // Two deep cliffside cave entrances cleanly inside playable bounds (flanking the 20k×50k corridor!)
    const spots = N >= 1400
      ? [
          { gx: 1016, gy: 1090, name: names[0], seed: 101 },
          { gx: 548,  gy: 850,  name: names[1], seed: 202 }
        ]
      : [
          { gx: tc.gx + Math.round(N * 0.28), gy: tc.gy + Math.round(N * 0.20), name: names[0], seed: 101 },
          { gx: tc.gx - Math.round(N * 0.28), gy: tc.gy - Math.round(N * 0.20), name: names[1], seed: 202 }
        ];

    const caveSprite = (SPRITES.caves && SPRITES.caves[assetKey]) || SPRITES.portalGate;

    for (let i = 0; i < spots.length; i++) {
      const sp = spots[i];
      // Clear a flat walkable terrace (elev = 0) in front of the cave mouth
      for (let dx = -5; dx <= 5; dx++) {
        for (let dy = -4; dy <= 6; dy++) {
          const nx = sp.gx + dx, ny = sp.gy + dy;
          if (nx < 6 || ny < 6 || nx >= N - 6 || ny >= N - 6) continue;
          const idx = nx * N + ny;
          zone.elevMap[idx] = 0;
          if (dy <= -2) {
            zone.flags[idx] &= ~1;
          } else {
            zone.flags[idx] |= 1;
            if (zone.tiles[idx] === T.WATER_CLEAR || zone.tiles[idx] === T.CYBER_WATER || zone.tiles[idx] === T.LAVA || zone.tiles[idx] === T.VOID) {
              zone.tiles[idx] = T.STONE_PLAZA;
            }
          }
        }
      }

      const caveProp = addProp(sp.gx, sp.gy, caveSprite, 64, 96, 2, {
        isCaveEntrance: true,
        caveAssetKey: assetKey,
        caveId: `${regionKey}_cave_${i}`,
        caveName: sp.name,
        force: true
      });

      const caveEntry = {
        id: `${regionKey}_cave_${i}`,
        name: sp.name,
        poiType: 'cave',
        enterable: true,
        regionKey,
        assetKey,
        gx: sp.gx,
        gy: sp.gy + 2,       // interaction / dark doorway tile
        exitGx: sp.gx,
        exitGy: sp.gy + 4,   // safe return tile right in front of cave mouth
        seed: sp.seed,
        prop: caveProp
      };
      caves.push(caveEntry);
      if (zone.enterables) zone.enterables.push(caveEntry);
      if (zone.pois) {
        zone.pois.push({
          id: caveEntry.id, name: sp.name, desc: 'Cửa hang Vòng 3 — bấm [F] để xuống hầm ngầm 48×48.',
          gx: caveEntry.gx, gy: caveEntry.gy, cx: caveEntry.gx, cy: caveEntry.gy,
          found: false, poiType: 'cave', enterable: true
        });
      }
    }

    // In Sunken Pyramid (Desert), scatter the new terrain_desert sprites (mesa, boulder, stairs, oasis, bridge, scatter)
    if (regionKey === 'PYRAMID' && SPRITES.terrainDesert) {
      const td = SPRITES.terrainDesert;
      const placements = [
        { key: 'desert_mesa',    gx: tc.gx - 32, gy: tc.gy + 10, rad: 3 },
        { key: 'desert_mesa',    gx: tc.gx + 36, gy: tc.gy - 18, rad: 3 },
        { key: 'desert_boulder', gx: tc.gx - 22, gy: tc.gy + 22, rad: 2 },
        { key: 'desert_boulder', gx: tc.gx + 28, gy: tc.gy + 24, rad: 2 },
        { key: 'desert_stairs',  gx: tc.gx - 26, gy: tc.gy + 14, rad: -1 },
        { key: 'desert_oasis',   gx: tc.gx + 30, gy: tc.gy - 6,  rad: 2 },
        { key: 'desert_bridge',  gx: tc.gx + 24, gy: tc.gy - 6,  rad: -1 },
        { key: 'desert_scatter', gx: tc.gx - 12, gy: tc.gy + 20, rad: -1 },
        { key: 'desert_scatter', gx: tc.gx + 14, gy: tc.gy + 18, rad: -1 },
        { key: 'desert_scatter', gx: tc.gx - 20, gy: tc.gy - 14, rad: -1 }
      ];
      for (const pl of placements) {
        if (td[pl.key]) {
          addProp(pl.gx, pl.gy, td[pl.key], Math.round(td[pl.key].width / 2), Math.round(td[pl.key].height * 0.85), pl.rad, {
            terrainDesertKey: pl.key,
            force: pl.rad < 0
          });
        }
      }
    }

    zone.caves = caves;
  }

  /**
   * Build a 48x48 underground cave dungeon zone with winding rooms, rare crystals/chests,
   * a hidden underground NPC, and an Exit Ladder/Staircase returning to the exact surface coordinates.
   */
  function buildCaveZone(caveMeta, surfaceZone, deps) {
    const { T, SPRITES, REGIONS, CHUNK_SIZE, hash2, MINIMAP_COLORS } = deps;
    const N = 160; // Vast 160x160 underground cavern labyrinth (11x area of old 48x48!)
    const CHUNK_COUNT = Math.ceil(N / CHUNK_SIZE);
    const tiles = new Uint8Array(N * N);
    const flags = new Uint8Array(N * N);
    const elevMap = new Uint8Array(N * N);
    const rampMap = new Uint8Array(N * N);
    const carved = new Uint8Array(N * N);
    const propChunks = Array.from({ length: CHUNK_COUNT * CHUNK_COUNT }, () => []);
    const moverChunks = Array.from({ length: CHUNK_COUNT * CHUNK_COUNT }, () => []);

    const rk = caveMeta.regionKey || 'MEADOW';
    const seed = (caveMeta.seed || 17) + 313;
    const floorTile = rk === 'FROST'   ? T.ICE_SLIP :
                      rk === 'FOUNDRY' ? T.FOUNDRY_FLOOR :
                      rk === 'CYBER'   ? T.CYBER_FLOOR :
                      rk === 'PYRAMID' ? T.SAND_BRICK : T.FOUNDRY_FLOOR;
    const wallTile  = rk === 'FROST'   ? T.SNOW :
                      rk === 'PYRAMID' ? T.SAND : T.STONE_PLAZA;
    const hazardLiq = rk === 'FOUNDRY' ? T.LAVA :
                      rk === 'CYBER'   ? T.CYBER_WATER : T.WATER_CLEAR;

    const packFlags = (walkable, variant, speedTier) =>
      (walkable ? 1 : 0) | ((variant & 3) << 1) | ((speedTier & 3) << 3);

    // Deterministic seeded PRNG for consistent vast cavern layout per cave
    let rng = (seed * 2654435761) >>> 0;
    const rand = () => {
      rng = (rng * 1664525 + 1013904223) >>> 0;
      return rng / 4294967296;
    };

    const carveEllipse = (cx, cy, rx, ry, tid = floorTile, e = 0) => {
      const x0 = Math.max(8, Math.floor(cx - rx - 1)), x1 = Math.min(N - 9, Math.ceil(cx + rx + 1));
      const y0 = Math.max(8, Math.floor(cy - ry - 1)), y1 = Math.min(N - 9, Math.ceil(cy + ry + 1));
      for (let x = x0; x <= x1; x++) {
        for (let y = y0; y <= y1; y++) {
          const wob = (hash2(x * 0.25, y * 0.25, seed) - 0.5) * 0.22;
          const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + wob;
          if (d <= 1.0) {
            const idx = x * N + y;
            tiles[idx] = tid;
            flags[idx] = packFlags(true, Math.floor(hash2(x, y, seed) * 3), 1);
            elevMap[idx] = e;
            carved[idx] = 1;
          }
        }
      }
    };

    const carveWindingTunnel = (x0, y0, x1, y1, halfW = 2) => {
      const dist = Math.hypot(x1 - x0, y1 - y0);
      const steps = Math.max(8, Math.ceil(dist * 2.2));
      const perpX = -(y1 - y0) / (dist || 1);
      const perpY = (x1 - x0) / (dist || 1);
      const bendAmp = Math.min(8, dist * 0.16) * (rand() < 0.5 ? 1 : -1);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const bend = Math.sin(t * Math.PI) * bendAmp;
        const cx = Math.round(x0 + (x1 - x0) * t + perpX * bend);
        const cy = Math.round(y0 + (y1 - y0) * t + perpY * bend);
        for (let dx = -halfW; dx <= halfW; dx++) {
          for (let dy = -halfW; dy <= halfW; dy++) {
            if (Math.abs(dx) === halfW && Math.abs(dy) === halfW && halfW >= 2) continue;
            const nx = cx + dx, ny = cy + dy;
            if (nx < 8 || ny < 8 || nx >= N - 8 || ny >= N - 8) continue;
            const idx = nx * N + ny;
            tiles[idx] = floorTile;
            flags[idx] = packFlags(true, Math.floor(hash2(nx, ny, seed + 7) * 3), 1);
            elevMap[idx] = 0;
            carved[idx] = 1;
          }
        }
      }
    };

    // 1) Generate 24 interconnected underground cavern chambers spanning the entire 160x160 map!
    const rooms = [
      { cx: 80, cy: 138, rx: 9,  ry: 8,  role: 'entrance' },   // 0: Entrance Hall
      { cx: 80, cy: 112, rx: 11, ry: 9,  role: 'crossroads' }, // 1: South Crossroads
      { cx: 80, cy: 78,  rx: 13, ry: 11, role: 'grand_hall' }, // 2: Grand Subterranean Cavern
      { cx: 80, cy: 42,  rx: 11, ry: 9,  role: 'north_hub' },  // 3: Deep Abyssal Crossing
      { cx: 80, cy: 19,  rx: 10, ry: 8,  role: 'deep_vault' }, // 4: Abyssal Relic Vault (North)
      // West Wing
      { cx: 48, cy: 114, rx: 9,  ry: 8,  role: 'mine_shaft' }, // 5
      { cx: 24, cy: 124, rx: 8,  ry: 7,  role: 'ore_pocket' }, // 6
      { cx: 46, cy: 82,  rx: 10, ry: 8,  role: 'crystal' },    // 7
      { cx: 22, cy: 86,  rx: 9,  ry: 8,  role: 'deep_vault' }, // 8: West Vault
      { cx: 46, cy: 48,  rx: 9,  ry: 8,  role: 'lake_room' },  // 9
      { cx: 22, cy: 44,  rx: 8,  ry: 7,  role: 'ore_pocket' }, // 10
      { cx: 38, cy: 22,  rx: 8,  ry: 7,  role: 'crystal' },    // 11
      // East Wing
      { cx: 112, cy: 114, rx: 9,  ry: 8, role: 'mine_shaft' }, // 12
      { cx: 136, cy: 124, rx: 8,  ry: 7, role: 'ore_pocket' }, // 13
      { cx: 114, cy: 82,  rx: 10, ry: 8, role: 'lake_room' },  // 14
      { cx: 138, cy: 84,  rx: 9,  ry: 8, role: 'deep_vault' }, // 15: East Vault
      { cx: 114, cy: 48,  rx: 9,  ry: 8, role: 'crystal' },    // 16
      { cx: 138, cy: 44,  rx: 8,  ry: 7, role: 'ore_pocket' }, // 17
      { cx: 122, cy: 22,  rx: 8,  ry: 7, role: 'deep_vault' }, // 18: NE Vault
      // Mid-diagonal side caverns for maze loops
      { cx: 60, cy: 96,  rx: 7, ry: 6, role: 'mine_shaft' },   // 19
      { cx: 100, cy: 96, rx: 7, ry: 6, role: 'mine_shaft' },   // 20
      { cx: 60, cy: 60,  rx: 7, ry: 6, role: 'crystal' },      // 21
      { cx: 100, cy: 60, rx: 7, ry: 6, role: 'mine_shaft' },   // 22
      { cx: 24, cy: 142, rx: 7, ry: 6, role: 'deep_vault' }    // 23: Hidden SW Smuggler Vault
    ];

    // Add slight organic per-cave jitter to non-entrance rooms
    for (let i = 1; i < rooms.length; i++) {
      rooms[i].cx = Math.max(18, Math.min(N - 19, rooms[i].cx + Math.round((rand() - 0.5) * 6)));
      rooms[i].cy = Math.max(18, Math.min(N - 19, rooms[i].cy + Math.round((rand() - 0.5) * 6)));
    }

    const edges = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [1, 5], [5, 6], [6, 23], [5, 7], [7, 8], [7, 9], [9, 10], [9, 11], [11, 4],
      [1, 12], [12, 13], [12, 14], [14, 15], [14, 16], [16, 17], [16, 18], [18, 4],
      [1, 19], [19, 2], [19, 7], [1, 20], [20, 2], [20, 14],
      [2, 21], [21, 9], [21, 3], [2, 22], [22, 16], [22, 3],
      [5, 19], [12, 20], [8, 10], [15, 17]
    ];

    for (const r of rooms) carveEllipse(r.cx, r.cy, r.rx, r.ry, floorTile, 0);
    for (const [a, b] of edges) {
      carveWindingTunnel(rooms[a].cx, rooms[a].cy, rooms[b].cx, rooms[b].cy, 2);
    }

    // 2) Add subterranean pools in lake_rooms and elevated stone treasure daises in deep_vaults!
    for (const r of rooms) {
      if (r.role === 'lake_room') {
        for (let dx = -3; dx <= 3; dx++) {
          for (let dy = -2; dy <= 2; dy++) {
            if (dx * dx / 9 + dy * dy / 4 <= 1.0) {
              const idx = (r.cx + dx) * N + (r.cy + dy);
              tiles[idx] = hazardLiq;
              flags[idx] = packFlags(false, 0, 1);
            }
          }
        }
      } else if (r.role === 'deep_vault') {
        carveEllipse(r.cx, r.cy - 1, 4, 3, T.STONE_PLAZA, 1);
        for (let dx = -1; dx <= 1; dx++) {
          const r1 = (r.cx + dx) * N + (r.cy + 2);
          const r2 = (r.cx + dx) * N + (r.cy + 3);
          rampMap[r1] = 1;
          rampMap[r2] = 1;
          flags[r1] = packFlags(true, 0, 1);
          flags[r2] = packFlags(true, 0, 1);
        }
      }
    }

    // 3) Build SOLID 3-TILE-THICK ROCKY CAVERN WALLS enclosing every carved room & tunnel!
    // Gives true enclosed underground cavern architecture instead of a flat floating tile island!
    const wallMask = new Uint8Array(N * N);
    for (let x = 4; x < N - 4; x++) {
      for (let y = 4; y < N - 4; y++) {
        if (carved[x * N + y]) continue;
        let nearFloor = false;
        for (let dx = -3; dx <= 3 && !nearFloor; dx++) {
          for (let dy = -3; dy <= 3; dy++) {
            if (dx * dx + dy * dy <= 10 && carved[(x + dx) * N + (y + dy)]) {
              nearFloor = true;
              break;
            }
          }
        }
        if (nearFloor) wallMask[x * N + y] = 1;
      }
    }
    for (let x = 4; x < N - 4; x++) {
      for (let y = 4; y < N - 4; y++) {
        const idx = x * N + y;
        if (!wallMask[idx]) continue;
        tiles[idx] = wallTile;
        flags[idx] = packFlags(false, Math.floor(hash2(x, y, seed + 41) * 3), 1);
        // Thick rocky ridge walls rise 2 elevation tiers around the floor
        const innerWall = carved[(x - 1) * N + y] || carved[(x + 1) * N + y] || carved[x * N + (y - 1)] || carved[x * N + (y + 1)];
        elevMap[idx] = innerWall ? 2 : 3;
      }
    }

    // Helper to resolve our 6 brand-new custom cave sprites (with clean fallback)
    const getCaveSpr = (key, targetH, fallbackSpr) => {
      const cp = window.GAME_ASSETS && window.GAME_ASSETS.caveProps && window.GAME_ASSETS.caveProps[key];
      if (cp && cp.img && cp.img.width > 0) {
        const dh = targetH;
        const dw = Math.max(1, Math.round((cp.img.width / Math.max(1, cp.img.height)) * dh));
        const c = document.createElement('canvas');
        c.width = dw; c.height = dh;
        const g = c.getContext('2d');
        g.imageSmoothingEnabled = false;
        g.drawImage(cp.img, 0, 0, dw, dh);
        c._isCustomAsset = true;
        c._anchorOx = Math.round(dw * 0.5);
        c._anchorOy = Math.round(dh * 0.86);
        c._shadowRx = Math.round(dw * 0.34);
        c._shadowRy = Math.round(dw * 0.16);
        return c;
      }
      return fallbackSpr;
    };

    const sprStalagmite = getCaveSpr('cave_stalagmite', 92, SPRITES.rock ? SPRITES.rock[0] : SPRITES.crate);
    const sprMineBeam   = getCaveSpr('cave_mine_beam', 102, SPRITES.fence || SPRITES.crate);
    const sprOreVein    = getCaveSpr('cave_ore_vein', 64, SPRITES.crate);
    const sprBrazierOff = getCaveSpr('cave_brazier_off', 56, SPRITES.barrel || SPRITES.crate);
    const sprBrazierLit = getCaveSpr('cave_brazier_lit', 68, SPRITES.barrel || SPRITES.crate);
    const sprCrystal    = getCaveSpr('cave_crystal_spire', 88, SPRITES.iceCrystal || SPRITES.crate);
    const sprChest = (window.GAME_ASSETS && window.GAME_ASSETS.interiorProps && window.GAME_ASSETS.interiorProps.int_treasure_chest && window.GAME_ASSETS.interiorProps.int_treasure_chest.img)
      || (window.GAME_ASSETS && window.GAME_ASSETS.items && window.GAME_ASSETS.items.chest_icon && window.GAME_ASSETS.items.chest_icon.img)
      || SPRITES.crate;

    const usedPropPos = new Set();
    const addCaveProp = (gx, gy, sprite, ox, oy, extra = {}) => {
      gx = Math.round(gx); gy = Math.round(gy);
      if (gx < 6 || gy < 6 || gx >= N - 6 || gy >= N - 6) return null;
      const pk = gx * N + gy;
      if (usedPropPos.has(pk)) return null;
      if (!extra.allowOnWall && (flags[pk] & 1) === 0) return null;
      usedPropPos.add(pk);
      const isCustom = !!(sprite && sprite._isCustomAsset);
      const sOx = isCustom ? sprite._anchorOx : ox;
      const sOy = isCustom ? sprite._anchorOy : oy;
      const cx = (gx / CHUNK_SIZE) | 0, cy = (gy / CHUNK_SIZE) | 0;
      const p = {
        ...extra,
        gx, gy, sprite, ox: sOx, oy: sOy,
        origSprite: sprite, origOx: sOx, origOy: sOy,
        shadowRx: isCustom ? sprite._shadowRx : 14,
        shadowRy: isCustom ? sprite._shadowRy : 7,
        noShadow: !!extra.noShadow
      };
      if (extra.solid) flags[pk] &= ~1;
      propChunks[cx * CHUNK_COUNT + cy].push(p);
      return p;
    };

    const caveBraziers = [];
    const cid = caveMeta.id || `cave_${rk}`;

    // 4) Populate all 24 chambers with authentic cave architecture!
    //    - NO pre-lit street lamps! Every chamber has an UNLIT Stone Brazier that you light with [F] using Torch/Lantern!
    let oreSeq = 0, chestSeq = 0;
    for (let ri = 0; ri < rooms.length; ri++) {
      const r = rooms[ri];

      // Stalagmite rock pillars framing chamber perimeters (solid rock formations)
      const stalCount = r.role === 'grand_hall' ? 6 : 4;
      for (let s = 0; s < stalCount; s++) {
        const a = (s / stalCount) * Math.PI * 2 + ri * 0.7;
        const sx = Math.round(r.cx + Math.cos(a) * (r.rx - 1.5));
        const sy = Math.round(r.cy + Math.sin(a) * (r.ry - 1.5));
        if (Math.hypot(sx - r.cx, sy - r.cy) > 3.5) {
          addCaveProp(sx, sy, sprStalagmite, 42, 78, { solid: true, noShadow: true });
        }
      }

      // Unlit Stone Brazier in major rooms & crossroads (Hero lights with Torch/Lantern!)
      if (ri === 0 || ri === 1 || ri === 2 || ri === 3 || ri % 2 === 1 || r.role === 'deep_vault') {
        const bx = r.cx + (ri === 0 ? -3 : 0);
        const by = r.cy + (ri === 0 ? -2 : 2);
        const bProp = addCaveProp(bx, by, sprBrazierOff, 28, 48, {
          interiorAction: 'light_brazier',
          brazierId: `${cid}_brz_${ri}`,
          lit: false,
          litSprite: sprBrazierLit,
          actionLabel: '[F] 🔥 Thắp Chậu Lửa Hang Động',
          solid: false,
          noShadow: true
        });
        if (bProp) caveBraziers.push(bProp);
      }

      // Wooden mine shaft support beam arches in mine_shaft & crossroads rooms
      if (r.role === 'mine_shaft' || r.role === 'crossroads' || r.role === 'north_hub') {
        addCaveProp(r.cx, r.cy - Math.max(3, Math.floor(r.ry * 0.65)), sprMineBeam, 46, 88, { noShadow: true });
      }

      // Rich mineable Ore Veins
      const oreCount = r.role === 'ore_pocket' ? 4 : (r.role === 'mine_shaft' ? 2 : (r.role === 'entrance' ? 0 : 1));
      for (let oi = 0; oi < oreCount; oi++) {
        const a = (oi / Math.max(1, oreCount)) * Math.PI * 2 + 0.5;
        const ox = Math.round(r.cx + Math.cos(a) * (r.rx * 0.55));
        const oy = Math.round(r.cy + Math.sin(a) * (r.ry * 0.55));
        addCaveProp(ox, oy, sprOreVein, 32, 54, {
          interiorAction: 'mine_ore',
          oreId: `${cid}_ore_${oreSeq++}`,
          mined: false,
          actionLabel: '[F] ⛏ Đào Mạch Quặng Sâu',
          noShadow: true
        });
      }

      // Giant bioluminescent Crystal Spires in crystal & grand_hall rooms
      if (r.role === 'crystal' || r.role === 'grand_hall') {
        const cNum = r.role === 'grand_hall' ? 3 : 2;
        for (let ci = 0; ci < cNum; ci++) {
          const a = ci * 2.1 + ri;
          const kx = Math.round(r.cx + Math.cos(a) * (r.rx * 0.52));
          const ky = Math.round(r.cy + Math.sin(a) * (r.ry * 0.52));
          addCaveProp(kx, ky, sprCrystal, 38, 74, {
            choppable: true, hp: 3, maxHp: 3,
            resourceId: 'ice_shard', dropQty: 2, rareId: 'neon_core', rareChance: 0.55,
            stumpSprite: SPRITES.stumpCrate, stumpOx: 15, stumpOy: 18,
            chipCol: '#7ef4ff', leafCol: '#ffe066', actionLabel: 'Khai thác Pha Lê',
            chopped: false, shakeT: 0, regrowT: 0, noShadow: true
          });
        }
      }

      // Deep Treasure Vault Chests
      if (r.role === 'deep_vault') {
        const chW = 42, chH = 42;
        const chCan = document.createElement('canvas');
        chCan.width = chW; chCan.height = chH;
        const cg = chCan.getContext('2d');
        cg.imageSmoothingEnabled = false;
        cg.drawImage(sprChest, 0, 0, chW, chH);
        chCan._isCustomAsset = true;
        chCan._anchorOx = 21; chCan._anchorOy = 36;
        addCaveProp(r.cx, r.cy - 1, chCan, 21, 36, {
          interiorAction: 'cave_chest',
          chestId: `${cid}_vault_${chestSeq++}`,
          actionLabel: '[F] 🎁 Mở Rương Cổ Đại Hang Sâu',
          noShadow: true
        });
      }
    }

    // Scatter stalagmite rocks along elevated cave wall ridges for rugged silhouette
    for (let x = 10; x < N - 10; x += 6) {
      for (let y = 10; y < N - 10; y += 6) {
        if (wallMask[x * N + y] && hash2(x, y, seed + 99) > 0.68) {
          addCaveProp(x, y, sprStalagmite, 42, 78, { allowOnWall: true, noShadow: true });
        }
      }
    }

    // 5) Exit Rope Ladder / Portal at Entrance Hall (80, 142)
    const exitTile = { gx: 80, gy: 142 };
    tiles[exitTile.gx * N + exitTile.gy] = T.PORTAL_TILE;
    flags[exitTile.gx * N + exitTile.gy] = packFlags(true, 0, 1);

    // Underground Explorer Hermit waiting near Entrance Hall (warns about darkness!)
    const npcs = [{
      id: 900,
      regionKey: rk,
      name: 'Cave Hermit',
      role: caveMeta.name,
      gx: 84, gy: 136,
      homeGx: 84, homeGy: 136,
      homeX: 84, homeY: 136,
      radius: 2,
      facingLeft: true,
      animT: 0, waitT: 99,
      lines: [
        `Chào lữ khách! Đây là mê cung ngầm ${caveMeta.name} rộng tới 160×160 ô với 24 hang động thông nhau.`,
        'Dưới này tối đen như mực! Hãy chế Bó Đuốc hoặc Đèn Lồng Đồng ở Bàn Chế Tạo rồi bấm [F] thắp các Chậu Lửa đá dọc đường để không bị lạc!',
        'Cẩn thận: sâu bên trong có rất nhiều quái hang hung dữ canh giữ các Rương Cổ Đại và mạch tinh thể hiếm!'
      ]
    }];

    // Build minimap base for 160x160 cave
    const mm = document.createElement('canvas');
    mm.width = 150; mm.height = 150;
    const mctx = mm.getContext('2d');
    mctx.fillStyle = '#05060c';
    mctx.fillRect(0, 0, 150, 150);
    const cellPx = 150 / N;
    for (let x = 0; x < N; x++) {
      for (let y = 0; y < N; y++) {
        const idx = x * N + y;
        if (!carved[idx] && !wallMask[idx]) continue;
        mctx.fillStyle = wallMask[idx] ? '#1f2233' : (MINIMAP_COLORS[tiles[idx]] || '#48506e');
        mctx.fillRect(x * cellPx, y * cellPx, Math.ceil(cellPx), Math.ceil(cellPx));
      }
    }

    return {
      isCave: true,
      _isHugeCaveV13: true,
      caveMeta,
      surfaceZone,
      regionKey: rk,
      region: REGIONS[rk],
      size: N,
      chunkCount: CHUNK_COUNT,
      tiles, flags, elevMap, rampMap,
      propChunks, moverChunks,
      caveRooms: rooms,
      caveBraziers,
      megaLandmarks: [],
      choppedProps: [],
      pois: [
        { id: caveMeta.id, name: caveMeta.name, desc: 'Mê cung hang ngầm 160×160 tối đen — cần Đuốc/Đèn để thám hiểm!', gx: 80, gy: 138, cx: 80, cy: 138, found: true },
        { id: `${cid}_grand`, name: 'Đại Sảnh Lòng Đất', desc: 'Ngã tư lớn trung tâm mê cung hang động.', gx: 80, gy: 78, cx: 80, cy: 78, found: false }
      ],
      npcs,
      chimneys: [],
      globalDrones: [],
      caves: [],
      spawn: { gx: 80, gy: 138 },
      portal: exitTile,
      minimapBase: mm
    };
  }

  // Reusable offscreen darkness mask canvas for multi-light subterranean rendering (zero GC!)
  let _caveMaskCanvas = null;
  let _caveMaskCtx = null;

  /**
   * True Pitch-Black Subterranean Darkness Engine (v13):
   * - WITHOUT Torch or Lantern: 99.4% pitch-black darkness everywhere except a tiny 44px aura right on Hero!
   * - WITH Bó Đuốc (Tier 1): warm flickering 215px radius torchlight (scaled by Explorer Talent Tree).
   * - WITH Đèn Lồng Đồng / Đèn Đom Đóm (Tier 2): bright wide 320px lantern radius.
   * - Lit Cave Braziers & Exit Portal punch permanent warm/blue light holes through the darkness!
   */
  function drawCaveLighting(ctx, canvas, heroScreenX, heroScreenY, regionKey, now, extraOpts) {
    const W = canvas.width, H = canvas.height;
    const lw = Math.max(1, Math.round(W * 0.5));
    const lh = Math.max(1, Math.round(H * 0.5));
    if (!_caveMaskCanvas) {
      _caveMaskCanvas = document.createElement('canvas');
      _caveMaskCtx = _caveMaskCanvas.getContext('2d');
    }
    if (_caveMaskCanvas.width !== lw || _caveMaskCanvas.height !== lh) {
      _caveMaskCanvas.width = lw;
      _caveMaskCanvas.height = lh;
    }

    const lightTier = (extraOpts && typeof extraOpts.lightTier === 'number')
      ? extraOpts.lightTier
      : (window.GAME_CAVE_LIGHT_TIER != null ? window.GAME_CAVE_LIGHT_TIER : (window.GAME_HAS_TORCH ? 1 : 0));
    const talentLightMul = (window.TALENT_TREE && window.TALENT_TREE.getStats)
      ? (window.TALENT_TREE.getStats().caveLightMul || 1.0)
      : 1.0;

    const pulse = Math.sin(now * 0.0065) * 6 + Math.sin(now * 0.017) * 3;
    const mctx = _caveMaskCtx;
    mctx.globalCompositeOperation = 'source-over';
    mctx.clearRect(0, 0, lw, lh);

    // Darkness density: pitch-black without light!
    mctx.fillStyle = lightTier === 0 ? 'rgba(1, 2, 5, 0.994)' : 'rgba(2, 3, 9, 0.965)';
    mctx.fillRect(0, 0, lw, lh);

    // Punch light holes via destination-out
    mctx.globalCompositeOperation = 'destination-out';
    const punchLight = (sx, sy, radius, coreRatio = 0.25) => {
      const rx = sx * 0.5, ry = sy * 0.5, r = Math.max(10, radius * 0.5);
      if (rx + r < 0 || ry + r < 0 || rx - r > lw || ry - r > lh) return;
      const g = mctx.createRadialGradient(rx, ry, r * coreRatio, rx, ry, r);
      g.addColorStop(0.0, 'rgba(0,0,0,1)');
      g.addColorStop(0.55, 'rgba(0,0,0,0.78)');
      g.addColorStop(0.85, 'rgba(0,0,0,0.22)');
      g.addColorStop(1.0, 'rgba(0,0,0,0)');
      mctx.fillStyle = g;
      mctx.beginPath();
      mctx.arc(rx, ry, r, 0, Math.PI * 2);
      mctx.fill();
    };

    const hy = heroScreenY - 16;
    if (lightTier === 0) {
      // Pitch black — ONLY Hero silhouette visible right around feet!
      punchLight(heroScreenX, hy, 48 + Math.sin(now * 0.004) * 2, 0.18);
    } else if (lightTier === 1) {
      punchLight(heroScreenX, hy, (215 + pulse) * talentLightMul, 0.28);
    } else {
      punchLight(heroScreenX, hy, (320 + pulse * 1.1) * talentLightMul, 0.34);
    }

    // Punch light holes for Exit Portal & Lit Stone Braziers!
    const warmBlooms = [];
    if (extraOpts && extraOpts.zone && extraOpts.cam && extraOpts.gridToWorld && extraOpts.getGroundScreenY) {
      const { zone, cam, gridToWorld, getGroundScreenY, LAND_ELEV } = extraOpts;
      const toScr = (gx, gy) => {
        const w = gridToWorld(gx, gy);
        const y = getGroundScreenY(gx, gy, LAND_ELEV, 0);
        return { sx: W / 2 + (w.wx - cam.x) * cam.zoom, sy: H / 2 + (y - cam.y) * cam.zoom };
      };
      if (zone.portal) {
        const ps = toScr(zone.portal.gx, zone.portal.gy);
        punchLight(ps.sx, ps.sy - 14 * cam.zoom, 92 * cam.zoom, 0.2);
      }
      if (zone.caveBraziers) {
        for (let i = 0; i < zone.caveBraziers.length; i++) {
          const br = zone.caveBraziers[i];
          if (!br.lit) continue;
          const bs = toScr(br.gx, br.gy);
          const rad = (210 + Math.sin(now * 0.009 + i) * 10) * cam.zoom;
          punchLight(bs.sx, bs.sy - 24 * cam.zoom, rad, 0.3);
          warmBlooms.push({ sx: bs.sx, sy: bs.sy - 24 * cam.zoom, r: rad * 0.65 });
        }
      }
    }

    ctx.save();
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(_caveMaskCanvas, 0, 0, W, H);

    // Subtle warm additive torch/lantern bloom when lit
    const glowSpr = window.ATMOSPHERE && window.ATMOSPHERE.GLOW_SPRITES && window.ATMOSPHERE.GLOW_SPRITES.warm;
    if (glowSpr) {
      ctx.globalCompositeOperation = 'lighter';
      if (lightTier > 0) {
        ctx.globalAlpha = lightTier === 2 ? 0.42 : 0.32;
        const br = (lightTier === 2 ? 210 : 145) * talentLightMul;
        ctx.drawImage(glowSpr, heroScreenX - br, hy - br, br * 2, br * 2);
      }
      ctx.globalAlpha = 0.36;
      for (const b of warmBlooms) {
        ctx.drawImage(glowSpr, b.sx - b.r, b.sy - b.r, b.r * 2, b.r * 2);
      }
    }

    // Pitch-dark warning pill when player has NO Torch or Lantern!
    if (lightTier === 0) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.94;
      const msg = '🌑 HANG TỐI ĐEN! Chế Bó Đuốc hoặc Đèn Lồng Đồng tại Bàn Chế Tạo để soi đường';
      ctx.font = 'bold 12px "Segoe UI", Consolas, sans-serif';
      const tw = Math.ceil(ctx.measureText(msg).width) + 26;
      const bx = Math.round((W - tw) / 2);
      const by = 62;
      ctx.fillStyle = 'rgba(18, 12, 18, 0.88)';
      ctx.fillRect(bx, by, tw, 28);
      ctx.strokeStyle = '#ff9248';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx + 0.5, by + 0.5, tw - 1, 27);
      ctx.fillStyle = '#ffe0a8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(msg, Math.round(W / 2), by + 14);
    }
    ctx.restore();
  }

  const _isMobTone = (typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || ''))
    || (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  function bakeToneVariants(src) {
    if (!src || !src.width || !src.height) return [src, src, src];
    if (src._toneVariants) return src._toneVariants;
    if (_isMobTone) { src._toneVariants = [src, src, src]; return src._toneVariants; }
    const filters = [null, 'brightness(1.08) saturate(1.07)', 'brightness(0.92) saturate(0.94)'];
    const out = filters.map((flt, idx) => {
      if (idx === 0) return src;
      const c = document.createElement('canvas');
      c.width = src.width; c.height = src.height;
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      try { ctx.filter = flt; } catch (_) {}
      ctx.drawImage(src, 0, 0);
      ctx.filter = 'none';
      c._isCustomAsset = src._isCustomAsset;
      c._scale = src._scale;
      c._anchorOx = src._anchorOx;
      c._anchorOy = src._anchorOy;
      c._shadowRx = src._shadowRx;
      c._shadowRy = src._shadowRy;
      return c;
    });
    src._toneVariants = out;
    return out;
  }

  /**
   * Deterministic per-tile organic variation (flipX ~50%, scale 0.84-1.16, tone 0..2, sub-tile jitter).
   */
  function computeOrganicProps(gx, gy, hash2) {
    const hFlip  = hash2(gx, gy, 701);
    const hScale = hash2(gx, gy, 709);
    const hTone  = hash2(gx, gy, 719);
    const hJx    = hash2(gx, gy, 727);
    const hJy    = hash2(gx, gy, 733);
    return {
      flipX: hFlip > 0.5,
      scale: 0.84 + hScale * 0.32,
      toneIdx: Math.floor(hTone * 3) % 3,
      jx: Math.round((hJx - 0.5) * 8),
      jy: Math.round((hJy - 0.5) * 4)
    };
  }

  /**
   * Build non-colliding ground scatter layer (tufts, wildflowers, cracked stones, pebbles, twigs,
   * and desert_scatter.png in PYRAMID) along road edges, biome color boundaries, and building bases,
   * plus cluster rocks along elevation cliff bases.
   */
  function buildScatterAndCliffRocks(zone, regionKey, T, SPRITES, addProp, smoothNoise, hash2, CHUNK_SIZE) {
    // v31: Removed unnecessary 2px procedural grass/pebble/crack scatter (faster load + 60+ FPS!)
    zone.scatterChunks = null;
    return;
    const N = zone.size;
    const zChunks = zone.chunkCount || Math.ceil(N / CHUNK_SIZE);
    const scatterChunks = Array.from({ length: zChunks * zChunks }, () => []);
    const tiles = zone.tiles;
    const elevMap = zone.elevMap;

    const isRoadLike = (tid) => (
      tid === T.ROAD_CYBER || tid === T.DIRT_PATH || tid === T.SAND_BRICK ||
      tid === T.STONE_PLAZA || tid === T.RAIL_FLOOR || tid === T.BRIDGE ||
      tid === T.WOOD_BRIDGE || tid === T.CYBER_BRIDGE || tid === T.IRON_BRIDGE
    );
    const isLiq = (tid) => tid === T.WATER_CLEAR || tid === T.CYBER_WATER || tid === T.LAVA || tid === T.VOID;

    const paletteByBiome = {
      MEADOW:  { tuft: '#45a83e', tuftHi: '#7ee662', pebble: '#8c94a8', flower: ['#ffe066', '#ff6392', '#ffffff', '#70e4ff'] },
      WOODS:   { tuft: '#2f823a', tuftHi: '#60c464', pebble: '#6b655c', flower: ['#9cff7a', '#5ef2ff', '#ffe066'] },
      PYRAMID: { tuft: '#c9a050', tuftHi: '#e8c47a', pebble: '#a87d48', flower: ['#ffe49e', '#d9984a'] },
      FROST:   { tuft: '#bfe6ff', tuftHi: '#ffffff', pebble: '#7da7c9', flower: ['#7af7ff', '#ffffff'] },
      FOUNDRY: { tuft: '#524b59', tuftHi: '#ff8a3d', pebble: '#6c6373', flower: ['#ff8a3d', '#ffd166'] },
      CYBER:   { tuft: '#3b376b', tuftHi: '#5ef2ff', pebble: '#4a4678', flower: ['#5ef2ff', '#ff5ee2'] }
    };
    const pal = paletteByBiome[regionKey] || paletteByBiome.MEADOW;

    const pushScatter = (gx, gy, item) => {
      const cx = (gx / CHUNK_SIZE) | 0, cy = (gy / CHUNK_SIZE) | 0;
      if (cx >= 0 && cy >= 0 && cx < zChunks && cy < zChunks) {
        scatterChunks[cx * zChunks + cy].push(item);
      }
    };

    const sb = (!zone.isCave && !zone.isInterior && zone.bounds) ? zone.bounds : { x0: 0, x1: N, y0: 0, y1: N };
    const stc = zone.townCenter || { gx: Math.floor(N / 2), gy: Math.floor(N / 2) };
    const sx0 = Math.max(12, sb.x0 + 18), sx1 = Math.min(N - 12, sb.x1 - 18);
    const sy0 = Math.max(12, sb.y0 + 18), sy1 = Math.min(N - 12, sb.y1 - 18);
    for (let x = sx0; x < sx1; x += 2) {
      for (let y = sy0; y < sy1; y += 2) {
        const idx = x * N + y;
        const tid = tiles[idx];
        if (isLiq(tid)) continue;

        const e = elevMap ? elevMap[idx] : 0;
        const nL = tiles[(x - 1) * N + y], nR = tiles[(x + 1) * N + y];
        const nU = tiles[x * N + (y - 1)], nD = tiles[x * N + (y + 1)];
        const touchesDiffTile = (nL !== tid || nR !== tid || nU !== tid || nD !== tid);
        const touchesRoad = !isRoadLike(tid) && (isRoadLike(nL) || isRoadLike(nR) || isRoadLike(nU) || isRoadLike(nD));

        let touchesCliff = false;
        if (elevMap) {
          const eL = elevMap[(x - 1) * N + y], eR = elevMap[(x + 1) * N + y];
          const eU = elevMap[x * N + (y - 1)], eD = elevMap[x * N + (y + 1)];
          touchesCliff = (Math.max(eL, eR, eU, eD) > e);
        }

        const r = hash2(x, y, 811);
        const fbm = smoothNoise(x * 0.055, y * 0.055, 53) * 0.65 + smoothNoise(x * 0.13, y * 0.13, 97) * 0.35;

        // 1) Cluster rocks snugly at cliff bases in Vòng 2/3 only (never inside Vòng 0/1 town!)
        const distFromC = Math.hypot(x - stc.gx, y - stc.gy);
        if (distFromC > 118 && touchesCliff && !isRoadLike(tid) && !(zone.rampMap && zone.rampMap[idx]) && r > 0.72) {
          const bRocks = (SPRITES.BIOME_PROPS && SPRITES.BIOME_PROPS[regionKey] && SPRITES.BIOME_PROPS[regionKey].rock) || SPRITES.rock;
          const rockSpr = bRocks[r > 0.86 ? 1 : 0] || bRocks[0];
          if (rockSpr) addProp(x, y, rockSpr, 14, 17, -1, { organic: true, isBiomeRock: true, noShadow: true });
          continue;
        }

        // 2) Ground scatter decals (zero collision) along road borders, biome transitions, & natural patches
        const wantScatter = touchesRoad ? (r > 0.48) : (touchesDiffTile ? (r > 0.56) : (fbm > 0.56 && r > 0.74));
        if (!wantScatter) continue;

        const org = computeOrganicProps(x, y, hash2);

        // In Sunken Pyramid, use the real desert_scatter.png sprite on sandy patches
        if (regionKey === 'PYRAMID' && SPRITES.terrainDesert && SPRITES.terrainDesert.desert_scatter && r > 0.84) {
          pushScatter(x, y, {
            gx: x, gy: y, kind: 'sprite',
            sprite: SPRITES.terrainDesert.desert_scatter,
            flipX: org.flipX, scale: org.scale * 0.55,
            jx: org.jx, jy: org.jy
          });
          continue;
        }

        const kind = touchesRoad ? (r > 0.72 ? 'crack' : 'pebble') :
                     (r > 0.86 ? 'flower' : (r > 0.66 ? 'tuft' : 'twig'));
        pushScatter(x, y, {
          gx: x, gy: y, kind,
          flipX: org.flipX, scale: org.scale,
          jx: org.jx, jy: org.jy,
          col1: pal.tuft, col2: pal.tuftHi,
          pebbleCol: pal.pebble,
          flowerCol: pal.flower[Math.floor(r * 17) % pal.flower.length]
        });
      }
    }

    // 3) Tight grounding scatter hugging Mega Landmark masonry bases (zero collision)
    if (zone.megaLandmarks) {
      for (const lm of zone.megaLandmarks) {
        const baseR = (lm.blockRad || 9);
        for (let a = 0; a < 24; a++) {
          const ang = (a / 24) * Math.PI * 2;
          const ringR = baseR + (a % 2 === 0 ? 0.8 : 1.7);
          const sx = Math.round(lm.gx + Math.cos(ang) * ringR);
          const sy = Math.round(lm.gy + Math.sin(ang) * ringR);
          if (sx < 6 || sy < 6 || sx >= N - 6 || sy >= N - 6) continue;
          const org = computeOrganicProps(sx, sy, hash2);
          pushScatter(sx, sy, {
            gx: sx, gy: sy,
            kind: (a % 3 === 0) ? 'pebble' : (a % 3 === 1 ? 'tuft' : 'crack'),
            flipX: org.flipX, scale: org.scale * 0.95,
            jx: org.jx, jy: org.jy,
            col1: pal.tuft, col2: pal.tuftHi,
            pebbleCol: pal.pebble,
            flowerCol: pal.flower[a % pal.flower.length]
          });
        }
      }
    }

    zone.scatterChunks = scatterChunks;
  }

  /**
   * Fast 60 FPS renderer for non-colliding ground scatter layer inside visible chunks.
   */
  function drawScatterChunk() { return; }
  function _unusedDrawScatterChunk(ctx, list, zone, getGroundScreenY, LAND_ELEV, minWX, maxWX, minWY, maxWY) {
    if (!list || !list.length) return;
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      const wx = (s.gx - s.gy) * 16 + s.jx;
      const wy = (s.gx + s.gy) * 8 + s.jy;
      if (wx < minWX - 80 || wx > maxWX + 80 || wy < minWY - 60 || wy > maxWY + 80) continue;
      const tElev = getElev(zone, s.gx, s.gy);
      const gy = getGroundScreenY(s.gx, s.gy, LAND_ELEV, tElev) + s.jy;

      if (s.kind === 'sprite' && s.sprite) {
        const dw = Math.round(s.sprite.width * s.scale);
        const dh = Math.round(s.sprite.height * s.scale);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.translate(Math.round(wx), Math.round(gy));
        if (s.flipX) ctx.scale(-1, 1);
        ctx.drawImage(s.sprite, -Math.round(dw / 2), -Math.round(dh * 0.62), dw, dh);
        ctx.restore();
      } else if (s.kind === 'tuft') {
        const dir = s.flipX ? -1 : 1;
        const sc = s.scale;
        ctx.fillStyle = s.col1;
        ctx.fillRect(Math.round(wx - 4 * sc), Math.round(gy - 2 * sc), Math.round(3 * sc), Math.round(3 * sc));
        ctx.fillRect(Math.round(wx + 1 * dir * sc), Math.round(gy - 4 * sc), Math.round(2 * sc), Math.round(4 * sc));
        ctx.fillStyle = s.col2;
        ctx.fillRect(Math.round(wx - 2 * sc), Math.round(gy - 3 * sc), Math.round(2 * sc), Math.round(2 * sc));
      } else if (s.kind === 'flower') {
        ctx.fillStyle = s.col1;
        ctx.fillRect(Math.round(wx - 3), Math.round(gy - 1), 6, 2);
        ctx.fillStyle = s.flowerCol;
        ctx.fillRect(Math.round(wx - 2), Math.round(gy - 3), 2, 2);
        ctx.fillRect(Math.round(wx + 2), Math.round(gy - 2), 2, 2);
      } else if (s.kind === 'pebble') {
        ctx.fillStyle = 'rgba(12, 14, 28, 0.32)';
        ctx.fillRect(Math.round(wx - 3), Math.round(gy + 1), 6, 2);
        ctx.fillStyle = s.pebbleCol;
        ctx.fillRect(Math.round(wx - 3), Math.round(gy - 1), 4, 2);
        ctx.fillRect(Math.round(wx + 2), Math.round(gy), 2, 2);
      } else if (s.kind === 'crack') {
        ctx.fillStyle = 'rgba(18, 20, 38, 0.36)';
        ctx.fillRect(Math.round(wx - 5), Math.round(gy), 5, 1);
        ctx.fillRect(Math.round(wx - 1), Math.round(gy + 1), 4, 1);
      } else {
        // twig
        ctx.fillStyle = '#6e4a2c';
        ctx.fillRect(Math.round(wx - 4), Math.round(gy), 7, 1);
        ctx.fillRect(Math.round(wx + 1), Math.round(gy - 1), 2, 1);
      }
    }
  }

  /**
   * Build a cozy 14x10 tile biome-themed interior room for any enterable building
   * (landmark, shop, forge, lodge, shrine) with a Host NPC and glowing [F] Exit door.
   */
  function buildInteriorRoom(entMeta, surfaceZone, deps) {
    const { T, SPRITES, REGIONS, CHUNK_SIZE, MINIMAP_COLORS } = deps;
    const N = 16; // 16x16 backing grid hosting a crisp 14x10 interior room (x: 1..14, y: 3..12)
    const CHUNK_COUNT = Math.ceil(N / CHUNK_SIZE);
    const tiles = new Uint8Array(N * N);
    const flags = new Uint8Array(N * N);
    const elevMap = new Uint8Array(N * N);
    const rampMap = new Uint8Array(N * N);
    const propChunks = Array.from({ length: CHUNK_COUNT * CHUNK_COUNT }, () => []);
    const moverChunks = Array.from({ length: CHUNK_COUNT * CHUNK_COUNT }, () => []);

    const floorByBiome = {
      MEADOW:  T.STONE_PLAZA,
      WOODS:   T.WOOD_BRIDGE,
      PYRAMID: T.SAND_BRICK,
      FROST:   T.STONE_PLAZA,
      FOUNDRY: T.FOUNDRY_FLOOR,
      CYBER:   T.CYBER_FLOOR
    };
    const rugByBiome = {
      MEADOW:  T.FLOWER_GRASS,
      WOODS:   T.DIRT_PATH,
      PYRAMID: T.SAND,
      FROST:   T.ICE_SLIP,
      FOUNDRY: T.RAIL_FLOOR,
      CYBER:   T.ROAD_CYBER
    };
    const floorTid = floorByBiome[entMeta.regionKey] || T.STONE_PLAZA;
    const rugTid = rugByBiome[entMeta.regionKey] || T.DIRT_PATH;
    const packFlags = (walkable, variant, speedTier) => (walkable ? 1 : 0) | ((variant & 3) << 1) | ((speedTier & 3) << 3);

    // 14x10 room: x in [1..14], y in [3..12]
    for (let x = 1; x <= 14; x++) {
      for (let y = 3; y <= 12; y++) {
        const idx = x * N + y;
        const isBorder = (x === 1 || x === 14 || y === 3 || y === 12);
        const isRug = (x >= 5 && x <= 10 && y >= 6 && y <= 9);
        tiles[idx] = isRug ? rugTid : floorTid;
        flags[idx] = packFlags(!isBorder, (x + y) % 3, 2);
        elevMap[idx] = isBorder ? 1 : 0;
      }
    }

    // Exit doorway tile at South wall center (x=7..8, y=12)
    const exitTile = { gx: 7, gy: 12 };
    tiles[7 * N + 12] = T.PORTAL_TILE;
    flags[7 * N + 12] = packFlags(true, 0, 2);
    elevMap[7 * N + 12] = 0;
    tiles[8 * N + 12] = floorTid;
    flags[8 * N + 12] = packFlags(true, 0, 2);
    elevMap[8 * N + 12] = 0;

    const addRoomProp = (gx, gy, sprite, ox, oy, extra = {}) => {
      if (!sprite) return;
      const isCustom = !!(sprite && sprite._isCustomAsset);
      const p = {
        ...extra,
        gx, gy, sprite,
        ox: isCustom ? sprite._anchorOx : ox,
        oy: isCustom ? sprite._anchorOy : oy,
        origSprite: sprite, origOx: isCustom ? sprite._anchorOx : ox, origOy: isCustom ? sprite._anchorOy : oy,
        shadowRx: isCustom ? Math.min(24, sprite._shadowRx) : 10,
        shadowRy: isCustom ? Math.min(12, sprite._shadowRy) : 5
      };
      propChunks[0].push(p);
    };

    // Corner lamps & themed furniture
    const lampSpr = SPRITES.streetLamp[entMeta.regionKey === 'CYBER' ? 'cyber' : (entMeta.regionKey === 'FROST' ? 'frost' : 'warm')];
    for (const [lx, ly] of [[2, 4], [13, 4], [2, 11], [13, 11]]) {
      addRoomProp(lx, ly, lampSpr, 11, 42, { lampGlow: 'rgba(255, 225, 145, 0.34)' });
    }
    addRoomProp(3, 5, SPRITES.crate, 16, 24);
    addRoomProp(12, 5, SPRITES.barrel, 14, 21);
    if (entMeta.poiType === 'shrine' || entMeta.poiType === 'landmark') {
      addRoomProp(7, 5, SPRITES.iceCrystal, 23, 50);
    } else {
      addRoomProp(4, 10, SPRITES.bench, 16, 17);
      addRoomProp(11, 10, SPRITES.bench, 16, 17);
    }

    const hostTitles = {
      shop:     ['Merchant',       'Chào mừng tới cửa hàng! Các vật phẩm hiếm từ Vòng 2 và Vòng 3 luôn được thu mua giá cao.'],
      forge:    ['Master Smith',   'Lò rèn luôn đỏ lửa! Hãy mang gỗ quý và quặng từ vành đai ngoài về để nâng cấp trang bị.'],
      lodge:    ['Hall Keeper',    'Mời bạn nghỉ chân trong sảnh ấm áp. Phía ngoài Vòng 2 có 2 cửa hang ẩn sâu ở Vòng 3 đấy!'],
      shrine:   ['Shrine Oracle',  'Năng lượng cổ xưa hội tụ tại đây. Chặt xuyên vành đai rừng Vòng 2 sẽ dẫn tới những hang động bị lãng quên.'],
      landmark: ['Citadel Keeper', 'Chào mừng tới đại sảnh trung tâm! Từ đây 4 đại lộ tỏa ra khu phố Vòng 1 và 4 cổng thị trấn.']
    };
    const [hostName, hostGreeting] = hostTitles[entMeta.poiType] || hostTitles.lodge;

    const npcs = [{
      id: 950,
      regionKey: entMeta.regionKey,
      name: hostName,
      role: entMeta.name,
      gx: 7, gy: 6, homeX: 7, homeY: 6, tx: 7, ty: 6,
      radius: 2, facingLeft: false, animT: 0, waitT: 99,
      lines: [
        hostGreeting,
        `Bạn đang ở bên trong ${entMeta.name} (phòng nội thất 14×10).`,
        'Bấm [F] hoặc bước lên ô cửa phát sáng phía Nam để quay ra ngoài phố.'
      ]
    }];

    const mm = document.createElement('canvas');
    mm.width = 150; mm.height = 150;
    const mctx = mm.getContext('2d');
    mctx.fillStyle = '#0d1020';
    mctx.fillRect(0, 0, 150, 150);
    const cellPx = 150 / N;
    for (let x = 0; x < N; x++) {
      for (let y = 0; y < N; y++) {
        const tid = tiles[x * N + y];
        if (tid === T.VOID) continue;
        mctx.fillStyle = MINIMAP_COLORS[tid] || '#556080';
        mctx.fillRect(x * cellPx, y * cellPx, Math.ceil(cellPx), Math.ceil(cellPx));
      }
    }

    return {
      isInterior: true,
      isCave: true, // reuses smooth exit/lighting flow
      caveMeta: entMeta,
      surfaceZone,
      regionKey: entMeta.regionKey,
      region: REGIONS[entMeta.regionKey],
      size: N,
      chunkCount: CHUNK_COUNT,
      tiles, flags, elevMap, rampMap,
      propChunks, moverChunks,
      megaLandmarks: [],
      choppedProps: [],
      pois: [{ id: entMeta.id, name: entMeta.name, desc: 'Nội thất 14×10.', gx: 7, gy: 7, cx: 7, cy: 7, found: true }],
      npcs,
      chimneys: [],
      globalDrones: [],
      caves: [],
      enterables: [],
      spawn: { gx: 7, gy: 10 },
      portal: exitTile,
      minimapBase: mm
    };
  }

  /**
   * Subtle glowing doorway beacon ONLY for enterable: true structures.
   */
  function drawEnterableBeacons(ctx, zone, getGroundScreenY, LAND_ELEV, minWX, maxWX, minWY, maxWY, now) {
    if (!zone || !zone.enterables || !zone.enterables.length) return;
    const pulse = 0.55 + 0.35 * Math.sin(now * 0.006);
    const colorByType = {
      landmark: '#ffe066',
      shop:     '#7be856',
      forge:    '#ff9f43',
      lodge:    '#70d6ff',
      shrine:   '#c77dff',
      cave:     '#ff7b54',
      portal:   '#5ef2ff'
    };
    for (let i = 0; i < zone.enterables.length; i++) {
      const e = zone.enterables[i];
      if (e.poiType === 'portal') continue; // Portal already has its own glowing tile
      const wx = (e.gx - e.gy) * 16;
      const wy = (e.gx + e.gy) * 8;
      if (wx < minWX - 80 || wx > maxWX + 80 || wy < minWY - 80 || wy > maxWY + 80) continue;
      const tElev = getElev(zone, e.gx, e.gy);
      const gy = getGroundScreenY(e.gx, e.gy, LAND_ELEV, tElev);
      const col = colorByType[e.poiType] || '#ffe066';

      ctx.save();
      // Soft glowing doorway mat ring
      ctx.strokeStyle = col;
      ctx.globalAlpha = pulse;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(wx, gy, 11 + pulse * 2.5, 5.5 + pulse * 1.2, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle floating diamond doorway marker
      const bob = Math.sin(now * 0.005 + i) * 2.5;
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(wx, gy - 26 + bob);
      ctx.lineTo(wx + 4, gy - 21 + bob);
      ctx.lineTo(wx, gy - 16 + bob);
      ctx.lineTo(wx - 4, gy - 21 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * Circular foot hitbox (R = 0.28 tile) + 2-axis Wall Sliding + Corner Nudge!
   */
  const FOOT_RADIUS = 0.28;

  function canFootStandAt(zone, curGx, curGy, fx, fy, zoneWalkable) {
    const r = FOOT_RADIUS;
    const probes = [
      [Math.round(fx), Math.round(fy)],
      [Math.round(fx - r), Math.round(fy - r)],
      [Math.round(fx + r), Math.round(fy - r)],
      [Math.round(fx - r), Math.round(fy + r)],
      [Math.round(fx + r), Math.round(fy + r)]
    ];
    for (let i = 0; i < probes.length; i++) {
      const tx = probes[i][0], ty = probes[i][1];
      if (!zoneWalkable(zone, tx, ty)) return false;
      if (!canStepElevation(zone, curGx, curGy, tx, ty)) return false;
    }
    return true;
  }

  function moveHeroWithCollision(zone, hero, dgx, dgy, step, zoneWalkable) {
    const curGx = Math.round(hero.gx), curGy = Math.round(hero.gy);
    const tryX = hero.gx + dgx * step;
    const tryY = hero.gy + dgy * step;

    // 1) Resolve X axis independently + Corner Nudge on Y if grazing a stair/wall corner
    if (Math.abs(dgx) > 1e-4) {
      if (canFootStandAt(zone, curGx, curGy, tryX, hero.gy, zoneWalkable)) {
        hero.gx = tryX;
      } else {
        const nudgeStep = Math.min(0.18, step * 0.9);
        for (const dir of [-1, 1]) {
          if (canFootStandAt(zone, curGx, curGy, tryX, hero.gy + dir * 0.30, zoneWalkable)) {
            hero.gy += dir * nudgeStep;
            break;
          }
        }
      }
    }

    // 2) Resolve Y axis independently + Corner Nudge on X if grazing a stair/wall corner
    const midGx = Math.round(hero.gx), midGy = Math.round(hero.gy);
    if (Math.abs(dgy) > 1e-4) {
      if (canFootStandAt(zone, midGx, midGy, hero.gx, tryY, zoneWalkable)) {
        hero.gy = tryY;
      } else {
        const nudgeStep = Math.min(0.18, step * 0.9);
        for (const dir of [-1, 1]) {
          if (canFootStandAt(zone, midGx, midGy, hero.gx + dir * 0.30, tryY, zoneWalkable)) {
            hero.gx += dir * nudgeStep;
            break;
          }
        }
      }
    }
  }

  /**
   * Continuous elevation sampling across RAMP tiles so hero.smoothElev glides
   * smoothly instead of snapping 0 -> 1 at tile borders.
   */
  function getContinuousElev(zone, fx, fy) {
    if (!zone || !zone.elevMap) return 0;
    const gx = Math.round(fx), gy = Math.round(fy);
    const baseE = getElev(zone, gx, gy);
    if (!isRamp(zone, gx, gy)) return baseE;

    const x0 = Math.floor(fx), y0 = Math.floor(fy);
    const u = Math.max(0, Math.min(1, fx - x0));
    const v = Math.max(0, Math.min(1, fy - y0));
    const e00 = getElev(zone, x0, y0);
    const e10 = getElev(zone, x0 + 1, y0);
    const e01 = getElev(zone, x0, y0 + 1);
    const e11 = getElev(zone, x0 + 1, y0 + 1);
    // Only blend tiles within Δelev <= 1 so cliffs don't pull interpolation
    const c10 = Math.abs(e10 - baseE) <= 1 ? e10 : baseE;
    const c01 = Math.abs(e01 - baseE) <= 1 ? e01 : baseE;
    const c11 = Math.abs(e11 - baseE) <= 1 ? e11 : baseE;
    const c00 = Math.abs(e00 - baseE) <= 1 ? e00 : baseE;
    return (c00 * (1 - u) + c10 * u) * (1 - v) + (c01 * (1 - u) + c11 * u) * v;
  }

  /**
   * Elevation-aware mouse picking: probes from elev = 3 down to 0 so clicking
   * on a hilltop picks the hilltop tile rather than clicking through to lower ground behind it.
   */
  function screenToGridElevated(zone, wx, wy, TW, TH, LAND_ELEV, T) {
    const N = zone ? zone.size : 0;
    if (zone && zone.elevMap) {
      for (let e = 3; e >= 0; e--) {
        const wyAdj = wy + LAND_ELEV + e * ELEV_STEP;
        const gx = Math.round((wx / (TW / 2) + wyAdj / (TH / 2)) / 2);
        const gy = Math.round((wyAdj / (TH / 2) - wx / (TW / 2)) / 2);
        if (gx >= 0 && gy >= 0 && gx < N && gy < N) {
          if (zone.tiles[gx * N + gy] !== T.VOID && getElev(zone, gx, gy) === e) {
            return { gx, gy };
          }
        }
      }
    }
    const wyAdj = wy + LAND_ELEV;
    return {
      gx: Math.round((wx / (TW / 2) + wyAdj / (TH / 2)) / 2),
      gy: Math.round((wyAdj / (TH / 2) - wx / (TW / 2)) / 2)
    };
  }

  /**
   * Unstuck Failsafe: if Hero ever ends up on a non-walkable tile (e.g. cave exit or tree regrowth),
   * BFS within radius 3 and smoothly relocate to the nearest walkable tile.
   */
  function ensureHeroUnstuck(zone, hero, zoneWalkable) {
    if (!zone || !hero) return false;
    const sx = Math.round(hero.gx), sy = Math.round(hero.gy);
    if (zoneWalkable(zone, sx, sy)) return false;

    const baseE = getElev(zone, sx, sy);
    let best = null, bestScore = 1e9;
    for (let r = 1; r <= 3; r++) {
      for (let dx = -r; dx <= r; dx++) {
        for (let dy = -r; dy <= r; dy++) {
          const nx = sx + dx, ny = sy + dy;
          if (!zoneWalkable(zone, nx, ny)) continue;
          const eDiff = Math.abs(getElev(zone, nx, ny) - baseE);
          const score = Math.hypot(dx, dy) + eDiff * 1.5;
          if (score < bestScore) { bestScore = score; best = { gx: nx, gy: ny }; }
        }
      }
      if (best) break;
    }
    if (best) {
      hero.gx = best.gx;
      hero.gy = best.gy;
      hero.path = [];
      return true;
    }
    return false;
  }

  /**
   * F3 Debug Overlay: semi-transparent teal diamonds for RAMP/STAIR tiles,
   * soft red for blocked/cliff tiles, plus Hero's 0.28-tile circular foot hitbox.
   */
  function drawCollisionDebugOverlay(ctx, zone, hero, minSum, maxSum, minDiff, maxDiff, getGroundScreenY, LAND_ELEV, T) {
    if (!zone || !ctx) return;
    const N = zone.size;
    for (let sum = minSum; sum <= maxSum; sum++) {
      let gxStart = Math.max(0, Math.ceil((sum + minDiff) / 2));
      let gxEnd   = Math.min(N - 1, Math.floor((sum + maxDiff) / 2));
      if (sum - gxStart >= N) gxStart = sum - (N - 1);
      if (sum - gxEnd < 0) gxEnd = sum;
      for (let gx = gxStart; gx <= gxEnd; gx++) {
        const gy = sum - gx;
        const idx = gx * N + gy;
        if (zone.tiles[idx] === T.VOID) continue;
        const ramp = isRamp(zone, gx, gy);
        const blocked = (zone.flags[idx] & 1) === 0;
        if (!ramp && !blocked) continue;

        const wx = (gx - gy) * 16;
        const tElev = getElev(zone, gx, gy);
        const groundY = getGroundScreenY(gx, gy, LAND_ELEV, tElev);

        ctx.fillStyle = ramp ? 'rgba(0, 235, 195, 0.38)' : 'rgba(255, 75, 95, 0.30)';
        ctx.beginPath();
        ctx.moveTo(wx, groundY - 8);
        ctx.lineTo(wx + 16, groundY);
        ctx.lineTo(wx, groundY + 8);
        ctx.lineTo(wx - 16, groundY);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Draw Hero's 0.28-tile circular foot hitbox
    const hwx = (hero.gx - hero.gy) * 16;
    const hgy = getGroundScreenY(hero.gx, hero.gy, LAND_ELEV, hero.smoothElev || 0);
    ctx.strokeStyle = '#00ffcc';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(hwx, hgy, FOOT_RADIUS * 32, FOOT_RADIUS * 16, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const SAVE_KEY = 'iso_playground_state_v1';
  function saveWorldState(payload) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ ...payload, ts: Date.now() }));
    } catch (_) {}
  }
  function loadWorldState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return (parsed && typeof parsed === 'object') ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  window.WORLD_EXT = {
    ELEV_STEP,
    getElev,
    isRamp,
    canStepElevation,
    moveHeroWithCollision,
    getContinuousElev,
    screenToGridElevated,
    ensureHeroUnstuck,
    drawCollisionDebugOverlay,
    buildElevationAndRamps,
    drawTileCliffAndRamp,
    drawRoadAutoTileAndEdge,
    placeBiomeCavesAndTerrain,
    buildCaveZone,
    buildInteriorRoom,
    drawEnterableBeacons,
    drawCaveLighting,
    bakeToneVariants,
    computeOrganicProps,
    buildScatterAndCliffRocks,
    drawScatterChunk,
    saveWorldState,
    loadWorldState
  };
})();
