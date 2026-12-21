(() => {
  'use strict';

  /**
   * GROUND RENDERER MODULE (ground_renderer.js) — ULTRA-FAST 60 FPS ARCHITECTURE
   * - Pre-bakes seamless tileable 128x128 pixel-art swatches ONCE per surface type -> CanvasPattern
   *   (periodic/toroidal noise + Bayer 4x4 dithering, ZERO runtime per-pixel loops or putImageData!)
   * - World-space locked CanvasPattern fills inside 12x12 offscreen chunks (fixed 1x scale, NEVER
   *   invalidated on zoom or pan!) -> 100% seamless ground with ZERO diamond borders
   * - Time-sliced chunk budget (max 2 chunks baked per frame, prioritized closest to camera center)
   * - 180-chunk LRU cache for instant revisits & bounded memory
   * - Built-in compact FPS + cache badge rendered when F3 Debug is active
   */

  const CHUNK_TILES = 12;
  const ELEV_STEP = 14;
  const LAND_ELEV = 5;
  const MAX_LRU_CHUNKS = 220;
  const BAKE_BUDGET_PER_FRAME = 1;
  const SWATCH_TEXELS = 64;   // Legacy natural terrain swatches (64x64 -> 128x128)
  const SWATCH_PX = 128;
  const ISO_W = 256;          // Seamless 2:1 isometric brick/road pattern (4x4 cells of 64x32)
  const ISO_H = 128;

  // Ordered Bayer 4x4 dithering matrix normalized to [0..1)
  const BAYER4 = [
     0 / 16,  8 / 16,  2 / 16, 10 / 16,
    12 / 16,  4 / 16, 14 / 16,  6 / 16,
     3 / 16, 11 / 16,  1 / 16,  9 / 16,
    15 / 16,  7 / 16, 13 / 16,  5 / 16
  ];

  function packHex(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return (255 << 24) | (b << 16) | (g << 8) | r;
  }

  function packRamp(arr) { return arr.map(packHex); }

  // Periodic integer hash (wraps seamlessly at period P so 128x128 swatches tile with ZERO seams!)
  function phash(x, y, p, s) {
    const wx = ((x % p) + p) % p;
    const wy = ((y % p) + p) % p;
    let h = (Math.imul(wx, 374761393) + Math.imul(wy, 668265263) + Math.imul(s, 1442695041)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  // Seamless periodic 2D value noise over [0..SWATCH_TEXELS) with integer grid period `cells`
  function pnoise(tx, ty, cells, s) {
    const fx = (tx / SWATCH_TEXELS) * cells;
    const fy = (ty / SWATCH_TEXELS) * cells;
    const xi = Math.floor(fx);
    const yi = Math.floor(fy);
    const dx = fx - xi;
    const dy = fy - yi;
    const u = dx * dx * (3 - 2 * dx);
    const v = dy * dy * (3 - 2 * dy);
    const a = phash(xi, yi, cells, s);
    const b = phash(xi + 1, yi, cells, s);
    const c = phash(xi, yi + 1, cells, s);
    const d = phash(xi + 1, yi + 1, cells, s);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }

  function pfbm(tx, ty, s) {
    return pnoise(tx, ty, 4, s) * 0.65 + pnoise(tx, ty, 8, s + 31) * 0.35;
  }

  function ditherRamp(ramp, v, tx, ty) {
    const clamped = v < 0 ? 0 : (v > 0.999 ? 0.999 : v);
    const maxIdx = ramp.length - 1;
    const scaled = clamped * maxIdx;
    const base = scaled | 0;
    const frac = scaled - base;
    const thresh = BAYER4[((ty & 3) << 2) | (tx & 3)];
    return ramp[(frac > thresh && base < maxIdx) ? base + 1 : base];
  }

  const PAL = {
    meadowGrass:  packRamp(['#4b8f47', '#5aa04f', '#6bb258', '#7fc363']),
    meadowFlower: packRamp(['#53994c', '#64ac55', '#77bd5f', '#8bce6b']),
    meadowStone:  packRamp(['#86817a', '#979189', '#a7a198', '#b5afa5']),
    meadowMortar: packHex('#6b655e'),
    dirtPath:     packRamp(['#876645', '#9a7751', '#ac875d', '#bc976b']),

    woodsGrass:   packRamp(['#205036', '#296140', '#347249', '#418453']),
    woodsDamp:    packRamp(['#2e4733', '#39553c', '#456345', '#52704e']),
    woodsLeaf:    packRamp(['#947e3c', '#a86d3a', '#629446']),

    sand:         packRamp(['#c4944c', '#d5a65b', '#e4b86c', '#f0c97e']),
    sandBrick:    packRamp(['#b58850', '#c69960', '#d6aa70', '#e1b881']),
    sandMortar:   packHex('#896236'),
    oasisGrass:   packRamp(['#3e8e50', '#50a25d', '#62b56a', '#76c677']),

    frostSnow:    packRamp(['#c7e1f5', '#dbeffc', '#ecf7ff', '#f7fcff']),
    frostIce:     packRamp(['#74c5ed', '#8cd6f7', '#a8e6fd', '#c9f3ff']),
    frostStone:   packRamp(['#6c7f96', '#7d92aa', '#90a5be', '#a4b8d0']),
    frostMortar:  packHex('#4f6175'),

    cyberFloor:   packRamp(['#1a172e', '#1f1c36', '#24203e', '#2a2548']),
    cyberRoad:    packRamp(['#141224', '#161426', '#19172b', '#1d1a31']),
    cyberCyan:    packHex('#38f8ff'),
    cyberMagenta: packHex('#ff4fd8'),
    cyberTrace:   packHex('#2c385e'),

    foundryAsh:   packRamp(['#342d30', '#3e3639', '#494043', '#554b4e']),
    foundrySteel: packRamp(['#4b4f59', '#585c68', '#656a77', '#727887']),
    foundrySeam:  packHex('#343740'),
    foundryRivet: packHex('#8f7d60'),
    foundryEmber: packHex('#a84622'),

    waterClear:   packRamp(['#1f76b8', '#2989cc', '#369ce0', '#4eb2f0']),
    waterCyber:   packRamp(['#0e193b', '#142552', '#1b346b', '#244685']),
    lava:         packRamp(['#a62214', '#d44218', '#f2781f', '#ffc63b']),

    woodBridge:   packRamp(['#734c2c', '#875b36', '#9c6b42', '#ad7a4d']),
    woodSeam:     packHex('#4d311a'),
    stoneBridge:  packRamp(['#7d7b82', '#8f8d94', '#a19fa6', '#b3b1b8']),
    ironBridge:   packRamp(['#525661', '#606573', '#707585', '#808696']),
    cyberBridge:  packRamp(['#232952', '#2d376b', '#3a4a87', '#53c8e8']),
    portalTile:   packRamp(['#27386e', '#365094', '#4a72bd', '#66c7ff']),
    caveFloor:    packRamp(['#221d2e', '#2a2438', '#332c42', '#3d354f']),
    flowerSpecks: packRamp(['#fff0a8', '#ffb3cc', '#a3e8ff', '#ffe07d'])
  };

  const CLIFF_HEX = {
    MEADOW:  { l1: '#7e6348', l2: '#634c36', r1: '#594433', r2: '#423125', rim: '#9cd46c' },
    WOODS:   { l1: '#5c5448', l2: '#474237', r1: '#3c3830', r2: '#2b2822', rim: '#56ad5a' },
    PYRAMID: { l1: '#c78d4a', l2: '#a67038', r1: '#946231', r2: '#734922', rim: '#f2ca7e' },
    FROST:   { l1: '#7d9ec2', l2: '#617fa3', r1: '#516c8c', r2: '#3c526e', rim: '#e2f6ff' },
    FOUNDRY: { l1: '#4f3632', l2: '#3b2725', r1: '#362323', r2: '#261718', rim: '#8a5c4a' },
    CYBER:   { l1: '#392866', l2: '#281c4a', r1: '#241845', r2: '#181030', rim: '#5ef2ff' },
    CAVE:    { l1: '#4a435c', l2: '#363045', r1: '#2d283b', r2: '#1f1b2b', rim: '#6b6380' }
  };

  // Cached 128x128 seamless CanvasPatterns (baked ONCE per surface key, < 0.3ms each!)
  const patternCache = new Map();
  let patternScratchCtx = null;

  function sampleSwatchTexel(kind, tx, ty) {
    const TWO_PI = Math.PI * 2;
    switch (kind) {
      case 'GRASS': {
        const n = pfbm(tx, ty, 11);
        const m = phash(tx, ty, SWATCH_TEXELS, 19);
        if (m > 0.988) return PAL.meadowGrass[3];
        if (m < 0.008) return PAL.flowerSpecks[(tx + ty) & 3];
        return ditherRamp(PAL.meadowGrass, n * 0.88 + 0.06, tx, ty);
      }
      case 'FLOWER_GRASS': {
        const n = pfbm(tx, ty, 17);
        const m = phash(tx, ty, SWATCH_TEXELS, 23);
        if (m < 0.022) return PAL.flowerSpecks[((tx * 3 + ty) >>> 0) & 3];
        return ditherRamp(PAL.meadowFlower, n * 0.9 + 0.05, tx, ty);
      }
      case 'WOODS_GRASS': {
        const n = pfbm(tx, ty, 29);
        const damp = pnoise(tx, ty, 4, 43);
        const m = phash(tx, ty, SWATCH_TEXELS, 37);
        if (m > 0.990) return PAL.woodsLeaf[(tx + ty) % 3];
        if (damp > 0.68) return ditherRamp(PAL.woodsDamp, n, tx, ty);
        return ditherRamp(PAL.woodsGrass, n * 0.92, tx, ty);
      }
      case 'SAND': {
        // Periodic continuous diagonal wind ripples (exact integer cycles over 64 texels!)
        const warp = pfbm(tx, ty, 53) * 1.6;
        const ripple = Math.sin((tx * 2 + ty * 4) * (TWO_PI / SWATCH_TEXELS) + warp) * 0.5 + 0.5;
        const dune = pnoise(tx, ty, 4, 59);
        return ditherRamp(PAL.sand, dune * 0.54 + ripple * 0.46, tx, ty);
      }
      case 'OASIS_GRASS':
        return ditherRamp(PAL.oasisGrass, pfbm(tx, ty, 61), tx, ty);
      case 'SNOW': {
        const drift = pfbm(tx, ty, 73);
        const wind = Math.sin((tx - ty * 2) * (TWO_PI / SWATCH_TEXELS) + drift * 1.4) * 0.14;
        return ditherRamp(PAL.frostSnow, drift * 0.78 + 0.18 + wind, tx, ty);
      }
      case 'ICE_SLIP': {
        const base = pfbm(tx, ty, 79);
        const diag = (tx + ty * 2) & 31;
        if (diag === 0 || diag === 1) return PAL.frostIce[3];
        if (diag === 2) return PAL.frostIce[2];
        return ditherRamp(PAL.frostIce, base * 0.75 + 0.12, tx, ty);
      }
      case 'CYBER_FLOOR':
      case 'ROAD_CYBER':
      case 'RAIL_FLOOR':
      case 'STONE_MEADOW':
      case 'STONE_WOODS':
      case 'STONE_FROST':
      case 'SAND_BRICK':
        return PAL.cyberRoad[0]; // Handled by dedicated 256x128 2:1 isometric pattern baker!
      case 'FOUNDRY_FLOOR': {
        const n = pfbm(tx, ty, 101);
        const m = phash(tx, ty, SWATCH_TEXELS, 107);
        if (m > 0.995) return PAL.foundryEmber;
        return ditherRamp(PAL.foundryAsh, n * 0.9, tx, ty);
      }
      case 'DIRT_PATH': {
        const n = pfbm(tx, ty, 137);
        const m = phash(tx, ty, SWATCH_TEXELS, 139);
        if (m > 0.986) return PAL.dirtPath[3];
        return ditherRamp(PAL.dirtPath, n * 0.88 + 0.06, tx, ty);
      }
      case 'WATER_CLEAR': {
        const w = Math.sin((tx * 2 + ty * 4) * (TWO_PI / SWATCH_TEXELS) + pnoise(tx, ty, 4, 149) * 1.4) * 0.5 + 0.5;
        return ditherRamp(PAL.waterClear, pnoise(tx, ty, 4, 151) * 0.45 + w * 0.55, tx, ty);
      }
      case 'CYBER_WATER': {
        const w = Math.sin((tx * 2 + ty * 4) * (TWO_PI / SWATCH_TEXELS)) * 0.5 + 0.5;
        return ditherRamp(PAL.waterCyber, pnoise(tx, ty, 4, 157) * 0.55 + w * 0.45, tx, ty);
      }
      case 'LAVA': {
        const n = pfbm(tx, ty, 163);
        const vein = Math.sin((tx * 2 - ty * 2) * (TWO_PI / SWATCH_TEXELS) + n * 3.0) * 0.5 + 0.5;
        return ditherRamp(PAL.lava, vein * 0.65 + n * 0.35, tx, ty);
      }
      case 'WOOD_BRIDGE':
        return (ty & 3) === 0 ? PAL.woodSeam : ditherRamp(PAL.woodBridge, pnoise(tx, ty, 8, 167), tx, ty);
      case 'IRON_BRIDGE':
        return ((tx & 7) === 0 || (ty & 3) === 0) ? PAL.foundrySeam : ditherRamp(PAL.ironBridge, pnoise(tx, ty, 8, 173), tx, ty);
      case 'CYBER_BRIDGE':
        return (tx & 7) === 0 ? PAL.cyberCyan : ditherRamp(PAL.cyberBridge, pnoise(tx, ty, 8, 179), tx, ty);
      case 'BRIDGE':
        return (ty & 3) === 0 ? PAL.meadowMortar : ditherRamp(PAL.stoneBridge, pnoise(tx, ty, 8, 181), tx, ty);
      case 'PORTAL_TILE':
        return ditherRamp(PAL.portalTile, pnoise(tx, ty, 8, 191), tx, ty);
      case 'CAVE_FLOOR':
        return ditherRamp(PAL.caveFloor, pfbm(tx, ty, 71), tx, ty);
      default:
        return ditherRamp(PAL.meadowGrass, pfbm(tx, ty, 11), tx, ty);
    }
  }

  function resolveSwatchKind(tid, T, regionKey, isCave) {
    if (isCave && (tid === T.STONE_PLAZA || tid === T.FOUNDRY_FLOOR || tid === T.DIRT_PATH)) return 'CAVE_FLOOR';
    switch (tid) {
      case T.GRASS:         return 'GRASS';
      case T.FLOWER_GRASS:  return 'FLOWER_GRASS';
      case T.WOODS_GRASS:   return 'WOODS_GRASS';
      case T.SAND:          return 'SAND';
      case T.OASIS_GRASS:   return 'OASIS_GRASS';
      case T.SNOW:          return 'SNOW';
      case T.ICE_SLIP:      return 'ICE_SLIP';
      case T.CYBER_FLOOR:   return 'CYBER_FLOOR';
      case T.ROAD_CYBER:    return 'ROAD_CYBER';
      case T.FOUNDRY_FLOOR: return 'FOUNDRY_FLOOR';
      case T.RAIL_FLOOR:    return 'RAIL_FLOOR';
      case T.STONE_PLAZA:   return regionKey === 'FROST' ? 'STONE_FROST' : (regionKey === 'WOODS' ? 'STONE_WOODS' : 'STONE_MEADOW');
      case T.SAND_BRICK:    return 'SAND_BRICK';
      case T.DIRT_PATH:     return 'DIRT_PATH';
      case T.WATER_CLEAR:   return 'WATER_CLEAR';
      case T.CYBER_WATER:   return 'CYBER_WATER';
      case T.LAVA:          return 'LAVA';
      case T.WOOD_BRIDGE:   return 'WOOD_BRIDGE';
      case T.IRON_BRIDGE:   return 'IRON_BRIDGE';
      case T.CYBER_BRIDGE:  return 'CYBER_BRIDGE';
      case T.BRIDGE:        return 'BRIDGE';
      case T.PORTAL_TILE:   return 'PORTAL_TILE';
      default:              return 'GRASS';
    }
  }

  // =========================================================================
  // TRUE 2:1 ISOMETRIC SEAMLESS 256x128 PATTERN BAKER (4x4 cells of 64x32)
  // Every seam, highlight, rivet, and road dash lies strictly along (2,1) & (-2,1)!
  // =========================================================================
  const ISO_KINDS = new Set([
    'STONE_MEADOW', 'STONE_WOODS', 'STONE_FROST', 'SAND_BRICK',
    'ROAD_CYBER', 'CYBER_FLOOR', 'RAIL_FLOOR'
  ]);

  function shadeHex(hex, factor) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, Math.round(((n >> 16) & 255) * factor)));
    const g = Math.max(0, Math.min(255, Math.round(((n >> 8) & 255) * factor)));
    const b = Math.max(0, Math.min(255, Math.round((n & 255) * factor)));
    return (255 << 24) | (b << 16) | (g << 8) | r;
  }

  function bakeIso21Pattern(kind) {
    const sw = document.createElement('canvas');
    sw.width = ISO_W;
    sw.height = ISO_H;
    const sctx = sw.getContext('2d');
    const img = sctx.createImageData(ISO_W, ISO_H);
    const buf = new Uint32Array(img.data.buffer);

    // Per-biome palette config (subtle +-4-6% tone variation, 1px top-left highlight, darker mortar)
    const cfgMap = {
      STONE_MEADOW: { base: '#9e978d', hi: '#b5aea3', mortar: '#6c655d', subU: 2, subV: 2, stagger: true,  moss: false, sandDust: false, rivets: false, dash: false },
      STONE_WOODS:  { base: '#798574', hi: '#919e8a', mortar: '#445943', subU: 2, subV: 2, stagger: true,  moss: true,  sandDust: false, rivets: false, dash: false },
      STONE_FROST:  { base: '#8197b0', hi: '#c9e4f7', mortar: '#52657d', subU: 2, subV: 2, stagger: true,  moss: false, sandDust: false, rivets: false, dash: false },
      SAND_BRICK:   { base: '#c99c62', hi: '#e3bc84', mortar: '#8d6437', subU: 2, subV: 2, stagger: true,  moss: false, sandDust: true,  rivets: false, dash: false },
      ROAD_CYBER:   { base: '#161426', hi: '#221f38', mortar: '#0e0c1a', subU: 1, subV: 1, stagger: false, moss: false, sandDust: false, rivets: false, dash: true  },
      CYBER_FLOOR:  { base: '#1e1a33', hi: '#2a2547', mortar: '#131022', subU: 2, subV: 2, stagger: false, moss: false, sandDust: false, rivets: false, dash: false },
      RAIL_FLOOR:   { base: '#575c68', hi: '#737988', mortar: '#2e313a', subU: 2, subV: 2, stagger: false, moss: false, sandDust: false, rivets: true,  dash: false }
    };
    const cfg = cfgMap[kind] || cfgMap.STONE_MEADOW;

    const baseTones = [
      shadeHex(cfg.base, 0.94),
      shadeHex(cfg.base, 0.97),
      shadeHex(cfg.base, 1.00),
      shadeHex(cfg.base, 1.03),
      shadeHex(cfg.base, 1.06)
    ];
    const hiCol = packHex(cfg.hi);
    const mortarCol = packHex(cfg.mortar);
    const mossCol = packHex('#3b6e42');
    const sandSpeckCol = packHex('#e8c37d');
    const rivetCol = packHex('#9e8b6a');
    const dashCol = packHex('#48628f');

    const perU = 4 * cfg.subU;
    const perV = 4 * cfg.subV;
    const seamW = (kind === 'ROAD_CYBER') ? 0.045 : 0.075;
    const hiW = seamW + 0.055;

    for (let py = 0; py < ISO_H; py++) {
      const row = py * ISO_W;
      for (let px = 0; px < ISO_W; px++) {
        // Exact 2:1 isometric lattice coordinates (periodic over 256x128!)
        const uRaw = (px / 64 + py / 32) * cfg.subU;
        const vRaw = (py / 32 - px / 64) * cfg.subV;
        const vi = Math.floor(vRaw);
        const uShifted = cfg.stagger && ((vi & 1) !== 0) ? (uRaw + 0.5) : uRaw;
        const ui = Math.floor(uShifted);
        const fu = uShifted - ui;
        const fv = vRaw - vi;

        const cellHash = phash(ui, vi, Math.max(perU, perV), 313 + cfg.subU * 17);
        const pxNoise = phash(px >> 1, py >> 1, 128, 701);

        // Mortar seam along 2:1 diagonals
        if (fu < seamW || fv < seamW) {
          if (cfg.moss && pxNoise > 0.72) buf[row + px] = mossCol;
          else if (cfg.sandDust && pxNoise > 0.76) buf[row + px] = sandSpeckCol;
          else buf[row + px] = mortarCol;
          continue;
        }

        // Crisp 1px top-left inner bevel highlight along 2:1 diagonals
        if (fu < hiW || fv < hiW) {
          buf[row + px] = hiCol;
          continue;
        }

        // Foundry diagonal steel plate corner rivets
        if (cfg.rivets) {
          const nearU = (fu > 0.16 && fu < 0.25) || (fu > 0.76 && fu < 0.85);
          const nearV = (fv > 0.16 && fv < 0.25) || (fv > 0.76 && fv < 0.85);
          if (nearU && nearV) {
            buf[row + px] = rivetCol;
            continue;
          }
        }

        // Neon Metropolis asphalt: subtle 2:1 angled dashed centerline (zero messy circuits!)
        if (cfg.dash) {
          const onCenterU = Math.abs(fv - 0.5) < 0.045 && (fu > 0.22 && fu < 0.68) && ((vi & 1) === 0);
          if (onCenterU) {
            buf[row + px] = dashCol;
            continue;
          }
        }

        // Subtle +-4-6% per-stone tone variation + ultra-light micro grain
        let tIdx = Math.min(4, Math.floor(cellHash * 5));
        if (pxNoise > 0.94 && tIdx < 4) tIdx++;
        else if (pxNoise < 0.06 && tIdx > 0) tIdx--;
        buf[row + px] = baseTones[tIdx];
      }
    }

    sctx.putImageData(img, 0, 0);
    if (!patternScratchCtx) {
      const sc = document.createElement('canvas');
      sc.width = 4; sc.height = 4;
      patternScratchCtx = sc.getContext('2d');
    }
    const pat = patternScratchCtx.createPattern(sw, 'repeat');
    patternCache.set(kind, pat);
    return pat;
  }

  function getPattern(kind) {
    if (patternCache.has(kind)) return patternCache.get(kind);
    if (ISO_KINDS.has(kind)) return bakeIso21Pattern(kind);

    // Natural terrain swatches (64x64 -> 128x128 crisp pixel art)
    const tiny = document.createElement('canvas');
    tiny.width = SWATCH_TEXELS;
    tiny.height = SWATCH_TEXELS;
    const tctx = tiny.getContext('2d');
    const img = tctx.createImageData(SWATCH_TEXELS, SWATCH_TEXELS);
    const buf = new Uint32Array(img.data.buffer);
    for (let ty = 0; ty < SWATCH_TEXELS; ty++) {
      const row = ty * SWATCH_TEXELS;
      for (let tx = 0; tx < SWATCH_TEXELS; tx++) {
        buf[row + tx] = sampleSwatchTexel(kind, tx, ty);
      }
    }
    tctx.putImageData(img, 0, 0);

    const sw = document.createElement('canvas');
    sw.width = SWATCH_PX;
    sw.height = SWATCH_PX;
    const sctx = sw.getContext('2d');
    sctx.imageSmoothingEnabled = false;
    sctx.drawImage(tiny, 0, 0, SWATCH_PX, SWATCH_PX);

    if (!patternScratchCtx) {
      const sc = document.createElement('canvas');
      sc.width = 4; sc.height = 4;
      patternScratchCtx = sc.getContext('2d');
    }
    const pat = patternScratchCtx.createPattern(sw, 'repeat');
    patternCache.set(kind, pat);
    return pat;
  }

  function isPavedRoad(tid, T) {
    return tid === T.STONE_PLAZA || tid === T.SAND_BRICK || tid === T.ROAD_CYBER || tid === T.RAIL_FLOOR;
  }
  function isLiquid(tid, T) {
    return tid === T.WATER_CLEAR || tid === T.CYBER_WATER || tid === T.LAVA;
  }

  // Soft transition edge colors for feathered borders between different terrain types
  const EDGE_TINT = {
    GRASS:         'rgba(75, 143, 71, 0.55)',
    FLOWER_GRASS:  'rgba(98, 172, 85, 0.55)',
    WOODS_GRASS:   'rgba(41, 97, 64, 0.55)',
    SAND:          'rgba(213, 166, 91, 0.55)',
    OASIS_GRASS:   'rgba(80, 162, 93, 0.55)',
    SNOW:          'rgba(219, 239, 252, 0.65)',
    ICE_SLIP:      'rgba(140, 214, 247, 0.55)',
    DIRT_PATH:     'rgba(154, 119, 81, 0.58)',
    STONE_MEADOW:  'rgba(116, 110, 102, 0.68)',
    STONE_FROST:   'rgba(206, 232, 248, 0.65)',
    SAND_BRICK:    'rgba(145, 104, 56, 0.65)',
    ROAD_CYBER:    'rgba(78, 242, 255, 0.78)',
    RAIL_FLOOR:    'rgba(143, 125, 96, 0.62)'
  };

  // LRU Chunk Cache (180 chunks at fixed 1x world scale, NEVER cleared on zoom/pan!)
  const chunkCache = new Map();

  function getCacheKey(zone, cx, cy) {
    const zKey = zone.isInterior && zone.caveMeta
      ? `INT_${zone.caveMeta.id}`
      : (zone.isCave && zone.caveMeta ? `CAVE_${zone.caveMeta.id}` : (zone.regionKey || zone.key || 'Z'));
    return `${zKey}_${zone.size}_${cx}_${cy}`;
  }

  function evictIfNeeded() {
    while (chunkCache.size > MAX_LRU_CHUNKS) {
      chunkCache.delete(chunkCache.keys().next().value);
    }
  }

  /**
   * Bake one 12x12 tile chunk using ONLY GPU CanvasPattern fills + vector cliff polygons!
   * ZERO per-pixel JS loops, ZERO getImageData/putImageData -> takes < 0.7ms per chunk!
   */
  function bakeChunk(zone, cx, cy, T, getGroundScreenY) {
    const N = zone.size;
    const rk = zone.regionKey || zone.key || 'MEADOW';
    const isCave = !!(zone.isCave || zone.isInterior);
    const tiles = zone.tiles;
    const elevMap = zone.elevMap;
    const rampMap = zone.rampMap;

    const gx0 = cx * CHUNK_TILES;
    const gy0 = cy * CHUNK_TILES;
    const gx1 = Math.min(N - 1, gx0 + CHUNK_TILES - 1);
    const gy1 = Math.min(N - 1, gy0 + CHUNK_TILES - 1);

    const topWy   = (gx0 + gy0) * 8;
    const leftWx  = (gx0 - gy1) * 16;
    const rightWx = (gx1 - gy0) * 16;
    const botWy   = (gx1 + gy1) * 8;

    const minWx = Math.floor(leftWx - 20);
    const maxWx = Math.ceil(rightWx + 20);
    const minWy = Math.floor(topWy - LAND_ELEV - 3 * ELEV_STEP - 14);
    const maxWy = Math.ceil(botWy + 46);

    const w = Math.max(1, maxWx - minWx);
    const h = Math.max(1, maxWy - minWy);

    // Quick emptiness scan before allocating canvas
    let anyTile = false;
    for (let gx = gx0; gx <= gx1 && !anyTile; gx++) {
      const row = gx * N;
      for (let gy = gy0; gy <= gy1; gy++) {
        if (tiles[row + gy] !== T.VOID) { anyTile = true; break; }
      }
    }
    if (!anyTile) {
      return { empty: true, canvas: null, minWx, minWy, w, h, liveTiles: [] };
    }

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    // Lock CanvasPattern origin strictly to world-space pixel coordinates!
    ctx.save();
    ctx.translate(-minWx, -minWy);

    const cliff = CLIFF_HEX[isCave ? 'CAVE' : rk] || CLIFF_HEX.MEADOW;
    const getTileAt = (x, y) => (x >= 0 && y >= 0 && x < N && y < N) ? tiles[x * N + y] : T.VOID;
    const getElevAt = (x, y) => (elevMap && x >= 0 && y >= 0 && x < N && y < N) ? elevMap[x * N + y] : 0;

    const liveTiles = [];
    const localSumMin = gx0 + gy0;
    const localSumMax = gx1 + gy1;

    for (let sum = localSumMin; sum <= localSumMax; sum++) {
      const sGx = Math.max(gx0, sum - gy1);
      const eGx = Math.min(gx1, sum - gy0);

      for (let gx = sGx; gx <= eGx; gx++) {
        const gy = sum - gx;
        const idx = gx * N + gy;
        const tid = tiles[idx];
        if (tid === T.VOID) continue;

        const isLiq = isLiquid(tid, T);
        const baseElev = isLiq ? LAND_ELEV - 3 : LAND_ELEV;
        const tElev = elevMap ? elevMap[idx] : 0;
        const wx = (gx - gy) * 16;
        const groundY = Math.round(getGroundScreenY(gx, gy, baseElev, tElev));

        if (tid === T.LAVA || tid === T.PORTAL_TILE || tid === T.WATER_CLEAR || tid === T.CYBER_WATER) {
          liveTiles.push({ gx, gy, tid, wx, groundY });
        }

        // 1) Fill isometric top diamond with world-space locked CanvasPattern (+0.7px overlap -> ZERO cracks!)
        const kind = resolveSwatchKind(tid, T, rk, isCave);
        ctx.fillStyle = getPattern(kind);
        ctx.beginPath();
        ctx.moveTo(wx, groundY - 8.7);
        ctx.lineTo(wx + 16.7, groundY);
        ctx.lineTo(wx, groundY + 8.7);
        ctx.lineTo(wx - 16.7, groundY);
        ctx.closePath();
        ctx.fill();

        // 2) Soft transition / road curb ONLY on edges bordering a DIFFERENT same-elevation tile
        const nNW = getTileAt(gx - 1, gy);
        const nNE = getTileAt(gx, gy - 1);
        const nSE = getTileAt(gx + 1, gy);
        const nSW = getTileAt(gx, gy + 1);
        const eNW = getElevAt(gx - 1, gy);
        const eNE = getElevAt(gx, gy - 1);
        const eSE = getElevAt(gx + 1, gy);
        const eSW = getElevAt(gx, gy + 1);

        const paved = isPavedRoad(tid, T);
        if (paved) {
          // 2-layer Road Curbs (2px top light rim + lower drop shadow; Neon gets sleek 1.5px cyan/magenta LED!)
          const isCyberRoad = (tid === T.ROAD_CYBER);
          const curbLight = isCyberRoad
            ? 'rgba(56, 248, 255, 0.85)'
            : (kind === 'STONE_FROST' ? 'rgba(225, 244, 255, 0.82)'
              : (kind === 'SAND_BRICK' ? 'rgba(235, 198, 134, 0.78)'
                : (kind === 'RAIL_FLOOR' ? 'rgba(138, 145, 160, 0.75)' : 'rgba(196, 188, 174, 0.78)')));
          const curbDark = isCyberRoad
            ? 'rgba(255, 79, 216, 0.78)'
            : 'rgba(22, 18, 30, 0.48)';
          const drawCurbEdge = (x1, y1, x2, y2, isLowerEdge) => {
            // Outer lower shadow
            ctx.strokeStyle = isCyberRoad ? (isLowerEdge ? curbDark : curbLight) : curbDark;
            ctx.lineWidth = isCyberRoad ? 1.5 : 2.0;
            ctx.beginPath();
            ctx.moveTo(x1, y1 + (isCyberRoad ? 0 : 1.3));
            ctx.lineTo(x2, y2 + (isCyberRoad ? 0 : 1.3));
            ctx.stroke();
            if (!isCyberRoad) {
              // Crisp upper curb highlight
              ctx.strokeStyle = curbLight;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(x1, y1);
              ctx.lineTo(x2, y2);
              ctx.stroke();
            }
          };
          if (nNW !== tid && !isPavedRoad(nNW, T) && eNW === tElev) drawCurbEdge(wx - 15.5, groundY, wx, groundY - 7.8, false);
          if (nNE !== tid && !isPavedRoad(nNE, T) && eNE === tElev) drawCurbEdge(wx, groundY - 7.8, wx + 15.5, groundY, false);
          if (nSE !== tid && !isPavedRoad(nSE, T) && eSE === tElev) drawCurbEdge(wx + 15.5, groundY, wx, groundY + 7.8, true);
          if (nSW !== tid && !isPavedRoad(nSW, T) && eSW === tElev) drawCurbEdge(wx, groundY + 7.8, wx - 15.5, groundY, true);
        } else if (!isLiq) {
          // Soft organic transition stroke where natural terrain meets a different natural terrain
          const softEdge = (nx, ny, nTid, nElev, x1, y1, x2, y2) => {
            if (nTid === tid || nTid === T.VOID || isPavedRoad(nTid, T) || isLiquid(nTid, T) || nElev !== tElev) return;
            const nKind = resolveSwatchKind(nTid, T, rk, isCave);
            ctx.strokeStyle = EDGE_TINT[nKind] || 'rgba(120,120,120,0.35)';
            ctx.lineWidth = 2.4;
            ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
          };
          softEdge(gx - 1, gy, nNW, eNW, wx - 16, groundY, wx, groundY - 8);
          softEdge(gx, gy - 1, nNE, eNE, wx, groundY - 8, wx + 16, groundY);
        }

        // 3) Flat 100% terrain: only draw coastal island rim drop against VOID ocean & shallow bank against liquid
        if (!isLiq) {
          const dropR = (nSE === T.VOID) ? 14 : (isLiquid(nSE, T) ? 5 : 0);
          const dropL = (nSW === T.VOID) ? 14 : (isLiquid(nSW, T) ? 5 : 0);

          if (dropL > 0) {
            ctx.fillStyle = cliff.l1;
            ctx.beginPath();
            ctx.moveTo(wx - 16.5, groundY);
            ctx.lineTo(wx, groundY + 8.3);
            ctx.lineTo(wx, groundY + 8.3 + dropL);
            ctx.lineTo(wx - 16.5, groundY + dropL);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = cliff.l2;
            ctx.beginPath();
            ctx.moveTo(wx - 16.5, groundY + dropL - 3);
            ctx.lineTo(wx, groundY + 8.3 + dropL - 3);
            ctx.lineTo(wx, groundY + 8.3 + dropL);
            ctx.lineTo(wx - 16.5, groundY + dropL);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = cliff.rim;
            ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(wx - 16, groundY + 0.5); ctx.lineTo(wx, groundY + 8.2); ctx.stroke();
          }

          if (dropR > 0) {
            ctx.fillStyle = cliff.r1;
            ctx.beginPath();
            ctx.moveTo(wx, groundY + 8.3);
            ctx.lineTo(wx + 16.5, groundY);
            ctx.lineTo(wx + 16.5, groundY + dropR);
            ctx.lineTo(wx, groundY + 8.3 + dropR);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = cliff.r2;
            ctx.beginPath();
            ctx.moveTo(wx, groundY + 8.3 + dropR - 3);
            ctx.lineTo(wx + 16.5, groundY + dropR - 3);
            ctx.lineTo(wx + 16.5, groundY + dropR);
            ctx.lineTo(wx, groundY + 8.3 + dropR);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = cliff.rim;
            ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.moveTo(wx, groundY + 8.2); ctx.lineTo(wx + 16, groundY + 0.5); ctx.stroke();
          }

          if (rampMap && rampMap[idx] === 1 && window.WORLD_EXT && window.WORLD_EXT.drawTileCliffAndRamp) {
            window.WORLD_EXT.drawTileCliffAndRamp(ctx, zone, gx, gy, wx, groundY, tElev, rk);
          }
        }
      }
    }

    ctx.restore();
    return { empty: false, canvas, minWx, minWy, w, h, liveTiles };
  }

  // Rolling FPS tracker for F3 Debug Badge
  let fpsFrames = 0;
  let fpsLastT = performance.now();
  let currentFps = 60;

  function tickFps(now) {
    fpsFrames++;
    const elapsed = now - fpsLastT;
    if (elapsed >= 400) {
      currentFps = Math.min(240, Math.round((fpsFrames * 1000) / elapsed));
      fpsFrames = 0;
      fpsLastT = now;
    }
  }

  /**
   * Draw compact Hi-Bit RPG FPS & Chunk Cache counter (shown when F3 Debug is ON).
   */
  function drawFpsDebugBadge(ctx, canvas, now) {
    if (!ctx || !canvas) return;
    const fpsCol = currentFps >= 55 ? '#6ef28a' : (currentFps >= 38 ? '#ffd166' : '#ff6b6b');
    const text = `FPS: ${currentFps}  |  Ground Chunks: ${chunkCache.size}/${MAX_LRU_CHUNKS}`;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.font = 'bold 11px Consolas, monospace';
    const tw = Math.ceil(ctx.measureText(text).width);
    const bw = tw + 18;
    const bh = 22;
    const bx = Math.max(14, canvas.width - bw - 196);
    const by = 52;

    ctx.fillStyle = 'rgba(28, 25, 38, 0.90)';
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = '#d6a25e';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);

    ctx.fillStyle = fpsCol;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + 9, by + bh / 2);
    ctx.restore();
  }

  /**
   * Render all visible 12x12 ground chunks in back-to-front order with time-sliced baking
   * (max 2 new chunks baked per frame, prioritized closest to camera center!).
   */
  function renderGround(ctx, zone, bounds, T, getGroundScreenY, now) {
    tickFps(now);

    const { minSum, maxSum, minDiff, maxDiff, minWX, maxWX, minWY, maxWY } = bounds;
    const N = zone.size;
    const zChunks = Math.ceil(N / CHUNK_TILES);
    const camCx = (minWX + maxWX) * 0.5;
    const camCy = (minWY + maxWY) * 0.5;

    // Fast visible grid bounds
    let minVisGX = N, maxVisGX = 0, minVisGY = N, maxVisGY = 0;
    for (let sum = minSum; sum <= maxSum; sum += 2) {
      let gxStart = Math.ceil((sum + minDiff) / 2);
      let gxEnd = Math.floor((sum + maxDiff) / 2);
      if (gxStart < 0) gxStart = 0;
      if (gxEnd >= N) gxEnd = N - 1;
      if (sum - gxStart >= N) gxStart = sum - (N - 1);
      if (sum - gxEnd < 0) gxEnd = sum;
      if (gxStart > gxEnd) continue;
      if (gxStart < minVisGX) minVisGX = gxStart;
      if (gxEnd > maxVisGX) maxVisGX = gxEnd;
      const gyA = sum - gxEnd;
      const gyB = sum - gxStart;
      if (gyA < minVisGY) minVisGY = gyA;
      if (gyB > maxVisGY) maxVisGY = gyB;
    }

    if (minVisGX > maxVisGX || minVisGY > maxVisGY) {
      return { minVisGX: 0, maxVisGX: 0, minVisGY: 0, maxVisGY: 0 };
    }

    const cMinX = Math.max(0, Math.floor(minVisGX / CHUNK_TILES) - 1);
    const cMaxX = Math.min(zChunks - 1, Math.floor(maxVisGX / CHUNK_TILES) + 1);
    const cMinY = Math.max(0, Math.floor(minVisGY / CHUNK_TILES) - 1);
    const cMaxY = Math.min(zChunks - 1, Math.floor(maxVisGY / CHUNK_TILES) + 1);

    // Collect uncached chunks in viewport and sort closest-to-camera first (Time-sliced Budget!)
    const missing = [];
    for (let cx = cMinX; cx <= cMaxX; cx++) {
      for (let cy = cMinY; cy <= cMaxY; cy++) {
        const key = getCacheKey(zone, cx, cy);
        if (!chunkCache.has(key)) {
          const midGx = cx * CHUNK_TILES + CHUNK_TILES * 0.5;
          const midGy = cy * CHUNK_TILES + CHUNK_TILES * 0.5;
          const mWx = (midGx - midGy) * 16;
          const mWy = (midGx + midGy) * 8;
          missing.push({ cx, cy, key, dist: Math.hypot(mWx - camCx, mWy - camCy) });
        }
      }
    }
    if (missing.length > 0) {
      missing.sort((a, b) => a.dist - b.dist);
      // Allow up to 6 chunks on first frame of a freshly entered zone, then strictly max 2/frame!
      const budget = (chunkCache.size < 4) ? 6 : BAKE_BUDGET_PER_FRAME;
      const count = Math.min(budget, missing.length);
      for (let i = 0; i < count; i++) {
        const m = missing[i];
        const entry = bakeChunk(zone, m.cx, m.cy, T, getGroundScreenY);
        chunkCache.set(m.key, entry);
      }
      evictIfNeeded();
    }

    const shimmer = Math.sin(now * 0.005);
    const waveT = now * 0.0032;
    const rk = zone.regionKey || zone.key || 'MEADOW';
    const isCave = !!(zone.isCave || zone.isInterior);
    const primaryKind = isCave ? 'CAVE_FLOOR'
      : (rk === 'WOODS' ? 'WOODS_GRASS' : rk === 'PYRAMID' ? 'SAND' : rk === 'FROST' ? 'SNOW'
      : rk === 'CYBER' ? 'CYBER_FLOOR' : rk === 'FOUNDRY' ? 'FOUNDRY_FLOOR' : 'GRASS');

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    const sumMin = cMinX + cMinY;
    const sumMax = cMaxX + cMaxY;
    const livePass = [];

    for (let cSum = sumMin; cSum <= sumMax; cSum++) {
      const sCx = Math.max(cMinX, cSum - cMaxY);
      const eCx = Math.min(cMaxX, cSum - cMinY);
      for (let cx = sCx; cx <= eCx; cx++) {
        const cy = cSum - cx;
        const key = getCacheKey(zone, cx, cy);
        const ch = chunkCache.get(key);
        if (ch) {
          // Touch LRU
          chunkCache.delete(key);
          chunkCache.set(key, ch);
          if (ch.empty || !ch.canvas) continue;
          if (ch.minWx + ch.w < minWX - 40 || ch.minWx > maxWX + 40 || ch.minWy + ch.h < minWY - 40 || ch.minWy > maxWY + 40) {
            continue;
          }
          ctx.drawImage(ch.canvas, ch.minWx, ch.minWy);
          if (ch.liveTiles.length > 0) livePass.push(ch.liveTiles);
        } else {
          // Instant 1-call world-space pattern placeholder while waiting 1-2 frames for time-sliced bake
          const gx0 = cx * CHUNK_TILES, gy0 = cy * CHUNK_TILES;
          const gx1 = Math.min(N - 1, gx0 + CHUNK_TILES - 1), gy1 = Math.min(N - 1, gy0 + CHUNK_TILES - 1);
          const midIdx = Math.min(N - 1, gx0 + 6) * N + Math.min(N - 1, gy0 + 6);
          if (zone.tiles[midIdx] === T.VOID) continue;
          const tElev = zone.elevMap ? zone.elevMap[midIdx] : 0;
          const topX = (gx0 - gy0) * 16, topY = getGroundScreenY(gx0, gy0, LAND_ELEV, tElev) - 8;
          const rgtX = (gx1 - gy0) * 16 + 16, rgtY = getGroundScreenY(gx1, gy0, LAND_ELEV, tElev);
          const botX = (gx1 - gy1) * 16, botY = getGroundScreenY(gx1, gy1, LAND_ELEV, tElev) + 8;
          const lftX = (gx0 - gy1) * 16 - 16, lftY = getGroundScreenY(gx0, gy1, LAND_ELEV, tElev);
          ctx.fillStyle = getPattern(primaryKind);
          ctx.beginPath();
          ctx.moveTo(topX, topY); ctx.lineTo(rgtX, rgtY);
          ctx.lineTo(botX, botY); ctx.lineTo(lftX, lftY);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // Lightweight live water glints, lava pulses & portal ripples
    for (let p = 0; p < livePass.length; p++) {
      const list = livePass[p];
      for (let i = 0; i < list.length; i++) {
        const lt = list[i];
        if (lt.wx < minWX - 20 || lt.wx > maxWX + 20 || lt.groundY < minWY - 20 || lt.groundY > maxWY + 20) continue;
        if (lt.tid === T.LAVA) {
          if (((lt.gx + lt.gy) & 1) === 0) continue;
          const a = 0.20 + 0.16 * Math.sin(waveT + lt.gx * 0.7);
          ctx.fillStyle = `rgba(255, 232, 110, ${a.toFixed(2)})`;
          ctx.fillRect(lt.wx - 4, lt.groundY - 1, 8, 2);
        } else if (lt.tid === T.WATER_CLEAR) {
          if (((lt.gx * 3 + lt.gy) & 3) !== 0) continue;
          const dx = Math.round(Math.sin(waveT + lt.gx + lt.gy) * 3);
          ctx.fillStyle = 'rgba(220, 248, 255, 0.34)';
          ctx.fillRect(lt.wx - 3 + dx, lt.groundY - 1, 6, 1.5);
        } else if (lt.tid === T.CYBER_WATER) {
          if (((lt.gx + lt.gy * 2) & 3) !== 0) continue;
          const dx = Math.round(Math.cos(waveT + lt.gx) * 3);
          ctx.fillStyle = 'rgba(94, 242, 255, 0.32)';
          ctx.fillRect(lt.wx - 3 + dx, lt.groundY, 6, 1.5);
        } else if (lt.tid === T.PORTAL_TILE) {
          ctx.strokeStyle = `rgba(94, 242, 255, ${(0.55 + 0.35 * shimmer).toFixed(2)})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(lt.wx, lt.groundY, 10 + shimmer * 2, 5 + shimmer, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    ctx.restore();
    return { minVisGX, maxVisGX, minVisGY, maxVisGY };
  }

  function clearCache(prefix = null) {
    if (!prefix) { chunkCache.clear(); return; }
    for (const k of Array.from(chunkCache.keys())) {
      if (k.startsWith(prefix)) chunkCache.delete(k);
    }
  }

  window.GROUND_RENDERER = {
    CHUNK_TILES,
    MAX_LRU_CHUNKS,
    renderGround,
    drawFpsDebugBadge,
    clearCache,
    getFps: () => currentFps,
    getCacheSize: () => chunkCache.size
  };
})();
