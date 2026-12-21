(() => {
  'use strict';

  // =========================================================================
  // TREE & PROP GUARD — Normalizes streamed/static nodes, prevents
  // `[F] undefined` and chop freezes, handles deferred safe removal by `id`,
  // and rate-limits loot/particle bursts per frame.
  // =========================================================================

  const BIOME_DEFAULTS = {
    MEADOW: {
      treeNameVi: 'Chặt Cây Sồi', treeNameEn: 'Chop Oak',
      bushNameVi: 'Phá Bụi Cây',  bushNameEn: 'Break Bush',
      rockNameVi: 'Đá Cuội',      rockNameEn: 'Boulder',
      dropId: 'oak_wood', chipCol: '#b57945', leafCol: '#56b847'
    },
    WOODS: {
      treeNameVi: 'Chặt Cổ Thụ',  treeNameEn: 'Chop Ancient Oak',
      bushNameVi: 'Phá Bụi Dương Xỉ', bushNameEn: 'Break Fern',
      rockNameVi: 'Đá Rêu',       rockNameEn: 'Mossy Rock',
      dropId: 'oak_wood', chipCol: '#9e6b3f', leafCol: '#3fa34d'
    },
    FROST: {
      treeNameVi: 'Chặt Thông Tuyết', treeNameEn: 'Chop Snow Pine',
      bushNameVi: 'Phá Bụi Tuyết',    bushNameEn: 'Break Frost Bush',
      rockNameVi: 'Tinh Thể Băng',    rockNameEn: 'Ice Crystal',
      dropId: 'frost_pine', chipCol: '#78a8c8', leafCol: '#d6f4ff'
    },
    PYRAMID: {
      treeNameVi: 'Chặt Cây Dừa',     treeNameEn: 'Chop Palm',
      bushNameVi: 'Phá Xương Rồng',   bushNameEn: 'Break Cactus',
      rockNameVi: 'Đá Sa Mạc',        rockNameEn: 'Sandstone',
      dropId: 'palm_wood', chipCol: '#c89455', leafCol: '#7eb84c'
    },
    CYBER: {
      treeNameVi: 'Chặt Cây Holo',    treeNameEn: 'Chop Holo Tree',
      bushNameVi: 'Phá Bụi Neon',     bushNameEn: 'Break Neon Bush',
      rockNameVi: 'Khối Dữ Liệu',     rockNameEn: 'Data Node',
      dropId: 'holo_timber', chipCol: '#5ef2ff', leafCol: '#ff5ee2'
    },
    FOUNDRY: {
      treeNameVi: 'Chặt Cây Cháy',    treeNameEn: 'Chop Charred Tree',
      bushNameVi: 'Phá Bụi Tro',      bushNameEn: 'Break Ash Bush',
      rockNameVi: 'Thùng Quặng',      rockNameEn: 'Ore Crate',
      dropId: 'charred_wood', chipCol: '#6e5a56', leafCol: '#ff7b2b'
    }
  };

  let _fallbackTreeCanvas = null;
  let _fallbackBushCanvas = null;
  let _fallbackStumpCanvas = null;
  let _nodeSeq = 1;

  // Bounded per-frame loot & particle spawn queue (prevents frame freezes!)
  const MAX_SPAWNS_PER_FRAME = 6;
  const MAX_QUEUE_LEN = 48;
  const lootQueue = [];

  function isValidSprite(s) {
    return !!(s && typeof s.width === 'number' && typeof s.height === 'number' && s.width > 0 && s.height > 0);
  }

  function makeFallbackCanvas(kind) {
    if (kind === 'tree' && _fallbackTreeCanvas) return _fallbackTreeCanvas;
    if (kind === 'bush' && _fallbackBushCanvas) return _fallbackBushCanvas;
    if (kind === 'stump' && _fallbackStumpCanvas) return _fallbackStumpCanvas;

    const c = document.createElement('canvas');
    if (kind === 'stump') {
      c.width = 24; c.height = 18;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.fillStyle = '#4a2f1d'; g.fillRect(6, 7, 12, 9);
      g.fillStyle = '#c48f5a'; g.fillRect(7, 5, 10, 4);
      _fallbackStumpCanvas = c;
      return c;
    }
    if (kind === 'bush') {
      c.width = 28; c.height = 22;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.fillStyle = '#2d6e36'; g.fillRect(4, 6, 20, 12);
      g.fillStyle = '#4ea84b'; g.fillRect(7, 4, 14, 9);
      _fallbackBushCanvas = c;
      return c;
    }
    c.width = 36; c.height = 48;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#5c3a21'; g.fillRect(15, 28, 6, 18);
    g.fillStyle = '#2f7a38'; g.fillRect(6, 6, 24, 24);
    g.fillStyle = '#4eb04c'; g.fillRect(10, 4, 16, 14);
    _fallbackTreeCanvas = c;
    return c;
  }

  function pickFirstValid(arr) {
    if (Array.isArray(arr)) {
      for (let i = 0; i < arr.length; i++) {
        if (isValidSprite(arr[i])) return arr[i];
      }
      return null;
    }
    return isValidSprite(arr) ? arr : null;
  }

  function getFallbackSprite(biome, isBush, isStump, SPRITES) {
    const rk = BIOME_DEFAULTS[biome] ? biome : 'MEADOW';
    if (SPRITES) {
      if (isStump) {
        if (isBush && window.CRAFTING && typeof window.CRAFTING.getBushStumpSprite === 'function') {
          const bs = window.CRAFTING.getBushStumpSprite();
          if (isValidSprite(bs)) return bs;
        }
        if (rk === 'FOUNDRY' && isValidSprite(SPRITES.foundryStump)) return SPRITES.foundryStump;
        const st = pickFirstValid(SPRITES.stump);
        if (st) return st;
      } else if (isBush) {
        const bb = SPRITES.biomeBushes && pickFirstValid(SPRITES.biomeBushes[rk]);
        if (bb) return bb;
        const gb = pickFirstValid(SPRITES.bush);
        if (gb) return gb;
      } else {
        const raw =
          rk === 'FROST' ? SPRITES.snowPine :
          rk === 'PYRAMID' ? SPRITES.palm :
          rk === 'CYBER' ? SPRITES.holoTree :
          rk === 'FOUNDRY' ? SPRITES.charredTree : SPRITES.tree;
        const bt = pickFirstValid(raw) || pickFirstValid(SPRITES.tree);
        if (bt) return bt;
      }
    }
    return makeFallbackCanvas(isStump ? 'stump' : (isBush ? 'bush' : 'tree'));
  }

  function getActionLabel(biome, isBush, isChoppable) {
    const rk = BIOME_DEFAULTS[biome] ? biome : 'MEADOW';
    const def = BIOME_DEFAULTS[rk];
    const lang = (window.I18N && typeof window.I18N.getLang === 'function') ? window.I18N.getLang() : 'vi';
    if (!isChoppable) return lang === 'en' ? def.rockNameEn : def.rockNameVi;
    if (isBush) return lang === 'en' ? def.bushNameEn : def.bushNameVi;
    return lang === 'en' ? def.treeNameEn : def.treeNameVi;
  }

  function normalizeNode(prop, biome, SPRITES, ITEM_DEFS) {
    if (!prop || typeof prop !== 'object') return null;
    const rk = BIOME_DEFAULTS[prop.biome || biome] ? (prop.biome || biome) : 'MEADOW';
    const def = BIOME_DEFAULTS[rk];
    const isBush = !!prop.isBush;
    const isChoppable = !!prop.choppable;

    if (!prop.id) {
      const gx = Number.isFinite(prop.gx) ? Math.round(prop.gx) : 0;
      const gy = Number.isFinite(prop.gy) ? Math.round(prop.gy) : 0;
      prop.id = `node_${rk}_${gx}_${gy}_${_nodeSeq++}`;
    }
    prop.biome = rk;
    if (!prop.spriteKey) {
      prop.spriteKey = isBush ? `bush_${rk}` : (isChoppable ? `tree_${rk}` : `prop_${rk}`);
    }
    if (!prop.nameKey) {
      prop.nameKey = isBush ? `prop.bush.${rk}` : (isChoppable ? `prop.tree.${rk}` : `prop.rock.${rk}`);
    }

    // Ensure valid drawable sprite
    if (!isValidSprite(prop.sprite)) {
      prop.sprite = getFallbackSprite(rk, isBush, false, SPRITES);
    }
    const spr = prop.sprite;
    if (!Number.isFinite(prop.ox)) {
      prop.ox = Math.round(spr.width * (spr._anchorX != null ? spr._anchorX : 0.5));
    }
    if (!Number.isFinite(prop.oy)) {
      prop.oy = Math.round(spr.height * (spr._anchorY != null ? spr._anchorY : 0.88));
    }
    if (!isValidSprite(prop.origSprite)) prop.origSprite = spr;
    if (!Number.isFinite(prop.origOx)) prop.origOx = prop.ox;
    if (!Number.isFinite(prop.origOy)) prop.origOy = prop.oy;

    // Ensure valid stump sprite & anchors for choppable nodes
    if (isChoppable) {
      if (!isValidSprite(prop.stumpSprite)) {
        prop.stumpSprite = getFallbackSprite(rk, isBush, true, SPRITES);
      }
      const st = prop.stumpSprite;
      if (!Number.isFinite(prop.stumpOx)) {
        prop.stumpOx = st._anchorOx != null ? st._anchorOx : Math.round(st.width * 0.5);
      }
      if (!Number.isFinite(prop.stumpOy)) {
        prop.stumpOy = st._anchorOy != null ? st._anchorOy : Math.round(st.height * 0.82);
      }

      // Guarantee valid HP / Drop / Labels (NEVER undefined or NaN!)
      if (!Number.isFinite(prop.maxHp) || prop.maxHp <= 0) prop.maxHp = isBush ? 10 : 3;
      if (!Number.isFinite(prop.hp)) prop.hp = prop.maxHp;

      let resId = prop.resourceId || prop.dropId || (isBush ? 'stick' : def.dropId);
      if (ITEM_DEFS && !ITEM_DEFS[resId]) {
        resId = ITEM_DEFS[def.dropId] ? def.dropId : (ITEM_DEFS.stick ? 'stick' : 'oak_wood');
      }
      prop.resourceId = resId;
      prop.dropId = resId;
      if (!Number.isFinite(prop.dropQty) || prop.dropQty <= 0) prop.dropQty = isBush ? 1 : 2;
      if (!prop.chipCol) prop.chipCol = def.chipCol;
      if (!prop.leafCol) prop.leafCol = def.leafCol;
      if (prop.blockRad == null) prop.blockRad = prop.isStreamed ? -1 : (isBush ? -1 : 1);
    }

    if (typeof prop.actionLabel !== 'string' || !prop.actionLabel.trim() || prop.actionLabel === 'undefined') {
      prop.actionLabel = getActionLabel(rk, isBush, isChoppable);
    }
    return prop;
  }

  function getPromptLabel(prop, biome) {
    if (!prop) return '';
    if (prop.isWorldTree) return '[F] Bless Tree';
    const raw = (typeof prop.actionLabel === 'string' && prop.actionLabel.trim() && prop.actionLabel !== 'undefined')
      ? prop.actionLabel.trim()
      : getActionLabel(prop.biome || biome, !!prop.isBush, prop.choppable !== false);
    return `[F] ${raw}`;
  }

  function ensureDrawableSprite(prop, biome, SPRITES) {
    if (!prop) return null;
    if (isValidSprite(prop.sprite)) return prop.sprite;
    const fb = getFallbackSprite(prop.biome || biome, !!prop.isBush, !!prop.chopped, SPRITES);
    prop.sprite = fb;
    if (!Number.isFinite(prop.ox)) prop.ox = Math.round(fb.width * 0.5);
    if (!Number.isFinite(prop.oy)) prop.oy = Math.round(fb.height * 0.88);
    return fb;
  }

  // Deferred safe removal by node `id` (never mutates propChunks while iterating!)
  function markRemoved(zone, prop) {
    if (!zone || !prop) return;
    prop._removed = true;
    prop.chopped = true;
    if (!zone._pendingRemoveIds) zone._pendingRemoveIds = new Set();
    if (prop.id) zone._pendingRemoveIds.add(prop.id);
    if (window.WORLD_BORDERS && typeof window.WORLD_BORDERS.recordChop === 'function') {
      window.WORLD_BORDERS.recordChop(zone, Math.round(prop.gx), Math.round(prop.gy));
    }
  }

  function flushPendingRemovals(zone, chunkSize) {
    if (!zone || !zone._pendingRemoveIds || zone._pendingRemoveIds.size === 0 || !zone.propChunks) return 0;
    const ids = zone._pendingRemoveIds;
    let removedCount = 0;
    const cCount = zone.propChunks.length;
    for (let c = 0; c < cCount; c++) {
      const list = zone.propChunks[c];
      if (!list || !list.length) continue;
      let dirty = false;
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (p && (p._removed || (p.id && ids.has(p.id)))) {
          dirty = true;
          break;
        }
      }
      if (dirty) {
        const before = list.length;
        zone.propChunks[c] = list.filter((p) => p && !p._removed && !(p.id && ids.has(p.id)));
        removedCount += (before - zone.propChunks[c].length);
      }
    }
    ids.clear();
    return removedCount;
  }

  // Bounded loot & particle queue
  function enqueueLoot(task) {
    if (!task) return;
    if (lootQueue.length >= MAX_QUEUE_LEN) {
      // Drop oldest purely visual particle if queue saturated; keep item grants intact
      const dropIdx = lootQueue.findIndex((t) => t.kind === 'particles' || t.kind === 'lootPop');
      if (dropIdx >= 0) lootQueue.splice(dropIdx, 1);
      else lootQueue.shift();
    }
    lootQueue.push(task);
  }

  function flushLootQueue(handlers) {
    if (!lootQueue.length || !handlers) return 0;
    let processed = 0;
    while (lootQueue.length > 0 && processed < MAX_SPAWNS_PER_FRAME) {
      const task = lootQueue.shift();
      processed++;
      try {
        if (task.kind === 'particles' && handlers.spawnChopParticles) {
          handlers.spawnChopParticles(task.wx, task.wy, task.chipCol, task.leafCol, Math.min(12, task.count || 8));
        } else if (task.kind === 'lootPop' && window.RELICS_SYSTEM && window.RELICS_SYSTEM.spawnLootPop) {
          window.RELICS_SYSTEM.spawnLootPop(task.gx, task.gy, { col: task.col || '#ffe082' });
        } else if (task.kind === 'floatText' && handlers.spawnFloatText) {
          handlers.spawnFloatText(task.wx, task.wy, task.text, task.col || '#7be856');
        }
      } catch (err) {
        console.warn('[TREE_GUARD] loot queue task skipped:', err);
      }
    }
    return processed;
  }

  window.TREE_GUARD = {
    BIOME_DEFAULTS,
    isValidSprite,
    getFallbackSprite,
    getActionLabel,
    normalizeNode,
    getPromptLabel,
    ensureDrawableSprite,
    markRemoved,
    flushPendingRemovals,
    enqueueLoot,
    flushLootQueue,
    getQueueLength: () => lootQueue.length
  };
})();
