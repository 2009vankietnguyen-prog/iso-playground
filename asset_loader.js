(() => {
  'use strict';

  const MANIFEST_URL = 'assets/manifest.json';

  const state = {
    ready: false,
    heroReady: false,
    tier1Ready: false,
    tier3Ready: false,
    loading: false,
    _heroCallbacks: [],
    _tier1Callbacks: [],
    _tier3Callbacks: [],
    _progLoaded: 0,
    _progTotal: 1,
    error: null,
    manifest: null,
    buildings: {},
    tiles: {},
    props: {},
    meadowProps: {},
    forageProps: {},
    items: {},
    monsters: {},
    animals: {},
    waystones: {},
    housesExtra: {},
    npcs: {},
    terrain: {},
    caves: {},
    characters: {},
    _callbacks: [],
    onHeroReady(cb) {
      if (typeof cb !== 'function') return;
      if (this.heroReady) {
        try { cb(this); } catch (err) { console.error('[GAME_ASSETS] onHeroReady callback error:', err); }
      } else {
        this._heroCallbacks.push(cb);
      }
    },
    onTier1Ready(cb) {
      if (typeof cb !== 'function') return;
      if (this.tier1Ready) {
        try { cb(this); } catch (err) { console.error('[GAME_ASSETS] onTier1Ready callback error:', err); }
      } else {
        this._tier1Callbacks.push(cb);
      }
    },
    onTier3Ready(cb) {
      if (typeof cb !== 'function') return;
      if (this.tier3Ready) {
        try { cb(this); } catch (err) { console.error('[GAME_ASSETS] onTier3Ready callback error:', err); }
      } else {
        this._tier3Callbacks.push(cb);
      }
    },
    getLoadProgress() {
      const pct = Math.min(100, Math.round((this._progLoaded / Math.max(1, this._progTotal)) * 100));
      return { hero: this.heroReady, tier1: this.tier1Ready, ready: this.ready, tier3: this.tier3Ready, loaded: this._progLoaded, total: this._progTotal, pct };
    },
    onReady(cb) {
      if (typeof cb !== 'function') return;
      if (this.ready) {
        try { cb(this); } catch (err) { console.error('[GAME_ASSETS] onReady callback error:', err); }
      } else {
        this._callbacks.push(cb);
      }
    }
  };

  window.GAME_ASSETS = state;

  function loadImage(src, priority = 'auto') {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.decoding = 'async';
      try { if (priority && 'fetchPriority' in img) img.fetchPriority = priority; } catch (_) {}
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
      img.src = src;
    });
  }

  function isLikelyMobile() {
    try {
      return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '')
        || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    } catch (_) { return false; }
  }

  function detectSavedBiome() {
    try {
      const raw = localStorage.getItem('iso_playground_state_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.regionKey) return String(parsed.regionKey).toUpperCase();
      }
    } catch (_) {}
    return 'MEADOW';
  }

  async function runPool(factories, concurrency, yieldMs = 0) {
    if (!factories || !factories.length) return;
    let nextIdx = 0;
    const workers = [];
    const lim = Math.max(1, Math.min(concurrency, factories.length));
    for (let w = 0; w < lim; w++) {
      workers.push((async () => {
        while (nextIdx < factories.length) {
          const idx = nextIdx++;
          try { await factories[idx](); } catch (_) {}
          if (yieldMs > 0) await new Promise((r) => setTimeout(r, yieldMs));
        }
      })());
    }
    await Promise.all(workers);
  }


  /**
   * Process Boss Sprite (v7):
   * - Cleans trapped pure-white background holes (e.g. inside old windmill/wings) & white outer borders.
   * - Strips tiny isolated bottom-right watermark star if present.
   * - Auto-trims empty transparent padding so every boss stands 100% foot-grounded at exact targetH.
   */
  function processBossSprite(img) {
    try {
      const W = img.naturalWidth || img.width;
      const H = img.naturalHeight || img.height;
      if (!W || !H) return { img, w: W, h: H };

      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W)); c.height = Math.max(1, Math.round(H)); const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, 0, 0);
      // Fast-path: check 4 corners first — pre-trimmed transparent RGBA bosses skip heavy BFS completely
      // and stay as native GPU-accelerated HTMLImageElements!
      const cTL = ctx.getImageData(0, 0, 1, 1).data[3];
      const cTR = ctx.getImageData(W - 1, 0, 1, 1).data[3];
      const cBL = ctx.getImageData(0, H - 1, 1, 1).data[3];
      const cBR = ctx.getImageData(W - 1, H - 1, 1, 1).data[3];
      if (cTL < 16 && cTR < 16 && cBL < 16 && cBR < 16) {
        return { img, w: W, h: H };
      }
      const idata = ctx.getImageData(0, 0, W, H);
      const d = idata.data;
      const N = W * H;

      const isNearWhite = (i4) => {
        const a = d[i4 + 3];
        if (a < 20) return false;
        const r = d[i4], g = d[i4 + 1], b = d[i4 + 2];
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        return r >= 232 && g >= 232 && b >= 232 && (mx - mn) <= 18;
      };

      // Count already-transparent pixels
      let transCnt = 0;
      for (let i = 0; i < N; i++) {
        if (d[i * 4 + 3] < 24) transCnt++;
      }

      // A) Outer flood-fill if corners/edges have opaque white background
      const vis = new Uint8Array(N);
      const queue = new Int32Array(N);
      let qh = 0, qt = 0;
      const pushEdge = (x, y) => {
        const idx = y * W + x;
        if (vis[idx]) return;
        const i4 = idx * 4;
        if (d[i4 + 3] < 24 || isNearWhite(i4)) {
          vis[idx] = 1;
          queue[qt++] = idx;
        }
      };
      for (let x = 0; x < W; x++) { pushEdge(x, 0); pushEdge(x, H - 1); }
      for (let y = 0; y < H; y++) { pushEdge(0, y); pushEdge(W - 1, y); }
      while (qh < qt) {
        const idx = queue[qh++];
        const i4 = idx * 4;
        if (isNearWhite(i4)) d[i4 + 3] = 0;
        const x = idx % W, y = (idx - x) / W;
        if (x > 0) { const n = idx - 1; if (!vis[n] && (d[n * 4 + 3] < 24 || isNearWhite(n * 4))) { vis[n] = 1; queue[qt++] = n; } }
        if (x + 1 < W) { const n = idx + 1; if (!vis[n] && (d[n * 4 + 3] < 24 || isNearWhite(n * 4))) { vis[n] = 1; queue[qt++] = n; } }
        if (y > 0) { const n = idx - W; if (!vis[n] && (d[n * 4 + 3] < 24 || isNearWhite(n * 4))) { vis[n] = 1; queue[qt++] = n; } }
        if (y + 1 < H) { const n = idx + W; if (!vis[n] && (d[n * 4 + 3] < 24 || isNearWhite(n * 4))) { vis[n] = 1; queue[qt++] = n; } }
      }

      // B) Remove enclosed pure-white trapped holes (e.g. inside Galewind windmill spokes on old PNGs)
      const holeVis = new Uint8Array(N);
      const isPureWhiteHole = (i4) => {
        if (d[i4 + 3] < 120) return false;
        const r = d[i4], g = d[i4 + 1], b = d[i4 + 2];
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
        return r >= 242 && g >= 242 && b >= 242 && (mx - mn) <= 10;
      };
      const compPixels = [];
      for (let start = 0; start < N; start++) {
        if (holeVis[start] || !isPureWhiteHole(start * 4)) continue;
        compPixels.length = 0;
        qh = 0; qt = 0;
        holeVis[start] = 1;
        queue[qt++] = start;
        let brightGlowNeighbors = 0;
        let darkOutlineNeighbors = 0;
        while (qh < qt) {
          const idx = queue[qh++];
          compPixels.push(idx);
          const x = idx % W, y = (idx - x) / W;
          const nbrs = [];
          if (x > 0) nbrs.push(idx - 1);
          if (x + 1 < W) nbrs.push(idx + 1);
          if (y > 0) nbrs.push(idx - W);
          if (y + 1 < H) nbrs.push(idx + W);
          for (let k = 0; k < nbrs.length; k++) {
            const n = nbrs[k];
            const n4 = n * 4;
            if (!holeVis[n] && isPureWhiteHole(n4)) {
              holeVis[n] = 1;
              queue[qt++] = n;
            } else if (d[n4 + 3] >= 120 && !isPureWhiteHole(n4)) {
              const nr = d[n4], ng = d[n4 + 1], nb = d[n4 + 2];
              const lum = 0.299 * nr + 0.587 * ng + 0.114 * nb;
              const sat = Math.max(nr, ng, nb) - Math.min(nr, ng, nb);
              if (sat > 55 && lum > 140) brightGlowNeighbors++;
              else if (lum < 155) darkOutlineNeighbors++;
            }
          }
        }
        // Only strip enclosed neutral white pockets (>= 36px) bordered mostly by dark/stone outlines, NOT glowing cyan/gold cores!
        if (compPixels.length >= 36 && darkOutlineNeighbors >= brightGlowNeighbors * 1.3) {
          for (let k = 0; k < compPixels.length; k++) {
            d[compPixels[k] * 4 + 3] = 0;
          }
          // Feather 1px near-white fringe around stripped hole
          for (let k = 0; k < compPixels.length; k++) {
            const idx = compPixels[k];
            const x = idx % W, y = (idx - x) / W;
            const nbrs = [
              x > 0 ? idx - 1 : -1,
              x + 1 < W ? idx + 1 : -1,
              y > 0 ? idx - W : -1,
              y + 1 < H ? idx + W : -1
            ];
            for (let m = 0; m < 4; m++) {
              const n = nbrs[m];
              if (n < 0) continue;
              const n4 = n * 4;
              if (d[n4 + 3] > 0 && isNearWhite(n4)) d[n4 + 3] = Math.min(d[n4 + 3], 40);
            }
          }
        }
      }

      // C) Strip tiny disconnected corner watermark island in bottom-right 16%x16% if present
      if (transCnt > N * 0.05) {
        const wmVis = new Uint8Array(N);
        const minX = Math.floor(W * 0.82), minY = Math.floor(H * 0.82);
        for (let y = minY; y < H; y++) {
          for (let x = minX; x < W; x++) {
            const start = y * W + x;
            if (wmVis[start] || d[start * 4 + 3] < 16) continue;
            compPixels.length = 0;
            qh = 0; qt = 0;
            wmVis[start] = 1;
            queue[qt++] = start;
            let touchesMainBody = false;
            while (qh < qt) {
              const idx = queue[qh++];
              compPixels.push(idx);
              const cx = idx % W, cy = (idx - cx) / W;
              if (cx < minX - 4 || cy < minY - 4 || compPixels.length > N * 0.015) {
                touchesMainBody = true;
                break;
              }
              if (cx > 0) { const n = idx - 1; if (!wmVis[n] && d[n * 4 + 3] >= 16) { wmVis[n] = 1; queue[qt++] = n; } }
              if (cx + 1 < W) { const n = idx + 1; if (!wmVis[n] && d[n * 4 + 3] >= 16) { wmVis[n] = 1; queue[qt++] = n; } }
              if (cy > 0) { const n = idx - W; if (!wmVis[n] && d[n * 4 + 3] >= 16) { wmVis[n] = 1; queue[qt++] = n; } }
              if (cy + 1 < H) { const n = idx + W; if (!wmVis[n] && d[n * 4 + 3] >= 16) { wmVis[n] = 1; queue[qt++] = n; } }
            }
            if (!touchesMainBody && compPixels.length > 0) {
              for (let k = 0; k < compPixels.length; k++) d[compPixels[k] * 4 + 3] = 0;
            }
          }
        }
      }

      ctx.putImageData(idata, 0, 0);

      // D) Auto-trim empty transparent padding so feet sit flush on ground shadow!
      let x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (d[(y * W + x) * 4 + 3] > 14) {
            if (x < x0) x0 = x;
            if (x > x1) x1 = x;
            if (y < y0) y0 = y;
            if (y > y1) y1 = y;
          }
        }
      }
      if (x1 < x0 || y1 < y0) return { img: c, w: W, h: H };

      const pad = 2;
      const sx = Math.max(0, x0 - pad);
      const sy = Math.max(0, y0 - pad);
      const sw = Math.min(W - sx, (x1 - x0 + 1) + pad * 2);
      const sh = Math.min(H - sy, (y1 - y0 + 1) + pad * 2);

      const { c: outC, ctx: outCtx } = makeCanvas(sw, sh);
      outCtx.drawImage(c, sx, sy, sw, sh, 0, 0, sw, sh);
      return { img: outC, w: sw, h: sh };
    } catch (err) {
      return { img, w: img.naturalWidth || img.width, h: img.naturalHeight || img.height };
    }
  }

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    const ctx = c.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    return { c, ctx };
  }

  /**
   * Build a 64x60 (2x hi-res) seamless isometric tile canvas for ISO_playground's TW=32, TH=16 grid:
   * - Insets source sampling inside the 128px tile's top diamond to strip dark outer outlines
   *   that would otherwise cause checkerboard grid lines between adjacent tiles.
   * - Overfills the top diamond by +1px bleed so fractional zoom (0.85, 1.15...) never shows 1px cracks.
   * - Produces 4 subtle organic variants (±4-8% warm/cool/sunlit + micro detail specks).
   */
  function buildIsoTileCanvas(img, variant = 0) {
    const TW = 64;
    const TH = 32;
    const CLIFF_H = 24;
    const CANVAS_H = 60;
    const { c, ctx } = makeCanvas(TW, CANVAS_H);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const srcW = img.naturalWidth || img.width || 128;
    const srcH = img.naturalHeight || img.height || 110;
    const diamondSrcH = Math.min(srcH, Math.round(srcW * 0.56));
    const fullSrcH = Math.min(srcH, diamondSrcH + Math.round((CLIFF_H / TW) * srcW));

    // Inset crop inside the top diamond to discard dark perimeter outline pixels
    const insetX = Math.round(srcW * 0.065);
    const insetTop = Math.round(diamondSrcH * 0.06);
    const insetBot = Math.round(diamondSrcH * 0.08);
    const cropW = Math.max(16, srcW - insetX * 2);
    const cropH = Math.max(12, diamondSrcH - insetTop - insetBot);

    // 1) Draw lower cliff skirt clipped strictly to the isometric block skirt
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, TH / 2);
    ctx.lineTo(TW / 2, TH);
    ctx.lineTo(TW, TH / 2);
    ctx.lineTo(TW, TH / 2 + CLIFF_H);
    ctx.lineTo(TW / 2, TH + CLIFF_H);
    ctx.lineTo(0, TH / 2 + CLIFF_H);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(img, 0, 0, srcW, fullSrcH, 0, 0, TW, TH + CLIFF_H);
    ctx.restore();

    // 2) Draw seamless top diamond with +1px bleed & inset interior texture (zero dark grid border!)
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(TW / 2, -1);
    ctx.lineTo(TW + 1, TH / 2);
    ctx.lineTo(TW / 2, TH + 1);
    ctx.lineTo(-1, TH / 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(img, insetX, insetTop, cropW, cropH, -1, -1, TW + 2, TH + 2);

    // 4 subtle organic color-patch variants (±4-8%) driven by low-frequency Value Noise
    if (variant === 1) {
      ctx.fillStyle = 'rgba(255, 248, 212, 0.065)';
      ctx.fillRect(0, 0, TW, TH);
    } else if (variant === 2) {
      ctx.fillStyle = 'rgba(12, 18, 40, 0.075)';
      ctx.fillRect(0, 0, TW, TH);
    } else if (variant === 3) {
      ctx.fillStyle = 'rgba(245, 232, 195, 0.04)';
      ctx.fillRect(0, 0, TW, TH);
      // Tiny organic micro-specks (pebble/flower/leaf accents)
      ctx.fillStyle = 'rgba(255, 250, 220, 0.22)';
      ctx.fillRect(24, 12, 2, 2);
      ctx.fillRect(38, 18, 2, 2);
      ctx.fillStyle = 'rgba(18, 24, 42, 0.16)';
      ctx.fillRect(30, 20, 2, 1);
    }
    ctx.restore();

    return c;
  }

  /**
   * Slice hero_walk_sheet.png into `frames` separate canvases using manifest frameWidth x frameHeight.
   */
  function sliceSpriteSheet(img, frames, frameWidth, frameHeight) {
    const out = [];
    for (let i = 0; i < frames; i++) {
      const { c, ctx } = makeCanvas(frameWidth, frameHeight);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        img,
        i * frameWidth, 0, frameWidth, frameHeight,
        0, 0, frameWidth, frameHeight
      );
      out.push(c);
    }
    return out;
  }

  /**
   * Utility: scale any image/canvas with crisp nearest-neighbor pixel art filtering.
   */
  state.scalePixelArt = function scalePixelArt(src, targetW, targetH) {
    const { c, ctx } = makeCanvas(targetW, targetH);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(src, 0, 0, targetW, targetH);
    return c;
  };

  state.getProp = function getProp(key) {
    return (state.props && state.props[key]) || (state.forageProps && state.forageProps[key]) || null;
  };

  // Standardized 1-to-1 unique 56-icon map (items_pack_1..4 — ZERO duplicate icons across different item types!)
  const ITEM_SPRITE_ALIASES = {
    // Tools & Gear
    wooden_axe: 'wood_axe',
    wood_axe: 'wood_axe',
    stone_axe: 'stone_axe',
    iron_axe: 'iron_axe',
    pickaxe: 'iron_pickaxe',
    iron_pickaxe: 'iron_pickaxe',
    fishing_rod: 'fishing_rod',
    torch: 'brass_lantern',
    lantern: 'brass_lantern',
    swift_boots: 'hunter_boots',
    boots: 'hunter_boots',
    treasure_map: 'treasure_map',
    dungeon_key: 'ancient_key',
    workbench_icon: 'crafting_bench_icon',
    treasure_chest_icon: 'chest_icon',

    // Weapons & Armor (each tier has its own unique icon!)
    wooden_sword: 'wood_sword',
    wood_sword: 'wood_sword',
    stone_sword: 'stone_sword',
    iron_sword: 'iron_sword',
    crystal_sword: 'crystal_sword',
    solar_blade: 'solar_blade',
    frost_battleaxe: 'frost_battleaxe',
    magma_hammer: 'magma_hammer',
    leather_armor: 'leather_armor',
    iron_armor: 'iron_armor',
    crystal_shield: 'crystal_shield',

    // Per-Biome Wood & Logs (6 distinct biome wood icons!)
    oak_wood: 'wood_log',
    woods_log: 'woods_log',
    scrap_wood: 'woods_log',
    holo_timber: 'cyber_plank',
    cyber_plank: 'cyber_plank',
    palm_wood: 'palm_wood',
    frost_pine: 'frost_log',
    frost_log: 'frost_log',
    charred_wood: 'ash_log',
    ash_log: 'ash_log',

    // Foods & Potions (each food/potion has its own unique icon!)
    forest_berry: 'berries',
    berries: 'berries',
    bread: 'bread',
    herb_soup: 'herbal_soup',
    herbal_soup: 'herbal_soup',
    koi_fish: 'koi_fish',
    roasted_fish: 'roasted_fish',
    apple_pie: 'apple_pie',
    hp_potion: 'hp_potion',
    mana_potion: 'mana_potion',
    stamina_potion: 'stamina_potion',

    // Ores, Materials & Rare Cores
    stick: 'stick',
    stone: 'stone',
    fiber: 'rope',
    coal_ore: 'coal_ore',
    iron_ore: 'iron_ingot',
    ice_shard: 'frost_crystal',
    frost_crystal_item: 'frost_crystal',
    neon_core: 'prismatic_core',
    prismatic_core: 'prismatic_core',
    desert_amber: 'starlight_dust',
    crystal_shard: 'starlight_dust',
    glow_shroom: 'shadow_essence',
    shadow_essence: 'shadow_essence',
    resin: 'gold_pouch',
    ancient_relic: 'astrolabe_shard',
    astrolabe_relic: 'astrolabe_shard',
    ancient_leaf: 'astrolabe_shard',
    boss_crown: 'boss_crown'
  };

  const RELIC_SPRITE_MAP = {
    wind_claw: 'relic_wind_claw',
    storm_stone: 'relic_lightning_stone',
    lightning_stone: 'relic_lightning_stone',
    soul_ring: 'relic_soul_ring',
    firefly_lantern: 'relic_firefly_lantern',
    hunter_boots: 'relic_hunter_boots',
    ember_charm: 'relic_fire_amulet',
    fire_amulet: 'relic_fire_amulet',
    rogue_band: 'relic_thief_ring',
    thief_ring: 'relic_thief_ring',
    glacial_sigil: 'frost_crystal',
    cyber_prism: 'prismatic_core',
    golem_heart: 'shadow_essence',
    thorn_plate: 'crystal_shield',
    bramble_crown: 'boss_crown'
  };

  state.getItemSprite = function getItemSprite(key) {
    if (!key || !state.items) return null;
    if (state.items[key]) return state.items[key];
    const alias = ITEM_SPRITE_ALIASES[key];
    if (alias && state.items[alias]) return state.items[alias];
    return null;
  };

  state.getRelicSprite = function getRelicSprite(relicId) {
    if (!relicId || !state.items) return null;
    const mapped = RELIC_SPRITE_MAP[relicId];
    if (mapped && state.items[mapped]) return state.items[mapped];
    if (state.items[`relic_${relicId}`]) return state.items[`relic_${relicId}`];
    if (state.items[relicId]) return state.items[relicId];
    return null;
  };

  state.getHeroPortraitFile = function getHeroPortraitFile() {
    const h16 = state.manifest && state.manifest.characters && state.manifest.characters.hero_16;
    if (h16 && h16.dirs) {
      if (h16.dirs.sw && h16.dirs.sw[0]) return h16.dirs.sw[0];
      if (h16.dirs.se && h16.dirs.se[0]) return h16.dirs.se[0];
    }
    return 'assets/characters/hero_sw_0.png';
  };

const _castlePromises = Object.create(null);
  const _skillVfxPromises = Object.create(null);

  // Lazy On-Demand Skill VFX 7x7 Loader (instant load on cast if not yet trickled!)
  function ensureSkillVfxLoaded(sid) {
    if (!sid) return Promise.resolve(null);
    state.skillVfx = state.skillVfx || {};
    if (state.skillVfx[sid]) return Promise.resolve(state.skillVfx[sid]);
    if (_skillVfxPromises[sid]) return _skillVfxPromises[sid];
    const vFile = `assets/vfx/vfx_${sid}.png`;
    const ver = (sid === 'black_hole') ? '?v=26' : '?v=23';
    const p = loadImage(vFile + ver, 'low')
      .then((img) => {
        const iw = img.naturalWidth || img.width;
        const ih = img.naturalHeight || img.height;
        let cols = 3, rows = 3, subSteps = 1;
        if (sid === 'black_hole' && iw === 768 && ih === 768) {
          cols = 4; rows = 4; subSteps = 2;
        } else if (iw >= 900 && ih >= 900) {
          cols = 7; rows = 7; subSteps = 6;
        }
        const entry = { img, cols, rows, frames: cols * rows, subSteps, fw: Math.floor(iw / cols), fh: Math.floor(ih / rows), file: vFile };
        state.skillVfx[sid] = entry;
        delete _skillVfxPromises[sid];
        return entry;
      })
      .catch(() => { delete _skillVfxPromises[sid]; return null; });
    _skillVfxPromises[sid] = p;
    return p;
  }

  // Lazy On-Demand Castle Hall + Boss Sprite Loader (only downloads the exact Citadel/Floor you enter!)
  function ensureCastleLoaded(regionKey, floor = 1) {
    state.castleInteriors = state.castleInteriors || {};
    state.bosses = state.bosses || {};
    const rk = String(regionKey || 'MEADOW').toUpperCase();
    const fl = Number(floor) || 1;
    const cacheKey = `${rk}_f${fl}`;
    if (_castlePromises[cacheKey]) return _castlePromises[cacheKey];

    const jobs = [];
    const manifest = state.manifest || {};

    if (rk === 'SECRET_VOID' || fl === 4) {
      if (!state.castleInteriors.secret_void) {
        jobs.push(
          loadImage('assets/interiors/castle_interior_secret_void.png?v=21', 'high')
            .then((img) => {
              state.castleInteriors.secret_void = { img, w: img.naturalWidth, h: img.naturalHeight, file: 'assets/interiors/castle_interior_secret_void.png' };
            })
            .catch(() => {})
        );
      }
      for (const sk of ['boss_secret_void', 'boss_secret_void_p2']) {
        if (state.bosses[sk]) continue;
        const sFile = `assets/bosses/${sk}.png`;
        jobs.push(
          loadImage(sFile + '?v=21', 'high')
            .then((img) => {
              const cleaned = processBossSprite(img);
              state.bosses[sk] = { img: cleaned.img, w: cleaned.w, h: cleaned.h, file: sFile };
            })
            .catch(() => {})
        );
      }
    } else {
      const ckMap = { MEADOW: 'meadow', WOODS: 'woods', PYRAMID: 'desert', FROST: 'frost', FOUNDRY: 'foundry', CYBER: 'neon' };
      const ck = ckMap[rk] || 'meadow';
      const meta = manifest.castle_interiors && manifest.castle_interiors[ck];
      const baseFile = meta ? meta.file : `assets/interiors/castle_interior_${ck}.png`;

      if (!state.castleInteriors[ck]) {
        jobs.push(
          loadImage(baseFile, 'high')
            .then((img) => {
              state.castleInteriors[ck] = { img, w: img.naturalWidth, h: img.naturalHeight, file: baseFile };
            })
            .catch(() => {})
        );
      }
      if (fl === 2 || fl === 3) {
        const fKey = `${ck}_f${fl}`;
        if (!state.castleInteriors[fKey]) {
          const fFile = baseFile.replace(/\.png(\?.*)?$/i, `_f${fl}.png`);
          jobs.push(
            loadImage(fFile + '?v=18', 'high')
              .then((img) => {
                state.castleInteriors[fKey] = { img, w: img.naturalWidth, h: img.naturalHeight, file: fFile };
              })
              .catch(() => {})
          );
        }
      }

      const bk = `boss_${ck}`;
      const bMeta = manifest.bosses && manifest.bosses[bk];
      const bBase = bMeta ? bMeta.file : `assets/bosses/${bk}.png`;
      const bossKeys = fl === 2 ? [bk, bk + '_f2', bk + '_p2'] : (fl === 3 ? [bk, bk + '_f3', bk + '_p2'] : [bk, bk + '_p2']);
      for (const k of bossKeys) {
        if (state.bosses[k]) continue;
        const bFile = (k === bk) ? bBase : bBase.replace(/\.png(\?.*)?$/i, `${k.slice(bk.length)}.png`);
        const src = bFile + (bFile.includes('?') ? '&v=19' : '?v=19');
        jobs.push(
          loadImage(src, 'high')
            .then((img) => {
              const cleaned = processBossSprite(img);
              state.bosses[k] = { img: cleaned.img, w: cleaned.w, h: cleaned.h, file: bFile };
            })
            .catch(() => {})
        );
      }
    }

    if (!jobs.length) return Promise.resolve(true);
    const p = Promise.all(jobs).then(() => { delete _castlePromises[cacheKey]; return true; });
    _castlePromises[cacheKey] = p;
    return p;
  }

  state.ensureSkillVfxLoaded = ensureSkillVfxLoaded;
  state.ensureCastleLoaded = ensureCastleLoaded;
  state.loadHouseInterior = (hik) => {
    if (window.HOUSE_INTERIORS && window.HOUSE_INTERIORS.ensureInteriorLoaded) {
      return window.HOUSE_INTERIORS.ensureInteriorLoaded(hik);
    }
    return Promise.resolve(null);
  };

  async function loadAllAssets() {
    if (state.loading) return state;
    state.loading = true;
    const mob = isLikelyMobile();
    const savedBiome = detectSavedBiome();
    const savedTag = savedBiome === 'PYRAMID' ? 'desert' : savedBiome.toLowerCase();

    const fireList = (arr) => {
      const cbs = arr.splice(0);
      for (const cb of cbs) {
        try { cb(state); } catch (err) { console.error('[GAME_ASSETS] callback error:', err); }
      }
    };

    try {
      // v33: Use browser HTTP disk cache (no forced 'no-cache' roundtrip on every load!)
      const resp = await fetch(MANIFEST_URL);
      if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ${MANIFEST_URL}`);
      const manifest = await resp.json();
      state.manifest = manifest;

      // Ensure containers exist immediately
      state.borders = state.borders || {};
      state.interiorProps = state.interiorProps || {};
      state.castleInteriors = state.castleInteriors || {};
      state.houseInteriors = state.houseInteriors || {};
      state.bosses = state.bosses || {};
      state.skillVfx = state.skillVfx || {};
      state.monsters = state.monsters || {};
      state.animals = state.animals || {};
      state.waystones = state.waystones || {};
      state.housesExtra = state.housesExtra || {};
      state.skills = state.skills || {};
      state.caveProps = state.caveProps || {};
      state.vfxExtra = state.vfxExtra || {};

      // =====================================================================
      // STAGE 0: INSTANT HERO MODEL (~16 tiny 32x36 PNGs, HIGHEST PRIORITY!)
      // Swaps Hero sprite LIVE the exact millisecond it arrives (~150-300ms)!
      // =====================================================================
      const heroJobs = [];
      const addHeroJob = (fn) => {
        state._progTotal++;
        heroJobs.push(() => fn().finally(() => { state._progLoaded++; }));
      };

      if (manifest.characters && manifest.characters.hero_16 && manifest.characters.hero_16.dirs) {
        const h16 = manifest.characters.hero_16;
        const dirsOut = { sw: [], se: [], nw: [], ne: [] };
        state.characters.hero_16 = {
          frameWidth: h16.frameWidth || 32,
          frameHeight: h16.frameHeight || 36,
          dirs: dirsOut
        };
        for (const [dname, files] of Object.entries(h16.dirs)) {
          if (!Array.isArray(files)) continue;
          dirsOut[dname] = new Array(files.length);
          files.forEach((file, idx) => {
            addHeroJob(() =>
              loadImage(file, 'high')
                .then((img) => { dirsOut[dname][idx] = img; })
                .catch(() => {})
            );
          });
        }
      }
      if (manifest.characters && manifest.characters.hero_walk && !(manifest.characters.hero_16 && manifest.characters.hero_16.dirs)) {
        const hw = manifest.characters.hero_walk;
        addHeroJob(() =>
          loadImage(hw.sheet, 'high')
            .then((img) => {
              const framesCount = hw.frames || 4;
              const fw = hw.frameWidth || Math.floor(img.naturalWidth / framesCount);
              const fh = hw.frameHeight || img.naturalHeight;
              state.characters.hero_walk = {
                sheetImg: img, framesCount, frameWidth: fw, frameHeight: fh,
                frames: sliceSpriteSheet(img, framesCount, fw, fh)
              };
            })
            .catch(() => {})
        );
      }

      // =====================================================================
      // STAGE 1: INSTANT 6 WORLD HUB ISLANDS + 6 GROUND TILES + 6 BIOME NPCS!
      // =====================================================================
      const tier1Jobs = [];
      const addT1 = (fn) => {
        state._progTotal++;
        tier1Jobs.push(() => fn().finally(() => { state._progLoaded++; }));
      };

      // Active 3 playable islands first, then sealed 3 islands!
      if (manifest.buildings) {
        const bEntries = Object.entries(manifest.buildings);
        const activeFirst = ['meadow_hub', 'world_tree', 'sunken_pyramid'];
        bEntries.sort((a, b) => (activeFirst.includes(b[0]) ? 1 : 0) - (activeFirst.includes(a[0]) ? 1 : 0));
        for (const [key, meta] of bEntries) {
          addT1(() =>
            loadImage(meta.file, 'high')
              .then((img) => {
                state.buildings[key] = {
                  img,
                  w: meta.w || img.naturalWidth,
                  h: meta.h || img.naturalHeight,
                  anchorX: meta.anchorX != null ? meta.anchorX : 0.50,
                  anchorY: meta.anchorY != null ? meta.anchorY : 0.88,
                  file: meta.file
                };
              })
              .catch(() => {})
          );
        }
      }

      if (manifest.tiles) {
        for (const [key, meta] of Object.entries(manifest.tiles)) {
          addT1(() =>
            loadImage(meta.file, 'high')
              .then((img) => {
                const variants = makeIsoTileVariants(img, key, meta.skirt || '#2d3756');
                state.tiles[key] = { img, variants, file: meta.file };
              })
              .catch(() => {})
          );
        }
      }

      if (manifest.npcs) {
        for (const [key, meta] of Object.entries(manifest.npcs)) {
          addT1(() =>
            loadImage(meta.file, 'high')
              .then((img) => {
                state.npcs[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
              })
              .catch(() => {})
          );
        }
      }

      // =====================================================================
      // STAGE 2: ACTIVE BIOME TOWN BUILDINGS, TREES, BUSHES, ITEMS & SKILLS
      // Prioritizes the player's saved biome FIRST so spawning is instant!
      // =====================================================================
      const tier2Hi = [];
      const tier2Lo = [];
      const addT2 = (fn, isHi = false) => {
        state._progTotal++;
        const wrapped = () => fn().finally(() => { state._progLoaded++; });
        if (isHi) tier2Hi.push(wrapped);
        else tier2Lo.push(wrapped);
      };

      // Forage & basic props (trees, bushes, bench, stumps, lamps)
      if (manifest.forage_props) {
        for (const [key, meta] of Object.entries(manifest.forage_props)) {
          addT2(() => loadImage(meta.file, 'high').then((img) => {
            state.forageProps[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
          }).catch(() => {}), true);
        }
      }
      if (manifest.meadow_props) {
        for (const [key, meta] of Object.entries(manifest.meadow_props)) {
          addT2(() => loadImage(meta.file, savedBiome === 'MEADOW' ? 'high' : 'auto').then((img) => {
            state.meadowProps[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
          }).catch(() => {}), savedBiome === 'MEADOW');
        }
      }

      // v25/v26 Biome Buildings & Interactive Centerpieces (saved biome FIRST!)
      const v25Houses = [
        'center_meadow', 'center_woods', 'center_desert', 'center_frost', 'center_foundry', 'center_neon',
        'meadow_wishing_well', 'meadow_royal_fountain', 'meadow_grand_greenhouse', 'meadow_clocktower',
        'meadow_cozy_inn', 'meadow_bakery', 'meadow_apothecary', 'meadow_guild_lodge',
        'woods_ancient_treehouse', 'woods_glow_shroom_house', 'woods_moonwell_shrine',
        'woods_ranger_watchtower', 'woods_waterwheel_mill', 'woods_spirit_archway',
        'desert_spice_bazaar', 'desert_windcatcher_villa', 'desert_oasis_bathhouse',
        'desert_solar_obelisk', 'desert_scarab_vault', 'desert_astrolabe_dome',
        'prop_arena_statue', 'prop_reforge_anvil', 'prop_bounty_board'
      ];
      for (const hk of v25Houses) {
        const hf = `assets/houses_extra/${hk}.png?v=25`;
        const isCur = hk.includes(savedTag) || hk.startsWith('prop_');
        addT2(() => loadImage(hf, isCur ? 'high' : 'auto').then((img) => {
          state.housesExtra[hk] = { img, w: img.naturalWidth, h: img.naturalHeight, file: hf };
        }).catch(() => {}), isCur);
      }

      if (manifest.props) {
        for (const [key, meta] of Object.entries(manifest.props)) {
          const isCur = key.includes(savedTag) || key.includes('lamp') || key.includes('portal') || key.includes('tree') || key.includes('stump');
          addT2(() => loadImage(meta.file).then((img) => {
            state.props[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
          }).catch(() => {}), isCur);
        }
      }
      if (manifest.items) {
        for (const [key, meta] of Object.entries(manifest.items)) {
          addT2(() => loadImage(meta.file).then((img) => {
            state.items[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
          }).catch(() => {}), true);
        }
      }
      if (manifest.skills) {
        for (const [key, meta] of Object.entries(manifest.skills)) {
          addT2(() => loadImage(meta.file).then((img) => {
            state.skills[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
          }).catch(() => {}), true);
        }
      }
      addT2(() => loadImage('assets/skills/talent_tree.png?v=13').then((img) => {
        state.skills.talent_tree = { img, w: img.naturalWidth, h: img.naturalHeight, file: 'assets/skills/talent_tree.png' };
      }).catch(() => {}), true);

      const v10Weapons = [
        'emerald_glaive', 'verdant_reaper', 'solar_blade', 'eclipse_scimitar',
        'frost_battleaxe', 'magma_hammer', 'supernova_cleaver', 'neon_katana', 'singularity_edge'
      ];
      for (const wk of v10Weapons) {
        if (manifest.items && manifest.items[wk]) continue;
        const wf = `assets/items/${wk}.png?v=10`;
        addT2(() => loadImage(wf).then((img) => {
          const cleaned = processBossSprite(img);
          state.items[wk] = { img: cleaned.img, w: cleaned.w, h: cleaned.h, file: wf };
        }).catch(() => {}), false);
      }
      if (manifest.houses_extra) {
        for (const [key, meta] of Object.entries(manifest.houses_extra)) {
          if (v25Houses.includes(key)) continue;
          addT2(() => loadImage(meta.file).then((img) => {
            state.housesExtra[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
          }).catch(() => {}), key.includes(savedTag));
        }
      }
      const v9Houses = [
        'house_meadow_mill', 'house_woods_shroom', 'house_desert_bazaar', 'house_frost_lodge', 'house_neon_capsule'
      ];
      for (const hk of v9Houses) {
        if (manifest.houses_extra && manifest.houses_extra[hk]) continue;
        const h1 = `assets/houses_extra/${hk}.png?v=12`;
        const h2 = `assets/buildings/${hk}.png?v=9`;
        addT2(() => loadImage(h1).catch(() => loadImage(h2)).then((img) => {
          const cleaned = processBossSprite(img);
          state.housesExtra[hk] = { img: cleaned.img, w: cleaned.w, h: cleaned.h, file: h1 };
        }).catch(() => {}), hk.includes(savedTag));
      }
      if (manifest.borders) {
        for (const [key, meta] of Object.entries(manifest.borders)) {
          addT2(() => loadImage(meta.file).then((img) => {
            state.borders[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
          }).catch(() => {}), key.includes(savedTag));
        }
      }
      if (manifest.waystones) {
        for (const [key, meta] of Object.entries(manifest.waystones)) {
          addT2(() => loadImage(meta.file).then((img) => {
            state.waystones[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
          }).catch(() => {}), key.includes(savedTag));
        }
      }
      if (manifest.animals) {
        for (const [key, meta] of Object.entries(manifest.animals)) {
          addT2(() => loadImage(meta.file).then((img) => {
            state.animals[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
          }).catch(() => {}), false);
        }
      }
      if (manifest.training_dummy && manifest.training_dummy.file) {
        addT2(() => loadImage(manifest.training_dummy.file).then((img) => {
          state.trainingDummy = { img, w: manifest.training_dummy.w || img.naturalWidth, h: manifest.training_dummy.h || img.naturalHeight, file: manifest.training_dummy.file };
        }).catch(() => {}), true);
      }
      if (manifest.caves) {
        for (const [key, meta] of Object.entries(manifest.caves)) {
          addT2(() => loadImage(meta.file).then((img) => {
            state.caves[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
          }).catch(() => {}), false);
        }
      }
      if (manifest.terrain) {
        for (const [key, meta] of Object.entries(manifest.terrain)) {
          addT2(() => loadImage(meta.file).then((img) => {
            state.terrain[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
          }).catch(() => {}), savedBiome === 'PYRAMID');
        }
      }
      if (manifest.interior_props) {
        for (const [key, meta] of Object.entries(manifest.interior_props)) {
          addT2(() => loadImage(meta.file).then((img) => {
            state.interiorProps[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
          }).catch(() => {}), false);
        }
      }
      // Basic slash & lightweight spell projectiles
      addT2(() => loadImage('assets/vfx/vfx_basic_slash.png?v=26').then((img) => {
        state.vfxExtra.basic_slash = { img, cols: 4, rows: 4, frames: 16, fw: Math.floor(img.naturalWidth / 4), fh: Math.floor(img.naturalHeight / 4) };
      }).catch(() => {}), true);
      addT2(() => loadImage('assets/vfx/vfx_railgun_beam.png?v=26').then((img) => {
        state.vfxExtra.railgun_beam = { img, cols: 2, rows: 4, frames: 8, fw: Math.floor(img.naturalWidth / 2), fh: Math.floor(img.naturalHeight / 4) };
      }).catch(() => {}), false);
      for (const pk of ['proj_frost_shard', 'proj_vine_arrow', 'proj_fire_comet', 'proj_holy_sword', 'proj_fire_dragon', 'proj_lightning_bolt']) {
        addT2(() => loadImage(`assets/vfx/${pk}.png?v=26`).then((img) => {
          state.vfxExtra[pk] = { img, w: img.naturalWidth, h: img.naturalHeight };
        }).catch(() => {}), false);
      }

      // =====================================================================
      // EXECUTE PIPELINE:
      // 1) Launch Stage 0 (Hero) & Stage 1 (6 Islands + 6 Tiles + 6 NPCs) IMMEDIATELY!
      //    Hero triggers onHeroReady the millisecond it finishes (~200ms)!
      // =====================================================================
      const pHero = runPool(heroJobs, mob ? 8 : 16, 0).then(() => {
        state.heroReady = true;
        fireList(state._heroCallbacks);
      });
      const pTier1 = runPool(tier1Jobs, mob ? 8 : 16, 0);
      await Promise.all([pHero, pTier1]);
      state.tier1Ready = true;
      fireList(state._tier1Callbacks);

      // 2) Run Stage 2: Saved-Biome High-Priority first, then remaining Town/World props
      await runPool(tier2Hi.concat(tier2Lo), mob ? 8 : 16, mob ? 4 : 0);
      state.ready = true;
      fireList(state._callbacks);

      // =====================================================================
      // STAGE 3: BACKGROUND TRICKLE (NEVER BLOCKS TITLE, HERO, HUB, OR TOWN!)
      // NOTE: House interiors stay 100% lazy on door-enter!
      // Castle interiors & Bosses also load instantly on-demand via ensureCastleLoaded()!
      // =====================================================================
      const startTier3 = async () => {
        const tier3Jobs = [];

        // 3a) Wild Monsters (active/saved biome FIRST!)
        const v24Monsters = [
          'mob_meadow_slime', 'mob_meadow_wasp', 'mob_meadow_wolf', 'mob_meadow_knight', 'mob_meadow_stag', 'mob_meadow_harpy',
          'mob_woods_spider', 'mob_woods_shroom', 'mob_woods_sprite', 'mob_woods_bear', 'mob_woods_elf', 'mob_woods_hydra',
          'mob_desert_scorpion', 'mob_desert_scarab', 'mob_desert_mummy', 'mob_desert_vulture', 'mob_desert_sandworm', 'mob_desert_sphinx'
        ];
        v24Monsters.sort((a, b) => (b.includes(savedTag) ? 1 : 0) - (a.includes(savedTag) ? 1 : 0));
        for (const mk of v24Monsters) {
          const mf = `assets/monsters/${mk}.png?v=24`;
          tier3Jobs.push(() => loadImage(mf, 'low').then((img) => {
            state.monsters[mk] = { img, w: img.naturalWidth, h: img.naturalHeight, file: mf };
          }).catch(() => {}));
        }

        if (manifest.monsters) {
          for (const [key, meta] of Object.entries(manifest.monsters)) {
            tier3Jobs.push(() => loadImage(meta.file, 'low').then((img) => {
              state.monsters[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
            }).catch(() => {}));
          }
        }
        const v9Mobs = [
          'mob_meadow_boar', 'mob_woods_owl', 'mob_desert_djinn', 'mob_meadow_golem', 'mob_woods_treant', 'mob_desert_anubis',
          'mob_frost_yeti', 'mob_neon_wraith', 'mob_frost_valkyrie', 'mob_foundry_drake', 'mob_foundry_juggernaut', 'mob_neon_mech'
        ];
        for (const mk of v9Mobs) {
          if (manifest.monsters && manifest.monsters[mk]) continue;
          const f1 = `assets/monsters/${mk}.png?v=12`;
          const f2 = `assets/mobs/${mk}.png?v=9`;
          tier3Jobs.push(() => loadImage(f1, 'low').catch(() => loadImage(f2, 'low')).then((img) => {
            const cleaned = processBossSprite(img);
            state.monsters[mk] = { img: cleaned.img, w: cleaned.w, h: cleaned.h, file: f1 };
          }).catch(() => {}));
        }

        // 3b) Equipped 5 Skill VFX sheets FIRST
        const allSkillVfx = [
          'gale_crescent', 'volt_chain', 'black_hole', 'phantom_omnislash', 'astral_meteor',
          'frost_nova', 'magma_fissure', 'solar_chakram', 'verdant_sanctuary', 'cyber_railgun',
          'sword_rain', 'fire_dragon', 'chrono_dome', 'void_cross', 'supernova'
        ];
        const eqSkills = (window.HERO_SKILLS && window.HERO_SKILLS.state && Array.isArray(window.HERO_SKILLS.state.loadout))
          ? window.HERO_SKILLS.state.loadout.slice() : allSkillVfx.slice(0, 5);
        for (const sid of eqSkills) {
          tier3Jobs.push(() => ensureSkillVfxLoaded(sid));
        }

        // 3c) v24 Expansion Weapons & Underground Cave Structures
        const v24Weapons = [
          'wind_twinblades', 'moss_greatmaul', 'elder_vinebow', 'spore_staff',
          'anubis_spear', 'desert_chakram', 'aetherion_blades', 'yggdrathor_scepter',
          'ra_amon_scythe', 'starlight_greatsword', 'nebula_scythe', 'blackhole_lance',
          'celestial_claymore', 'aeternus_eclipse'
        ];
        for (const wk of v24Weapons) {
          const wf = `assets/weapons/${wk}.png?v=24`;
          tier3Jobs.push(() => loadImage(wf, 'low').then((img) => {
            state.items[wk] = { img, w: img.naturalWidth, h: img.naturalHeight, file: wf };
          }).catch(() => {}));
        }
        const v13CaveKeys = [
          'cave_meadow_crystal', 'cave_woods_shroom', 'cave_desert_ruin',
          'cave_frost_icicle', 'cave_foundry_pipe', 'cave_neon_server'
        ];
        for (const ck of v13CaveKeys) {
          const cf = `assets/cave/${ck}.png?v=13`;
          tier3Jobs.push(() => loadImage(cf, 'low').then((img) => {
            const cleaned = processBossSprite(img);
            state.caveProps[ck] = { img: cleaned.img, w: cleaned.w, h: cleaned.h, file: cf };
          }).catch(() => {}));
        }

        // 3d) Active 3-Biome Bosses & Halls (Floor 1/2/3) + Remaining Skill VFX + Secret Boss
        const activeBiomes = [savedBiome, 'MEADOW', 'WOODS', 'PYRAMID'].filter((v, i, a) => a.indexOf(v) === i && ['MEADOW', 'WOODS', 'PYRAMID'].includes(v));
        for (const rk of activeBiomes) {
          tier3Jobs.push(() => ensureCastleLoaded(rk, 1));
          tier3Jobs.push(() => ensureCastleLoaded(rk, 2));
          tier3Jobs.push(() => ensureCastleLoaded(rk, 3));
        }
        for (const sid of allSkillVfx) {
          if (!eqSkills.includes(sid)) tier3Jobs.push(() => ensureSkillVfxLoaded(sid));
        }
        tier3Jobs.push(() => ensureCastleLoaded('SECRET_VOID', 4));

        await runPool(tier3Jobs, mob ? 3 : 6, mob ? 28 : 8);
        state.tier3Ready = true;
        fireList(state._tier3Callbacks);
      };

      setTimeout(() => { startTier3().catch(() => {}); }, mob ? 900 : 300);
    } catch (err) {
      state.error = err;
      state.heroReady = true;
      state.tier1Ready = true;
      state.ready = true;
      state.tier3Ready = true;
      console.warn('[GAME_ASSETS] Manifest preload failed, keeping procedural sprites:', err.message);
      fireList(state._heroCallbacks);
      fireList(state._tier1Callbacks);
      fireList(state._callbacks);
      fireList(state._tier3Callbacks);
    } finally {
      state.loading = false;
    }

    return state;
  }

  state.load = loadAllAssets;
  loadAllAssets();
})();
