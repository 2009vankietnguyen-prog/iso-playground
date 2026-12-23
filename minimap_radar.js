(() => {
  'use strict';

  const MM_PX = 168;
  const VIEW_RADIUS = 30;  // Local radar shows ±30 tiles around Hero
  const SIGHT_RADIUS = 17; // Fog of War reveal radius (16-18 tiles)
  const FOG_COLOR = '#050408';

  const BIOME_GROUND = {
    MEADOW:  { ground: '#4f8c4a', forest: '#1f5429', road: '#cad4e6', cliff: '#7a6855', water: '#2a8fd4' },
    WOODS:   { ground: '#3e7844', forest: '#164224', road: '#b08b60', cliff: '#5e584e', water: '#247eb8' },
    PYRAMID: { ground: '#b89458', forest: '#4d7a36', road: '#ebd39e', cliff: '#9c6835', water: '#2ea8c9' },
    FROST:   { ground: '#9dc2db', forest: '#2f5d7a', road: '#e8f5ff', cliff: '#5d86ab', water: '#6cd9ff' },
    FOUNDRY: { ground: '#5e5663', forest: '#362d36', road: '#8c8394', cliff: '#7d4a3a', water: '#ff5a1f' },
    CYBER:   { ground: '#322f59', forest: '#1b4a66', road: '#645fa6', cliff: '#49477d', water: '#1b5fd4' }
  };

  // Compact RLE encoder/decoder for Uint8Array(0|1) -> tiny localStorage string
  function encodeRLE(arr) {
    if (!arr || !arr.length) return '';
    const out = [];
    let cur = arr[0] ? 1 : 0;
    let run = 1;
    out.push(cur);
    for (let i = 1; i < arr.length; i++) {
      const v = arr[i] ? 1 : 0;
      if (v === cur) run++;
      else { out.push(run.toString(36)); cur = v; run = 1; }
    }
    out.push(run.toString(36));
    return out.join(',');
  }

  function decodeRLE(str, len) {
    const arr = new Uint8Array(len);
    if (!str) return arr;
    const parts = str.split(',');
    if (parts.length < 2) return arr;
    let cur = parts[0] === '1' ? 1 : 0;
    let idx = 0;
    for (let i = 1; i < parts.length && idx < len; i++) {
      const run = parseInt(parts[i], 36) || 0;
      if (cur === 1) {
        const end = Math.min(len, idx + run);
        for (let k = idx; k < end; k++) arr[k] = 1;
      }
      idx += run;
      cur = 1 - cur;
    }
    return arr;
  }

  function fogStrideFor(zone) {
    return (zone && zone.size >= 512 && !zone.isInterior) ? 4 : 1;
  }

  function fogStorageKey(zone) {
    const rk = zone.isCave && zone.caveMeta ? `cave_${zone.caveMeta.id}` : (zone.regionKey || zone.key || 'MEADOW');
    const st = fogStrideFor(zone);
    return `iso_fog_v3_${rk}_${zone.size}_s${st}`;
  }

  function saveExplored(zone, force = false) {
    if (!zone || !zone.explored || zone.isInterior) return;
    if (!force && !zone._fogDirty) return; // v29 FIX: NEVER stall main thread re-encoding unchanged fog!
    try {
      localStorage.setItem(fogStorageKey(zone), encodeRLE(zone.explored));
      zone._fogDirty = false;
      zone._fogSaveT = 0;
    } catch (_) {}
  }

  function ensureExplored(zone) {
    if (!zone) return null;
    const N = zone.size;
    const st = fogStrideFor(zone);
    const W = Math.ceil(N / st);
    const total = W * W;
    if (!zone.explored || zone.explored.length !== total || zone._fogStride !== st) {
      zone._fogStride = st;
      zone._fogGridW = W;
      if (zone.isInterior) {
        zone.explored = new Uint8Array(total);
        zone.explored.fill(1);
      } else {
        let loaded = null;
        try {
          const raw = localStorage.getItem(fogStorageKey(zone));
          if (raw) loaded = decodeRLE(raw, total);
        } catch (_) {}
        zone.explored = loaded || new Uint8Array(total);
      }
      // Count non-VOID coarse cells once (16x faster than scanning 2.46M tiles!)
      let landTotal = 0;
      if (zone.tiles) {
        for (let cx = 0; cx < W; cx++) {
          const gx = Math.min(N - 1, cx * st);
          const row = gx * N;
          for (let cy = 0; cy < W; cy++) {
            const gy = Math.min(N - 1, cy * st);
            if (zone.tiles[row + gy] !== 0) landTotal++;
          }
        }
      }
      zone._landTotal = Math.max(1, landTotal);
      zone._fogDirty = false;
      zone._fogSaveT = 0;
    }
    return zone.explored;
  }

  function revealFog(zone, gx, gy, radius = SIGHT_RADIUS) {
    const explored = ensureExplored(zone);
    if (!explored) return;
    if (zone.isInterior) return;
    const N = zone.size;
    const st = zone._fogStride || 1;
    const W = zone._fogGridW || N;
    const cx = Math.floor(Math.round(gx) / st);
    const cy = Math.floor(Math.round(gy) / st);
    const rC = Math.ceil(radius / st);
    const r2 = rC * rC;
    const x0 = Math.max(0, cx - rC), x1 = Math.min(W - 1, cx + rC);
    const y0 = Math.max(0, cy - rC), y1 = Math.min(W - 1, cy + rC);
    let changed = false;
    for (let x = x0; x <= x1; x++) {
      const dx2 = (x - cx) * (x - cx);
      const row = x * W;
      for (let y = y0; y <= y1; y++) {
        if (dx2 + (y - cy) * (y - cy) <= r2) {
          if (explored[row + y] === 0) {
            explored[row + y] = 1;
            changed = true;
          }
        }
      }
    }
    if (changed) zone._fogDirty = true;

    if (zone.enterables) {
      const rgx = Math.round(gx), rgy = Math.round(gy);
      for (const e of zone.enterables) {
        if (!e.discovered && Math.hypot(e.gx - rgx, e.gy - rgy) <= radius + 2) {
          e.discovered = true;
        }
      }
    }
  }

  function tickFogSave(zone, dt) {
    if (!zone || !zone._fogDirty || zone.isInterior) return;
    zone._fogSaveT = (zone._fogSaveT || 0) + dt;
    if (zone._fogSaveT >= 9.0) {
      zone._fogSaveT = 0;
      saveExplored(zone, false);
    }
  }

  function isExplored(zone, gx, gy) {
    if (!zone) return false;
    if (zone.isInterior) return true;
    const explored = zone.explored;
    if (!explored) return false;
    const N = zone.size;
    const st = zone._fogStride || 1;
    const W = zone._fogGridW || N;
    const x = Math.floor(Math.round(gx) / st);
    const y = Math.floor(Math.round(gy) / st);
    if (x < 0 || y < 0 || x >= W || y >= W) return false;
    return explored[x * W + y] === 1;
  }

  function getExploredPercent(zone) {
    const explored = ensureExplored(zone);
    if (!explored || !zone.tiles) return 0;
    const N = zone.size;
    const st = zone._fogStride || 1;
    const W = zone._fogGridW || N;
    let count = 0;
    for (let cx = 0; cx < W; cx++) {
      const gx = Math.min(N - 1, cx * st);
      const tRow = gx * N;
      const eRow = cx * W;
      for (let cy = 0; cy < W; cy++) {
        if (explored[eRow + cy] === 1 && zone.tiles[tRow + Math.min(N - 1, cy * st)] !== 0) count++;
      }
    }
    return Math.min(100, Math.round((count / (zone._landTotal || 1)) * 100));
  }

  function drawPoiIcon(ctx, poiType, sx, sy, sizeMul = 1) {
    const x = Math.round(sx), y = Math.round(sy);
    ctx.save();
    ctx.translate(x, y);
    if (sizeMul !== 1) ctx.scale(sizeMul, sizeMul);

    ctx.fillStyle = '#07060d';
    ctx.beginPath();
    ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
    ctx.fill();

    if (poiType === 'landmark') {
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(-4, 0, 8, 3);
      ctx.fillRect(-4, -3, 2, 3);
      ctx.fillRect(-1, -4, 2, 4);
      ctx.fillRect(2, -3, 2, 3);
    } else if (poiType === 'portal') {
      ctx.strokeStyle = '#5ef2ff';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1, -1, 2, 2);
    } else if (poiType === 'cave') {
      ctx.fillStyle = '#ff8c42';
      ctx.beginPath(); ctx.arc(0, 1, 4.2, Math.PI, 0); ctx.lineTo(4.2, 3); ctx.lineTo(-4.2, 3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1c102b';
      ctx.fillRect(-1.5, 0, 3, 3);
    } else if (poiType === 'shop') {
      ctx.fillStyle = '#ffd43b';
      ctx.fillRect(-3, -1, 6, 4);
      ctx.fillStyle = '#ff6b6b';
      ctx.fillRect(-4, -3, 8, 2);
    } else if (poiType === 'forge') {
      ctx.fillStyle = '#ff6b35';
      ctx.fillRect(-4, -2, 8, 2);
      ctx.fillRect(-2, 0, 4, 2);
      ctx.fillRect(-3, 2, 6, 1);
    } else if (poiType === 'waystone') {
      ctx.fillStyle = '#38f8ff';
      ctx.beginPath();
      ctx.moveTo(0, -4.5); ctx.lineTo(3.8, 0); ctx.lineTo(0, 4.5); ctx.lineTo(-3.8, 0); ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-1, -1, 2, 2);
    } else if (poiType === 'town_center') {
      ctx.fillStyle = '#7be856';
      ctx.fillRect(-3.5, -2.5, 7, 5);
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(-1.5, -0.5, 3, 3);
    } else {
      ctx.fillStyle = poiType === 'shrine' ? '#38d9a9' : '#51cf66';
      ctx.beginPath();
      ctx.moveTo(0, -4); ctx.lineTo(3.5, 0); ctx.lineTo(0, 4); ctx.lineTo(-3.5, 0); ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function getPoiColor(poiType) {
    return poiType === 'landmark' ? '#ffe066' :
      poiType === 'waystone' ? '#38f8ff' :
      poiType === 'town_center' ? '#7be856' :
           poiType === 'portal'   ? '#5ef2ff' :
           poiType === 'cave'     ? '#ff8c42' :
           poiType === 'shop'     ? '#ffd43b' :
           poiType === 'forge'    ? '#ff6b35' :
           poiType === 'shrine'   ? '#38d9a9' : '#51cf66';
  }

  function getTileRadarColor(tid, walkable, elev, T, pal) {
    const isLiq = tid === T.WATER_CLEAR || tid === T.CYBER_WATER || tid === T.LAVA || tid === T.ICE_SLIP;
    if (isLiq) return pal.water;
    const isRoad = (
      tid === T.ROAD_CYBER || tid === T.DIRT_PATH || tid === T.SAND_BRICK ||
      tid === T.STONE_PLAZA || tid === T.RAIL_FLOOR || tid === T.BRIDGE ||
      tid === T.WOOD_BRIDGE || tid === T.CYBER_BRIDGE || tid === T.IRON_BRIDGE
    );
    if (isRoad) return pal.road;
    if (!walkable) return elev >= 2 ? pal.cliff : pal.forest;
    if (elev >= 2) return pal.cliff;
    return pal.ground;
  }

  let lastRadarMarkers = [];
  let lastFullMapMarkers = [];

  /**
   * Top-right Local Radar (168x168, VIEW_RADIUS = 30, pitch-black #050408 Fog of War)
   */
  function renderRadar(ctx, zone, hero, T, now) {
    if (!zone || !ctx) return;
    const explored = ensureExplored(zone);
    const N = zone.size;
    const half = MM_PX / 2;
    const cellPx = MM_PX / (VIEW_RADIUS * 2);
    const pal = BIOME_GROUND[zone.regionKey || zone.key] || BIOME_GROUND.MEADOW;

    // Solid pitch-black unexplored Fog of War
    ctx.fillStyle = FOG_COLOR;
    ctx.fillRect(0, 0, MM_PX, MM_PX);

    const hgx = hero.gx, hgy = hero.gy;
    const xStart = Math.max(0, Math.floor(hgx - VIEW_RADIUS));
    const xEnd   = Math.min(N - 1, Math.ceil(hgx + VIEW_RADIUS));
    const yStart = Math.max(0, Math.floor(hgy - VIEW_RADIUS));
    const yEnd   = Math.min(N - 1, Math.ceil(hgy + VIEW_RADIUS));

    const fSt = zone._fogStride || 1;
    const fW = zone._fogGridW || N;
    for (let gx = xStart; gx <= xEnd; gx++) {
      const sx = half + (gx - hgx) * cellPx;
      const row = gx * N;
      const eRow = ((gx / fSt) | 0) * fW;
      for (let gy = yStart; gy <= yEnd; gy++) {
        if (!zone.isInterior && !explored[eRow + ((gy / fSt) | 0)]) continue;
        const idx = row + gy;
        const tid = zone.tiles[idx];
        if (tid === T.VOID) continue;
        const sy = half + (gy - hgy) * cellPx;
        const walkable = (zone.flags[idx] & 1) === 1;
        const elev = zone.elevMap ? zone.elevMap[idx] : 0;
        ctx.fillStyle = getTileRadarColor(tid, walkable, elev, T, pal);
        ctx.fillRect(Math.floor(sx), Math.floor(sy), Math.ceil(cellPx), Math.ceil(cellPx));
      }
    }

    // Subtle sight ring
    ctx.strokeStyle = 'rgba(214, 162, 94, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(half, half, SIGHT_RADIUS * cellPx, 0, Math.PI * 2);
    ctx.stroke();

    // Icons: landmark & portal always known; all other enterables ONLY once explored/discovered
    lastRadarMarkers = [];
    const list = [];
    if (zone.isCave || zone.isInterior) {
      list.push({ id: 'exit', name: zone.isInterior ? 'Exit Door' : 'Exit to Surface', poiType: 'portal', gx: zone.portal.gx, gy: zone.portal.gy });
    } else if (zone.enterables) {
      for (const e of zone.enterables) {
        if (e.showOnMap === false) continue;
        const alwaysKnown = (e.poiType === 'landmark' || e.poiType === 'portal' || e.poiType === 'town_center');
        if (alwaysKnown || e.discovered || isExplored(zone, e.gx, e.gy)) list.push(e);
      }
      if (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.getZoneData) {
        const adv = window.ADVENTURE_WORLD.getZoneData(zone);
        if (adv && adv.monsters) {
          for (const m of adv.monsters) {
            if (m.mutantType && m.hp > 0) {
              list.push({ id: 'mut_' + m.gx, name: m.mutantType === 'golden' ? '👑 Quái Hoàng Kim' : '🌑 Quái Bóng Tối', poiType: 'landmark', gx: m.gx, gy: m.gy });
            }
          }
        }
        if (adv && adv.waystones) {
          const isEn = window.I18N && window.I18N.getLang && window.I18N.getLang() === 'en';
          for (const ws of adv.waystones) {
            list.push({ id: ws.id, name: isEn ? ws.en : ws.vi, poiType: 'waystone', gx: ws.gx, gy: ws.gy });
          }
        }
      }
      if (window.WORLD_EVENTS && window.WORLD_EVENTS.getEventDefs) {
        const isEn = window.I18N && window.I18N.getLang && window.I18N.getLang() === 'en';
        for (const ev of window.WORLD_EVENTS.getEventDefs(zone.regionKey || zone.key)) {
          list.push({ id: ev.id, name: `${ev.icon} ${isEn ? ev.en : ev.vi}`, poiType: ev.kind === 'outpost' ? 'lodge' : 'shrine', gx: ev.gx, gy: ev.gy });
        }
      }
      if (window.TRAINING_DUMMY && window.TRAINING_DUMMY.getDummies) {
        const dummies = window.TRAINING_DUMMY.getDummies(zone);
        if (dummies && dummies.length) {
          const isEn = window.I18N && window.I18N.getLang && window.I18N.getLang() === 'en';
          list.push({ id: 'training_dummy', name: isEn ? '🎯 Training Dummy' : '🎯 Hình Nộm Tập Luyện', poiType: 'forge', gx: dummies[0].gx, gy: dummies[0].gy });
        }
      }
    }

    const maxR = half - 11;
    for (const e of list) {
      const dx = (e.gx - hgx) * cellPx;
      const dy = (e.gy - hgy) * cellPx;
      if (Math.hypot(dx, dy) <= maxR - 2) {
        const sx = half + dx, sy = half + dy;
        drawPoiIcon(ctx, e.poiType, sx, sy, 0.95);
        lastRadarMarkers.push({ x: sx, y: sy, r: 8, item: e });
      } else {
        const ang = Math.atan2(dy, dx);
        const px = half + Math.cos(ang) * maxR;
        const py = half + Math.sin(ang) * maxR;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.fillStyle = '#07060d';
        ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-4, -5); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill();
        ctx.fillStyle = getPoiColor(e.poiType);
        ctx.beginPath(); ctx.moveTo(5.5, 0); ctx.lineTo(-3, -3.5); ctx.lineTo(-3, 3.5); ctx.closePath(); ctx.fill();
        ctx.restore();
        lastRadarMarkers.push({ x: px, y: py, r: 9, item: e });
      }
    }

    // Centered Hero directional arrow
    const ang = hero.facingAngle != null ? hero.facingAngle : (hero.facingLeft ? Math.PI : 0);
    ctx.save();
    ctx.translate(half, half);
    ctx.rotate(ang);
    ctx.fillStyle = '#07060d';
    ctx.beginPath(); ctx.moveTo(7.5, 0); ctx.lineTo(-5.5, -5.5); ctx.lineTo(-2.5, 0); ctx.lineTo(-5.5, 5.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, -4); ctx.lineTo(-1.5, 0); ctx.lineTo(-4, 4); ctx.closePath(); ctx.fill();
    ctx.restore();

    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(235, 200, 130, 0.82)';
    ctx.fillText('N', half, 10);
  }

  /**
   * Full Map Modal renderer (pitch-black #050408 unexplored fog, ZERO spoilers,
   * explored terrain revealed, blinking Hero, discovered enterable POI icons).
   */
  function renderFullMap(ctx, canvas, zone, hero, T, now) {
    if (!zone || !ctx || !canvas) return;
    const explored = ensureExplored(zone);
    const N = zone.size;
    const W = canvas.width, H = canvas.height;
    const pal = BIOME_GROUND[zone.regionKey || zone.key] || BIOME_GROUND.MEADOW;

    // 1) Solid pitch-black Fog of War canvas
    ctx.fillStyle = FOG_COLOR;
    ctx.fillRect(0, 0, W, H);

    // 2) Render explored tiles cleanly onto full map canvas (fits rectangular bounds cleanly!)
    const b = (!zone.isCave && !zone.isInterior && zone.bounds) ? zone.bounds : { x0: 0, x1: N, y0: 0, y1: N };
    const bw = Math.max(1, b.x1 - b.x0), bh = Math.max(1, b.y1 - b.y0);
    const fitScale = Math.min(W / bw, H / bh);
    const offX = (W - bw * fitScale) * 0.5;
    const offY = (H - bh * fitScale) * 0.5;
    const mapX = (gx) => offX + (gx - b.x0) * fitScale;
    const mapY = (gy) => offY + (gy - b.y0) * fitScale;
    const step = N > 1000 ? 5 : (N > 500 ? 4 : (N > 240 ? 2 : 1));
    const cellW = Math.ceil(fitScale * step) + 1;
    const cellH = Math.ceil(fitScale * step) + 1;

    const fSt = zone._fogStride || 1;
    const fW = zone._fogGridW || N;
    for (let gx = b.x0; gx < b.x1; gx += step) {
      const row = gx * N;
      const eRow = ((gx / fSt) | 0) * fW;
      const sx = Math.floor(mapX(gx));
      for (let gy = b.y0; gy < b.y1; gy += step) {
        if (!zone.isInterior && !explored[eRow + ((gy / fSt) | 0)]) continue; // Pitch-black #050408 Fog of War!
        const idx = row + gy;
        const tid = zone.tiles[idx];
        if (tid === T.VOID) continue;
        const walkable = (zone.flags[idx] & 1) === 1;
        const elev = zone.elevMap ? zone.elevMap[idx] : 0;
        ctx.fillStyle = getTileRadarColor(tid, walkable, elev, T, pal);
        ctx.fillRect(sx, Math.floor(mapY(gy)), cellW, cellH);
      }
    }

    // 3) Render ONLY discovered enterables (+ landmark & portal always pinned at center)
    lastFullMapMarkers = [];
    const list = [];
    if (zone.isCave || zone.isInterior) {
      list.push({ id: 'exit', name: zone.isInterior ? 'Exit Door' : 'Exit to Surface', poiType: 'portal', gx: zone.portal.gx, gy: zone.portal.gy });
    } else if (zone.enterables) {
      for (const e of zone.enterables) {
        if (e.showOnMap === false) continue;
        const alwaysKnown = (e.poiType === 'landmark' || e.poiType === 'portal' || e.poiType === 'town_center');
        if (alwaysKnown || e.discovered || isExplored(zone, e.gx, e.gy)) list.push(e);
      }
      if (window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.getZoneData) {
        const adv = window.ADVENTURE_WORLD.getZoneData(zone);
        if (adv && adv.waystones) {
          const isEn = window.I18N && window.I18N.getLang && window.I18N.getLang() === 'en';
          for (const ws of adv.waystones) {
            list.push({ id: ws.id, name: isEn ? ws.en : ws.vi, poiType: 'waystone', gx: ws.gx, gy: ws.gy });
          }
        }
      }
      if (window.WORLD_EVENTS && window.WORLD_EVENTS.getEventDefs) {
        const isEn = window.I18N && window.I18N.getLang && window.I18N.getLang() === 'en';
        for (const ev of window.WORLD_EVENTS.getEventDefs(zone.regionKey || zone.key)) {
          list.push({ id: ev.id, name: `${ev.icon} ${isEn ? ev.en : ev.vi}`, poiType: ev.kind === 'outpost' ? 'lodge' : 'shrine', gx: ev.gx, gy: ev.gy });
        }
      }
      if (window.TRAINING_DUMMY && window.TRAINING_DUMMY.getDummies) {
        const dummies = window.TRAINING_DUMMY.getDummies(zone);
        if (dummies && dummies.length) {
          const isEn = window.I18N && window.I18N.getLang && window.I18N.getLang() === 'en';
          list.push({ id: 'training_dummy', name: isEn ? '🎯 Training Dummy' : '🎯 Hình Nộm Tập Luyện', poiType: 'forge', gx: dummies[0].gx, gy: dummies[0].gy });
        }
      }
    }

    for (const e of list) {
      const sx = mapX(e.gx);
      const sy = mapY(e.gy);
      drawPoiIcon(ctx, e.poiType, sx, sy, 1.35);
      lastFullMapMarkers.push({ x: sx, y: sy, r: 12, item: e });
    }

    // 3b) Boss Sanctum Search Beacon on Full Map once Town Restoration reaches 3/3!
    const rk = zone.regionKey || zone.key;
    if (zone.bossSanctum && window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.isBossBeaconActive(rk)) {
      const bx = mapX(zone.bossSanctum.gx);
      const by = mapY(zone.bossSanctum.gy);
      const bp = 0.5 + 0.5 * Math.sin(now * 0.007);
      ctx.save();
      ctx.strokeStyle = zone.bossSanctum.col || '#ffe082';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, 10 + bp * 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#1c1926';
      ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = zone.bossSanctum.col || '#ffe082';
      ctx.font = 'bold 9px Consolas, monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('⚔', bx, by);
      ctx.restore();
    }

    // 4) Blinking Hero marker with pulsing sight circle
    const hx = mapX(hero.gx);
    const hy = mapY(hero.gy);
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.008);

    ctx.strokeStyle = `rgba(255, 224, 102, ${(0.25 + 0.35 * pulse).toFixed(2)})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(hx, hy, Math.max(8, SIGHT_RADIUS * fitScale), 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#07060d';
    ctx.beginPath(); ctx.arc(hx, hy, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pulse > 0.45 ? '#ffffff' : '#ff477e';
    ctx.beginPath(); ctx.arc(hx, hy, 4.5, 0, Math.PI * 2); ctx.fill();

    // Compass N at top-center
    ctx.font = 'bold 11px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(235, 200, 130, 0.85)';
    ctx.fillText('N', W / 2, 16);
  }

  function hitTestMarker(mx, my) {
    let best = null, bestD = 999;
    for (const m of lastRadarMarkers) {
      const d = Math.hypot(mx - m.x, my - m.y);
      if (d <= m.r && d < bestD) { bestD = d; best = m; }
    }
    return best;
  }

  function hitTestFullMap(mx, my) {
    let best = null, bestD = 999;
    for (const m of lastFullMapMarkers) {
      const d = Math.hypot(mx - m.x, my - m.y);
      if (d <= m.r && d < bestD) { bestD = d; best = m; }
    }
    return best;
  }

  function fullMapPixelToGrid(mx, my, canvas, zone) {
    const N = zone.size;
    const b = (!zone.isCave && !zone.isInterior && zone.bounds) ? zone.bounds : { x0: 0, x1: N, y0: 0, y1: N };
    const bw = Math.max(1, b.x1 - b.x0), bh = Math.max(1, b.y1 - b.y0);
    const fitScale = Math.min(canvas.width / bw, canvas.height / bh);
    const offX = (canvas.width - bw * fitScale) * 0.5;
    const offY = (canvas.height - bh * fitScale) * 0.5;
    return {
      gx: Math.max(b.x0, Math.min(b.x1 - 1, Math.floor(b.x0 + (mx - offX) / fitScale))),
      gy: Math.max(b.y0, Math.min(b.y1 - 1, Math.floor(b.y0 + (my - offY) / fitScale)))
    };
  }

  function radarPixelToGrid(mx, my, hero) {
    const half = MM_PX / 2;
    const cellPx = MM_PX / (VIEW_RADIUS * 2);
    return {
      gx: Math.round(hero.gx + (mx - half) / cellPx),
      gy: Math.round(hero.gy + (my - half) / cellPx)
    };
  }

  window.MINIMAP_RADAR = {
    MM_PX,
    VIEW_RADIUS,
    SIGHT_RADIUS,
    ensureExplored,
    revealFog,
    saveExplored,
    tickFogSave,
    isExplored,
    getExploredPercent,
    renderRadar,
    renderFullMap,
    hitTestMarker,
    hitTestFullMap,
    fullMapPixelToGrid,
    radarPixelToGrid
  };
})();
