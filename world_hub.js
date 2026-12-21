(() => {
  'use strict';

  /**
   * WORLD HUB MODULE (world_hub.js)
   * Indie-RPG grade 6-Island World Hub:
   * - Offscreen-baked floating islands with beveled rock/earth under-cliffs & soft cloud shadows
   * - Delicate floating stone causeways with drifting magic motes
   * - Independent gentle island bobbing + smooth hover lift + biome-colored aura highlights
   * - Lightweight per-island ambient particles (snow, embers, fireflies, petals, neon sparks, sand)
   * - Chamfered Hi-Bit RPG nameplates (#1c1926 / #d6a25e) with localStorage explored % on hover
   * - Dynamic compact bottom guide pill updating on island hover
   */

  const OW_GRID = 44;
  const TW = 32;
  const TH = 16;
  const LAND_ELEV = 5;
  const ZONE_LAND_APPROX = Math.PI * 214 * 214; // 480x480 continent radius R_CONT=214

  // Locked regions ("Coming Soon...") — remove a key from this Set anytime to unlock it
  const LOCKED_REGIONS = new Set(['FROST', 'FOUNDRY', 'CYBER']);
  function isLockedRegion(rk) {
    return !!(rk && LOCKED_REGIONS.has(rk));
  }

  // Optimal zero-overlap nameplate anchor side: top-row islands float above crown, bottom-row below cliff
  const LABEL_PLACEMENT = {
    WOODS:   'top',
    CYBER:   'top',
    FROST:   'top',
    MEADOW:  'bottom',
    PYRAMID: 'bottom',
    FOUNDRY: 'bottom'
  };

  // Balanced 6-island layout modeled on Emerald Woods (~5.1-5.2 radius)
  const HUB_ISLAND_LAYOUT = {
    CYBER:   { cx: 12, cy: 12, rx: 5.1, ry: 5.0, seed: 11 },
    WOODS:   { cx: 10, cy: 26, rx: 5.2, ry: 5.0, seed: 23 },
    FROST:   { cx: 26, cy: 10, rx: 4.8, ry: 4.7, seed: 53 },
    MEADOW:  { cx: 22, cy: 22, rx: 5.2, ry: 5.0, seed: 41 },
    PYRAMID: { cx: 22, cy: 34, rx: 5.2, ry: 5.0, seed: 37 },
    FOUNDRY: { cx: 34, cy: 22, rx: 5.1, ry: 4.9, seed: 67 }
  };

  // Per-biome visual theme: aura glow, under-cliff colors, short tag, bobbing rhythm
  const BIOME_STYLE = {
    CYBER: {
      glow: '#48f5ff', glowRgb: '72, 245, 255', glowAlt: '#ff5ee2',
      cliffDark: '#1b1438', cliffMid: '#2f2159', cliffLip: '#6c3fd1',
      shortTag: 'CYBER MEGACITY', bobPhase: 0.4, bobSpeed: 0.00155
    },
    WOODS: {
      glow: '#58f287', glowRgb: '88, 242, 135', glowAlt: '#b8ff7a',
      cliffDark: '#36271d', cliffMid: '#523b2a', cliffLip: '#3d7a3c',
      shortTag: 'ANCIENT FOREST', bobPhase: 1.7, bobSpeed: 0.00145
    },
    PYRAMID: {
      glow: '#ffd166', glowRgb: '255, 209, 102', glowAlt: '#ffaa3b',
      cliffDark: '#6e4523', cliffMid: '#9c6738', cliffLip: '#d6a45c',
      shortTag: 'DESERT EMPIRE', bobPhase: 2.9, bobSpeed: 0.00150
    },
    MEADOW: {
      glow: '#ffe478', glowRgb: '255, 228, 120', glowAlt: '#82f5ff',
      cliffDark: '#4a3626', cliffMid: '#6b4e37', cliffLip: '#5ea347',
      shortTag: 'SOLAR PLAINS', bobPhase: 4.1, bobSpeed: 0.00140
    },
    FROST: {
      glow: '#8bf4ff', glowRgb: '139, 244, 255', glowAlt: '#d4fcff',
      cliffDark: '#2e4663', cliffMid: '#4c7096', cliffLip: '#a9e4ff',
      shortTag: 'ARCTIC REALM', bobPhase: 5.2, bobSpeed: 0.00160
    },
    FOUNDRY: {
      glow: '#ff8a3d', glowRgb: '255, 138, 61', glowAlt: '#ffd15c',
      cliffDark: '#2b191b', cliffMid: '#472826', cliffLip: '#c74d24',
      shortTag: 'STEAM EMPIRE', bobPhase: 0.9, bobSpeed: 0.00165
    }
  };

  const BRIDGE_PAIRS = [
    ['MEADOW', 'CYBER'],
    ['MEADOW', 'WOODS'],
    ['MEADOW', 'PYRAMID'],
    ['MEADOW', 'FROST'],
    ['MEADOW', 'FOUNDRY'],
    ['WOODS', 'CYBER'],
    ['CYBER', 'FROST'],
    ['FROST', 'FOUNDRY'],
    ['WOODS', 'PYRAMID']
  ];

  // Main Landmark config per island (harmonious proportions relative to island area)
  const LANDMARK_SPEC = {
    CYBER:   { assetKey: 'cyber_castle',   spriteKey: 'cyberCastle',  drawW: 114, anchorY: 0.86 },
    WOODS:   { assetKey: 'world_tree',     spriteKey: 'worldTree',    drawW: 116, anchorY: 0.91 },
    PYRAMID: { assetKey: 'sunken_pyramid', spriteKey: 'pyramid',      drawW: 122, anchorY: 0.78 },
    MEADOW:  { assetKey: 'meadow_hub',     spriteKey: 'meadowHub',    drawW: 116, anchorY: 0.89 },
    FROST:   { assetKey: 'frost_citadel',  spriteKey: 'frostCitadel', drawW: 116, anchorY: 0.90 },
    FOUNDRY: { assetKey: 'iron_foundry',   spriteKey: 'foundry',      drawW: 118, anchorY: 0.85 }
  };

  // Curated secondary props placed around each island's Landmark (matching Emerald Woods density)
  const ISLAND_PROP_BLUEPRINTS = {
    CYBER: [
      { dgx: -3, dgy: -2, src: 'props', key: 'neon_tower_cyan', h: 52 },
      { dgx:  2, dgy: -3, src: 'props', key: 'neon_tower_pink', h: 50 },
      { dgx: -1, dgy: -3, src: 'props', key: 'neon_spire_gold', h: 54 },
      { dgx:  3, dgy: -1, src: 'props', key: 'neon_tower_cyan', h: 46 },
      { dgx: -3, dgy:  1, src: 'props', key: 'neon_arcade',     h: 40 },
      { dgx:  3, dgy:  2, src: 'props', key: 'neon_tower_pink', h: 44 },
      { dgx: -2, dgy:  3, src: 'props', key: 'neon_kiosk',      h: 26 },
      { dgx:  2, dgy:  3, src: 'props', key: 'neon_arcade',     h: 36 },
      { dgx: -4, dgy:  0, src: 'props', key: 'neon_holo_tree',  h: 28 },
      { dgx:  0, dgy: -4, src: 'props', key: 'neon_holo_tree',  h: 26 },
      { dgx:  4, dgy:  0, src: 'props', key: 'neon_holo_tree',  h: 28 },
      { dgx: -3, dgy:  3, src: 'props', key: 'neon_holo_tree',  h: 26 },
      { dgx:  0, dgy:  4, src: 'props', key: 'neon_kiosk',      h: 24 },
      { dgx:  3, dgy: -3, src: 'props', key: 'neon_holo_tree',  h: 25 },
      { dgx: -1, dgy:  3, src: 'props', key: 'shared_lamp',     h: 22 },
      { dgx:  2, dgy:  1, src: 'props', key: 'shared_lamp',     h: 22 }
    ],
    WOODS: [
      { dgx: -3, dgy: -2, src: 'props', key: 'woods_tree_oak',    h: 42 },
      { dgx: -1, dgy: -3, src: 'props', key: 'woods_tree_willow', h: 42 },
      { dgx:  2, dgy: -3, src: 'props', key: 'woods_tree_oak',    h: 40 },
      { dgx:  3, dgy: -1, src: 'props', key: 'woods_cabin_large', h: 40 },
      { dgx: -3, dgy:  1, src: 'props', key: 'woods_cabin_small', h: 34 },
      { dgx: -4, dgy:  0, src: 'props', key: 'woods_tree_willow', h: 38 },
      { dgx:  3, dgy:  2, src: 'props', key: 'woods_tree_oak',    h: 40 },
      { dgx: -2, dgy:  3, src: 'props', key: 'woods_tree_oak',    h: 38 },
      { dgx:  1, dgy:  3, src: 'props', key: 'woods_cabin_small', h: 32 },
      { dgx:  4, dgy:  0, src: 'props', key: 'woods_tree_willow', h: 38 },
      { dgx: -3, dgy: -1, src: 'props', key: 'woods_shrine',      h: 30 },
      { dgx: -1, dgy:  3, src: 'props', key: 'woods_mushroom',    h: 22 },
      { dgx:  2, dgy:  2, src: 'props', key: 'woods_mushroom',    h: 20 },
      { dgx: -2, dgy: -3, src: 'props', key: 'woods_mushroom',    h: 20 },
      { dgx:  0, dgy:  4, src: 'forageProps', key: 'bush_berry',  h: 18 },
      { dgx:  3, dgy: -2, src: 'forageProps', key: 'bush_green',  h: 18 }
    ],
    PYRAMID: [
      { dgx: -3, dgy: -2, src: 'props',   key: 'desert_temple',  h: 40 },
      { dgx:  3, dgy: -2, src: 'props',   key: 'desert_obelisk', h: 44 },
      { dgx: -1, dgy: -3, src: 'props',   key: 'desert_obelisk', h: 42 },
      { dgx: -3, dgy:  1, src: 'props',   key: 'desert_tent',    h: 32 },
      { dgx:  3, dgy:  1, src: 'props',   key: 'desert_temple',  h: 36 },
      { dgx:  2, dgy:  3, src: 'props',   key: 'desert_tent',    h: 30 },
      { dgx: -2, dgy:  3, src: 'props',   key: 'desert_stall',   h: 26 },
      { dgx:  0, dgy:  4, src: 'props',   key: 'desert_arch',    h: 32 },
      { dgx: -4, dgy:  0, src: 'props',   key: 'desert_palm',    h: 38 },
      { dgx:  4, dgy:  0, src: 'props',   key: 'desert_palm',    h: 36 },
      { dgx: -3, dgy:  3, src: 'props',   key: 'desert_palm',    h: 34 },
      { dgx:  3, dgy: -3, src: 'props',   key: 'desert_palm',    h: 34 },
      { dgx:  1, dgy: -3, src: 'props',   key: 'desert_palm',    h: 32 },
      { dgx: -2, dgy: -3, src: 'terrain', key: 'desert_boulder', h: 22 },
      { dgx:  3, dgy:  3, src: 'terrain', key: 'desert_boulder', h: 20 },
      { dgx: -1, dgy:  3, src: 'terrain', key: 'desert_scatter', h: 18 },
      { dgx:  2, dgy: -1, src: 'props',   key: 'desert_obelisk', h: 36 }
    ],
    FOUNDRY: [
      { dgx: -3, dgy: -2, src: 'props', key: 'foundry_steam_tower', h: 48 },
      { dgx:  2, dgy: -3, src: 'props', key: 'foundry_steam_tower', h: 46 },
      { dgx: -1, dgy: -3, src: 'props', key: 'foundry_workshop',    h: 38 },
      { dgx:  3, dgy: -1, src: 'props', key: 'foundry_workshop',    h: 36 },
      { dgx: -3, dgy:  1, src: 'props', key: 'foundry_gears',       h: 30 },
      { dgx:  3, dgy:  2, src: 'props', key: 'foundry_crucible',    h: 30 },
      { dgx: -2, dgy:  3, src: 'props', key: 'foundry_ore_cart',    h: 24 },
      { dgx:  1, dgy:  3, src: 'props', key: 'foundry_crates_lamp', h: 26 },
      { dgx: -4, dgy:  0, src: 'props', key: 'foundry_crucible',    h: 28 },
      { dgx:  4, dgy:  0, src: 'props', key: 'foundry_gears',       h: 28 },
      { dgx:  0, dgy:  4, src: 'props', key: 'foundry_ore_cart',    h: 24 },
      { dgx: -3, dgy:  3, src: 'props', key: 'foundry_crates_lamp', h: 24 },
      { dgx:  3, dgy: -2, src: 'props', key: 'shared_crates',       h: 22 },
      { dgx: -1, dgy:  3, src: 'props', key: 'shared_lamp',         h: 22 },
      { dgx: -2, dgy: -3, src: 'props', key: 'foundry_gears',       h: 26 },
      { dgx:  2, dgy:  2, src: 'props', key: 'foundry_crates_lamp', h: 24 }
    ],
    FROST: [
      { dgx: -3, dgy: -1, src: 'props', key: 'frost_pine_tall',    h: 40 },
      { dgx: -1, dgy: -3, src: 'props', key: 'frost_watchtower',   h: 44 },
      { dgx:  2, dgy: -3, src: 'props', key: 'frost_pine_tall',    h: 38 },
      { dgx:  3, dgy: -1, src: 'props', key: 'frost_igloo',        h: 30 },
      { dgx: -3, dgy:  1, src: 'props', key: 'frost_igloo',        h: 30 },
      { dgx:  3, dgy:  1, src: 'props', key: 'frost_pine_crystal', h: 38 },
      { dgx: -2, dgy:  3, src: 'props', key: 'frost_pine_tall',    h: 36 },
      { dgx:  2, dgy:  3, src: 'props', key: 'frost_crystal',      h: 28 },
      { dgx:  0, dgy:  3, src: 'props', key: 'frost_arch',         h: 32 },
      { dgx: -3, dgy: -2, src: 'props', key: 'frost_crystal',      h: 26 },
      { dgx:  3, dgy: -2, src: 'props', key: 'frost_pine_crystal', h: 36 },
      { dgx: -2, dgy:  2, src: 'props', key: 'frost_crystal',      h: 26 },
      { dgx:  1, dgy: -3, src: 'props', key: 'frost_crystal',      h: 24 },
      { dgx: -1, dgy:  3, src: 'props', key: 'frost_pine_tall',    h: 34 },
      { dgx:  2, dgy:  2, src: 'props', key: 'frost_igloo',        h: 28 }
    ],
    MEADOW: [
      { dgx: -3, dgy: -2, src: 'props',       key: 'meadow_windmill',    h: 46 },
      { dgx:  3, dgy: -2, src: 'props',       key: 'meadow_windmill',    h: 44 },
      { dgx: -1, dgy: -3, src: 'meadowProps', key: 'village_bakery',     h: 36 },
      { dgx:  2, dgy: -3, src: 'props',       key: 'meadow_tree',        h: 36 },
      { dgx: -3, dgy:  1, src: 'props',       key: 'meadow_cottage',     h: 34 },
      { dgx:  3, dgy:  1, src: 'meadowProps', key: 'thatched_farmhouse', h: 34 },
      { dgx: -2, dgy:  3, src: 'props',       key: 'meadow_cottage',     h: 32 },
      { dgx:  2, dgy:  3, src: 'meadowProps', key: 'gazebo',             h: 30 },
      { dgx:  0, dgy:  3, src: 'props',       key: 'meadow_fountain',    h: 26 },
      { dgx: -4, dgy:  0, src: 'props',       key: 'meadow_tree',        h: 36 },
      { dgx:  4, dgy:  0, src: 'props',       key: 'meadow_tree',        h: 36 },
      { dgx: -3, dgy:  3, src: 'forageProps', key: 'bush_flower',        h: 18 },
      { dgx:  3, dgy:  2, src: 'forageProps', key: 'bush_flower',        h: 18 },
      { dgx: -2, dgy: -3, src: 'forageProps', key: 'bush_flower',        h: 18 },
      { dgx:  1, dgy:  3, src: 'forageProps', key: 'bush_green',         h: 18 },
      { dgx: -1, dgy:  3, src: 'forageProps', key: 'bush_flower',        h: 18 }
    ]
  };

  // Pre-cut hi-bit sky & sea props from assets/title/ (ZERO procedural clouds/balloons/blimps!)
  const TITLE_PROP_FILES = {
    title_bg:        'assets/title/title_bg.png',
    sky_airship:     'assets/title/sky_airship.png',
    hot_air_balloon: 'assets/title/hot_air_balloon.png',
    cloud_bank:      'assets/title/cloud_bank.png',
    cloud_wisp:      'assets/title/cloud_wisp.png',
    distant_islet:   'assets/title/distant_islet.png',
    sail_boat:       'assets/title/sail_boat.png'
  };

  const titleImgs = {};
  let bgCacheCanvas = null;
  let bgCacheW = 0;
  let bgCacheH = 0;
  let bgCacheDirty = true;

  for (const [k, src] of Object.entries(TITLE_PROP_FILES)) {
    const im = new Image();
    im.onload = () => {
      titleImgs[k] = im;
      if (k === 'title_bg') bgCacheDirty = true;
    };
    im.src = src;
  }

  // Smooth mouse parallax in [-1..1]
  let targetMx = 0, targetMy = 0;
  let curMx = 0, curMy = 0;
  window.addEventListener('mousemove', (e) => {
    const W = window.innerWidth || 1, H = window.innerHeight || 1;
    targetMx = ((e.clientX / W) - 0.5) * 2;
    targetMy = ((e.clientY / H) - 0.5) * 2;
  });

  // Soft far-horizon clouds ONLY in upper sky (y: 0.11..0.22), never obscuring islands or labels
  const farClouds = [
    { kind: 'cloud_wisp', x: 0.14, y: 0.14, spd: 0.0040, scale: 0.30, alpha: 0.42 },
    { kind: 'cloud_bank', x: 0.56, y: 0.18, spd: 0.0028, scale: 0.34, alpha: 0.44 },
    { kind: 'cloud_wisp', x: 0.88, y: 0.12, spd: 0.0046, scale: 0.26, alpha: 0.38 }
  ];

  // Living hi-bit vehicles:
  // Raw sky_airship.png & sail_boat.png both face LEFT (-X) with rudder/propellers/wake on RIGHT (+X).
  // vx < 0 (moving left) => draw normal; vx > 0 (moving right) => flip horizontally (scale(-1, 1)).
  const skyAirship = { x: 0.78, y: 0.14, vx: -0.016 };
  const seaBoat    = { x: 0.22, y: 0.90, vx:  0.011 };

  // Lightweight foundry chimney smoke (capped at 10 particles)
  const hubSmokes = [];
  let smokeAcc = 0;

  // Per-island smooth hover interpolation (0..1) + lock rattle + ambient particles + explored % cache
  const hoverAmounts = {};
  const lockShake = {};
  const islandParticles = {};
  const exploredCache = {};
  let activeHoverKey = null;
  let lastBannerKey = '__INIT__';
  let lockedPadlockSprite = null;

  // Bridge paths + floating magic dust motes
  let bridgeSegments = []; // { x1, y1, x2, y2, rkA, rkB }
  let bridgeMotes = [];    // { segIdx, t, spd, size, col, phase }

  // Core Hub state
  let _deps = null;
  let owMap = null;
  let islandOrder = [];
  let islandCaches = {};
  let bridgeCache = null;
  let clusterBounds = { minWx: -380, maxWx: 380, minWy: 60, maxWy: 540 };
  let scaledPropCache = new Map();
  let cachesBuilt = false;

  function makeOffscreen(w, h, smooth = false) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    const cctx = c.getContext('2d');
    cctx.imageSmoothingEnabled = smooth;
    return { c, ctx: cctx };
  }

  function getScaledSprite(img, cacheKey, targetW, targetH) {
    if (!img) return null;
    const w = Math.max(1, Math.round(targetW));
    const h = Math.max(1, Math.round(targetH));
    const fullKey = `${cacheKey}_${w}x${h}`;
    if (scaledPropCache.has(fullKey)) return scaledPropCache.get(fullKey);
    const { c, ctx } = makeOffscreen(w, h, false);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, w, h);
    scaledPropCache.set(fullKey, c);
    return c;
  }

  /**
   * Read explored % for each biome from localStorage RLE key (`iso_fog_v2_<KEY>_480`)
   * without allocating Uint8Arrays.
   */
  function refreshExploredCache() {
    const keys = Object.keys(HUB_ISLAND_LAYOUT);
    for (const rk of keys) {
      let pct = 0;
      try {
        const raw = localStorage.getItem(`iso_fog_v2_${rk}_480`);
        if (raw) {
          const parts = raw.split(',');
          if (parts.length >= 2) {
            let cur = parts[0] === '1' ? 1 : 0;
            let count = 0;
            for (let i = 1; i < parts.length; i++) {
              const run = parseInt(parts[i], 36) || 0;
              if (cur === 1) count += run;
              cur = 1 - cur;
            }
            pct = Math.min(100, Math.round((count / ZONE_LAND_APPROX) * 100));
          }
        }
      } catch (_) {}
      exploredCache[rk] = pct;
    }
  }

  function initAmbientParticles() {
    for (const rk of Object.keys(HUB_ISLAND_LAYOUT)) {
      hoverAmounts[rk] = hoverAmounts[rk] || 0;
      const list = [];
      const count = (rk === 'FROST' || rk === 'CYBER') ? 8 : 7;
      for (let i = 0; i < count; i++) {
        list.push({
          ox: (Math.random() - 0.5) * 135,
          oy: -10 - Math.random() * 68,
          phase: Math.random() * Math.PI * 2,
          spd: 0.7 + Math.random() * 0.7,
          sz: (i % 3 === 0) ? 3 : 2
        });
      }
      islandParticles[rk] = list;
    }
  }

  function applyBalancedLayout(REGIONS) {
    for (const [rk, cfg] of Object.entries(HUB_ISLAND_LAYOUT)) {
      if (REGIONS[rk]) {
        REGIONS[rk].ow = { cx: cfg.cx, cy: cfg.cy, rx: cfg.rx, ry: cfg.ry, seed: cfg.seed };
      }
    }
  }

  function buildGrid() {
    const { REGIONS, REGION_LIST, T, hash2 } = _deps;
    applyBalancedLayout(REGIONS);

    owMap = Array.from({ length: OW_GRID }, () =>
      Array.from({ length: OW_GRID }, () => ({ tile: T.VOID, regionKey: null, variant: 0 }))
    );

    const rTile = {
      CYBER: T.CYBER_FLOOR,
      WOODS: T.WOODS_GRASS,
      PYRAMID: T.SAND,
      MEADOW: T.GRASS,
      FROST: T.SNOW,
      FOUNDRY: T.FOUNDRY_FLOOR
    };

    for (let gx = 0; gx < OW_GRID; gx++) {
      for (let gy = 0; gy < OW_GRID; gy++) {
        let best = null, bestD = 999;
        for (const r of REGION_LIST) {
          const dx = (gx - r.ow.cx) / r.ow.rx;
          const dy = (gy - r.ow.cy) / r.ow.ry;
          const jitter = (hash2(Math.floor(gx / 2), Math.floor(gy / 2), r.ow.seed) - 0.5) * 0.26;
          const d = Math.hypot(dx, dy) + jitter;
          if (d < 1.0 && d < bestD) {
            bestD = d;
            best = r;
          }
        }
        if (best) {
          owMap[gx][gy].tile = rTile[best.key];
          owMap[gx][gy].regionKey = best.key;
          owMap[gx][gy].variant = Math.floor(hash2(gx, gy, 9) * 3);
        }
      }
    }

    // Sort islands back-to-front by isometric depth (cx + cy)
    islandOrder = REGION_LIST
      .slice()
      .sort((a, b) => (a.ow.cx + a.ow.cy) - (b.ow.cx + b.ow.cy))
      .map(r => r.key);
  }

  function resolveAssetEntry(src, key) {
    const ga = window.GAME_ASSETS;
    if (!ga) return null;
    const bucket = ga[src];
    if (bucket && bucket[key] && bucket[key].img) return bucket[key];
    return null;
  }

  function buildIslandProps(rk) {
    const { REGIONS, SPRITES, gridToWorld } = _deps;
    const reg = REGIONS[rk];
    if (!reg) return [];
    const { cx, cy } = reg.ow;
    const props = [];

    // 1) Main Landmark at island center
    const lSpec = LANDMARK_SPEC[rk];
    if (lSpec) {
      const gaEntry = resolveAssetEntry('buildings', lSpec.assetKey);
      let sprite = null;
      let ox = 0, oy = 0;
      if (gaEntry && gaEntry.img) {
        const dw = lSpec.drawW;
        const dh = Math.max(1, Math.round((gaEntry.h / gaEntry.w) * dw));
        sprite = getScaledSprite(gaEntry.img, `hub_bldg_${lSpec.assetKey}`, dw, dh);
        const ax = gaEntry.anchorX != null ? gaEntry.anchorX : 0.5;
        const ay = gaEntry.anchorY != null ? gaEntry.anchorY : lSpec.anchorY;
        ox = Math.round(dw * ax);
        oy = Math.round(dh * ay);
      } else if (SPRITES && SPRITES[lSpec.spriteKey]) {
        const raw = SPRITES[lSpec.spriteKey];
        const dw = lSpec.drawW;
        const dh = Math.max(1, Math.round((raw.height / Math.max(1, raw.width)) * dw));
        sprite = getScaledSprite(raw, `hub_fallback_${lSpec.spriteKey}`, dw, dh);
        ox = Math.round(dw * 0.5);
        oy = Math.round(dh * lSpec.anchorY);
      }
      if (sprite) {
        const pos = gridToWorld(cx, cy);
        props.push({
          gx: cx,
          gy: cy,
          depth: cx + cy + 0.15,
          wx: pos.wx,
          wy: pos.wy,
          sprite,
          ox,
          oy,
          isLandmark: true
        });
      }
    }

    // 2) Curated secondary biome props around the Landmark
    const bpList = ISLAND_PROP_BLUEPRINTS[rk] || [];
    for (const bp of bpList) {
      let gx = cx + bp.dgx;
      let gy = cy + bp.dgy;

      if (owMap[gx]?.[gy]?.regionKey !== rk) {
        gx = cx + Math.trunc(bp.dgx * 0.75);
        gy = cy + Math.trunc(bp.dgy * 0.75);
        if (owMap[gx]?.[gy]?.regionKey !== rk) continue;
      }

      const entry = resolveAssetEntry(bp.src, bp.key);
      if (!entry || !entry.img) continue;

      const dh = bp.h;
      const dw = Math.max(1, Math.round((entry.w / Math.max(1, entry.h)) * dh));
      const sprite = getScaledSprite(entry.img, `hub_prop_${bp.src}_${bp.key}`, dw, dh);
      if (!sprite) continue;

      const pos = gridToWorld(gx, gy);
      const footInset = Math.max(3, Math.round(dh * 0.14));
      props.push({
        gx,
        gy,
        depth: gx + gy,
        wx: pos.wx,
        wy: pos.wy,
        sprite,
        ox: Math.round(dw * 0.5),
        oy: Math.round(dh - footInset),
        isLandmark: false
      });
    }

    props.sort((a, b) => a.depth - b.depth);
    return props;
  }


  function playLockedClank() {
    try {
      if (window.GAME_SOUND_ENABLED === false) return;
      if (window.AUDIO_SFX && window.AUDIO_SFX.state && !window.AUDIO_SFX.state.enabled) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!window.__isoSfxCtx) window.__isoSfxCtx = new AC();
      const ac = window.__isoSfxCtx;
      if (ac.state === 'suspended') ac.resume();
      const now = ac.currentTime;
      const gainVal = (window.AUDIO_SFX && window.AUDIO_SFX.getEffectiveGain)
        ? Math.min(0.22, window.AUDIO_SFX.getEffectiveGain(0.18))
        : 0.14;
      // Short twin metallic lock clank
      const freqs = [240, 172];
      freqs.forEach((f, idx) => {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'triangle';
        const t0 = now + idx * 0.055;
        osc.frequency.setValueAtTime(f, t0);
        osc.frequency.exponentialRampToValueAtTime(f * 0.62, t0 + 0.085);
        g.gain.setValueAtTime(0.001, t0);
        g.gain.linearRampToValueAtTime(gainVal, t0 + 0.008);
        g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.095);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(t0);
        osc.stop(t0 + 0.10);
      });
    } catch (_) {}
  }

  function triggerLockedFeedback(rk) {
    if (!isLockedRegion(rk)) return;
    lockShake[rk] = 1.0;
    playLockedClank();
  }

  /**
   * Pre-bake a crisp hi-bit iron & brass padlock sprite (24x28) matching the game's Obsidian/Brass UI.
   */
  function getLockedPadlockSprite() {
    if (lockedPadlockSprite) return lockedPadlockSprite;
    const { c, ctx } = makeOffscreen(24, 28, false);
    ctx.imageSmoothingEnabled = false;

    // U-shaped forged steel shackle
    ctx.fillStyle = '#090a10';
    ctx.fillRect(6, 1, 12, 3);
    ctx.fillRect(5, 2, 14, 10);
    ctx.clearRect(9, 5, 6, 7);

    ctx.fillStyle = '#6c7991';
    ctx.fillRect(7, 2, 10, 2);
    ctx.fillRect(6, 3, 3, 9);
    ctx.fillRect(15, 3, 3, 9);

    ctx.fillStyle = '#b9c7e0';
    ctx.fillRect(7, 2, 6, 1);
    ctx.fillRect(7, 3, 1, 7);

    // Chamfered iron padlock body (outer dark ink)
    ctx.fillStyle = '#090a10';
    ctx.fillRect(3, 10, 18, 16);
    ctx.fillRect(2, 11, 20, 14);

    // Dark obsidian-iron plate
    ctx.fillStyle = '#252a38';
    ctx.fillRect(4, 12, 16, 12);
    ctx.fillStyle = '#363d52';
    ctx.fillRect(4, 12, 16, 3);
    ctx.fillStyle = '#191d28';
    ctx.fillRect(4, 21, 16, 3);

    // Brass trim border & corner rivets
    ctx.fillStyle = '#c8964e';
    ctx.fillRect(4, 11, 16, 1);
    ctx.fillRect(4, 24, 16, 1);
    ctx.fillRect(3, 12, 1, 12);
    ctx.fillRect(20, 12, 1, 12);

    ctx.fillStyle = '#f3ca78';
    ctx.fillRect(5, 13, 2, 2);
    ctx.fillRect(17, 13, 2, 2);
    ctx.fillRect(5, 21, 2, 2);
    ctx.fillRect(17, 21, 2, 2);

    // Brass keyhole escutcheon + dark keyhole
    ctx.fillStyle = '#d6a25e';
    ctx.fillRect(10, 15, 4, 4);
    ctx.fillRect(11, 19, 2, 3);
    ctx.fillStyle = '#090a10';
    ctx.fillRect(11, 16, 2, 2);
    ctx.fillRect(11, 18, 2, 3);

    lockedPadlockSprite = c;
    return c;
  }

  /**
   * Bake a pixel-perfect dark obsidian silhouette of an entire island (terrain + rock cliff + landmark + props).
   * Preserves exact alpha contour with ZERO rectangular box; falls back cleanly to source-atop if canvas is tainted.
   */
  function bakeLockedIslandSilhouette(terrainCanvas, minX, minY, props) {
    let sMinX = minX;
    let sMaxX = minX + terrainCanvas.width;
    let sMinY = minY;
    let sMaxY = minY + terrainCanvas.height;

    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      const left = Math.floor(p.wx - p.ox);
      const right = Math.ceil(left + p.sprite.width);
      const top = Math.floor(p.wy - LAND_ELEV - p.oy);
      const bot = Math.ceil(top + p.sprite.height);
      if (left < sMinX) sMinX = left;
      if (right > sMaxX) sMaxX = right;
      if (top < sMinY) sMinY = top;
      if (bot > sMaxY) sMaxY = bot;
    }

    // 2px padding for clean silhouette rim detection
    sMinX = Math.floor(sMinX) - 2;
    sMinY = Math.floor(sMinY) - 2;
    const sw = Math.max(4, Math.ceil(sMaxX - sMinX) + 2);
    const sh = Math.max(4, Math.ceil(sMaxY - sMinY) + 2);

    const { c, ctx } = makeOffscreen(sw, sh, false);
    ctx.imageSmoothingEnabled = false;

    // Draw exact island terrain + sorted props at their true relative offsets
    ctx.drawImage(terrainCanvas, Math.round(minX - sMinX), Math.round(minY - sMinY));
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      ctx.drawImage(
        p.sprite,
        Math.round(p.wx - p.ox - sMinX),
        Math.round(p.wy - LAND_ELEV - p.oy - sMinY)
      );
    }

    // Pure pitch-black shadow silhouette (ZERO internal details — only exact outer shape & spires!)
    try {
      const imgData = ctx.getImageData(0, 0, sw, sh);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] <= 10) continue;
        data[i] = 4;
        data[i + 1] = 5;
        data[i + 2] = 8;
      }
      ctx.putImageData(imgData, 0, 0);
    } catch (_) {
      // Taint-safe fallback (e.g., file:// protocol): solid pitch-black via source-atop, ZERO black box
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = '#040508';
      ctx.fillRect(0, 0, sw, sh);
      ctx.restore();
    }

    return { canvas: c, minWx: sMinX, minWy: sMinY, w: sw, h: sh };
  }

  /**
   * Draw draped pixel-art forged iron chains + central iron/brass padlock + 'COMING SOON...' badge.
   * Revealed smoothly ONLY when hovering a locked island (moves & lifts in 100% sync with island animation).
   */
  function drawLockedHoverOverlay(ctx, rk, ic, totalLift, hAmt, shakeX) {
    const revealRaw = Math.max(0, Math.min(1, (hAmt - 0.03) / 0.78));
    if (revealRaw <= 0.01) return;

    // Smooth ease-out-cubic alpha + subtle spring scale pop
    const alpha = 1 - Math.pow(1 - revealRaw, 3);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const pop = 1 + c3 * Math.pow(revealRaw - 1, 3) + c1 * Math.pow(revealRaw - 1, 2);
    const scale = 0.88 + 0.12 * pop;

    const cx = ic.wx + shakeX;
    const cy = ic.wy - 10 - totalLift;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(Math.round(cx), Math.round(cy));
    ctx.scale(scale, scale);

    // Helper: draw forged pixel-art iron chain along quadratic curve
    const drawChainCurve = (x0, y0, qx, qy, x1, y1, links) => {
      // Soft dark shadow underneath chain links
      ctx.strokeStyle = 'rgba(5, 6, 12, 0.55)';
      ctx.lineWidth = 4.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0 + 2);
      ctx.quadraticCurveTo(qx, qy + 2, x1, y1 + 2);
      ctx.stroke();

      for (let i = 0; i <= links; i++) {
        const t = i / links;
        const inv = 1 - t;
        const px = inv * inv * x0 + 2 * inv * t * qx + t * t * x1;
        const py = inv * inv * y0 + 2 * inv * t * qy + t * t * y1;
        const tx = 2 * inv * (qx - x0) + 2 * t * (x1 - qx);
        const ty = 2 * inv * (qy - y0) + 2 * t * (y1 - qy);
        const ang = Math.atan2(ty, tx);

        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        const flat = (i % 2 === 0);
        const rx = flat ? 4.4 : 3.2;
        const ry = flat ? 2.4 : 1.7;

        // Outer ink outline
        ctx.fillStyle = '#090a10';
        ctx.beginPath();
        ctx.ellipse(0, 0, rx + 1.1, ry + 1.0, 0, 0, Math.PI * 2);
        ctx.fill();

        // Forged iron link body
        ctx.fillStyle = flat ? '#535e78' : '#3a4257';
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        // Hollow inner link hole for flat links
        if (flat) {
          ctx.fillStyle = '#11141f';
          ctx.beginPath();
          ctx.ellipse(0, 0, 1.9, 0.9, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Crisp steel glint
        ctx.fillStyle = '#a8b8d6';
        ctx.fillRect(-2, -ry + 0.3, 3.2, 1);
        ctx.restore();
      }
    };

    // Twin X-draped iron chains sized snugly to island silhouette (no black box!)
    const spanX = Math.min(72, Math.max(54, Math.round((ic.w || 160) * 0.31)));
    const topY = -20;
    const botY = 20;
    drawChainCurve(-spanX, topY, 0, 4, spanX, botY, 19);
    drawChainCurve(spanX, topY, 0, 4, -spanX, botY, 19);

    // Central crisp hi-bit iron & brass padlock
    const padSpr = getLockedPadlockSprite();
    ctx.imageSmoothingEnabled = false;
    // Soft ambient halo right behind padlock so it pops crisply off the dark silhouette
    ctx.fillStyle = 'rgba(214, 162, 94, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, -1, 17, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(padSpr, -Math.round(padSpr.width / 2), -Math.round(padSpr.height / 2) - 2);

    // Compact chamfered RPG badge: COMING SOON...
    const label = 'COMING SOON...';
    ctx.font = 'bold 8.5px "Segoe UI", Consolas, monospace';
    const tw = ctx.measureText(label).width;
    const bw = Math.ceil(tw + 16);
    const bh = 16;
    const bx = Math.round(-bw / 2);
    const by = 14;
    const ch = 3;

    const traceBadge = (x, y, w, h, cut) => {
      ctx.beginPath();
      ctx.moveTo(x + cut, y);
      ctx.lineTo(x + w - cut, y);
      ctx.lineTo(x + w, y + cut);
      ctx.lineTo(x + w, y + h - cut);
      ctx.lineTo(x + w - cut, y + h);
      ctx.lineTo(x + cut, y + h);
      ctx.lineTo(x, y + h - cut);
      ctx.lineTo(x, y + cut);
      ctx.closePath();
    };

    // Ink drop shadow
    ctx.fillStyle = '#09080f';
    traceBadge(bx - 1, by - 1, bw + 2, bh + 3, ch);
    ctx.fill();

    // Obsidian slate panel
    ctx.fillStyle = '#181523';
    traceBadge(bx, by, bw, bh, ch);
    ctx.fill();

    // Warm brass border
    ctx.strokeStyle = '#d6a25e';
    ctx.lineWidth = 1.2;
    traceBadge(bx + 0.5, by + 0.5, bw - 1, bh - 1, ch);
    ctx.stroke();

    // Crisp gold text
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe39e';
    ctx.fillText(label, 0, by + bh / 2 + 0.5);

    ctx.restore();
  }

  /**
   * Build delicate floating stone causeways between island pairs (replacing chunky gray tile blocks)
   * and seed drifting magic motes along each bridge span.
   */
  function bakeDelicateBridges() {
    const { REGIONS, gridToWorld } = _deps;
    bridgeSegments = [];
    bridgeMotes = [];

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

    for (const [ka, kb] of BRIDGE_PAIRS) {
      const a = REGIONS[ka]?.ow;
      const b = REGIONS[kb]?.ow;
      if (!a || !b) continue;

      const wa = gridToWorld(a.cx, a.cy);
      const wb = gridToWorld(b.cx, b.cy);
      const dx = wb.wx - wa.wx;
      const dy = wb.wy - wa.wy;
      const len = Math.hypot(dx, dy);
      if (len < 10) continue;

      // Trim endpoints slightly inside island shorelines so bridges tuck cleanly under island cliffs
      const trimA = 0.24;
      const trimB = 0.24;
      const x1 = wa.wx + dx * trimA;
      const y1 = wa.wy + dy * trimA - LAND_ELEV + 3;
      const x2 = wb.wx - dx * trimB;
      const y2 = wb.wy - dy * trimB - LAND_ELEV + 3;

      const lockedBridge = isLockedRegion(ka) || isLockedRegion(kb);
      const segIdx = bridgeSegments.length;
      bridgeSegments.push({ x1, y1, x2, y2, rkA: ka, rkB: kb, locked: lockedBridge });

      // 2-3 subtle magic dust motes drifting along unlocked bridges only
      if (!lockedBridge) {
        const moteColA = BIOME_STYLE[ka]?.glow || '#ffe39e';
        const moteColB = BIOME_STYLE[kb]?.glow || '#8bf4ff';
        for (let m = 0; m < 3; m++) {
          bridgeMotes.push({
            segIdx,
            t: (m / 3) + Math.random() * 0.22,
            spd: (0.12 + Math.random() * 0.08) * (m % 2 === 0 ? 1 : -1),
            size: m === 0 ? 2.5 : 1.8,
            col: m % 2 === 0 ? moteColA : moteColB,
            phase: Math.random() * Math.PI * 2
          });
        }
      }

      minX = Math.min(minX, x1 - 18, x2 - 18);
      maxX = Math.max(maxX, x1 + 18, x2 + 18);
      minY = Math.min(minY, y1 - 18, y2 - 18);
      maxY = Math.max(maxY, y1 + 22, y2 + 22);
    }

    if (bridgeSegments.length === 0) {
      bridgeCache = null;
      return;
    }

    const bw = Math.ceil(maxX - minX);
    const bh = Math.ceil(maxY - minY);
    const { c, ctx } = makeOffscreen(bw, bh, true);

    for (const seg of bridgeSegments) {
      const lx1 = seg.x1 - minX, ly1 = seg.y1 - minY;
      const lx2 = seg.x2 - minX, ly2 = seg.y2 - minY;
      const dx = lx2 - lx1, dy = ly2 - ly1;
      const dist = Math.hypot(dx, dy);
      const steps = Math.max(5, Math.floor(dist / 13));

      // Subtle ethereal arc guideline + drop shadow below floating stones
      ctx.strokeStyle = 'rgba(10, 20, 48, 0.28)';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lx1, ly1 + 7);
      ctx.lineTo(lx2, ly2 + 7);
      ctx.stroke();

      ctx.strokeStyle = seg.locked ? 'rgba(95, 108, 134, 0.22)' : 'rgba(214, 162, 94, 0.34)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lx1, ly1);
      ctx.lineTo(lx2, ly2);
      ctx.stroke();

      // Delicate carved floating flagstones along the span (dimmed for sealed islands)
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const arch = Math.sin(t * Math.PI) * -3.5; // gentle upward arch
        const sx = Math.round(lx1 + dx * t);
        const sy = Math.round(ly1 + dy * t + arch);

        // Stone underside bevel
        ctx.fillStyle = seg.locked ? '#12141e' : '#332d42';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 3, 5.5, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Flagstone top
        if (seg.locked) {
          ctx.fillStyle = (i % 2 === 0) ? '#323747' : '#262b38';
        } else {
          ctx.fillStyle = (i % 2 === 0) ? '#b8ad9c' : '#a49888';
        }
        ctx.beginPath();
        ctx.ellipse(sx, sy, 5.4, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Highlight speck
        if (seg.locked) {
          ctx.fillStyle = '#4f5870';
        } else {
          ctx.fillStyle = (i % 3 === 0) ? '#f0cf85' : '#e0d6c5';
        }
        ctx.fillRect(sx - 2, sy - 1, 3, 1);
      }
    }

    bridgeCache = { canvas: c, minWx: minX, minWy: minY, w: bw, h: bh };
  }

  /**
   * Bake each island's beveled floating under-cliff + isometric tiles into offscreen canvases.
   * Soft cloud-shadows are drawn dynamically underneath so they expand slightly when islands lift!
   */
  function rebuildCaches() {
    if (!_deps || !owMap) return;
    const { REGIONS, REGION_LIST, T, SPRITES, gridToWorld } = _deps;

    scaledPropCache.clear();
    islandCaches = {};

    const perIslandTiles = {};
    for (const r of REGION_LIST) perIslandTiles[r.key] = [];

    for (let sum = 0; sum <= (OW_GRID - 1) * 2; sum++) {
      for (let gx = 0; gx < OW_GRID; gx++) {
        const gy = sum - gx;
        if (gy < 0 || gy >= OW_GRID) continue;
        const cell = owMap[gx][gy];
        if (cell.tile === T.VOID || !cell.regionKey || !perIslandTiles[cell.regionKey]) continue;
        const { wx, wy } = gridToWorld(gx, gy);
        const isEdge = (owMap[gx + 1]?.[gy]?.tile === T.VOID || owMap[gx]?.[gy + 1]?.tile === T.VOID);
        perIslandTiles[cell.regionKey].push({ gx, gy, cell, wx, wy, isEdge });
      }
    }

    // 1) Bake delicate floating stone bridges
    bakeDelicateBridges();

    // 2) Bake each island's thick floating rock skirt + terrain tiles + pre-sorted props
    let gMinWx = Infinity, gMaxWx = -Infinity, gMinWy = Infinity, gMaxWy = -Infinity;

    for (const r of REGION_LIST) {
      const tiles = perIslandTiles[r.key];
      const props = buildIslandProps(r.key);
      const centerW = gridToWorld(r.ow.cx, r.ow.cy);
      const style = BIOME_STYLE[r.key] || BIOME_STYLE.MEADOW;

      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      let maxTileWy = centerW.wy;
      for (const it of tiles) {
        if (it.wx - 24 < minX) minX = it.wx - 24;
        if (it.wx + 24 > maxX) maxX = it.wx + 24;
        if (it.wy - 18 < minY) minY = it.wy - 18;
        if (it.wy + 38 > maxY) maxY = it.wy + 38; // extra room for floating rock skirt
        if (it.wy > maxTileWy) maxTileWy = it.wy;
      }
      if (!isFinite(minX)) {
        minX = centerW.wx - 80; maxX = centerW.wx + 80;
        minY = centerW.wy - 50; maxY = centerW.wy + 55;
      }

      const iw = Math.ceil(maxX - minX);
      const ih = Math.ceil(maxY - minY);
      const { c, ctx } = makeOffscreen(iw, ih, false);
      ctx.imageSmoothingEnabled = false;

      // A) Thickened craggy floating-island rock/earth underside along outer southern rim
      for (const it of tiles) {
        if (!it.isEdge) continue;
        const lx = Math.round(it.wx - minX);
        const ly = Math.round(it.wy - minY - LAND_ELEV);
        const extraDepth = 11 + ((it.gx * 7 + it.gy * 13) % 6); // organic rocky taper

        // Left shadowed cliff face
        ctx.fillStyle = style.cliffDark;
        ctx.beginPath();
        ctx.moveTo(lx - 15, ly + 8);
        ctx.lineTo(lx, ly + 16);
        ctx.lineTo(lx, ly + 16 + extraDepth);
        ctx.lineTo(lx - 12, ly + 10 + Math.round(extraDepth * 0.72));
        ctx.closePath();
        ctx.fill();

        // Right lit cliff face
        ctx.fillStyle = style.cliffMid;
        ctx.beginPath();
        ctx.moveTo(lx, ly + 16);
        ctx.lineTo(lx + 15, ly + 8);
        ctx.lineTo(lx + 12, ly + 10 + Math.round(extraDepth * 0.72));
        ctx.lineTo(lx, ly + 16 + extraDepth);
        ctx.closePath();
        ctx.fill();

        // Crisp dark pixel outline & subtle biome mineral/moss lip
        ctx.fillStyle = style.cliffLip;
        ctx.fillRect(lx - 6, ly + 13, 12, 2);
        ctx.fillStyle = 'rgba(10, 8, 16, 0.45)';
        ctx.fillRect(lx - 2, ly + 15 + extraDepth, 4, 2);
      }

      // B) Draw all isometric tiles of this island
      for (const it of tiles) {
        const tileSpr = SPRITES.tiles[it.cell.tile]?.[it.cell.variant] || SPRITES.tiles[it.cell.tile]?.[0];
        if (!tileSpr) continue;
        ctx.drawImage(tileSpr, Math.round(it.wx - 16 - minX), Math.round(it.wy - 8 - LAND_ELEV - minY), 32, 30);
      }

      // Track full visual bounds (including tall landmarks) for this island
      let islTopY = minY;
      if (minX < gMinWx) gMinWx = minX;
      if (maxX > gMaxWx) gMaxWx = maxX;
      if (minY < gMinWy) gMinWy = minY;
      if (maxY > gMaxWy) gMaxWy = maxY;

      for (const p of props) {
        const left = p.wx - p.ox;
        const right = left + p.sprite.width;
        const top = p.wy - LAND_ELEV - p.oy;
        const bot = top + p.sprite.height;
        if (top < islTopY) islTopY = top;
        if (left < gMinWx) gMinWx = left;
        if (right > gMaxWx) gMaxWx = right;
        if (top < gMinWy) gMinWy = top;
        if (bot > gMaxWy) gMaxWy = bot;
      }

      // Optimal zero-overlap nameplate anchor: top-row floats above landmark crown, bottom-row below cliff
      const labelSide = LABEL_PLACEMENT[r.key] || 'bottom';
      const labelY = (labelSide === 'top')
        ? Math.round(islTopY - 11)
        : Math.round(maxTileWy + 26);

      // Reserve camera margin for active (unlocked) nameplates
      if (!isLockedRegion(r.key)) {
        if (labelSide === 'top' && labelY - 28 < gMinWy) gMinWy = labelY - 28;
        if (labelSide === 'bottom' && labelY + 30 > gMaxWy) gMaxWy = labelY + 30;
      }

      const lockedSil = isLockedRegion(r.key)
        ? bakeLockedIslandSilhouette(c, minX, minY, props)
        : null;

      islandCaches[r.key] = {
        canvas: c,
        minWx: minX,
        minWy: minY,
        w: iw,
        h: ih,
        lockedSil,
        props,
        edgeTiles: tiles.filter(t => t.isEdge),
        cx: r.ow.cx,
        cy: r.ow.cy,
        wx: centerW.wx,
        wy: centerW.wy,
        footY: maxTileWy + 16,
        labelY,
        labelSide,
        shadowRx: Math.round((maxX - minX) * 0.42),
        shadowRy: Math.round((maxY - minY) * 0.24)
      };
    }

    clusterBounds = {
      minWx: gMinWx - 22,
      maxWx: gMaxWx + 22,
      minWy: gMinWy - 16,
      maxWy: gMaxWy + 12
    };
    cachesBuilt = true;
  }

  /**
   * Automatically compute centered camera (x, y, zoom) so all 6 islands + bridges + RPG nameplates
   * fit cleanly in the middle of the viewport with top-bar clearance and >= 88px bottom margin
   * for the sleek bottom guide pill.
   */
  function getDefaultCamera(canvas) {
    const W = (canvas && canvas.width) || window.innerWidth || 1280;
    const H = (canvas && canvas.height) || window.innerHeight || 720;

    const topSafe = 62;
    const bottomSafe = 86;
    const sideSafe = 48;

    const availW = Math.max(320, W - sideSafe * 2);
    const availH = Math.max(240, H - topSafe - bottomSafe);

    const contentW = Math.max(200, clusterBounds.maxWx - clusterBounds.minWx);
    const contentH = Math.max(200, clusterBounds.maxWy - clusterBounds.minWy);

    const zoom = Math.max(0.55, Math.min(1.50, Math.min(availW / contentW, availH / contentH)));

    const contentCx = (clusterBounds.minWx + clusterBounds.maxWx) / 2;
    const contentCy = (clusterBounds.minWy + clusterBounds.maxWy) / 2;

    const safeCenterY = topSafe + availH / 2;
    const screenShiftY = safeCenterY - H / 2;

    return {
      x: contentCx,
      y: contentCy - screenShiftY / zoom,
      zoom
    };
  }

  function ensureBgCache(W, H) {
    const bg = titleImgs.title_bg;
    if (!bg) return false;
    if (!bgCacheDirty && bgCacheCanvas && bgCacheW === W && bgCacheH === H) return true;

    const marginX = 36;
    const marginY = 24;
    const cw = W + marginX * 2;
    const ch = H + marginY * 2;
    const { c, ctx } = makeOffscreen(cw, ch, true);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const coverScale = Math.max(cw / bg.width, ch / bg.height) * 1.03;
    const dw = bg.width * coverScale;
    const dh = bg.height * coverScale;
    const dx = Math.round((cw - dw) / 2 - 6);
    const dy = Math.round((ch - dh) / 2 - 4);
    ctx.drawImage(bg, dx, dy, Math.round(dw), Math.round(dh));

    // Warm sunlit horizon haze
    const haze = ctx.createLinearGradient(0, ch * 0.16, 0, ch * 0.62);
    haze.addColorStop(0.0, 'rgba(255, 240, 200, 0.00)');
    haze.addColorStop(0.45, 'rgba(255, 242, 210, 0.14)');
    haze.addColorStop(1.0, 'rgba(22, 68, 128, 0.08)');
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, cw, ch);

    // Subtle 4-corner radial vignette
    const vig = ctx.createRadialGradient(cw / 2, ch * 0.50, Math.min(cw, ch) * 0.28, cw / 2, ch * 0.50, Math.max(cw, ch) * 0.72);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0.0)');
    vig.addColorStop(1, 'rgba(6, 12, 30, 0.40)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, cw, ch);

    bgCacheCanvas = c;
    bgCacheW = W;
    bgCacheH = H;
    bgCacheDirty = false;
    return true;
  }

  function update(dt) {
    const step = Math.min(0.05, Math.max(0, dt || 0));

    // Smooth mouse parallax
    const pLerp = Math.min(1, step * 4.5);
    curMx += (targetMx - curMx) * pLerp;
    curMy += (targetMy - curMy) * pLerp;

    // Smooth per-island hover lift lerp (6-8px silky elevation) + locked click rattle decay
    const hLerp = Math.min(1, step * 10);
    for (const rk of Object.keys(HUB_ISLAND_LAYOUT)) {
      const target = (activeHoverKey === rk) ? 1 : 0;
      hoverAmounts[rk] = (hoverAmounts[rk] || 0) + (target - (hoverAmounts[rk] || 0)) * hLerp;
      if (lockShake[rk] > 0) {
        lockShake[rk] = Math.max(0, lockShake[rk] - step * 2.8);
      }
    }

    // Far-horizon clouds (upper sky only)
    for (const c of farClouds) {
      c.x += c.spd * step;
      if (c.x > 1.22) c.x = -0.22;
    }

    // Sky Airship gliding smoothly across upper sky
    skyAirship.x += skyAirship.vx * step;
    if (skyAirship.x > 0.90) {
      skyAirship.x = 0.90;
      skyAirship.vx = -Math.abs(skyAirship.vx);
    } else if (skyAirship.x < 0.10) {
      skyAirship.x = 0.10;
      skyAirship.vx = Math.abs(skyAirship.vx);
    }

    // Distant sailboat gliding along lower sea rim
    seaBoat.x += seaBoat.vx * step;
    if (seaBoat.x > 0.88) {
      seaBoat.x = 0.88;
      seaBoat.vx = -Math.abs(seaBoat.vx);
    } else if (seaBoat.x < 0.12) {
      seaBoat.x = 0.12;
      seaBoat.vx = Math.abs(seaBoat.vx);
    }

    // Drifting magic dust motes along bridges
    for (let i = 0; i < bridgeMotes.length; i++) {
      const m = bridgeMotes[i];
      m.t += m.spd * step;
      if (m.t > 1) m.t -= 1;
      else if (m.t < 0) m.t += 1;
    }

    // Lightweight per-island ambient particles
    for (const rk of Object.keys(islandParticles)) {
      const list = islandParticles[rk];
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        p.phase += step * 1.8 * p.spd;
        if (rk === 'FROST') {
          p.oy += 10 * p.spd * step;
          p.ox += Math.sin(p.phase) * 6 * step;
          if (p.oy > 14) { p.oy = -78; p.ox = (Math.random() - 0.5) * 130; }
        } else if (rk === 'FOUNDRY' || rk === 'CYBER') {
          p.oy -= 14 * p.spd * step;
          p.ox += Math.cos(p.phase) * 5 * step;
          if (p.oy < -86) { p.oy = 4; p.ox = (Math.random() - 0.5) * 120; }
        } else if (rk === 'PYRAMID') {
          p.ox += 13 * p.spd * step;
          p.oy += Math.sin(p.phase) * 4 * step;
          if (p.ox > 72) { p.ox = -72; p.oy = -8 - Math.random() * 62; }
        } else {
          // WOODS & MEADOW: gentle floating fireflies / sunlit petals
          p.ox += Math.cos(p.phase * 0.8) * 7 * step;
          p.oy += Math.sin(p.phase) * 5 * step;
          if (p.oy < -84) p.oy = -10;
          if (p.oy > 8) p.oy = -72;
        }
      }
    }

    // Lightweight Foundry chimney smoke puffs (disabled while Foundry is sealed)
    const foundryCache = islandCaches.FOUNDRY;
    if (foundryCache && !isLockedRegion('FOUNDRY')) {
      smokeAcc += step;
      if (smokeAcc > 0.42 && hubSmokes.length < 10) {
        smokeAcc = 0;
        const side = (Math.random() < 0.5) ? -18 : -2;
        hubSmokes.push({
          wx: foundryCache.wx + side + (Math.random() - 0.5) * 4,
          wy: foundryCache.wy - 76,
          vx: 8 + Math.random() * 5,
          vy: -17 - Math.random() * 7,
          size: 3.5 + Math.random() * 3.5,
          life: 1.0
        });
      }
      for (let i = hubSmokes.length - 1; i >= 0; i--) {
        const s = hubSmokes[i];
        s.wx += s.vx * step;
        s.wy += s.vy * step;
        s.size += 3.2 * step;
        s.life -= 0.56 * step;
        if (s.life <= 0) hubSmokes.splice(i, 1);
      }
    }
  }

  function drawBackdrop(ctx, canvas, now) {
    const W = canvas.width;
    const H = canvas.height;
    const px = -curMx * 14;
    const py = -curMy * 9;

    if (ensureBgCache(W, H)) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(bgCacheCanvas, Math.round(-36 + px), Math.round(-24 + py));
    } else {
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#5ec2f5');
      sky.addColorStop(0.35, '#8ad5fa');
      sky.addColorStop(0.50, '#1888d0');
      sky.addColorStop(1, '#0d3678');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);
    }

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Distant floating mini islets in far upper-left & upper-right sky corners
    if (titleImgs.distant_islet) {
      const isl = titleImgs.distant_islet;
      ctx.globalAlpha = 0.78;
      const s1 = Math.min(W, H) * 0.00022;
      const w1 = Math.round(isl.width * s1);
      const h1 = Math.round(isl.height * s1);
      const bob1 = Math.sin(now * 0.0012) * 3;
      ctx.drawImage(isl, Math.round(W * 0.05 + px * 0.35), Math.round(H * 0.22 + bob1 + py * 0.35), w1, h1);

      const s2 = s1 * 0.78;
      const w2 = Math.round(isl.width * s2);
      const h2 = Math.round(isl.height * s2);
      const bob2 = Math.sin(now * 0.0011 + 2.2) * 2.5;
      ctx.save();
      ctx.translate(Math.round(W * 0.91 + px * 0.35), Math.round(H * 0.23 + bob2 + py * 0.35));
      ctx.scale(-1, 1);
      ctx.drawImage(isl, -Math.round(w2 / 2), 0, w2, h2);
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    // Soft background clouds strictly in upper horizon
    for (const c of farClouds) {
      const sp = titleImgs[c.kind];
      if (!sp) continue;
      const cw = Math.round(sp.width * c.scale);
      const ch = Math.round(sp.height * c.scale);
      ctx.globalAlpha = c.alpha;
      ctx.drawImage(sp, Math.round(c.x * W - cw / 2 + px * 0.45), Math.round(c.y * H - ch / 2 + py * 0.35), cw, ch);
    }
    ctx.globalAlpha = 1;

    // Distant hi-bit sailboat along lower sea horizon (flips when vx > 0)
    if (titleImgs.sail_boat) {
      const sb = titleImgs.sail_boat;
      const sc = Math.max(0.10, Math.min(0.16, W / 10200));
      const bw = Math.round(sb.width * sc);
      const bh = Math.round(sb.height * sc);
      const bx = Math.round(seaBoat.x * W + px * 0.65);
      const by = Math.round(H * seaBoat.y + Math.sin(now * 0.0024) * 2.2 + py * 0.5);

      ctx.fillStyle = 'rgba(8, 28, 68, 0.36)';
      ctx.beginPath();
      ctx.ellipse(bx, by + Math.round(bh * 0.38), Math.round(bw * 0.42), 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(bx, by);
      if (seaBoat.vx > 0) ctx.scale(-1, 1);
      ctx.drawImage(sb, -Math.round(bw / 2), -Math.round(bh / 2), bw, bh);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawSkyProps(ctx, canvas, now) {
    const W = canvas.width;
    const H = canvas.height;
    const px = -curMx * 16;
    const py = -curMy * 10;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    // Hi-bit wooden/brass Sky Airship gliding across upper sky (flips when vx > 0)
    if (titleImgs.sky_airship) {
      const as = titleImgs.sky_airship;
      const sc = Math.max(0.15, Math.min(0.22, W / 6800));
      const aw = Math.round(as.width * sc);
      const ah = Math.round(as.height * sc);
      const ax = Math.round(skyAirship.x * W + px * 0.8);
      const ay = Math.round(H * skyAirship.y + Math.sin(now * 0.002) * 4.5 + py * 0.6);

      ctx.save();
      ctx.translate(ax, ay);
      if (skyAirship.vx > 0) ctx.scale(-1, 1);
      ctx.drawImage(as, -Math.round(aw / 2), -Math.round(ah / 2), aw, ah);
      ctx.restore();
    }

    // 2 Steampunk Hot Air Balloons in open left/right sky margins
    if (titleImgs.hot_air_balloon) {
      const bl = titleImgs.hot_air_balloon;
      const sc = Math.max(0.12, Math.min(0.18, W / 7800));
      const spots = [
        { x: 0.08, y: 0.56, phase: 0.4, mul: 1.0 },
        { x: 0.92, y: 0.46, phase: 2.6, mul: 0.86 }
      ];
      for (const s of spots) {
        const bw = Math.round(bl.width * sc * s.mul);
        const bh = Math.round(bl.height * sc * s.mul);
        const bx = Math.round(s.x * W + Math.cos(now * 0.0007 + s.phase) * 10 + px * 0.85);
        const by = Math.round(s.y * H + Math.sin(now * 0.0018 + s.phase) * 7 + py * 0.65);
        ctx.drawImage(bl, Math.round(bx - bw / 2), Math.round(by - bh / 2), bw, bh);
      }
    }

    ctx.restore();
  }

  function drawIslandAmbientParticles(ctx, rk, ic, totalLift, now) {
    const list = islandParticles[rk];
    if (!list) return;
    const style = BIOME_STYLE[rk] || BIOME_STYLE.MEADOW;

    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      const px = Math.round(ic.wx + p.ox);
      const py = Math.round(ic.wy + p.oy - totalLift);
      const tw = 0.45 + 0.45 * Math.sin(now * 0.005 + p.phase);

      if (rk === 'FROST') {
        ctx.fillStyle = `rgba(232, 251, 255, ${(tw * 0.85).toFixed(2)})`;
      } else if (rk === 'FOUNDRY') {
        ctx.fillStyle = (i % 2 === 0)
          ? `rgba(255, 138, 45, ${(tw * 0.90).toFixed(2)})`
          : `rgba(255, 220, 105, ${(tw * 0.78).toFixed(2)})`;
      } else if (rk === 'CYBER') {
        ctx.fillStyle = (i % 2 === 0)
          ? `rgba(94, 242, 255, ${(tw * 0.88).toFixed(2)})`
          : `rgba(255, 94, 226, ${(tw * 0.82).toFixed(2)})`;
      } else if (rk === 'PYRAMID') {
        ctx.fillStyle = `rgba(255, 224, 130, ${(tw * 0.75).toFixed(2)})`;
      } else if (rk === 'WOODS') {
        ctx.fillStyle = (i % 3 === 0)
          ? `rgba(110, 230, 115, ${(tw * 0.78).toFixed(2)})`
          : `rgba(210, 255, 120, ${(tw * 0.88).toFixed(2)})`;
      } else {
        ctx.fillStyle = (i % 2 === 0)
          ? `rgba(255, 240, 160, ${(tw * 0.80).toFixed(2)})`
          : `rgba(255, 195, 218, ${(tw * 0.75).toFixed(2)})`;
      }
      ctx.fillRect(px, py, p.sz, p.sz);
    }
  }

  /**
   * Draw an ornate Hi-Bit RPG ribbon crest nameplate for active islands:
   * - Swallowtail gold-trimmed ribbon wings, vertical obsidian-velvet gradient, faceted biome gem
   * - Top-row islands anchor cleanly above their crown (pointer down); bottom-row below cliff (pointer up)
   * - Smoothly expands on hover to reveal biome tag, explored %, and a sleek micro progress bar
   */
  function drawRpgNameplate(ctx, reg, ic, lift, hoverAmt, shakeX) {
    if (isLockedRegion(reg.key)) return;
    const style = BIOME_STYLE[reg.key] || BIOME_STYLE.MEADOW;
    const title = reg.name.toUpperCase();
    const expanded = hoverAmt > 0.14;
    const pct = exploredCache[reg.key] || 0;
    const sub = `${style.shortTag} • ${pct}%`;
    const isTop = ic.labelSide === 'top';

    ctx.font = 'bold 9px "Segoe UI", Consolas, monospace';
    const titleW = ctx.measureText(title).width;
    let boxW = Math.ceil(titleW + 30);
    if (expanded) {
      ctx.font = '700 6.8px "Segoe UI", Consolas, monospace';
      const subW = ctx.measureText(sub).width;
      boxW = Math.max(boxW, Math.ceil(subW + 24));
    }

    const boxH = expanded ? 28 : 17;
    const cx = Math.round(ic.wx + (shakeX || 0));
    const anchorY = Math.round(ic.labelY - lift);
    const by = isTop
      ? (anchorY - boxH - (expanded ? 2 : 0))
      : (anchorY - (expanded ? 2 : 0));
    const bx = Math.round(cx - boxW / 2);
    const ch = 3;
    const wingW = 6;
    const wingH = Math.min(11, boxH - 4);
    const wingY = by + Math.round((boxH - wingH) / 2);

    const traceChamfer = (x, y, w, h, cut) => {
      ctx.beginPath();
      ctx.moveTo(x + cut, y);
      ctx.lineTo(x + w - cut, y);
      ctx.lineTo(x + w, y + cut);
      ctx.lineTo(x + w, y + h - cut);
      ctx.lineTo(x + w - cut, y + h);
      ctx.lineTo(x + cut, y + h);
      ctx.lineTo(x, y + h - cut);
      ctx.lineTo(x, y + cut);
      ctx.closePath();
    };

    const drawRibbonWing = (isRight) => {
      const sx = isRight ? (bx + boxW - 1) : (bx + 1);
      const dir = isRight ? 1 : -1;
      const tipX = sx + dir * wingW;
      const notchX = sx + dir * (wingW - 2.6);
      const midY = wingY + wingH / 2;

      // Ink shadow
      ctx.fillStyle = '#08060e';
      ctx.beginPath();
      ctx.moveTo(sx, wingY - 1);
      ctx.lineTo(tipX + dir * 1, wingY - 1);
      ctx.lineTo(notchX + dir * 1, midY);
      ctx.lineTo(tipX + dir * 1, wingY + wingH + 2);
      ctx.lineTo(sx, wingY + wingH + 2);
      ctx.closePath();
      ctx.fill();

      // Velvet wing fill
      ctx.fillStyle = hoverAmt > 0.2 ? '#29213a' : '#191525';
      ctx.beginPath();
      ctx.moveTo(sx, wingY);
      ctx.lineTo(tipX, wingY);
      ctx.lineTo(notchX, midY);
      ctx.lineTo(tipX, wingY + wingH);
      ctx.lineTo(sx, wingY + wingH);
      ctx.closePath();
      ctx.fill();

      // Gold ribbon edge trim
      ctx.strokeStyle = hoverAmt > 0.2 ? '#f7d586' : '#c6934b';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(sx, wingY + 0.5);
      ctx.lineTo(tipX - dir * 0.4, wingY + 0.5);
      ctx.lineTo(notchX - dir * 0.4, midY);
      ctx.lineTo(tipX - dir * 0.4, wingY + wingH - 0.5);
      ctx.lineTo(sx, wingY + wingH - 0.5);
      ctx.stroke();
    };

    ctx.save();

    // Subtle hover biome aura behind crest
    if (hoverAmt > 0.04) {
      ctx.fillStyle = `rgba(${style.glowRgb}, ${(0.22 * hoverAmt).toFixed(2)})`;
      traceChamfer(bx - 3, by - 3, boxW + 6, boxH + 6, ch + 1);
      ctx.fill();
    }

    // Swallowtail ribbon wings behind main plaque
    drawRibbonWing(false);
    drawRibbonWing(true);

    // Directional crest pointer connecting plaque cleanly to its island
    const ptrY = isTop ? (by + boxH) : by;
    const ptrDir = isTop ? 1 : -1;
    ctx.fillStyle = '#08060e';
    ctx.beginPath();
    ctx.moveTo(cx - 5, ptrY);
    ctx.lineTo(cx + 5, ptrY);
    ctx.lineTo(cx, ptrY + ptrDir * 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = hoverAmt > 0.2 ? '#f7d586' : '#d6a25e';
    ctx.beginPath();
    ctx.moveTo(cx - 3.5, ptrY);
    ctx.lineTo(cx + 3.5, ptrY);
    ctx.lineTo(cx, ptrY + ptrDir * 3.5);
    ctx.closePath();
    ctx.fill();

    // Outer pixel ink shadow
    ctx.fillStyle = '#08060e';
    traceChamfer(bx - 1, by - 1, boxW + 2, boxH + 3, ch);
    ctx.fill();

    // Vertical obsidian-velvet gradient body
    const bgGrad = ctx.createLinearGradient(0, by, 0, by + boxH);
    if (hoverAmt > 0.2) {
      bgGrad.addColorStop(0, '#302744');
      bgGrad.addColorStop(1, '#191426');
    } else {
      bgGrad.addColorStop(0, '#241e33');
      bgGrad.addColorStop(1, '#13101d');
    }
    ctx.fillStyle = bgGrad;
    traceChamfer(bx, by, boxW, boxH, ch);
    ctx.fill();

    // Subtle sunlit top inner bevel gleam
    ctx.fillStyle = 'rgba(255, 244, 214, 0.14)';
    ctx.fillRect(bx + ch + 1, by + 1, boxW - (ch + 1) * 2, 1);

    // Brushed antiqued gold border
    ctx.strokeStyle = hoverAmt > 0.2 ? '#ffe08a' : '#d6a25e';
    ctx.lineWidth = hoverAmt > 0.2 ? 1.35 : 1.05;
    traceChamfer(bx + 0.5, by + 0.5, boxW - 1, boxH - 1, ch);
    ctx.stroke();

    // Left faceted biome diamond crest (with soft glow + white specular spark)
    const gemX = bx + 9;
    const titleY = by + 8.8;
    ctx.fillStyle = `rgba(${style.glowRgb}, 0.28)`;
    ctx.beginPath();
    ctx.arc(gemX, titleY, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0a0812';
    ctx.fillRect(gemX - 3, titleY - 1, 6, 2);
    ctx.fillRect(gemX - 1, titleY - 3, 2, 6);
    ctx.fillStyle = style.glow;
    ctx.fillRect(gemX - 2, titleY - 1, 4, 2);
    ctx.fillRect(gemX - 1, titleY - 2, 2, 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(gemX - 1, titleY - 1, 1, 1);

    // Right symmetrical gold stud accent
    const studX = bx + boxW - 9;
    ctx.fillStyle = hoverAmt > 0.2 ? '#ffe08a' : '#c6934b';
    ctx.fillRect(studX - 1.5, titleY - 0.5, 3, 1);
    ctx.fillRect(studX - 0.5, titleY - 1.5, 1, 3);

    // Crisp Island Name with 1px ink drop shadow
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 9px "Segoe UI", Consolas, monospace';
    ctx.fillStyle = '#07050c';
    ctx.fillText(title, cx + 1, titleY + 1);
    ctx.fillStyle = hoverAmt > 0.2 ? '#fff6dc' : '#f5ecda';
    ctx.fillText(title, cx, titleY);

    // Expanded hover tier: hairline gold divider + biome subtitle + micro explored bar
    if (expanded) {
      const expAlpha = Math.min(1, (hoverAmt - 0.14) / 0.55);
      ctx.globalAlpha = expAlpha;

      ctx.fillStyle = 'rgba(214, 162, 94, 0.35)';
      ctx.fillRect(bx + 8, by + 14.5, boxW - 16, 1);

      ctx.font = '700 6.8px "Segoe UI", Consolas, monospace';
      ctx.fillStyle = style.glow;
      ctx.fillText(sub, cx, by + 20);

      // Micro explored progress track at bottom
      const barW = Math.max(36, boxW - 24);
      const barX = Math.round(cx - barW / 2);
      const barY = by + 24;
      ctx.fillStyle = 'rgba(8, 7, 15, 0.8)';
      ctx.fillRect(barX, barY, barW, 2);
      const fillW = Math.round((barW * Math.max(4, pct)) / 100);
      ctx.fillStyle = style.glow;
      ctx.fillRect(barX, barY, Math.min(barW, fillW), 2);
    }

    ctx.restore();
  }

  function updateBottomBanner(rk, REGIONS) {
    const key = rk || '__NONE__';
    if (key === lastBannerKey) return;
    lastBannerKey = key;

    const bannerEl = document.getElementById('overworld-banner');
    if (!bannerEl) return;
    const mainEl = bannerEl.querySelector('.ow-main');
    const subEl = bannerEl.querySelector('.ow-sub');
    if (!mainEl) return;

    if (rk && REGIONS && REGIONS[rk]) {
      const reg = REGIONS[rk];
      if (isLockedRegion(rk)) {
        bannerEl.classList.add('island-active');
        bannerEl.style.setProperty('--hub-accent', '#d6a25e');
        mainEl.innerHTML = `<span class="ow-gem" style="background:#555b6e"></span><strong>???</strong><span class="ow-sep">—</span><span class="ow-desc">Vùng đất bí ẩn đang bị phong ấn • Sắp ra mắt</span><span class="ow-pct" style="color:#f3ca78">COMING SOON...</span>`;
        if (subEl) subEl.textContent = '';
      } else {
        const style = BIOME_STYLE[rk] || BIOME_STYLE.MEADOW;
        const pct = exploredCache[rk] || 0;
        bannerEl.classList.add('island-active');
        bannerEl.style.setProperty('--hub-accent', style.glow);
        mainEl.innerHTML = `<span class="ow-gem" style="background:${style.glow}"></span><strong>${reg.name}</strong><span class="ow-sep">—</span><span class="ow-desc">${reg.desc}</span><span class="ow-pct">${pct}%</span>`;
        if (subEl) subEl.textContent = '';
      }
    } else {
      bannerEl.classList.remove('island-active');
      bannerEl.style.removeProperty('--hub-accent');
      mainEl.innerHTML = `<span class="ow-hint-lead">CHỌN ĐẢO ĐỂ KHÁM PHÁ</span><span class="ow-sep">•</span><span class="ow-desc">WASD di chuyển • F tương tác • E túi đồ • Tab bản đồ</span>`;
      if (subEl) subEl.textContent = '';
    }
  }

  function render(ctx, canvas, cam, state, now) {
    if (!cachesBuilt) rebuildCaches();

    const { scene, hoveredRegionKey } = state;
    const { REGIONS, REGION_LIST } = _deps;
    activeHoverKey = (scene === 'OVERWORLD') ? hoveredRegionKey : null;

    if (scene === 'OVERWORLD') {
      updateBottomBanner(activeHoverKey, REGIONS);
    }

    // 1) Cached hi-bit backdrop + distant islets + upper-sky soft clouds + distant sailboat
    drawBackdrop(ctx, canvas, now);

    // 2) World-space 6-island cluster
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(canvas.width / 2), Math.round(canvas.height / 2));
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(Math.round(-cam.x), Math.round(-cam.y));

    // Delicate floating stone bridges + drifting magic motes
    if (bridgeCache) {
      ctx.drawImage(bridgeCache.canvas, Math.round(bridgeCache.minWx), Math.round(bridgeCache.minWy));
    }
    for (let i = 0; i < bridgeMotes.length; i++) {
      const m = bridgeMotes[i];
      const seg = bridgeSegments[m.segIdx];
      if (!seg) continue;
      const arch = Math.sin(m.t * Math.PI) * -3.5;
      const mx = seg.x1 + (seg.x2 - seg.x1) * m.t;
      const my = seg.y1 + (seg.y2 - seg.y1) * m.t + arch - 2.5 + Math.sin(now * 0.004 + m.phase) * 2;
      const alpha = 0.45 + 0.45 * Math.sin(now * 0.006 + m.phase);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = m.col;
      ctx.fillRect(Math.round(mx - m.size / 2), Math.round(my - m.size / 2), Math.round(m.size), Math.round(m.size));
    }
    ctx.globalAlpha = 1;

    // Precompute each island's gentle independent bob + smooth hover lift
    const islandLifts = {};
    const lavaPulse = 0.45 + 0.35 * Math.sin(now * 0.005);

    for (const rk of islandOrder) {
      const ic = islandCaches[rk];
      if (!ic) continue;
      const locked = isLockedRegion(rk);
      const style = BIOME_STYLE[rk] || BIOME_STYLE.MEADOW;
      const hAmt = hoverAmounts[rk] || 0;
      const shakeAmt = lockShake[rk] || 0;
      const shakeX = shakeAmt > 0 ? Math.sin(now * 0.055) * 3.8 * shakeAmt : 0;

      // Exact same smooth bobbing & hover-lift animation for BOTH unlocked and locked islands!
      const bob = Math.sin(now * style.bobSpeed + style.bobPhase) * 2.5;
      const totalLift = bob + hAmt * 7.5;
      islandLifts[rk] = { totalLift, hAmt, shakeX };

      // Soft translucent floating cloud-shadow beneath island (shifts gently wider as island lifts)
      const shScale = 1 + hAmt * 0.06;
      ctx.fillStyle = locked ? 'rgba(4, 10, 26, 0.28)' : 'rgba(6, 16, 44, 0.24)';
      ctx.beginPath();
      ctx.ellipse(ic.wx + shakeX * 0.4, ic.footY + 14, ic.shadowRx * shScale, ic.shadowRy * shScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = locked ? 'rgba(3, 8, 20, 0.24)' : 'rgba(4, 12, 34, 0.20)';
      ctx.beginPath();
      ctx.ellipse(ic.wx + shakeX * 0.4, ic.footY + 13, ic.shadowRx * 0.72 * shScale, ic.shadowRy * 0.68 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Soft hover aura behind & around island rim
      if (hAmt > 0.02) {
        const auraR = Math.max(ic.shadowRx, 68) * 1.18;
        const auraRgb = locked ? '176, 188, 214' : style.glowRgb;
        const auraPeak = locked ? 0.18 : 0.26;
        const grad = ctx.createRadialGradient(
          ic.wx + shakeX, ic.wy - totalLift - 6, auraR * 0.28,
          ic.wx + shakeX, ic.wy - totalLift - 6, auraR
        );
        grad.addColorStop(0, `rgba(${auraRgb}, ${(auraPeak * hAmt).toFixed(3)})`);
        grad.addColorStop(0.65, `rgba(${auraRgb}, ${(auraPeak * 0.45 * hAmt).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${auraRgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(ic.wx + shakeX, ic.wy - totalLift - 4, auraR, auraR * 0.64, 0, 0, Math.PI * 2);
        ctx.fill();

        // Crisp rim highlight along cliff edge (unlocked islands only; locked stay pure shadow silhouette)
        if (!locked) {
          ctx.fillStyle = `rgba(${style.glowRgb}, ${(0.68 * hAmt).toFixed(2)})`;
          for (let i = 0; i < ic.edgeTiles.length; i++) {
            const et = ic.edgeTiles[i];
            ctx.fillRect(Math.round(et.wx - 14 + shakeX), Math.round(et.wy + 11 - totalLift), 28, 2);
          }
        }
      }

      if (locked && ic.lockedSil) {
        // Exact pixel-art silhouette of the island + landmark + props (ZERO black rectangle!)
        ctx.drawImage(
          ic.lockedSil.canvas,
          Math.round(ic.lockedSil.minWx + shakeX),
          Math.round(ic.lockedSil.minWy - totalLift)
        );
        // Chains + Padlock + 'COMING SOON...' smoothly appear ONLY when hovering
        if (hAmt > 0.03) {
          drawLockedHoverOverlay(ctx, rk, ic, totalLift, hAmt, shakeX);
        }
      } else {
        // Island terrain + thick floating rock skirt (1 fast cached blit!)
        ctx.drawImage(ic.canvas, Math.round(ic.minWx), Math.round(ic.minWy - totalLift));

        // Subtle Foundry lava glow accents on ground
        if (rk === 'FOUNDRY') {
          ctx.fillStyle = `rgba(255, 118, 32, ${lavaPulse.toFixed(2)})`;
          ctx.fillRect(Math.round(ic.wx - 34), Math.round(ic.wy + 8 - totalLift), 10, 3);
          ctx.fillRect(Math.round(ic.wx + 24), Math.round(ic.wy + 14 - totalLift), 9, 3);
          ctx.fillRect(Math.round(ic.wx + 12), Math.round(ic.wy - 10 - totalLift), 8, 2);
        }

        // Pre-scaled, pre-sorted props + Landmark (1:1 crisp pixel blits!)
        for (let i = 0; i < ic.props.length; i++) {
          const p = ic.props[i];
          ctx.drawImage(
            p.sprite,
            Math.round(p.wx - p.ox),
            Math.round(p.wy - LAND_ELEV - totalLift - p.oy)
          );
        }

        // Ultra-lightweight biome ambient particles hovering above this island
        drawIslandAmbientParticles(ctx, rk, ic, totalLift, now);
      }
    }

    // Subtle Foundry chimney smoke puffs
    for (let i = 0; i < hubSmokes.length; i++) {
      const s = hubSmokes[i];
      ctx.fillStyle = `rgba(235, 242, 255, ${(s.life * 0.68).toFixed(2)})`;
      const sz = Math.round(s.size);
      ctx.fillRect(Math.round(s.wx - sz / 2), Math.round(s.wy - sz / 2), sz, sz);
    }

    // Dedicated top pass for Hi-Bit RPG Nameplates (active islands only — locked islands stay clean & unnamed!)
    if (scene === 'OVERWORLD') {
      let hoveredReg = null;
      for (const r of REGION_LIST) {
        if (isLockedRegion(r.key)) continue;
        if (r.key === activeHoverKey) {
          hoveredReg = r;
          continue;
        }
        const ic = islandCaches[r.key];
        const lf = islandLifts[r.key];
        if (ic && lf) drawRpgNameplate(ctx, r, ic, lf.totalLift, lf.hAmt, lf.shakeX);
      }
      if (hoveredReg && !isLockedRegion(hoveredReg.key)) {
        const ic = islandCaches[hoveredReg.key];
        const lf = islandLifts[hoveredReg.key];
        if (ic && lf) drawRpgNameplate(ctx, hoveredReg, ic, lf.totalLift, lf.hAmt, lf.shakeX);
      }
    }

    ctx.restore();

    // 3) Hi-bit sky airship & steampunk hot-air balloons in open sky margins
    drawSkyProps(ctx, canvas, now);
  }

  function detectIsland(wx, wy) {
    if (!_deps || !owMap) return null;
    const { REGION_LIST, worldToGrid } = _deps;
    const g = worldToGrid(wx, wy);
    if (owMap[g.gx]?.[g.gy]?.regionKey) return owMap[g.gx][g.gy].regionKey;

    let best = null;
    let bestD = 88;
    for (const r of REGION_LIST) {
      const ic = islandCaches[r.key];
      if (!ic) continue;
      const d = Math.hypot((wx - ic.wx) * 0.9, (wy - (ic.wy - 28)) * 1.05);
      if (d < bestD) {
        bestD = d;
        best = r.key;
      }
    }
    return best;
  }

  function handleHover(wx, wy, clientX, clientY, opts) {
    const rk = detectIsland(wx, wy);
    activeHoverKey = rk;
    const { canvas, tooltipEl, REGIONS } = opts || {};
    if (canvas) {
      canvas.style.cursor = !rk ? 'default' : (isLockedRegion(rk) ? 'not-allowed' : 'pointer');
    }
    // Keep floating mouse tooltip hidden — RPG Nameplate + dynamic bottom pill display full info cleanly
    if (tooltipEl) tooltipEl.classList.remove('show');
    updateBottomBanner(rk, REGIONS);
    return rk;
  }

  function handleClick(wx, wy, onSelectRegion) {
    const rk = detectIsland(wx, wy);
    if (!rk) return null;
    if (isLockedRegion(rk)) {
      triggerLockedFeedback(rk);
      if (typeof onSelectRegion === 'function') {
        onSelectRegion(rk, { lockedFeedbackDone: true });
      }
      return rk;
    }
    if (typeof onSelectRegion === 'function') {
      onSelectRegion(rk);
    }
    return rk;
  }

  function init(deps) {
    _deps = deps;
    refreshExploredCache();
    initAmbientParticles();
    buildGrid();
    rebuildCaches();
  }

  function onAssetsReady() {
    if (_deps) rebuildCaches();
  }

  window.WORLD_HUB = {
    OW_GRID,
    HUB_ISLAND_LAYOUT,
    LOCKED_REGIONS,
    isLockedRegion,
    triggerLockedFeedback,
    init,
    onAssetsReady,
    refreshExploredCache,
    rebuildCaches,
    getDefaultCamera,
    update,
    render,
    detectIsland,
    handleHover,
    handleClick,
    getMap: () => owMap
  };
})();
