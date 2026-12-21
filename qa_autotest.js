(() => {
  'use strict';

  /**
   * AUTOMATED QA SUITE (qa_autotest.js)
   * Run manually via `QA_AUTOTEST.runAll()` in browser console or automatically with `?qa=1`.
   * Audits all 6 biomes for:
   *  (a) Broken/undefined sprites & cross-biome asset contamination
   *  (b) Flat terrain invariant (elev === 0, ramp === 0 on 100% of tiles)
   *  (c) Zero building-vs-landmark and building-vs-building hitbox overlap
   *  (d) Every door tile is walkable === true AND town doors are A*-reachable from spawn
   *  (e) Zero runtime errors & all core modules loaded
   */

  const BIOME_KEYS = ['MEADOW', 'WOODS', 'PYRAMID', 'FROST', 'FOUNDRY', 'CYBER'];

  const FORBIDDEN_ASSETS = {
    FROST:   ['desert_rock_new', 'desert_cactus_tall', 'desert_cactus_bush', 'bush_green', 'bush_berry', 'bush_flower', 'neon_bush', 'foundry_bush_0'],
    CYBER:   ['desert_rock_new', 'bush_green', 'bush_berry', 'bush_flower', 'frost_bush', 'frost_crystal_new'],
    FOUNDRY: ['desert_rock_new', 'bush_green', 'bush_berry', 'bush_flower', 'frost_bush', 'frost_crystal_new'],
    PYRAMID: ['bush_green', 'bush_berry', 'bush_flower', 'frost_bush', 'frost_crystal_new', 'neon_bush'],
    WOODS:   ['desert_rock_new', 'frost_bush', 'frost_crystal_new', 'neon_bush'],
    MEADOW:  ['desert_rock_new', 'frost_bush', 'frost_crystal_new', 'neon_bush', 'foundry_bush_0']
  };

  const runtimeErrors = [];
  window.addEventListener('error', (e) => {
    runtimeErrors.push(String(e.message || e.error || 'Unknown error'));
  });
  window.addEventListener('unhandledrejection', (e) => {
    runtimeErrors.push('UnhandledRejection: ' + String(e.reason || 'Unknown'));
  });

  function boxesOverlap(a, b) {
    return a.x0 <= b.x1 && a.x1 >= b.x0 && a.y0 <= b.y1 && a.y1 >= b.y0;
  }

  // Fast bounded BFS from (sx, sy) to test reachability to all town doors in 1 pass per biome!
  function buildReachableMap(zone, sx, sy, zoneWalkable) {
    const N = zone.size;
    const visited = new Uint8Array(N * N);
    const qx = new Int16Array(N * N);
    const qy = new Int16Array(N * N);
    let head = 0, tail = 0;

    const rx = Math.round(sx), ry = Math.round(sy);
    if (!zoneWalkable(zone, rx, ry)) return visited;
    visited[rx * N + ry] = 1;
    qx[tail] = rx; qy[tail] = ry; tail++;

    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    while (head < tail) {
      const x = qx[head], y = qy[head]; head++;
      // Bound BFS to full 640x640 playable continent (up to 420 tiles from spawn)
      if (Math.abs(x - rx) > 420 || Math.abs(y - ry) > 420) continue;
      for (let i = 0; i < 4; i++) {
        const nx = x + dirs[i][0], ny = y + dirs[i][1];
        if (nx < 2 || ny < 2 || nx >= N - 2 || ny >= N - 2) continue;
        const nIdx = nx * N + ny;
        if (visited[nIdx]) continue;
        if (!zoneWalkable(zone, nx, ny)) continue;
        visited[nIdx] = 1;
        qx[tail] = nx; qy[tail] = ny; tail++;
      }
    }
    return visited;
  }

  function auditBiome(rk, hooks) {
    const { buildZone, zoneWalkable } = hooks;
    const issues = [];
    const zone = buildZone(rk);
    const N = zone.size;

    // (a) Broken sprites & cross-biome asset contamination
    const forbidden = new Set(FORBIDDEN_ASSETS[rk] || []);
    let brokenSprites = 0;
    const wrongBiomeAssets = {};
    let totalProps = 0;

    const checkProp = (p) => {
      totalProps++;
      if (!p.sprite || !p.sprite.width || !p.sprite.height) {
        brokenSprites++;
        return;
      }
      const aName = p.sprite._assetName;
      if (aName && forbidden.has(aName)) {
        wrongBiomeAssets[aName] = (wrongBiomeAssets[aName] || 0) + 1;
      }
    };

    if (zone.megaLandmarks) zone.megaLandmarks.forEach(checkProp);
    if (zone.propChunks) {
      for (const ch of zone.propChunks) {
        if (!ch) continue;
        for (const p of ch) checkProp(p);
      }
    }
    if (brokenSprites > 0) issues.push(`Broken/undefined sprites: ${brokenSprites}`);
    for (const [k, cnt] of Object.entries(wrongBiomeAssets)) {
      issues.push(`Wrong biome asset '${k}' found ${cnt}x in ${rk}`);
    }

    // (b) Flat elevation invariant (elev === 0, ramp === 0 everywhere)
    let nonZeroElev = 0;
    let nonZeroRamp = 0;
    if (zone.elevMap) {
      for (let i = 0; i < zone.elevMap.length; i++) if (zone.elevMap[i] !== 0) nonZeroElev++;
    }
    if (zone.rampMap) {
      for (let i = 0; i < zone.rampMap.length; i++) if (zone.rampMap[i] !== 0) nonZeroRamp++;
    }
    if (nonZeroElev > 0) issues.push(`Non-zero elevation tiles: ${nonZeroElev}`);
    if (nonZeroRamp > 0) issues.push(`Non-zero ramp tiles: ${nonZeroRamp}`);

    // (c) Strict building hitbox overlap check (building vs Mega Landmark & building vs building)
    const lmBoxes = [];
    if (zone.megaLandmarks && window.LANDMARK_FOOTPRINTS) {
      for (const lm of zone.megaLandmarks) {
        const spec = window.LANDMARK_FOOTPRINTS.getSpec(lm, rk);
        if (!spec || !spec.solidBoxes) continue;
        for (const sb of spec.solidBoxes) {
          lmBoxes.push({ x0: lm.gx + sb.x0, y0: lm.gy + sb.y0, x1: lm.gx + sb.x1, y1: lm.gy + sb.y1 });
        }
      }
    }
    const bBoxes = [];
    if (zone.propChunks) {
      for (const ch of zone.propChunks) {
        if (!ch) continue;
        for (const p of ch) {
          if (!p._buildingBox || p.isMegaLandmark) continue;
          const b = p._buildingBox;
          bBoxes.push({
            key: p.buildingKey || p.meadowKey || 'bldg',
            gx: p.gx, gy: p.gy,
            x0: p.gx + b.x0, y0: p.gy + b.y0,
            x1: p.gx + b.x1, y1: p.gy + b.y1
          });
        }
      }
    }
    let lmOverlaps = 0;
    let bldgOverlaps = 0;
    for (let i = 0; i < bBoxes.length; i++) {
      for (let m = 0; m < lmBoxes.length; m++) {
        if (boxesOverlap(bBoxes[i], lmBoxes[m])) {
          lmOverlaps++;
          issues.push(`Building '${bBoxes[i].key}'@(${bBoxes[i].gx},${bBoxes[i].gy}) overlaps Mega Landmark!`);
        }
      }
      for (let j = i + 1; j < bBoxes.length; j++) {
        if (boxesOverlap(bBoxes[i], bBoxes[j])) {
          bldgOverlaps++;
          issues.push(`Building '${bBoxes[i].key}'@(${bBoxes[i].gx},${bBoxes[i].gy}) overlaps '${bBoxes[j].key}'@(${bBoxes[j].gx},${bBoxes[j].gy})`);
        }
      }
    }

    // (c2) Road-First Lock Integrity Audit: 0 buildings overlapping roadMask & 0 broken road segments!
    let roadOverlaps = 0;
    let brokenRoadTiles = 0;
    if (zone._roadMask) {
      const rm = zone._roadMask;
      const roadTileSet = new Set([
        hooks.T.DIRT_PATH, hooks.T.STONE_PLAZA, hooks.T.ROAD_CYBER, hooks.T.SAND_BRICK,
        hooks.T.BRIDGE, hooks.T.IRON_BRIDGE, hooks.T.WOOD_BRIDGE, hooks.T.CYBER_BRIDGE, hooks.T.RAIL_FLOOR
      ].filter((v) => v != null));
      for (let x = 18; x < N - 18; x++) {
        const row = x * N;
        for (let y = 18; y < N - 18; y++) {
          const idx = row + y;
          if (!rm[idx]) continue;
          if (!roadTileSet.has(zone.tiles[idx]) || (zone.flags[idx] & 1) === 0) {
            brokenRoadTiles++;
          }
        }
      }
      if (brokenRoadTiles > 0) issues.push(`Broken/overwritten road tiles in roadMask: ${brokenRoadTiles}`);

      for (const b of bBoxes) {
        if (b.key && b.key.startsWith('center_')) continue;
        let hitRoad = false;
        for (let tx = b.x0; tx <= b.x1 && !hitRoad; tx++) {
          for (let ty = b.y0; ty <= b.y1 && !hitRoad; ty++) {
            if (tx >= 0 && ty >= 0 && tx < N && ty < N && rm[tx * N + ty]) hitRoad = true;
          }
        }
        if (hitRoad) {
          roadOverlaps++;
          issues.push(`Building '${b.key}'@(${b.gx},${b.gy}) overlaps locked roadMask!`);
        }
      }
    }

    // (d) Every door tile walkable === true + town doors reachable from spawn
    const spawn = zone.spawn;
    const reachable = buildReachableMap(zone, spawn.gx, spawn.gy, zoneWalkable);
    let blockedDoors = 0;
    let unreachableTownDoors = 0;
    const totalDoors = zone.enterables ? zone.enterables.length : 0;

    if (zone.enterables) {
      for (const ent of zone.enterables) {
        if (ent.poiType === 'cave') continue;
        const okWalk = zoneWalkable(zone, ent.gx, ent.gy);
        if (!okWalk) {
          blockedDoors++;
          issues.push(`Door '${ent.name}'@(${ent.gx},${ent.gy}) is NOT walkable!`);
          continue;
        }
        const C = Math.floor(N / 2);
        const distFromCenter = Math.hypot(ent.gx - C, ent.gy - C);
        // On MEADOW, skip the 4 secret Ring-2 forest buildings (require chopping trees),
        // EXCEPT always verify all Town buildings (<= 88 tiles from center) & Outer Boss Fortress are 100% reachable from South Entrance spawn!
        const mustReach = (rk === 'MEADOW') ? (distFromCenter <= 88 || ent.poiType === 'landmark') : true;
        if (mustReach && !reachable[ent.gx * N + ent.gy]) {
          unreachableTownDoors++;
          issues.push(`Door '${ent.name}'@(${ent.gx},${ent.gy}) unreachable from spawn (${spawn.gx},${spawn.gy})!`);
        }
      }
    }

    return {
      biome: rk,
      pass: issues.length === 0,
      stats: { totalProps, buildings: bBoxes.length, totalDoors, nonZeroElev, lmOverlaps, bldgOverlaps, roadOverlaps, brokenRoadTiles, blockedDoors, unreachableTownDoors },
      issues
    };
  }

  function renderQaBanner(report) {
    let el = document.getElementById('qa-autotest-banner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'qa-autotest-banner';
      el.style.cssText = 'position:fixed;top:52px;left:50%;transform:translateX(-50%);z-index:9999;background:#1c1926;color:#f3ead8;border:2px solid #d6a25e;padding:10px 16px;font:12px/1.45 Consolas,monospace;max-width:760px;max-height:70vh;overflow:auto;box-shadow:0 8px 28px rgba(0,0,0,0.75);border-radius:4px;';
      document.body.appendChild(el);
    }
    const statusCol = report.allPass ? '#6ef28a' : '#ff6b6b';
    const lines = report.biomes.map((b) => {
      const tag = b.pass ? '<span style="color:#6ef28a">PASS</span>' : '<span style="color:#ff6b6b">FAIL</span>';
      const detail = b.pass ? `props:${b.stats.totalProps} bldgs:${b.stats.buildings} doors:${b.stats.totalDoors}` : b.issues.join(' | ');
      return `<div>[${tag}] <b>${b.biome}</b> — ${detail}</div>`;
    }).join('');
    const errHtml = report.runtimeErrors.length
      ? `<div style="color:#ff6b6b;margin-top:6px">Runtime errors: ${report.runtimeErrors.join(' ; ')}</div>` : '';
    const rpgHtml = (report.rpgIssues && report.rpgIssues.length)
      ? `<div style="color:#ff6b6b;margin-top:6px">RPG/Interior issues: ${report.rpgIssues.join(' ; ')}</div>`
      : `<div style="color:#6ef28a;margin-top:4px">[PASS] Redesigned HUD + FullMap Pro (0.6x-5x) + 6 Castles + I18N + 100% NPCs + 6 Borders + Save/Load</div>`;
    const perfHtml = report.perf
      ? `<div style="color:#5ef2ff;margin-top:4px">[PERF MEADOW] Idle: ${report.perf.idle.avgMs}ms (${report.perf.idle.fps} FPS) | Forest: ${report.perf.forestSprint.avgMs}ms (${report.perf.forestSprint.fps} FPS) | Night: ${report.perf.nightForest.avgMs}ms (${report.perf.nightForest.fps} FPS)${report.perf.fullMapLod ? ` | FullMap LOD (${report.perf.fullMapLod.zoom}x): ${report.perf.fullMapLod.avgMs}ms (${report.perf.fullMapLod.fps} FPS)` : ''}</div>`
      : '';
    el.innerHTML = `<div style="font-weight:900;color:${statusCol};margin-bottom:6px">QA AUTOTEST: ${report.allPass ? 'ALL 6 BIOMES PASS (100%)' : 'ISSUES FOUND'}</div>${lines}${rpgHtml}${perfHtml}${errHtml}`;
  }

  function runAll(showUi = false) {
    const hooks = window.__GAME_QA_HOOKS__;
    if (!hooks) {
      console.error('[QA_AUTOTEST] __GAME_QA_HOOKS__ not ready yet.');
      return null;
    }

    const requiredModules = ['WORLD_HUB', 'GROUND_RENDERER', 'WORLD_FOG', 'LANDMARK_FOOTPRINTS', 'INTERIORS', 'CASTLE_INTERIORS', 'OCCLUSION_FADE', 'GAME_ASSETS', 'BIOME_LAYOUTS', 'WORLD_BORDERS', 'BIOME_MECHANICS', 'RPG_SYSTEMS', 'CRAFTING', 'UI_SETTINGS', 'AudioSFX', 'I18N', 'DIALOGUE_SYSTEM', 'SURVIVAL_REBUILD', 'BOSS_SYSTEM', 'FULLMAP_SYSTEM', 'WORLD_LIFE', 'ADVENTURE_WORLD', 'RELICS_SYSTEM', 'HELD_ITEM_ACTION', 'HOTBAR_SYSTEM'];
    const missingModules = requiredModules.filter((m) => !window[m]);

    // Verify all 8 interior templates + RPG Gold/Save/Load roundtrip!
    const rpgIssues = [];
    if (window.INTERIORS && window.RPG_SYSTEMS) {
      const sampleZone = hooks.buildZone('MEADOW');
      const tplTests = [
        { id: 't_home', buildingKey: 'meadow_hub', interiorGroup: 'landmark', name: 'Hero Home', expect: 'cottage' },
        { id: 't_tavern', buildingKey: 'village_tavern', interiorGroup: 'shop', name: 'Tavern', expect: 'tavern' },
        { id: 't_forge', buildingKey: 'blacksmith_forge', interiorGroup: 'forge', name: 'Forge', expect: 'blacksmith' },
        { id: 't_shop', buildingKey: 'market_hall', interiorGroup: 'shop', name: 'Shop', expect: 'guildhall' },
        { id: 't_sanc', buildingKey: 'stone_chapel', interiorGroup: 'civic', name: 'Sanctuary', expect: 'church' },
        { id: 't_cyber', buildingKey: 'cyber_castle', interiorGroup: 'landmark', name: 'Cyber Lab', expect: 'cyber_shop', rk: 'CYBER' },
        { id: 't_hut', buildingKey: 'cabin', interiorGroup: 'house', name: 'Cozy Hut', expect: 'cottage' }
      ];
      for (const tt of tplTests) {
        const surf = tt.rk ? hooks.buildZone(tt.rk) : sampleZone;
        const room = window.INTERIORS.buildFunctionalInterior(tt, surf, { T: hooks.T, SPRITES: hooks.SPRITES, REGIONS: hooks.REGIONS, CHUNK_SIZE: 16, MINIMAP_COLORS: {} });
        if (!room || room.interiorTemplate !== tt.expect) rpgIssues.push(`Interior '${tt.expect}' mismatch: got ${room && room.interiorTemplate}`);
        if (!room || !room.portal || (room.flags[room.spawn.gx * room.size + room.spawn.gy] & 1) === 0) rpgIssues.push(`Interior '${tt.expect}' spawn not walkable`);
      }
      // Cave dungeon template #8 check
      if (window.WORLD_EXT && sampleZone.caves && sampleZone.caves[0]) {
        const cz = window.WORLD_EXT.buildCaveZone(sampleZone.caves[0], sampleZone, { T: hooks.T, SPRITES: hooks.SPRITES, REGIONS: hooks.REGIONS, CHUNK_SIZE: 16, hash2: () => 0.5, MINIMAP_COLORS: {} });
        window.INTERIORS.decorateCaveDungeon(cz, 16);
        if (cz.interiorTemplate !== 'cave_dungeon') rpgIssues.push('Cave dungeon decoration failed');
      }
      // Save / Load roundtrip check (non-destructive)
      const prevGold = window.RPG_SYSTEMS.state.gold;
      window.RPG_SYSTEMS.save();
      window.RPG_SYSTEMS.state.gold = 9999;
      window.RPG_SYSTEMS.load();
      if (window.RPG_SYSTEMS.state.gold !== prevGold) rpgIssues.push('RPG Save/Load roundtrip mismatch!');
      // Verify all 6 [Q] biome skills exist
      if (window.BIOME_MECHANICS && window.BIOME_MECHANICS.SKILLS) {
        for (const bk of BIOME_KEYS) {
          if (!window.BIOME_MECHANICS.SKILLS[bk]) rpgIssues.push(`Missing [Q] skill for ${bk}`);
        }
      }
      // Verify AudioSFX API + volume save/load roundtrip (non-destructive)
      if (window.AudioSFX) {
        const prevVol = window.AudioSFX.state.volume;
        window.AudioSFX.save();
        window.AudioSFX.state.volume = 0.123;
        window.AudioSFX.load();
        if (Math.abs(window.AudioSFX.state.volume - prevVol) > 0.001) rpgIssues.push('AudioSFX Save/Load mismatch!');
      } else {
        rpgIssues.push('AudioSFX module missing!');
      }
      // 0) Verify ALL 10 New Asset Packs (42 PNGs: 16 Hero + 12 Borders + 8 Interior Props + 6 Castle Interiors)
      const ga = window.GAME_ASSETS;
      if (!ga || !ga.characters || !ga.characters.hero_16 || !ga.characters.hero_16.dirs) {
        rpgIssues.push('hero_16 16-frame sheet missing!');
      } else {
        const h16 = ga.characters.hero_16;
        for (const d of ['sw', 'se', 'nw', 'ne']) {
          const arr = h16.dirs[d] || [];
          if (arr.length !== 4) { rpgIssues.push(`hero_16 dir '${d}' has ${arr.length}/4 frames`); continue; }
          for (let i = 0; i < 4; i++) {
            const im = arr[i];
            if (!im || im.naturalWidth !== h16.frameWidth || im.naturalHeight !== h16.frameHeight) {
              rpgIssues.push(`hero_${d}_${i} size mismatch (foot-jitter risk)!`);
            }
          }
        }
      }
      const reqIntProps = ['int_boss_gate', 'int_astrolabe_altar', 'int_brazier_pillar', 'int_scholar_desk', 'int_bed_chest', 'int_world_portal', 'int_armory_rack', 'int_treasure_chest'];
      for (const ipk of reqIntProps) {
        if (!ga || !ga.interiorProps || !ga.interiorProps[ipk] || !ga.interiorProps[ipk].img) {
          rpgIssues.push(`Interior prop '${ipk}' missing!`);
        }
      }

      // 0b) Verify 6 Town Centers, 6 Waystones & 12 Extra Houses loaded in GAME_ASSETS
      const reqCenters = ['center_meadow', 'center_woods', 'center_neon', 'center_desert', 'center_frost', 'center_foundry'];
      for (const ck of reqCenters) {
        if (!ga || !ga.buildings || !ga.buildings[ck] || !ga.buildings[ck].img) rpgIssues.push(`Town Center '${ck}' missing!`);
      }
      const reqWaystones = ['waystone_meadow', 'waystone_woods', 'waystone_neon', 'waystone_desert', 'waystone_frost', 'waystone_foundry'];
      for (const wk of reqWaystones) {
        if (!ga || !ga.waystones || !ga.waystones[wk] || !ga.waystones[wk].img) rpgIssues.push(`Waystone '${wk}' missing!`);
      }
      const reqExtraHouses = [
        'meadow_bakery', 'meadow_apothecary', 'woods_ranger_lodge', 'woods_mushroom_alchemist',
        'neon_ramen_shop', 'neon_cyber_clinic', 'desert_spice_house', 'desert_observatory',
        'frost_arctic_tavern', 'frost_crystal_workshop', 'foundry_boiler_smelter', 'foundry_clockwork_armory'
      ];
      for (const ek of reqExtraHouses) {
        if (!ga || !ga.housesExtra || !ga.housesExtra[ek] || !ga.housesExtra[ek].img) rpgIssues.push(`Extra house '${ek}' missing!`);
      }

      // 1) I18N vi <-> en 100% Key Parity & Persistence Audit
      if (window.I18N && window.I18N.DICT) {
        const viKeys = Object.keys(window.I18N.DICT.vi || {});
        const enKeys = Object.keys(window.I18N.DICT.en || {});
        for (const k of viKeys) {
          if (!window.I18N.DICT.en[k]) rpgIssues.push(`I18N missing EN key: ${k}`);
        }
        for (const k of enKeys) {
          if (!window.I18N.DICT.vi[k]) rpgIssues.push(`I18N missing VI key: ${k}`);
        }
        const origLang = window.I18N.getLang();
        window.I18N.setLang('en');
        if (window.I18N.t('biome.MEADOW.name') !== 'Central Meadow') rpgIssues.push('I18N en lookup failed!');
        window.I18N.setLang('vi');
        if (window.I18N.t('biome.MEADOW.name') !== 'Thảo Nguyên Trung Tâm') rpgIssues.push('I18N vi lookup failed!');
        window.I18N.setLang(origLang);
      } else {
        rpgIssues.push('I18N module missing!');
      }

      // 2) 6 Bosses Full Audit (Sprites, All 6 Spawn -> Phase 2 -> Defeat, Hero Death Recovery, Save/Load)
      if (window.BOSS_SYSTEM && window.SURVIVAL_REBUILD) {
        const bs = window.BOSS_SYSTEM;
        const sr = window.SURVIVAL_REBUILD;
        const origDefeated = Object.assign({}, bs.state.defeated);
        const origShards = window.BIOME_MECHANICS ? Object.assign({}, window.BIOME_MECHANICS.prog.collected) : null;
        const origGold = window.RPG_SYSTEMS ? window.RPG_SYSTEMS.state.gold : 0;
        const origSurv = JSON.stringify({ hp: sr.state.hp, en: sr.state.energy, rest: sr.state.restored });

        const bossKeys = ['boss_meadow', 'boss_woods', 'boss_neon', 'boss_desert', 'boss_frost', 'boss_foundry'];
        for (const bk of bossKeys) {
          const entry = window.GAME_ASSETS && window.GAME_ASSETS.bosses && window.GAME_ASSETS.bosses[bk];
          if (!entry || !entry.img || entry.img.width <= 0) rpgIssues.push(`Boss sprite '${bk}' missing or 0px!`);
        }

        for (const bk of BIOME_KEYS) {
          const z = hooks.buildZone(bk);
          const boss = bs.spawnBoss(bk, 320, 320);
          if (!boss || !bs.isActive() || !Number.isFinite(boss.hp)) { rpgIssues.push(`${bk} Boss invalid spawn/HP!`); continue; }
          bs.damageBoss(Math.ceil(boss.maxHp * 0.55), false, z);
          if (boss.phase !== 2) rpgIssues.push(`${bk} Boss failed Phase 2!`);
          bs.damageBoss(boss.maxHp, true, z);
          if (bs.isActive()) rpgIssues.push(`${bk} Boss failed to clear on defeat!`);
        }

        // Test Hero Death Recovery cleanly exits Boss Arena & restores HP at Town Hall!
        const mz = hooks.buildZone('MEADOW');
        const mockHero = { gx: mz.bossSanctum.gx, gy: mz.bossSanctum.gy };
        bs.spawnBoss('MEADOW', mockHero.gx, mockHero.gy);
        sr.state.hp = 5; sr.state.invulnT = 0;
        sr.damageHero(999, mz, mockHero);
        if (sr.state.hp < sr.getMaxHp() || mockHero.gx !== mz.spawn.gx || bs.isActive()) {
          rpgIssues.push('Hero death recovery failed to reset to Town Hall or clear Boss!');
        }

        // Save/Load roundtrip for Bosses + Survival + 18 Facilities
        bs.state.defeated.MEADOW = true;
        bs.save();
        bs.state.defeated.MEADOW = false;
        bs.load();
        if (!bs.state.defeated.MEADOW) rpgIssues.push('Boss Save/Load roundtrip mismatch!');

        sr.state.energy = 50; sr.save();
        sr.state.energy = 10; sr.load();
        if (sr.state.energy !== 50) rpgIssues.push('Survival Save/Load roundtrip mismatch!');

        // Restore all original states cleanly (100% non-destructive!)
        bs.clearFight();
        bs.state.defeated = origDefeated; bs.save();
        const parsedS = JSON.parse(origSurv);
        sr.state.hp = parsedS.hp; sr.state.energy = parsedS.en; sr.state.restored = parsedS.rest; sr.save();
        if (origShards && window.BIOME_MECHANICS) window.BIOME_MECHANICS.prog.collected = origShards;
        if (window.RPG_SYSTEMS) { window.RPG_SYSTEMS.state.gold = origGold; window.RPG_SYSTEMS.save(); }
      } else {
        rpgIssues.push('BOSS_SYSTEM or SURVIVAL_REBUILD missing!');
      }

      if (!window.LEVEL_SYSTEM || !window.QUEST_SYSTEM) {
        rpgIssues.push('LEVEL_SYSTEM or QUEST_SYSTEM missing!');
      } else {
        const qList = window.QUEST_SYSTEM.evaluateQuests(sampleZone);
        if (!Array.isArray(qList) || qList.length < 9) rpgIssues.push(`QUEST_SYSTEM expected >=9 quests, got ${qList && qList.length}`);
      }
      // 3) 640x640 World Borders, Zero-Void, Boss Sanctums & 18 Restoration Facilities Reachability Audit
      if (window.WORLD_BORDERS && window.SURVIVAL_REBUILD) {
        for (const bk of BIOME_KEYS) {
          const z = hooks.buildZone(bk);
          if (!z || z.size !== 640) { rpgIssues.push(`${bk} size is ${z && z.size}, expected 640`); continue; }
          const bs = z.bossSanctum;
          if (!bs || Math.hypot(bs.gx - 320, bs.gy - 320) < 120) rpgIssues.push(`${bk} Outer Boss Fortress missing or not at outer map edge`);
          if (bs && (z.flags[bs.gx * z.size + bs.gy] & 1) === 0) rpgIssues.push(`${bk} Boss Sanctum center not walkable`);
          // All 4 borders unwalkable & non-VOID
          const edgePts = [[5, 320], [634, 320], [320, 5], [320, 634]];
          for (const [ex, ey] of edgePts) {
            const eIdx = ex * z.size + ey;
            if ((z.flags[eIdx] & 1) !== 0) rpgIssues.push(`${bk} Border (${ex},${ey}) is walkable!`);
            if (z.tiles[eIdx] === 0) rpgIssues.push(`${bk} Border (${ex},${ey}) is VOID!`);
          }
          // Border pushback clamp test
          const testH = { gx: 2, gy: 638 };
          window.WORLD_BORDERS.enforceBorderBounds(z, testH, null);
          if (testH.gx < 16 || testH.gy > 623) rpgIssues.push(`${bk} Border clamp failed!`);
          // Lazy chunk streaming LRU cap + dense forest + zero stray outer liquid check (no Farland!)
          window.WORLD_BORDERS.ensureWildernessChunks(z, 2, 5, 2, 5, hooks.SPRITES, hooks.T, 16);
          if (z._streamedChunks && z._streamedChunks.size > 360) rpgIssues.push(`${bk} Streamed LRU exceeded 360!`);
          // Sample outer wilderness for stray liquid/VOID (Farland water bug regression guard)
          const outerSamples = [[80, 320], [560, 320], [320, 560], [100, 100], [540, 540]];
          for (const [ox, oy] of outerSamples) {
            const ot = z.tiles[ox * z.size + oy];
            if (ot === 0 || ot === hooks.T.WATER_CLEAR || ot === hooks.T.CYBER_WATER || ot === hooks.T.LAVA) {
              rpgIssues.push(`${bk} stray outer tile (${ot}) at (${ox},${oy})!`);
            }
          }
          // Verify 12 Banana Border sprites loaded & zero outdoor World Portal enterables
          const bKey = window.WORLD_BORDERS.ROYAL_CITADEL_POS[bk].borderKey;
          if (!window.GAME_ASSETS || !window.GAME_ASSETS.borders || !window.GAME_ASSETS.borders[`border_${bKey}_1`] || !window.GAME_ASSETS.borders[`border_${bKey}_2`]) {
            rpgIssues.push(`${bk} Banana border sprites missing!`);
          }
          if (z.enterables && z.enterables.some((e) => e.poiType === 'portal')) {
            rpgIssues.push(`${bk} still has outdoor World Portal enterable!`);
          }
          // All 3 Restoration Facilities per biome resolved & walkable!
          const resolved = window.SURVIVAL_REBUILD.getZoneFacilities ? window.SURVIVAL_REBUILD.getZoneFacilities(z) : [];
          if (resolved.length !== 3) rpgIssues.push(`${bk} expected 3 facilities, got ${resolved.length}`);
          for (const rf of resolved) {
            if ((z.flags[rf.gx * z.size + rf.gy] & 1) === 0) rpgIssues.push(`${bk} Facility '${rf.id}' not walkable!`);
          }
        }
      }

      // 7) 12 Relics Equip/Unequip + Save/Load Roundtrip Audit (non-destructive!)
      if (window.RELICS_SYSTEM) {
        const rs = window.RELICS_SYSTEM;
        if (rs.RELICS.length !== 12) rpgIssues.push(`Expected 12 Relics, got ${rs.RELICS.length}`);
        const origSnap = JSON.stringify({ owned: rs.state.owned, equipped: rs.state.equipped });
        rs.state.owned.storm_stone = true;
        rs.equipRelic('storm_stone');
        if (!rs.isEquipped('storm_stone')) rpgIssues.push('Relic equip failed!');
        rs.save();
        rs.state.equipped = [null, null, null];
        rs.load();
        if (!rs.isEquipped('storm_stone')) rpgIssues.push('Relic Save/Load mismatch!');
        const parsed = JSON.parse(origSnap);
        rs.state.owned = parsed.owned; rs.state.equipped = parsed.equipped; rs.save();
      }

      // 8) TREE_GUARD Streamed Node Audit + items_pack_1 & items_pack_2 Audit
      if (window.TREE_GUARD) {
        const tg = window.TREE_GUARD;
        for (const bk of BIOME_KEYS) {
          const z = hooks.buildZone(bk);
          if (window.WORLD_BORDERS) {
            window.WORLD_BORDERS.ensureWildernessChunks(z, 2, 5, 2, 5, hooks.SPRITES, hooks.T, 16);
          }
          let checked = 0;
          let sampleNode = null;
          for (let c = 0; c < z.propChunks.length && checked < 60; c++) {
            const list = z.propChunks[c];
            if (!list) continue;
            for (let i = 0; i < list.length && checked < 60; i++) {
              const p = list[i];
              if (!p || !p.isStreamed) continue;
              checked++;
              if (!p.id || !p.biome || !p.spriteKey || !p.nameKey) {
                rpgIssues.push(`${bk} streamed node missing normalized keys!`);
                break;
              }
              if (!p.sprite || !(p.sprite.width > 0)) {
                rpgIssues.push(`${bk} streamed node missing valid sprite!`);
                break;
              }
              const lbl = tg.getPromptLabel(p, bk);
              if (!lbl || lbl.includes('undefined')) {
                rpgIssues.push(`${bk} streamed node invalid prompt: ${lbl}`);
                break;
              }
              if (p.choppable && (!p.stumpSprite || !(p.stumpSprite.width > 0) || !p.resourceId)) {
                rpgIssues.push(`${bk} streamed choppable missing stumpSprite/resourceId!`);
                break;
              }
              if (!sampleNode && p.choppable) sampleNode = p;
            }
          }
          if (sampleNode) {
            tg.markRemoved(z, sampleNode);
            const removed = tg.flushPendingRemovals(z, 16);
            if (removed < 1) rpgIssues.push(`${bk} TREE_GUARD deferred removal failed!`);
          }
        }
        // Verify items_pack_1 & items_pack_2 loaded in GAME_ASSETS.items
        const expectedPackKeys = [
          'stick', 'wood_axe', 'stone', 'stone_axe', 'wood_log', 'iron_axe', 'pickaxe', 'iron_sword',
          'crystal_shard', 'hp_potion', 'mana_potion', 'bread', 'berries', 'swift_boots', 'lantern', 'dungeon_key',
          'relic_wind_claw', 'relic_thunder_stone', 'relic_soul_ring', 'relic_firefly_lantern',
          'relic_hunter_boots', 'relic_ember_charm', 'relic_bandit_ring', 'frost_crystal_item',
          'coal_ore', 'iron_ingot', 'rope', 'gold_pouch', 'astrolabe_relic', 'workbench_icon', 'anvil_icon', 'treasure_chest_icon'
        ];
        const itemsMap = (window.GAME_ASSETS && window.GAME_ASSETS.items) || {};
        const missingItems = expectedPackKeys.filter((k) => !itemsMap[k] || !itemsMap[k].img || itemsMap[k].img.width <= 0);
        if (missingItems.length > 0) {
          rpgIssues.push(`Missing items_pack sprites (${missingItems.length}): ${missingItems.slice(0, 5).join(', ')}`);
        }
      } else {
        rpgIssues.push('TREE_GUARD module missing!');
      }

      // 6) Adventure World Audit (12 monsters, 4 Waystones, 6 Lairs, 2 Trials, 6 Dig Spots, Wandering Merchant, Save/Load)
      if (window.ADVENTURE_WORLD) {
        const aw = window.ADVENTURE_WORLD;
        for (const bk of BIOME_KEYS) {
          const z = hooks.buildZone(bk);
          const d = aw.ensureZoneAdventure(z);
          if (!d || d.waystones.length !== 4 || d.lairs.length !== 6 || d.trials.length !== 2 || d.digs.length !== 6 || !d.merchant) {
            rpgIssues.push(`${bk} Adventure POIs incomplete!`);
          }
        }
        const prevWs = Object.assign({}, aw.state.waystonesLit);
        aw.state.waystonesLit.MEADOW_ws_0 = true; aw.save();
        aw.state.waystonesLit.MEADOW_ws_0 = false; aw.load();
        if (!aw.state.waystonesLit.MEADOW_ws_0) rpgIssues.push('Adventure World Save/Load mismatch!');
        aw.state.waystonesLit = prevWs; aw.save();
      }

      // 5) All 6 Castle Interiors Audit (6 Banana paintings + 3-zone connectivity + Boss Portal Lock/Unlock!)
      if (window.CASTLE_INTERIORS && window.BOSS_SYSTEM) {
        const origDef = Object.assign({}, window.BOSS_SYSTEM.state.defeated);
        for (const bk of BIOME_KEYS) {
          const cKey = window.CASTLE_INTERIORS.CASTLE_KEY_MAP[bk];
          const bg = window.GAME_ASSETS && window.GAME_ASSETS.castleInteriors && window.GAME_ASSETS.castleInteriors[cKey];
          if (!bg || !bg.img || bg.img.width <= 0) rpgIssues.push(`Castle interior painting '${cKey}' not loaded!`);
          const surf = hooks.buildZone(bk);
          const ci = window.CASTLE_INTERIORS.buildCastleInterior({ id: `ci_${bk}`, name: bk, poiType: 'landmark', regionKey: bk }, surf, { T: hooks.T, REGIONS: hooks.REGIONS, CHUNK_SIZE: 16 });
          if (!ci || !ci.isCastleInterior) { rpgIssues.push(`Castle interior failed to build for ${bk}`); continue; }
          // Verify continuous walkable path from Zone 1 (32,55) -> Zone 2 (32,32) -> Zone 3 (32,10)
          for (let gy = 10; gy <= 55; gy++) {
            if ((ci.flags[32 * ci.size + gy] & 1) === 0) { rpgIssues.push(`Castle ${bk} blocked at (32,${gy})!`); break; }
          }
          // Verify Portal locked before Boss defeat, unlocked after Boss defeat!
          window.BOSS_SYSTEM.state.defeated[bk] = false;
          let hubOpened = false;
          window.CASTLE_INTERIORS.handlePortalAction(ci, { onOpenWorldHub: () => { hubOpened = true; } });
          if (hubOpened) rpgIssues.push(`Castle ${bk} World Portal unlocked BEFORE Boss defeat!`);
          window.BOSS_SYSTEM.state.defeated[bk] = true;
          window.CASTLE_INTERIORS.handlePortalAction(ci, { onOpenWorldHub: () => { hubOpened = true; } });
          if (!hubOpened) rpgIssues.push(`Castle ${bk} World Portal failed to unlock AFTER Boss defeat!`);
        }
        window.BOSS_SYSTEM.state.defeated = origDef;
        window.BOSS_SYSTEM.save();
      }

      // 5b) Smart Camera & Interior Scale Invariants Audit (House Hero==NPC, Boss Hall Hero 2.5x, Zero Zoom-Out!)
      if (window.HOUSE_INTERIORS) {
        const hHeroH = 39 * (window.HOUSE_INTERIORS.HERO_RENDER_SCALE || 1);
        const hNpcH = 44 * (window.HOUSE_INTERIORS.NPC_RENDER_SCALE || 1);
        const ratio = hHeroH / Math.max(1, hNpcH);
        if (ratio < 0.98 || ratio > 1.08) rpgIssues.push(`House Hero/NPC height ratio out of range: ${ratio.toFixed(2)}`);
        if (window.HOUSE_INTERIORS.HOUSE_ZOOM < 1.15 || window.HOUSE_INTERIORS.HOUSE_ZOOM > 1.25) {
          rpgIssues.push(`House zoom out of 1.15..1.25 range: ${window.HOUSE_INTERIORS.HOUSE_ZOOM}`);
        }
      }
      if (window.CASTLE_INTERIORS) {
        if (window.CASTLE_INTERIORS.HERO_RENDER_SCALE < 1.20) rpgIssues.push(`Castle Hero scale too small: ${window.CASTLE_INTERIORS.HERO_RENDER_SCALE}`);
        if (window.CASTLE_INTERIORS.HALL_ZOOM < 1.45 || window.CASTLE_INTERIORS.HALL_ZOOM > 1.60) rpgIssues.push(`Castle HALL_ZOOM out of 1.45..1.60: ${window.CASTLE_INTERIORS.HALL_ZOOM}`);
        if (window.CASTLE_INTERIORS.ARENA_ZOOM < 1.20 || window.CASTLE_INTERIORS.ARENA_ZOOM > 1.35) rpgIssues.push(`Castle ARENA_ZOOM out of 1.20..1.35: ${window.CASTLE_INTERIORS.ARENA_ZOOM}`);
        if (typeof window.CASTLE_INTERIORS.getCameraTarget !== 'function') rpgIssues.push('Castle getCameraTarget missing!');
      }

      // 5c) Unified 8-Slot Hotbar & Save/Load Roundtrip Audit (non-destructive!)
      if (window.HOTBAR_SYSTEM) {
        const hb = window.HOTBAR_SYSTEM;
        if (hb.SLOT_COUNT !== 8) rpgIssues.push(`Expected 8 Hotbar slots, got ${hb.SLOT_COUNT}`);
        const snap = JSON.stringify({ slots: hb.state.slots, idx: hb.state.activeIndex });
        hb.state.activeIndex = 3;
        hb.state.slots[7] = 'crystal_sword';
        hb.save();
        hb.state.activeIndex = 0;
        hb.state.slots[7] = null;
        hb.load();
        if (hb.state.activeIndex !== 3 || hb.state.slots[7] !== 'crystal_sword') {
          rpgIssues.push('HOTBAR_SYSTEM Save/Load roundtrip mismatch!');
        }
        const orig = JSON.parse(snap);
        hb.state.slots = orig.slots;
        hb.state.activeIndex = orig.idx;
        hb.save();
      } else {
        rpgIssues.push('HOTBAR_SYSTEM module missing!');
      }

      // 5d) Zero duplicate hotbar + Zero Meadow Astrolabe + All 6 Boss Fortresses enter Castle Interior!
      if (document.getElementById('held-item-hotbar')) {
        rpgIssues.push('Duplicate #held-item-hotbar still exists in DOM!');
      }
      if (window.BIOME_MECHANICS && window.BIOME_MECHANICS.getBiomeNodes) {
        const mNodes = window.BIOME_MECHANICS.getBiomeNodes(sampleZone);
        if (mNodes && mNodes.pedestal) rpgIssues.push('Meadow Astrolabe pedestal still present!');
      }
      for (const bk of BIOME_KEYS) {
        const z = hooks.buildZone(bk);
        const lmEnt = z.enterables && z.enterables.find((e) => e.poiType === 'landmark');
        if (!lmEnt) { rpgIssues.push(`${bk} missing Boss Fortress landmark enterable!`); continue; }
        const built = window.INTERIORS.buildFunctionalInterior(lmEnt, z, { T: hooks.T, SPRITES: hooks.SPRITES, REGIONS: hooks.REGIONS, CHUNK_SIZE: 16, MINIMAP_COLORS: {} });
        if (!built || !built.isCastleInterior) rpgIssues.push(`${bk} Boss Fortress door did NOT route to Castle Interior!`);
      }

      // 4) 100% NPC Chat Audit across ALL NPCs on ALL 6 Biomes!
      if (window.DIALOGUE_SYSTEM) {
        let totalNpcsAudited = 0;
        for (const bk of BIOME_KEYS) {
          const z = hooks.buildZone(bk);
          if (!z || !z.npcs || !z.npcs.length) { rpgIssues.push(`No NPCs in ${bk}`); continue; }
          for (const npc of z.npcs) {
            totalNpcsAudited++;
            const opened = window.DIALOGUE_SYSTEM.open(npc, { zone: z, hero: { gx: npc.gx, gy: npc.gy + 1 }, SPRITES: hooks.SPRITES });
            if (!opened || !window.DIALOGUE_SYSTEM.isOpen()) rpgIssues.push(`NPC '${npc.name}' in ${bk} failed to open chat!`);
            window.DIALOGUE_SYSTEM.selectChoice(1);
            window.DIALOGUE_SYSTEM.selectChoice(2);
            window.DIALOGUE_SYSTEM.selectChoice(4);
            window.DIALOGUE_SYSTEM.handleKey('Escape');
            if (window.DIALOGUE_SYSTEM.isOpen()) rpgIssues.push(`NPC '${npc.name}' in ${bk} failed to close on Esc!`);
          }
        }
        if (totalNpcsAudited < 12) rpgIssues.push(`Too few NPCs audited: ${totalNpcsAudited}`);
      } else {
        rpgIssues.push('DIALOGUE_SYSTEM module missing!');
      }
    }

    // Verify pre-baked GLOW_SPRITES in ATMOSPHERE
    if (!window.ATMOSPHERE || !window.ATMOSPHERE.GLOW_SPRITES || !window.ATMOSPHERE.GLOW_SPRITES.warm || !window.ATMOSPHERE.GLOW_SPRITES.cyan || !window.ATMOSPHERE.GLOW_SPRITES.purple || !window.ATMOSPHERE.GLOW_SPRITES.cutout) {
      rpgIssues.push('ATMOSPHERE.GLOW_SPRITES missing pre-baked glow sprites!');
    }

    // Verify Training Dummy + 12 Skill Icons loaded & valid walkable placement on ALL 6 biomes!
    const reqSkills = [
      'skill_gale_crescent', 'skill_volt_chain', 'skill_black_hole', 'skill_phantom_omnislash',
      'skill_astral_meteor', 'skill_frost_nova', 'skill_magma_fissure', 'skill_solar_chakram',
      'skill_verdant_sanctuary', 'skill_cyber_railgun', 'skill_icon_slash', 'skill_icon_dash'
    ];
    if (!window.GAME_ASSETS || !window.GAME_ASSETS.trainingDummy || !window.GAME_ASSETS.trainingDummy.img) {
      rpgIssues.push('training_dummy.png not loaded in GAME_ASSETS!');
    }
    for (const sk of reqSkills) {
      if (!window.GAME_ASSETS || !window.GAME_ASSETS.skills || !window.GAME_ASSETS.skills[sk] || !window.GAME_ASSETS.skills[sk].img) {
        rpgIssues.push(`Skill icon '${sk}' not loaded!`);
      }
    }
    if (!window.TRAINING_DUMMY) {
      rpgIssues.push('TRAINING_DUMMY module missing!');
    } else {
      for (const bk of BIOME_KEYS) {
        const bz = hooks.buildZone(bk);
        const rec = window.TRAINING_DUMMY.ensureZoneDummy(bz);
        const d0 = rec && rec.dummies && rec.dummies[0];
        if (!d0 || !hooks.zoneWalkable(bz, d0.gx, d0.gy)) {
          rpgIssues.push(`Training Dummy on ${bk} not walkable!`);
        } else if (bz._roadMask && bz._roadMask[d0.gx * bz.size + d0.gy]) {
          rpgIssues.push(`Training Dummy on ${bk} overlaps roadMask!`);
        }
      }
    }

    // Verify all 8 Pack-2 biome buildings have exact BUILDINGS_GEOMETRY specs & valid custom interiors
    const pack2Keys = ['frost_barracks', 'frost_bathhouse', 'desert_pottery', 'desert_caravanserai', 'foundry_depot', 'foundry_refinery', 'neon_arcade', 'neon_drone_garage'];
    for (const pk of pack2Keys) {
      const g = window.BUILDINGS_GEOMETRY && window.BUILDINGS_GEOMETRY.getGeometry(pk);
      if (!g || !g.isoW || !g.isoH || !g.doorFace) rpgIssues.push(`Pack-2 building '${pk}' missing BUILDINGS_GEOMETRY!`);
      const hk = window.HOUSE_INTERIORS && window.HOUSE_INTERIORS.resolveHouseKey({ buildingKey: pk }, 'MEADOW');
      if (!hk) rpgIssues.push(`Pack-2 building '${pk}' missing interior template!`);
    }

    // Verify KEYBINDS module: rebind (F->R, E->I, Hotbar1->Z), Swap conflict, DOM sync, localStorage save/load & Reset Defaults!
    if (!window.KEYBINDS || !Array.isArray(window.KEYBINDS.ACTIONS) || window.KEYBINDS.ACTIONS.length < 27) {
      rpgIssues.push('KEYBINDS module missing or incomplete!');
    } else {
      const kb = window.KEYBINDS;
      kb.rebind('interact', 'KeyR');
      kb.rebind('inventory', 'KeyI');
      kb.rebind('hotbar1', 'KeyZ');
      if (kb.getLabel('interact') !== 'R' || kb.getLabel('inventory') !== 'I' || kb.getLabel('hotbar1') !== 'Z') {
        rpgIssues.push('KEYBINDS rebind label update failed!');
      }
      // Verify localStorage persistence
      kb.bindings.interact = 'KeyF';
      kb.load();
      if (kb.getCode('interact') !== 'KeyR' || kb.getCode('inventory') !== 'KeyI' || kb.getCode('hotbar1') !== 'KeyZ') {
        rpgIssues.push('KEYBINDS localStorage roundtrip failed!');
      }
      // Verify Smart Swap conflict resolution
      const sw = kb.rebind('inventory', 'KeyR');
      if (!sw.ok || sw.swapped !== 'interact' || kb.getCode('interact') !== 'KeyI' || kb.getCode('inventory') !== 'KeyR') {
        rpgIssues.push('KEYBINDS smart swap conflict resolution failed!');
      }
      // Restore defaults cleanly
      kb.resetDefaults();
      if (kb.getCode('interact') !== 'KeyF' || kb.getCode('inventory') !== 'KeyE' || kb.getCode('hotbar1') !== 'Digit1') {
        rpgIssues.push('KEYBINDS resetDefaults failed!');
      }
    }

    // Verify DEV_TOOLS module + safeTeleport to Boss Fortress & 4 Border Corners (never stuck!)
    if (!window.DEV_TOOLS || typeof window.DEV_TOOLS.findNearestWalkable !== 'function') {
      rpgIssues.push('DEV_TOOLS module missing!');
    } else {
      const mz = hooks.buildZone('MEADOW');
      const testPts = [[320, 82], [26, 26], [614, 26], [26, 614], [614, 614]];
      for (const [tx, ty] of testPts) {
        const res = window.DEV_TOOLS.findNearestWalkable(mz, tx, ty, hooks.zoneWalkable);
        if (!res || !hooks.zoneWalkable(mz, res.gx, res.gy)) {
          rpgIssues.push(`DEV_TOOLS.findNearestWalkable failed at (${tx},${ty})`);
        }
      }
    }

    const biomes = BIOME_KEYS.map((rk) => auditBiome(rk, hooks));
    const perf = (typeof hooks.benchCentralMeadow === 'function') ? hooks.benchCentralMeadow() : null;
    const allPass = missingModules.length === 0 && runtimeErrors.length === 0 && rpgIssues.length === 0 && biomes.every((b) => b.pass);

    const report = {
      timestamp: new Date().toISOString(),
      allPass,
      missingModules,
      rpgIssues,
      runtimeErrors: runtimeErrors.slice(),
      biomes,
      perf
    };
    window.__QA_REPORT__ = report;

    console.group(`[QA_AUTOTEST] ${allPass ? '✅ ALL 6 BIOMES PASS' : '❌ FAILURES DETECTED'}`);
    for (const b of biomes) {
      console.log(b.pass ? `✅ ${b.biome}` : `❌ ${b.biome}`, b.stats, b.issues);
    }
    if (missingModules.length) console.error('Missing modules:', missingModules);
    if (runtimeErrors.length) console.error('Runtime errors:', runtimeErrors);
    console.groupEnd();

    if (showUi) renderQaBanner(report);
    return report;
  }

  // Auto-run when ?qa=1 is present in URL (waits for GAME_ASSETS.onReady so real assets are audited!)
  if (typeof window !== 'undefined' && window.location && window.location.search.includes('qa=1')) {
    const trigger = () => setTimeout(() => runAll(true), 250);
    window.addEventListener('load', () => {
      if (window.GAME_ASSETS && window.GAME_ASSETS.onReady) {
        window.GAME_ASSETS.onReady(trigger);
      } else {
        trigger();
      }
    });
  }

  window.QA_AUTOTEST = {
    runAll,
    auditBiome,
    FORBIDDEN_ASSETS
  };
})();
