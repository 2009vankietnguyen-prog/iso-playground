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

  // Per-island smooth hover interpolation (0..1) + ambient particles + explored % cache
  const hoverAmounts = {};
  const islandParticles = {};
  const exploredCache = {};
  let activeHoverKey = null;
  let lastBannerKey = '__INIT__';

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

      const segIdx = bridgeSegments.length;
      bridgeSegments.push({ x1, y1, x2, y2, rkA: ka, rkB: kb });

      // 2-3 subtle magic dust motes drifting along each bridge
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

      ctx.strokeStyle = 'rgba(214, 162, 94, 0.34)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lx1, ly1);
      ctx.lineTo(lx2, ly2);
      ctx.stroke();

      // Delicate carved floating flagstones along the span
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const arch = Math.sin(t * Math.PI) * -3.5; // gentle upward arch
        const sx = Math.round(lx1 + dx * t);
        const sy = Math.round(ly1 + dy * t + arch);

        // Stone underside bevel
        ctx.fillStyle = '#332d42';
        ctx.beginPath();
        ctx.ellipse(sx, sy + 3, 5.5, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Warm weathered flagstone top
        ctx.fillStyle = (i % 2 === 0) ? '#b8ad9c' : '#a49888';
        ctx.beginPath();
        ctx.ellipse(sx, sy, 5.4, 2.8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Crisp sunlit brass/ivory highlight speck
        ctx.fillStyle = (i % 3 === 0) ? '#f0cf85' : '#e0d6c5';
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

      // Compute clean nameplate anchor right below the island's southern rock skirt
      const labelY = Math.round(maxTileWy + 28);

      // Track full visual bounds (including tall landmarks & expanded hover nameplates)
      if (minX < gMinWx) gMinWx = minX;
      if (maxX > gMaxWx) gMaxWx = maxX;
      if (minY < gMinWy) gMinWy = minY;
      if (maxY > gMaxWy) gMaxWy = maxY;

      for (const p of props) {
        const left = p.wx - p.ox;
        const right = left + p.sprite.width;
        const top = p.wy - LAND_ELEV - p.oy;
        const bot = top + p.sprite.height;
        if (left < gMinWx) gMinWx = left;
        if (right > gMaxWx) gMaxWx = right;
        if (top < gMinWy) gMinWy = top;
        if (bot > gMaxWy) gMaxWy = bot;
      }

      // Reserve space for expanded RPG nameplate (with subtitle line)
      if (labelY + 22 > gMaxWy) gMaxWy = labelY + 22;

      islandCaches[r.key] = {
        canvas: c,
        minWx: minX,
        minWy: minY,
        w: iw,
        h: ih,
        props,
        edgeTiles: tiles.filter(t => t.isEdge),
        cx: r.ow.cx,
        cy: r.ow.cy,
        wx: centerW.wx,
        wy: centerW.wy,
        footY: maxTileWy + 16,
        labelY,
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

    // Smooth per-island hover lift lerp (6-8px silky elevation)
    const hLerp = Math.min(1, step * 10);
    for (const rk of Object.keys(HUB_ISLAND_LAYOUT)) {
      const target = (activeHoverKey === rk) ? 1 : 0;
      hoverAmounts[rk] = (hoverAmounts[rk] || 0) + (target - (hoverAmounts[rk] || 0)) * hLerp;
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

    // Lightweight Foundry chimney smoke puffs
    const foundryCache = islandCaches.FOUNDRY;
    if (foundryCache) {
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
   * Draw a chamfered Hi-Bit RPG nameplate (#1c1926 fill, #d6a25e brass border)
   * with optional expanded biome tag + explored % on hover.
   */
  function drawRpgNameplate(ctx, reg, ic, lift, hoverAmt) {
    const style = BIOME_STYLE[reg.key] || BIOME_STYLE.MEADOW;
    const title = reg.name.toUpperCase();
    const expanded = hoverAmt > 0.15;
    const pct = exploredCache[reg.key] || 0;
    const sub = `${style.shortTag} • ${pct}%`;

    ctx.font = 'bold 8.5px "Segoe UI", Consolas, monospace';
    const titleW = ctx.measureText(title).width;
    let boxW = Math.ceil(titleW + 22);
    if (expanded) {
      ctx.font = '700 7px "Segoe UI", Consolas, monospace';
      const subW = ctx.measureText(sub).width;
      boxW = Math.max(boxW, Math.ceil(subW + 18));
    }

    const boxH = expanded ? 24 : 15;
    const cx = Math.round(ic.wx);
    const by = Math.round(ic.labelY - lift - (expanded ? 3 : 0));
    const bx = Math.round(cx - boxW / 2);
    const ch = 3; // chamfer cut size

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

    // Subtle biome aura behind hovered nameplate
    if (hoverAmt > 0.05) {
      ctx.fillStyle = `rgba(${style.glowRgb}, ${(0.22 * hoverAmt).toFixed(2)})`;
      traceChamfer(bx - 2, by - 2, boxW + 4, boxH + 4, ch + 1);
      ctx.fill();
    }

    // Outer pixel ink shadow
    ctx.fillStyle = '#0a0810';
    traceChamfer(bx - 1, by - 1, boxW + 2, boxH + 3, ch);
    ctx.fill();

    // Dark RPG slate panel (#1c1926)
    ctx.fillStyle = hoverAmt > 0.2 ? '#241f31' : '#1c1926';
    traceChamfer(bx, by, boxW, boxH, ch);
    ctx.fill();

    // Brass border (#d6a25e, brightening to warm gold on hover)
    ctx.strokeStyle = hoverAmt > 0.2 ? '#f3ca78' : '#d6a25e';
    ctx.lineWidth = hoverAmt > 0.2 ? 1.4 : 1.0;
    traceChamfer(bx + 0.5, by + 0.5, boxW - 1, boxH - 1, ch);
    ctx.stroke();

    // Tiny biome gem indicator on left
    const gemX = bx + 7;
    const gemY = by + 7.5;
    ctx.fillStyle = style.glow;
    ctx.fillRect(gemX - 2, gemY - 1, 4, 2);
    ctx.fillRect(gemX - 1, gemY - 2, 2, 4);

    // Island Name
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 8.5px "Segoe UI", Consolas, monospace';
    ctx.fillStyle = hoverAmt > 0.2 ? '#fff4d4' : '#f3ead8';
    ctx.fillText(title, cx + 3, by + 7.5);

    // Subtitle line (Biome tag + Explored %) smoothly revealed on hover
    if (expanded) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (hoverAmt - 0.15) / 0.6);
      ctx.font = '700 7px "Segoe UI", Consolas, monospace';
      ctx.fillStyle = style.glow;
      ctx.fillText(sub, cx, by + 17.5);
      ctx.restore();
    }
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
      const style = BIOME_STYLE[rk] || BIOME_STYLE.MEADOW;
      const pct = exploredCache[rk] || 0;
      bannerEl.classList.add('island-active');
      bannerEl.style.setProperty('--hub-accent', style.glow);
      mainEl.innerHTML = `<span class="ow-gem" style="background:${style.glow}"></span><strong>${reg.name}</strong><span class="ow-sep">—</span><span class="ow-desc">${reg.desc}</span><span class="ow-pct">${pct}%</span>`;
      if (subEl) subEl.textContent = '';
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
      const style = BIOME_STYLE[rk] || BIOME_STYLE.MEADOW;
      const hAmt = hoverAmounts[rk] || 0;
      const bob = Math.sin(now * style.bobSpeed + style.bobPhase) * 2.5;
      const totalLift = bob + hAmt * 7.5;
      islandLifts[rk] = { totalLift, hAmt };

      // Soft translucent floating cloud-shadow beneath island (shifts gently wider as island lifts)
      const shScale = 1 + hAmt * 0.06;
      ctx.fillStyle = 'rgba(6, 16, 44, 0.24)';
      ctx.beginPath();
      ctx.ellipse(ic.wx, ic.footY + 14, ic.shadowRx * shScale, ic.shadowRy * shScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(4, 12, 34, 0.20)';
      ctx.beginPath();
      ctx.ellipse(ic.wx, ic.footY + 13, ic.shadowRx * 0.72 * shScale, ic.shadowRy * 0.68 * shScale, 0, 0, Math.PI * 2);
      ctx.fill();

      // Biome-colored soft hover aura behind & around island rim
      if (hAmt > 0.02) {
        const auraR = Math.max(ic.shadowRx, 68) * 1.18;
        const grad = ctx.createRadialGradient(
          ic.wx, ic.wy - totalLift - 6, auraR * 0.28,
          ic.wx, ic.wy - totalLift - 6, auraR
        );
        grad.addColorStop(0, `rgba(${style.glowRgb}, ${(0.26 * hAmt).toFixed(3)})`);
        grad.addColorStop(0.65, `rgba(${style.glowRgb}, ${(0.12 * hAmt).toFixed(3)})`);
        grad.addColorStop(1, `rgba(${style.glowRgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(ic.wx, ic.wy - totalLift - 4, auraR, auraR * 0.64, 0, 0, Math.PI * 2);
        ctx.fill();

        // Crisp biome rim highlight along cliff edge
        ctx.fillStyle = `rgba(${style.glowRgb}, ${(0.68 * hAmt).toFixed(2)})`;
        for (let i = 0; i < ic.edgeTiles.length; i++) {
          const et = ic.edgeTiles[i];
          ctx.fillRect(Math.round(et.wx - 14), Math.round(et.wy + 11 - totalLift), 28, 2);
        }
      }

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

    // Subtle Foundry chimney smoke puffs
    for (let i = 0; i < hubSmokes.length; i++) {
      const s = hubSmokes[i];
      ctx.fillStyle = `rgba(235, 242, 255, ${(s.life * 0.68).toFixed(2)})`;
      const sz = Math.round(s.size);
      ctx.fillRect(Math.round(s.wx - sz / 2), Math.round(s.wy - sz / 2), sz, sz);
    }

    // Dedicated top pass for Hi-Bit RPG Nameplates (never clipped by lower islands; hovered drawn last!)
    if (scene === 'OVERWORLD') {
      let hoveredReg = null;
      for (const r of REGION_LIST) {
        if (r.key === activeHoverKey) {
          hoveredReg = r;
          continue;
        }
        const ic = islandCaches[r.key];
        const lf = islandLifts[r.key];
        if (ic && lf) drawRpgNameplate(ctx, r, ic, lf.totalLift, lf.hAmt);
      }
      if (hoveredReg) {
        const ic = islandCaches[hoveredReg.key];
        const lf = islandLifts[hoveredReg.key];
        if (ic && lf) drawRpgNameplate(ctx, hoveredReg, ic, lf.totalLift, lf.hAmt);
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
    if (canvas) canvas.style.cursor = rk ? 'pointer' : 'default';
    // Keep floating mouse tooltip hidden — RPG Nameplate + dynamic bottom pill display full info cleanly
    if (tooltipEl) tooltipEl.classList.remove('show');
    updateBottomBanner(rk, REGIONS);
    return rk;
  }

  function handleClick(wx, wy, onSelectRegion) {
    const rk = detectIsland(wx, wy);
    if (rk && typeof onSelectRegion === 'function') {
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
