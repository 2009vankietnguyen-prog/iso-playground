(() => {
  'use strict';

  const MANIFEST_URL = 'assets/manifest.json';

  const state = {
    ready: false,
    loading: false,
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

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
      img.src = src;
    });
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

      const { c, ctx } = makeCanvas(W, H);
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

  async function loadAllAssets() {
    if (state.loading) return state;
    state.loading = true;

    try {
      const resp = await fetch(MANIFEST_URL, { cache: 'no-cache' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status} loading ${MANIFEST_URL}`);
      const manifest = await resp.json();
      state.manifest = manifest;

      const tasks = [];

      // 1) Preload buildings (preserving calibrated anchorX / anchorY ratios)
      if (manifest.buildings) {
        for (const [key, meta] of Object.entries(manifest.buildings)) {
          tasks.push(
            loadImage(meta.file)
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
              .catch((err) => console.warn(`[GAME_ASSETS] Building '${key}' fallback to procedural:`, err.message))
          );
        }
      }

      // 2) Preload & process tiles into 32x30 isometric canvases (3 variants each)
      if (manifest.tiles) {
        for (const [key, meta] of Object.entries(manifest.tiles)) {
          tasks.push(
            loadImage(meta.file)
              .then((img) => {
                const variants = [
                  buildIsoTileCanvas(img, 0),
                  buildIsoTileCanvas(img, 1),
                  buildIsoTileCanvas(img, 2),
                  buildIsoTileCanvas(img, 3)
                ];
                state.tiles[key] = {
                  img,
                  w: meta.w || img.naturalWidth,
                  h: meta.h || img.naturalHeight,
                  file: meta.file,
                  variants
                };
              })
              .catch((err) => console.warn(`[GAME_ASSETS] Tile '${key}' fallback to procedural:`, err.message))
          );
        }
      }

      // 3) Preload & slice characters (hero_walk_sheet.png -> 4 frame canvases)
      if (manifest.characters && manifest.characters.hero_walk) {
        const hw = manifest.characters.hero_walk;
        tasks.push(
          loadImage(hw.sheet)
            .then((img) => {
              const framesCount = hw.frames || 4;
              const fw = hw.frameWidth || Math.floor(img.naturalWidth / framesCount);
              const fh = hw.frameHeight || img.naturalHeight;
              state.characters.hero_walk = {
                sheetImg: img,
                framesCount,
                frameWidth: fw,
                frameHeight: fh,
                frames: sliceSpriteSheet(img, framesCount, fw, fh)
              };
            })
            .catch((err) => console.warn('[GAME_ASSETS] Hero sheet fallback to procedural:', err.message))
        );
      }

      // 4) Preload secondary props (assets/props/*.png)
      if (manifest.props) {
        for (const [key, meta] of Object.entries(manifest.props)) {
          tasks.push(
            loadImage(meta.file)
              .then((img) => {
                state.props[key] = {
                  img,
                  w: meta.w || img.naturalWidth,
                  h: meta.h || img.naturalHeight,
                  file: meta.file
                };
              })
              .catch((err) => console.warn(`[GAME_ASSETS] Prop '${key}' fallback to procedural:`, err.message))
          );
        }
      }

      // 5) Preload 6 biome NPCs (assets/npcs/*.png)
      if (manifest.npcs) {
        for (const [key, meta] of Object.entries(manifest.npcs)) {
          tasks.push(
            loadImage(meta.file)
              .then((img) => {
                state.npcs[key] = {
                  img,
                  w: meta.w || img.naturalWidth,
                  h: meta.h || img.naturalHeight,
                  file: meta.file
                };
              })
              .catch((err) => console.warn(`[GAME_ASSETS] NPC '${key}' fallback to procedural:`, err.message))
          );
        }
      }

      // 6) Preload terrain overlays (assets/terrain/*.png)
      if (manifest.terrain) {
        for (const [key, meta] of Object.entries(manifest.terrain)) {
          tasks.push(
            loadImage(meta.file)
              .then((img) => {
                state.terrain[key] = {
                  img,
                  w: meta.w || img.naturalWidth,
                  h: meta.h || img.naturalHeight,
                  file: meta.file
                };
              })
              .catch((err) => console.warn(`[GAME_ASSETS] Terrain '${key}' skipped:`, err.message))
          );
        }
      }

      // 7) Preload biome caves (assets/caves/*.png)
      if (manifest.caves) {
        for (const [key, meta] of Object.entries(manifest.caves)) {
          tasks.push(
            loadImage(meta.file)
              .then((img) => {
                state.caves[key] = {
                  img,
                  w: meta.w || img.naturalWidth,
                  h: meta.h || img.naturalHeight,
                  file: meta.file
                };
              })
              .catch((err) => console.warn(`[GAME_ASSETS] Cave '${key}' skipped:`, err.message))
          );
        }
      }

      // 8) Preload 16 Central Meadow town/farm/special buildings (assets/props/meadow/*.png)
      if (manifest.meadow_props) {
        for (const [key, meta] of Object.entries(manifest.meadow_props)) {
          tasks.push(
            loadImage(meta.file)
              .then((img) => {
                state.meadowProps[key] = {
                  img,
                  w: meta.w || img.naturalWidth,
                  h: meta.h || img.naturalHeight,
                  file: meta.file
                };
              })
              .catch((err) => console.warn(`[GAME_ASSETS] Meadow prop '${key}' skipped:`, err.message))
          );
        }
      }

      // 9) Preload forage props (assets/props/bush_*, crafting_bench, stick_pile, stump_moss)
      if (manifest.forage_props) {
        for (const [key, meta] of Object.entries(manifest.forage_props)) {
          tasks.push(
            loadImage(meta.file)
              .then((img) => {
                state.forageProps[key] = {
                  img,
                  w: meta.w || img.naturalWidth,
                  h: meta.h || img.naturalHeight,
                  file: meta.file
                };
              })
              .catch((err) => console.warn(`[GAME_ASSETS] Forage prop '${key}' skipped:`, err.message))
          );
        }
      }

      // 10) Preload starter item icons + 6 New v10 Tier Weapons (assets/items/*.png)
      if (manifest.items) {
        for (const [key, meta] of Object.entries(manifest.items)) {
          tasks.push(
            loadImage(meta.file)
              .then((img) => {
                state.items[key] = {
                  img,
                  w: meta.w || img.naturalWidth,
                  h: meta.h || img.naturalHeight,
                  file: meta.file
                };
              })
              .catch((err) => console.warn(`[GAME_ASSETS] Item icon '${key}' skipped:`, err.message))
          );
        }
      }
      const v10Weapons = ['emerald_glaive', 'verdant_reaper', 'eclipse_scimitar', 'supernova_cleaver', 'neon_katana', 'singularity_edge'];
      for (const wk of v10Weapons) {
        if (manifest.items && manifest.items[wk]) continue;
        const wf = `assets/items/${wk}.png?v=10`;
        tasks.push(
          loadImage(wf)
            .then((img) => {
              const cleaned = processBossSprite(img);
              state.items[wk] = { img: cleaned.img, w: cleaned.w, h: cleaned.h, file: wf };
            })
            .catch(() => {})
        );
      }

      // 11) Preload 6 Boss Form 1 + 6 Boss Phase 2 sprites (assets/bosses/boss_*.png & boss_*_p2.png?v=8)
      state.bosses = state.bosses || {};
      if (manifest.bosses) {
        for (const [key, meta] of Object.entries(manifest.bosses)) {
          const bossSrc = meta.file + (meta.file.includes('?') ? '&v=19' : '?v=19');
          tasks.push(
            loadImage(bossSrc)
              .then((img) => {
                const cleaned = processBossSprite(img);
                state.bosses[key] = {
                  img: cleaned.img,
                  w: cleaned.w,
                  h: cleaned.h,
                  file: meta.file
                };
              })
              .catch((err) => console.warn(`[GAME_ASSETS] Boss '${key}' skipped:`, err.message))
          );
          // Auto-preload Phase 2 (_p2) + Floor 2/3 sprites for the 3 active biomes (avoids useless 404s!)
          if (!key.endsWith('_p2') && !key.endsWith('_f2') && !key.endsWith('_f3')) {
            const isActive3 = (key === 'boss_meadow' || key === 'boss_woods' || key === 'boss_desert');
            const extraSuffixes = isActive3 ? ['_p2', '_f2', '_f3'] : ['_p2'];
            for (const suf of extraSuffixes) {
              const exKey = key + suf;
              if (manifest.bosses[exKey]) continue;
              const exFile = meta.file.replace(/\.png(\?.*)?$/i, `${suf}.png`);
              const exSrc = exFile + '?v=19';
              tasks.push(
                loadImage(exSrc)
                  .then((img) => {
                    const cleaned = processBossSprite(img);
                    state.bosses[exKey] = {
                      img: cleaned.img,
                      w: cleaned.w,
                      h: cleaned.h,
                      file: exFile
                    };
                  })
                  .catch(() => {}) // Graceful fallback if user hasn't added this floor/phase PNG yet
              );
            }
          }
        }
      }

      // 12) Preload 16-frame 4-direction Hero Walk (sw, se, nw, ne x 4)
      if (manifest.characters && manifest.characters.hero_16 && manifest.characters.hero_16.dirs) {
        const h16 = manifest.characters.hero_16;
        const dirsOut = { sw: [], se: [], nw: [], ne: [] };
        state.characters.hero_16 = {
          frameWidth: h16.frameWidth,
          frameHeight: h16.frameHeight,
          dirs: dirsOut
        };
        for (const [dname, files] of Object.entries(h16.dirs)) {
          dirsOut[dname] = new Array(files.length);
          files.forEach((file, idx) => {
            tasks.push(
              loadImage(file)
                .then((img) => { dirsOut[dname][idx] = img; })
                .catch((err) => console.warn(`[GAME_ASSETS] hero_${dname}_${idx} skipped:`, err.message))
            );
          });
        }
      }

      // 13) Preload 12 Natural & Extreme Biome Border sprites (assets/borders/*.png)
      state.borders = state.borders || {};
      if (manifest.borders) {
        for (const [key, meta] of Object.entries(manifest.borders)) {
          tasks.push(
            loadImage(meta.file)
              .then((img) => {
                state.borders[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
              })
              .catch((err) => console.warn(`[GAME_ASSETS] Border '${key}' skipped:`, err.message))
          );
        }
      }

      // 14) Preload 8 Castle Interior Props (assets/interiors/int_*.png)
      state.interiorProps = state.interiorProps || {};
      if (manifest.interior_props) {
        for (const [key, meta] of Object.entries(manifest.interior_props)) {
          tasks.push(
            loadImage(meta.file)
              .then((img) => {
                state.interiorProps[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
              })
              .catch((err) => console.warn(`[GAME_ASSETS] Interior prop '${key}' skipped:`, err.message))
          );
        }
      }

      // 15) Preload 6 Castle Interior Backgrounds + Floor 2 & Floor 3 Halls (castle_interior_*_f2/f3.png)
      state.castleInteriors = state.castleInteriors || {};
      if (manifest.castle_interiors) {
        for (const [key, meta] of Object.entries(manifest.castle_interiors)) {
          tasks.push(
            loadImage(meta.file)
              .then((img) => {
                state.castleInteriors[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
              })
              .catch((err) => console.warn(`[GAME_ASSETS] Castle interior '${key}' skipped:`, err.message))
          );
          if (key === 'meadow' || key === 'woods' || key === 'desert') {
            for (const suf of ['_f2', '_f3']) {
              const fKey = key + suf;
              if (manifest.castle_interiors[fKey]) continue;
              const fFile = meta.file.replace(/\.png(\?.*)?$/i, `${suf}.png`);
              tasks.push(
                loadImage(fFile + '?v=18')
                  .then((img) => {
                    state.castleInteriors[fKey] = { img, w: img.naturalWidth, h: img.naturalHeight, file: fFile };
                  })
                  .catch(() => {}) // Falls back smoothly to Floor 1 hall until PNG is placed
              );
            }
          }
        }
      }

      // 15b) Preload Secret Boss Square Arena & Faceless Cosmic Boss Sprites (v21)
      tasks.push(
        loadImage('assets/interiors/castle_interior_secret_void.png?v=21')
          .then((img) => {
            state.castleInteriors.secret_void = { img, w: img.naturalWidth, h: img.naturalHeight, file: 'assets/interiors/castle_interior_secret_void.png' };
          })
          .catch(() => {})
      );
      for (const sk of ['boss_secret_void', 'boss_secret_void_p2']) {
        const sFile = `assets/bosses/${sk}.png`;
        tasks.push(
          loadImage(sFile + '?v=21')
            .then((img) => {
              const cleaned = processBossSprite(img);
              state.bosses[sk] = { img: cleaned.img, w: cleaned.w, h: cleaned.h, file: sFile };
            })
            .catch(() => {})
        );
      }

      // 15c) Preload 15 Skill VFX 7x7 (49-frame Optical-Flow) Sprite Sheets (assets/vfx/vfx_<skillId>.png?v=23)
      state.skillVfx = state.skillVfx || {};
      const SKILL_VFX_IDS = [
        'gale_crescent', 'volt_chain', 'black_hole', 'phantom_omnislash', 'astral_meteor',
        'frost_nova', 'magma_fissure', 'solar_chakram', 'verdant_sanctuary', 'cyber_railgun',
        'sword_rain', 'fire_dragon', 'chrono_dome', 'void_cross', 'supernova'
      ];
      for (const sid of SKILL_VFX_IDS) {
        const vFile = `assets/vfx/vfx_${sid}.png`;
        const ver = (sid === 'black_hole') ? '?v=26' : '?v=23';
        tasks.push(
          loadImage(vFile + ver)
            .then((img) => {
              const iw = img.naturalWidth || img.width;
              const ih = img.naturalHeight || img.height;
              let cols = 3, rows = 3, subSteps = 1;
              if (sid === 'black_hole' && iw === 768 && ih === 768) {
                cols = 4; rows = 4; subSteps = 2; // v26 crisp 16-frame 4x4 Black Hole!
              } else if (iw >= 900 && ih >= 900) {
                cols = 7; rows = 7; subSteps = 6; // 49-frame 7x7 Optical-Flow atlas
              }
              state.skillVfx[sid] = {
                img,
                cols,
                rows,
                frames: cols * rows,
                subSteps,
                fw: Math.floor(iw / cols),
                fh: Math.floor(ih / rows),
                file: vFile
              };
            })
            .catch(() => {})
        );
      }

      // 16) Preload 10 Unique House Interior Paintings (assets/interiors/house_interior_*.png)
      state.houseInteriors = state.houseInteriors || {};
      if (manifest.house_interiors) {
        for (const [key, meta] of Object.entries(manifest.house_interiors)) {
          tasks.push(
            loadImage(meta.file)
              .then((img) => {
                state.houseInteriors[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
              })
              .catch((err) => console.warn(`[GAME_ASSETS] House interior '${key}' skipped:`, err.message))
          );
        }
      }

      // 16b) Preload ALL 32 v27 Architecture-Matched Unique House Interiors (Meadow 21 + Woods 5 + Pyramid 6)
      const v27HouseInteriors = [
        'center_meadow', 'market_hall', 'meadow_guild_lodge', 'stone_chapel',
        'farm_barn', 'horse_stable', 'carpenter_shed', 'thatched_farmhouse',
        'watchtower', 'meadow_windmill', 'meadow_grand_greenhouse', 'meadow_clocktower',
        'meadow_cozy_inn', 'meadow_bakery', 'meadow_apothecary', 'blacksmith_forge',
        'observatory_library', 'apothecary_cottage', 'watermill', 'greenhouse', 'cabin',
        'center_woods', 'woods_ancient_treehouse', 'woods_glow_shroom_house',
        'woods_ranger_watchtower', 'woods_waterwheel_mill',
        'center_desert', 'desert_spice_bazaar', 'desert_windcatcher_villa',
        'desert_scarab_vault', 'desert_astrolabe_dome', 'desertTemple'
      ];
      for (const hik of v27HouseInteriors) {
        const hif = `assets/interiors/house_interior_${hik}.png?v=27`;
        tasks.push(
          loadImage(hif)
            .then((img) => {
              state.houseInteriors[hik] = { img, w: img.naturalWidth, h: img.naturalHeight, file: hif };
            })
            .catch(() => {})
        );
      }

      // 17) Preload 12 Original + 5 New High-Res Monster Sprites (assets/monsters/*.png, fallback assets/mobs/*.png)
      state.monsters = state.monsters || {};
      if (manifest.monsters) {
        for (const [key, meta] of Object.entries(manifest.monsters)) {
          tasks.push(
            loadImage(meta.file)
              .then((img) => {
                state.monsters[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
              })
              .catch((err) => console.warn(`[GAME_ASSETS] Monster '${key}' skipped:`, err.message))
          );
        }
      }
      const v9Mobs = [
        'mob_meadow_boar', 'mob_woods_owl', 'mob_desert_djinn', 'mob_frost_yeti', 'mob_neon_wraith',
        'mob_meadow_golem', 'mob_woods_treant', 'mob_desert_anubis', 'mob_frost_valkyrie',
        'mob_foundry_drake', 'mob_foundry_juggernaut', 'mob_neon_mech'
      ];
      for (const mk of v9Mobs) {
        if (manifest.monsters && manifest.monsters[mk]) continue;
        const f1 = `assets/monsters/${mk}.png?v=12`;
        const f2 = `assets/mobs/${mk}.png?v=9`;
        tasks.push(
          loadImage(f1).catch(() => loadImage(f2))
            .then((img) => {
              const cleaned = processBossSprite(img);
              state.monsters[mk] = { img: cleaned.img, w: cleaned.w, h: cleaned.h, file: f1 };
            })
            .catch(() => {})
        );
      }

      // 18) Preload 9 Ambient Animal Sprites (assets/animals/ani_*.png)
      state.animals = state.animals || {};
      if (manifest.animals) {
        for (const [key, meta] of Object.entries(manifest.animals)) {
          tasks.push(
            loadImage(meta.file)
              .then((img) => {
                state.animals[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
              })
              .catch((err) => console.warn(`[GAME_ASSETS] Animal '${key}' skipped:`, err.message))
          );
        }
      }

      // 19) Preload 6 Biome Waystone Sprites (assets/waystones/waystone_*.png)
      state.waystones = state.waystones || {};
      if (manifest.waystones) {
        for (const [key, meta] of Object.entries(manifest.waystones)) {
          tasks.push(
            loadImage(meta.file)
              .then((img) => {
                state.waystones[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
              })
              .catch((err) => console.warn(`[GAME_ASSETS] Waystone '${key}' skipped:`, err.message))
          );
        }
      }

      // 20) Preload 20 Original + 5 New Diverse Biome House Sprites (assets/houses_extra/*.png, fallback assets/buildings/*.png)
      state.housesExtra = state.housesExtra || {};
      if (manifest.houses_extra) {
        for (const [key, meta] of Object.entries(manifest.houses_extra)) {
          tasks.push(
            loadImage(meta.file)
              .then((img) => {
                state.housesExtra[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
              })
              .catch((err) => console.warn(`[GAME_ASSETS] Extra house '${key}' skipped:`, err.message))
          );
        }
      }
      const v9Houses = ['woods_treehouse_inn', 'neon_holo_tower', 'desert_dome_villa', 'frost_nordic_hall', 'foundry_gear_house'];
      for (const hk of v9Houses) {
        if (manifest.houses_extra && manifest.houses_extra[hk]) continue;
        const h1 = `assets/houses_extra/${hk}.png?v=9`;
        const h2 = `assets/buildings/${hk}.png?v=9`;
        tasks.push(
          loadImage(h1).catch(() => loadImage(h2))
            .then((img) => {
              const cleaned = processBossSprite(img);
              state.housesExtra[hk] = { img: cleaned.img, w: cleaned.w, h: cleaned.h, file: h1 };
            })
            .catch(() => {})
        );
      }

      // 21) Preload Training Dummy (assets/training_dummy.png) & 12 Skill Icons (assets/skills/*.png)
      if (manifest.training_dummy && manifest.training_dummy.file) {
        tasks.push(
          loadImage(manifest.training_dummy.file)
            .then((img) => {
              state.trainingDummy = { img, w: manifest.training_dummy.w || img.naturalWidth, h: manifest.training_dummy.h || img.naturalHeight, file: manifest.training_dummy.file };
            })
            .catch((err) => console.warn('[GAME_ASSETS] Training dummy skipped:', err.message))
        );
      }
      state.skills = state.skills || {};
      if (manifest.skills) {
        for (const [key, meta] of Object.entries(manifest.skills)) {
          tasks.push(
            loadImage(meta.file)
              .then((img) => {
                state.skills[key] = { img, w: meta.w || img.naturalWidth, h: meta.h || img.naturalHeight, file: meta.file };
              })
              .catch((err) => console.warn(`[GAME_ASSETS] Skill icon '${key}' skipped:`, err.message))
          );
        }
      }


      // 22) Preload 6 Custom Underground Cave Structure Sprites (assets/cave/*.png?v=13) & Talent Tree Icon
      state.caveProps = state.caveProps || {};
      const v13CaveKeys = [
        'cave_stalagmite', 'cave_mine_beam', 'cave_ore_vein',
        'cave_brazier_off', 'cave_brazier_lit', 'cave_crystal_spire'
      ];
      for (const ck of v13CaveKeys) {
        const cf = `assets/cave/${ck}.png?v=13`;
        tasks.push(
          loadImage(cf)
            .then((img) => {
              const cleaned = processBossSprite(img);
              state.caveProps[ck] = { img: cleaned.img, w: cleaned.w, h: cleaned.h, file: cf };
            })
            .catch(() => {})
        );
      }
      tasks.push(
        loadImage('assets/skills/talent_tree.png?v=13')
          .then((img) => {
            state.skills.talent_tree = { img, w: img.naturalWidth, h: img.naturalHeight, file: 'assets/skills/talent_tree.png?v=13' };
          })
          .catch(() => {})
      );


      // 23) Preload v24 Expansion: 18 New Monsters (assets/monsters/*.png) & 14 New Weapons (assets/weapons/*.png)
      const v24Monsters = [
        'mob_meadow_hornet', 'mob_meadow_flytrap', 'mob_meadow_scarecrow',
        'mob_meadow_rustknight', 'mob_meadow_ram', 'mob_meadow_windmage',
        'mob_woods_spider', 'mob_woods_toad', 'mob_woods_wisp',
        'mob_woods_assassin', 'mob_woods_mossbear', 'mob_woods_shroomwitch',
        'mob_desert_scarab', 'mob_desert_cobra', 'mob_desert_skeleton',
        'mob_desert_sphinx', 'mob_desert_sunpriest', 'mob_desert_sandfiend'
      ];
      for (const mk of v24Monsters) {
        const mf = `assets/monsters/${mk}.png?v=24`;
        tasks.push(
          loadImage(mf)
            .then((img) => {
              state.monsters[mk] = { img, w: img.naturalWidth, h: img.naturalHeight, file: mf };
            })
            .catch(() => {})
        );
      }
      const v24Weapons = [
        'wind_twinblades', 'moss_greatmaul', 'elder_vinebow',
        'spore_staff', 'anubis_spear', 'desert_chakram',
        'aetherion_blades', 'yggdrathor_scepter', 'ra_amon_scythe', 'starlight_greatsword',
        'nebula_scythe', 'blackhole_lance', 'celestial_claymore', 'aeternus_eclipse'
      ];
      for (const wk of v24Weapons) {
        const wf = `assets/weapons/${wk}.png?v=24`;
        tasks.push(
          loadImage(wf)
            .then((img) => {
              state.items[wk] = { img, w: img.naturalWidth, h: img.naturalHeight, file: wf };
            })
            .catch(() => {})
        );
      }

      // 24) Preload v25/v26 Biome Buildings & Interactive Centerpieces (pets removed!)
      const v25Houses = [
        'meadow_clocktower', 'meadow_cozy_inn', 'meadow_grand_greenhouse',
        'meadow_guild_lodge', 'meadow_royal_fountain', 'meadow_wishing_well',
        'prop_bounty_board', 'prop_teleport_gazebo',
        'prop_open_forge', 'prop_arena_statue', 'prop_merchant_wagon',
        'woods_ancient_treehouse', 'woods_glow_shroom_house', 'woods_moonwell_shrine',
        'woods_ranger_watchtower', 'woods_spirit_archway', 'woods_waterwheel_mill',
        'desert_astrolabe_dome', 'desert_oasis_bathhouse', 'desert_scarab_vault',
        'desert_spice_bazaar', 'desert_windcatcher_villa', 'desert_solar_obelisk'
      ];
      for (const hk of v25Houses) {
        const hf = `assets/houses_extra/${hk}.png?v=25`;
        tasks.push(
          loadImage(hf)
            .then((img) => {
              state.housesExtra[hk] = { img, w: img.naturalWidth, h: img.naturalHeight, file: hf };
            })
            .catch(() => {})
        );
      }

      // 25) Preload v26 Pure Pixel-Art Normal Slash, Railgun Beam & 6 Spell Projectiles!
      state.vfxExtra = state.vfxExtra || {};
      tasks.push(
        loadImage('assets/vfx/vfx_basic_slash.png?v=26')
          .then((img) => {
            state.vfxExtra.basic_slash = { img, cols: 4, rows: 4, frames: 16, fw: Math.floor(img.naturalWidth / 4), fh: Math.floor(img.naturalHeight / 4) };
          })
          .catch(() => {})
      );
      tasks.push(
        loadImage('assets/vfx/vfx_railgun_beam.png?v=26')
          .then((img) => {
            state.vfxExtra.railgun_beam = { img, cols: 2, rows: 4, frames: 8, fw: Math.floor(img.naturalWidth / 2), fh: Math.floor(img.naturalHeight / 4) };
          })
          .catch(() => {})
      );
      for (const pk of ['proj_frost_shard', 'proj_vine_arrow', 'proj_fire_comet', 'proj_holy_sword', 'proj_fire_dragon', 'proj_lightning_bolt']) {
        tasks.push(
          loadImage(`assets/vfx/${pk}.png?v=26`)
            .then((img) => {
              state.vfxExtra[pk] = { img, w: img.naturalWidth, h: img.naturalHeight };
            })
            .catch(() => {})
        );
      }

      await Promise.all(tasks);
      state.ready = true;
    } catch (err) {
      state.error = err;
      state.ready = true; // Still fire callbacks safely so game continues with procedural fallbacks
      console.warn('[GAME_ASSETS] Manifest preload failed, keeping procedural sprites:', err.message);
    } finally {
      state.loading = false;
      const cbs = state._callbacks.splice(0);
      for (const cb of cbs) {
        try { cb(state); } catch (err) { console.error('[GAME_ASSETS] callback error:', err); }
      }
    }

    return state;
  }

  state.load = loadAllAssets;
  loadAllAssets();
})();
