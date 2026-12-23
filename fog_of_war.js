(() => {
  'use strict';

  window.GAME_SETTINGS = Object.assign({
    worldFog: false
  }, window.GAME_SETTINGS || {});

  const CELL_STRIDE = 5; // 5x5 tiles per fog cell (640/5 = 128x128 grid -> <0.25ms/frame!)
  const SCALE = 0.18;    // Low-res offscreen fog canvas for buttery 60 FPS feathered clouds

  const BIOME_FOG = {
    MEADOW:  { base: [232, 240, 248], hi: [250, 248, 236], shadow: [188, 206, 224] },
    WOODS:   { base: [134, 178, 156], hi: [176, 214, 188], shadow: [86, 124, 108] },
    CYBER:   { base: [44, 34, 84],    hi: [72, 148, 196],  shadow: [24, 18, 52] },
    PYRAMID: { base: [224, 194, 140], hi: [246, 224, 176], shadow: [182, 146, 98] },
    FROST:   { base: [108, 148, 192], hi: [158, 198, 232], shadow: [62, 96, 142] },
    FOUNDRY: { base: [98, 88, 86],    hi: [144, 118, 106], shadow: [58, 48, 48] }
  };

  let fogCanvas = null, fogCtx = null;
  const tintCache = {}; // Cached tinted cloud puff canvases per biome+brightness bucket

  function makeCloudPuff(r, g, b, alphaScale = 1.0) {
    const c = document.createElement('canvas');
    c.width = 96; c.height = 72;
    const x = c.getContext('2d');
    const blobs = [
      [48, 38, 30, 0.92],
      [30, 42, 22, 0.78],
      [66, 40, 23, 0.80],
      [44, 28, 22, 0.74],
      [56, 30, 20, 0.70]
    ];
    for (const [bx, by, br, ba] of blobs) {
      const gr = x.createRadialGradient(bx, by, br * 0.15, bx, by, br);
      gr.addColorStop(0.0, `rgba(${r},${g},${b},${(ba * alphaScale).toFixed(3)})`);
      gr.addColorStop(0.55, `rgba(${r},${g},${b},${(ba * alphaScale * 0.62).toFixed(3)})`);
      gr.addColorStop(1.0, `rgba(${r},${g},${b},0)`);
      x.fillStyle = gr;
      x.beginPath();
      x.arc(bx, by, br, 0, Math.PI * 2);
      x.fill();
    }
    return c;
  }

  function getTintedPuffs(regionKey, nightAmt, duskAmt) {
    // Quantize night/dusk to 8 steps for O(1) cache hit (zero per-frame canvas allocations)
    const nb = Math.round(nightAmt * 8);
    const db = Math.round(duskAmt * 4);
    const key = `${regionKey}_${nb}_${db}`;
    if (tintCache[key]) return tintCache[key];

    const pal = BIOME_FOG[regionKey] || BIOME_FOG.MEADOW;
    const darkMul = 1.0 - (nb / 8) * 0.62;
    const warmR = (db / 4) * 28;
    const warmB = -(db / 4) * 18;
    const nightB = (nb / 8) * 18;

    const tint = (rgb) => [
      Math.max(12, Math.min(255, Math.round(rgb[0] * darkMul + warmR))),
      Math.max(14, Math.min(255, Math.round(rgb[1] * darkMul + warmR * 0.35))),
      Math.max(20, Math.min(255, Math.round(rgb[2] * darkMul + warmB + nightB)))
    ];

    const cBase = tint(pal.base);
    const cHi = tint(pal.hi);
    const pair = {
      dense: makeCloudPuff(cBase[0], cBase[1], cBase[2], 0.96),
      wisp:  makeCloudPuff(cHi[0], cHi[1], cHi[2], 0.58)
    };
    tintCache[key] = pair;
    return pair;
  }

  /**
   * Ensure coarse fog alpha grid exists on zone.
   * Ring 0 & Ring 1 (inside the town perimeter) are ALWAYS 0.0 (100% clear!).
   * Ring 2 (outer forest) -> Ring 3 start at 1.0 unless already explored in localStorage.
   */
  function getClearTargetAlpha(zone, gx, gy, tcX, tcY, defaultClearR) {
    const zones = zone.fogClearZones;
    if (zones && zones.length) {
      let minOver = 999;
      for (let i = 0; i < zones.length; i++) {
        const zc = zones[i];
        const over = Math.hypot(gx - zc.gx, gy - zc.gy) - zc.r;
        if (over <= 0) return 0.0;
        if (over < minOver) minOver = over;
      }
      return Math.min(1.0, minOver / 7.0);
    }
    const dist = Math.hypot(gx - tcX, gy - tcY);
    if (dist <= defaultClearR) return 0.0;
    return Math.min(1.0, (dist - defaultClearR) / 7.0);
  }

  function ensureFogState(zone) {
    const N = zone.size;
    const gridW = Math.ceil(N / CELL_STRIDE);
    if (zone._worldFogAlpha && zone._worldFogW === gridW) return zone._worldFogAlpha;

    const alpha = new Float32Array(gridW * gridW);
    const tc = zone.townCenter || (N >= 1400 && window.WORLD_BORDERS && window.WORLD_BORDERS.TOWN_CENTER) || { gx: Math.floor(N / 2), gy: Math.floor(N / 2) };
    const rk = zone.regionKey || zone.key || 'MEADOW';
    const clearR = (rk === 'MEADOW') ? 74 : 78;
    const explored = zone.explored;

    for (let cx = 0; cx < gridW; cx++) {
      const gx = Math.min(N - 1, cx * CELL_STRIDE + 2);
      for (let cy = 0; cy < gridW; cy++) {
        const gy = Math.min(N - 1, cy * CELL_STRIDE + 2);
        const baseA = getClearTargetAlpha(zone, gx, gy, tc.gx, tc.gy, clearR);
        if (baseA <= 0.0) {
          alpha[cx * gridW + cy] = 0.0;
        } else if (window.MINIMAP_RADAR && window.MINIMAP_RADAR.isExplored ? window.MINIMAP_RADAR.isExplored(zone, gx, gy) : (explored && explored[gx * N + gy])) {
          alpha[cx * gridW + cy] = 0.0;
        } else {
          alpha[cx * gridW + cy] = baseA;
        }
      }
    }
    zone._worldFogAlpha = alpha;
    zone._worldFogW = gridW;
    return alpha;
  }

  /**
   * Get Day/Night modulation factors from ATMOSPHERE (if loaded).
   */
  function getDayNightFactors() {
    if (!window.ATMOSPHERE || !window.ATMOSPHERE.worldTime) return { night: 0, dusk: 0 };
    if (window.GAME_SETTINGS && window.GAME_SETTINGS.dayNightEnabled === false) return { night: 0, dusk: 0 };
    const m = window.ATMOSPHERE.worldTime.minutes;
    let night = 0, dusk = 0;
    if (m >= 1140 || m < 300) night = 1.0;
    else if (m >= 990 && m < 1140) { night = (m - 990) / 150; dusk = Math.sin(night * Math.PI); }
    else if (m >= 300 && m < 450) { night = 1.0 - (m - 300) / 150; dusk = Math.sin(night * Math.PI) * 0.7; }
    return { night, dusk };
  }

  /**
   * Render drifting multi-layer Cloud Fog of War over unexplored Ring 2 & Ring 3 areas.
   * Smoothly dissolves as Hero explores deeper into the forest!
   */
  function render(ctx, canvas, zone, hero, cam, gridToWorld, getGroundScreenY, LAND_ELEV, now, dt, debugOn) {
    if (!zone || zone.isCave || zone.isInterior) return;
    if (!cam || cam.zoom < 0.48) return; // Skip fog puffs in Full-Map Overview LOD!
    if (debugOn) return; // Auto-hide during F3 Debug inspection
    if ((window.PERF_PROFILER && !window.PERF_PROFILER.toggles.fog) || (window.GAME_SETTINGS && window.GAME_SETTINGS.worldFog === false)) return;

    const N = zone.size;
    const tc = zone.townCenter || (N >= 1400 && window.WORLD_BORDERS && window.WORLD_BORDERS.TOWN_CENTER) || { gx: Math.floor(N / 2), gy: Math.floor(N / 2) };
    const rk = zone.regionKey || zone.key || 'MEADOW';
    const clearR = (rk === 'MEADOW') ? 74 : 78;
    const alphaGrid = ensureFogState(zone);
    const gridW = zone._worldFogW;
    const explored = zone.explored;

    const W = canvas.width, H = canvas.height;
    const fw = Math.max(64, Math.round(W * SCALE));
    const fh = Math.max(64, Math.round(H * SCALE));
    if (!fogCanvas || fogCanvas.width !== fw || fogCanvas.height !== fh) {
      fogCanvas = document.createElement('canvas');
      fogCanvas.width = fw;
      fogCanvas.height = fh;
      fogCtx = fogCanvas.getContext('2d');
    }

    const camSig = `${Math.round(cam.x)}|${Math.round(cam.y)}|${cam.zoom.toFixed(2)}|${rk}|${fw}x${fh}`;
    if (fogCanvas._lastSig === camSig && (now - (fogCanvas._lastDrawMs || 0)) < 220 && !fogCanvas._hadFade) {
      if (fogCanvas._drewAny) { ctx.save(); ctx.imageSmoothingEnabled = true; ctx.drawImage(fogCanvas, 0, 0, W, H); ctx.restore(); }
      return;
    }
    fogCanvas._lastSig = camSig; fogCanvas._lastDrawMs = now;
    fogCtx.clearRect(0, 0, fw, fh);

    // Compute visible world bounds with generous cloud puff padding
    const padWX = 280 / cam.zoom;
    const padWY = 240 / cam.zoom;
    const minWX = cam.x - (W * 0.5) / cam.zoom - padWX;
    const maxWX = cam.x + (W * 0.5) / cam.zoom + padWX;
    const minWY = cam.y - (H * 0.5) / cam.zoom - padWY;
    const maxWY = cam.y + (H * 0.5) / cam.zoom + padWY;

    // Convert world corners to coarse fog grid bounds
    const corners = [
      [minWX, minWY], [maxWX, minWY], [minWX, maxWY], [maxWX, maxWY]
    ];
    let minCx = gridW - 1, maxCx = 0, minCy = gridW - 1, maxCy = 0;
    for (const [wx, wy] of corners) {
      const gx = (wx / 32 + wy / 16);
      const gy = (wy / 16 - wx / 32);
      const cx = Math.floor(gx / CELL_STRIDE);
      const cy = Math.floor(gy / CELL_STRIDE);
      if (cx < minCx) minCx = cx;
      if (cx > maxCx) maxCx = cx;
      if (cy < minCy) minCy = cy;
      if (cy > maxCy) maxCy = cy;
    }
    minCx = Math.max(0, minCx - 2);
    maxCx = Math.min(gridW - 1, maxCx + 2);
    minCy = Math.max(0, minCy - 2);
    maxCy = Math.min(gridW - 1, maxCy + 2);

    const { night, dusk } = getDayNightFactors();
    const puffs = getTintedPuffs(rk, night, dusk);
    const fadeStep = Math.min(1, (dt || 0.016) * 2.8);

    // Puff visual size on low-res fogCanvas (scales smoothly with zoom)
    const puffW = Math.max(36, 210 * cam.zoom * SCALE);
    const puffH = puffW * 0.72;
    const driftX1 = Math.sin(now * 0.00018) * 22 * cam.zoom * SCALE;
    const driftY1 = Math.cos(now * 0.00014) * 10 * cam.zoom * SCALE;
    const driftX2 = Math.cos(now * 0.00024 + 1.3) * 30 * cam.zoom * SCALE;
    const driftY2 = Math.sin(now * 0.00019 + 0.7) * 14 * cam.zoom * SCALE;

    let drewAny = false;
    fogCanvas._hadFade = false;
    const halfW = W * 0.5, halfH = H * 0.5;

    for (let cx = minCx; cx <= maxCx; cx++) {
      const gx = Math.min(N - 1, cx * CELL_STRIDE + 2);
      const rowOff = cx * gridW;
      for (let cy = minCy; cy <= maxCy; cy++) {
        const gy = Math.min(N - 1, cy * CELL_STRIDE + 2);
        const cIdx = rowOff + cy;

        // Smoothly update alpha against live `zone.explored` & per-biome `fogClearZones`
        let a = alphaGrid[cIdx];
        if (zone.tiles[gx * N + gy] === 0) continue;
        let target = getClearTargetAlpha(zone, gx, gy, tc.gx, tc.gy, clearR);
        if (target > 0.0 && (window.MINIMAP_RADAR && window.MINIMAP_RADAR.isExplored ? window.MINIMAP_RADAR.isExplored(zone, gx, gy) : (explored && explored[gx * N + gy]))) target = 0.0;
        if (Math.abs(a - target) > 0.005) {
          fogCanvas._hadFade = true;
          a += (target - a) * fadeStep;
          if (Math.abs(a - target) <= 0.008) a = target;
          alphaGrid[cIdx] = a;
        }
        if (a <= 0.015) continue;

        const wPos = gridToWorld(gx, gy);
        if (wPos.wx < minWX || wPos.wx > maxWX || wPos.wy < minWY || wPos.wy > maxWY) continue;

        const elev = window.WORLD_EXT ? window.WORLD_EXT.getElev(zone, gx, gy) : 0;
        const wy = getGroundScreenY(gx, gy, LAND_ELEV, elev) - 24;
        const sx = (halfW + (wPos.wx - cam.x) * cam.zoom) * SCALE;
        const sy = (halfH + (wy - cam.y) * cam.zoom) * SCALE;

        // Deterministic organic jitter per cell
        const h = ((cx * 73856093) ^ (cy * 19349663)) & 255;
        const jx = ((h & 15) - 7.5) * 2.2 * cam.zoom * SCALE;
        const jy = (((h >> 4) & 15) - 7.5) * 1.4 * cam.zoom * SCALE;

        // Layer 1: Dense base mist cloud concealing unexplored forest/buildings
        fogCtx.globalAlpha = Math.min(0.98, a * 0.96);
        fogCtx.drawImage(puffs.dense, sx - puffW * 0.5 + jx + driftX1, sy - puffH * 0.5 + jy + driftY1, puffW, puffH);

        // Layer 2: Drifting upper cloud wisp on alternate cells for natural depth
        if ((h & 3) === 0) {
          fogCtx.globalAlpha = Math.min(0.72, a * 0.65);
          fogCtx.drawImage(puffs.wisp, sx - puffW * 0.58 - jx * 0.7 + driftX2, sy - puffH * 0.62 + jy * 0.6 + driftY2, puffW * 1.15, puffH * 1.15);
        }
        drewAny = true;
      }
    }

    fogCanvas._drewAny = drewAny;
    if (drewAny) {
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(fogCanvas, 0, 0, W, H);
      ctx.restore();
    }
  }

  window.WORLD_FOG = {
    render,
    BIOME_FOG
  };
})();
