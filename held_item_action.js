(() => {
  'use strict';

  /**
   * HELD-ITEM VISUALS & SMART LEFT-CLICK ACTION SYSTEM (held_item_action.js)
   * - Replaces Click-to-Move with direct Action-RPG Left-Click controls aimed toward the cursor.
   * - Draws the active Hotbar item sprite directly in Hero's hand (4-dir aware, synced to 16-frame bob,
   *   tilted toward mouse aim angle, with real swing arc animations & eat/potion sparkle effects).
   * - Provides a compact 5-slot Held-Item Hotbar ([1] Weapon, [2] Axe, [3] Pickaxe, [4] Food/Potion, [5] Bare Hand).
   */

  const WEAPON_PRIORITY = ['aeternus_eclipse', 'celestial_claymore', 'blackhole_lance', 'nebula_scythe', 'starlight_greatsword', 'singularity_edge', 'ra_amon_scythe', 'desert_chakram', 'anubis_spear', 'yggdrathor_scepter', 'spore_staff', 'elder_vinebow', 'aetherion_blades', 'moss_greatmaul', 'wind_twinblades', 'neon_katana', 'supernova_cleaver', 'magma_hammer', 'frost_battleaxe', 'crystal_sword', 'eclipse_scimitar', 'solar_blade', 'verdant_reaper', 'emerald_glaive', 'iron_sword', 'stone_sword', 'wooden_sword', 'wood_sword'];
  const AXE_PRIORITY    = ['iron_axe', 'stone_axe', 'wood_axe', 'wooden_axe'];
  const PICK_PRIORITY   = ['iron_pickaxe', 'pickaxe'];
  const FOOD_PRIORITY   = ['hp_potion', 'mana_potion', 'stamina_potion', 'herb_soup', 'roasted_fish', 'apple_pie', 'bread', 'forest_berry', 'berries'];

  const CONSUMABLE_STATS = {
    forest_berry: { hp: 14, en: 22, sta: 12, col: '#6ef28a', vi: 'Quả Mọng',    enName: 'Forest Berry' },
    berries:      { hp: 14, en: 22, sta: 12, col: '#6ef28a', vi: 'Quả Mọng',    enName: 'Berries' },
    bread:        { hp: 30, en: 48, sta: 20, col: '#ffd166', vi: 'Bánh Mì',     enName: 'Bread' },
    herb_soup:    { hp: 60, en: 78, sta: 35, col: '#5ce69d', vi: 'Súp Thảo Dược', enName: 'Herb Soup' },
    hp_potion:    { hp: 65, en: 10, sta: 10, col: '#ff5964', vi: 'Bình Máu',    enName: 'HP Potion' },
    mana_potion:    { hp: 15, en: 45, sta: 60, col: '#38f8ff', vi: 'Bình Năng Lượng', enName: 'Mana Potion' },
    stamina_potion: { hp: 10, en: 35, sta: 85, col: '#ffe066', vi: 'Bình Thể Lực',    enName: 'Stamina Potion' },
    apple_pie:      { hp: 45, en: 65, sta: 30, col: '#ffae42', vi: 'Bánh Táo',        enName: 'Apple Pie' },
    roasted_fish:   { hp: 52, en: 70, sta: 32, col: '#ff9654', vi: 'Cá Nướng',        enName: 'Roasted Fish' }
  };

  const state = {
    activeSlot: 0,       // 0=Weapon, 1=Axe, 2=Pickaxe, 3=Food/Potion, 4=Bare Hand
    customItemId: null,  // Optional explicit item override
    aimAngle: Math.PI / 2,    // Grid-space aim angle (gx, gy)
    aimScreenAng: 0.4,        // Screen-space aim angle (wx, wy)
    mouseWx: 0,
    mouseWy: 0,
    hasMouse: false,
    swingT: 0,
    swingDur: 0.24,
    swingDir: 1,         // Alternates +1 / -1 for combo swings
    swingAimAng: 0,
    swingKind: 'weapon', // 'weapon' | 'axe' | 'pickaxe' | 'bare'
    useAnimT: 0,
    useAnimDur: 0.34,
    useCd: 0,            // 0.40s cooldown for consumables
    actionCd: 0,
    particles: [],       // { wx, wy, vx, vy, life, maxLife, col, sz }
    floatTexts: [],      // { wx, wy, text, col, life }
    hooks: {}
  };

  let barEl = null;

  function lang() {
    return (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
  }

  function countInv(inv, id) {
    if (!inv || !Array.isArray(inv.slots)) return 0;
    let total = 0;
    for (const s of inv.slots) {
      if (s && s.id === id) total += (s.qty || 0);
    }
    return total;
  }

  function firstOwned(inv, list) {
    for (const id of list) {
      const q = countInv(inv, id);
      if (q > 0) return { id, qty: q };
    }
    return null;
  }

  function classifyItem(id) {
    if (!id) return 'bare';
    if (WEAPON_PRIORITY.includes(id)) return 'weapon';
    if (AXE_PRIORITY.includes(id)) return 'axe';
    if (PICK_PRIORITY.includes(id)) return 'pickaxe';
    if (CONSUMABLE_STATS[id]) return 'consumable';
    return 'bare';
  }

  function getItemImg(id) {
    if (!id) return null;
    if (window.GAME_ASSETS && window.GAME_ASSETS.getItemSprite) {
      const sp = window.GAME_ASSETS.getItemSprite(id);
      if (sp && sp.img && sp.img.width > 0) return sp.img;
    }
    const icons = state.hooks.getItemIcons ? state.hooks.getItemIcons() : null;
    if (icons && icons[id]) return icons[id];
    return null;
  }

  function getHotbarSlots(inv) {
    const w = firstOwned(inv, WEAPON_PRIORITY);
    const a = firstOwned(inv, AXE_PRIORITY);
    const p = firstOwned(inv, PICK_PRIORITY);
    const f = firstOwned(inv, FOOD_PRIORITY);
    return [
      { idx: 0, key: '1', id: w ? w.id : null, qty: w ? w.qty : 0, kind: w ? 'weapon' : 'bare',     fallbackIco: '⚔', labelVi: 'Kiếm',    labelEn: 'Sword' },
      { idx: 1, key: '2', id: a ? a.id : null, qty: a ? a.qty : 0, kind: a ? 'axe' : 'bare',        fallbackIco: '🪓', labelVi: 'Rìu',     labelEn: 'Axe' },
      { idx: 2, key: '3', id: p ? p.id : null, qty: p ? p.qty : 0, kind: p ? 'pickaxe' : 'bare',    fallbackIco: '⛏', labelVi: 'Cuốc',    labelEn: 'Pickaxe' },
      { idx: 3, key: '4', id: f ? f.id : null, qty: f ? f.qty : 0, kind: f ? 'consumable' : 'bare', fallbackIco: '🫐', labelVi: 'Đồ ăn',   labelEn: 'Food' },
      { idx: 4, key: '5', id: null,            qty: 0,             kind: 'bare',                    fallbackIco: '✋', labelVi: 'Tay không', labelEn: 'Bare Hand' }
    ];
  }

  function getActiveItem(inv) {
    if (window.HOTBAR_SYSTEM && window.HOTBAR_SYSTEM.getActiveItem) {
      const it = window.HOTBAR_SYSTEM.getActiveItem(inv);
      return {
        id: it.id,
        kind: it.kind === 'material' ? 'bare' : it.kind,
        qty: it.qty,
        img: it.img || getItemImg(it.id)
      };
    }
    const inventory = inv || (state.hooks.getInventory ? state.hooks.getInventory() : null);
    if (state.customItemId && countInv(inventory, state.customItemId) > 0) {
      return {
        id: state.customItemId,
        kind: classifyItem(state.customItemId),
        qty: countInv(inventory, state.customItemId),
        img: getItemImg(state.customItemId)
      };
    }
    const slots = getHotbarSlots(inventory);
    const sl = slots[state.activeSlot] || slots[4];
    if (!sl || !sl.id) {
      return { id: null, kind: 'bare', qty: 0, img: null };
    }
    return {
      id: sl.id,
      kind: sl.kind,
      qty: sl.qty,
      img: getItemImg(sl.id)
    };
  }

  function setActiveSlot(idx) {
    if (window.HOTBAR_SYSTEM && window.HOTBAR_SYSTEM.selectSlot) {
      window.HOTBAR_SYSTEM.selectSlot(idx);
      return;
    }
    const clamped = Math.max(0, Math.min(4, Number(idx) || 0));
    state.activeSlot = clamped;
    state.customItemId = null;
    refreshBar();
    if (window.AudioSFX) window.AudioSFX.play('ui_open');
  }

  function setHeldItem(itemId) {
    if (!itemId) {
      state.activeSlot = 4;
      state.customItemId = null;
    } else {
      const k = classifyItem(itemId);
      if (k === 'weapon') state.activeSlot = 0;
      else if (k === 'axe') state.activeSlot = 1;
      else if (k === 'pickaxe') state.activeSlot = 2;
      else if (k === 'consumable') state.activeSlot = 3;
      else state.activeSlot = 4;
      state.customItemId = itemId;
    }
    refreshBar();
  }

  // =========================================================================
  // 1. COMPACT 5-SLOT HELD-ITEM HOTBAR (bottom-center above dock)
  // =========================================================================
  function ensureBar() {
    if (barEl) return barEl;
    if (typeof document === 'undefined') return null;
    barEl = document.createElement('div');
    barEl.id = 'held-item-hotbar';
    barEl.style.cssText = [
      'position:fixed;bottom:68px;left:50%;transform:translateX(-50%);z-index:260;',
      'display:none;align-items:center;gap:6px;padding:5px 8px;',
      'background:rgba(20,17,32,0.92);border:2px solid #d6a25e;',
      'box-shadow:0 4px 16px rgba(0,0,0,0.65),inset 0 0 0 1px #110e1c;border-radius:4px;'
    ].join('');
    document.body.appendChild(barEl);
    return barEl;
  }

  function refreshBar() {
    // Legacy 5-slot floating hotbar permanently removed — unified 8-slot Hotbar lives in #rpg-action-dock!
    const old = (typeof document !== 'undefined') ? document.getElementById('held-item-hotbar') : null;
    if (old) old.remove();
  }

  // =========================================================================
  // 2. MOUSE AIM TRACKING & ANIMATION UPDATE
  // =========================================================================
  function updateAimFromWorld(wx, wy, hero, gridToWorld, getGroundScreenY, LAND_ELEV, worldToGrid) {
    if (!hero) return;
    state.mouseWx = wx;
    state.mouseWy = wy;
    state.hasMouse = true;
    const hw = gridToWorld(hero.gx, hero.gy);
    const hy = getGroundScreenY(hero.gx, hero.gy, LAND_ELEV, hero.smoothElev || 0) - 16;
    state.aimScreenAng = Math.atan2(wy - hy, wx - hw.wx);
    if (worldToGrid) {
      const tg = worldToGrid(wx, wy + LAND_ELEV);
      state.aimAngle = Math.atan2(tg.gy - hero.gy, tg.gx - hero.gx);
    }
  }

  function update(dt, inZone) {
    if (state.swingT > 0) state.swingT = Math.max(0, state.swingT - dt);
    if (state.useAnimT > 0) state.useAnimT = Math.max(0, state.useAnimT - dt);
    if (state.useCd > 0) state.useCd = Math.max(0, state.useCd - dt);
    if (state.actionCd > 0) state.actionCd = Math.max(0, state.actionCd - dt);

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.wx += p.vx * dt;
      p.wy += p.vy * dt;
      p.vy += 32 * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.floatTexts.length - 1; i >= 0; i--) {
      const ft = state.floatTexts[i];
      ft.wy -= 24 * dt;
      ft.life -= dt;
      if (ft.life <= 0) state.floatTexts.splice(i, 1);
    }
    refreshBar(inZone);
  }

  function spawnSparkles(wx, wy, col, count = 10) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const sp = 18 + Math.random() * 34;
      state.particles.push({
        wx, wy: wy - 14,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 24,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.70,
        col,
        sz: 2.5 + Math.random() * 1.5
      });
    }
  }

  // =========================================================================
  // 3. FIND TARGET PROP IN AIM CONE (for Axe / Pickaxe / Bare Hand)
  // =========================================================================
  function findChoppableInAim(zone, hero, aimAngle, filterFn, maxDist = 4.2) {
    if (!zone || !zone.propChunks || !hero) return null;
    const zChunks = zone.chunkCount || Math.ceil(zone.size / 16);
    const cX = Math.floor(hero.gx / 16), cY = Math.floor(hero.gy / 16);
    let best = null, bestScore = Infinity;

    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const cx = cX + dx, cy = cY + dy;
        if (cx < 0 || cy < 0 || cx >= zChunks || cy >= zChunks) continue;
        const list = zone.propChunks[cx * zChunks + cy];
        if (!list) continue;
        for (const p of list) {
          if (!p || !p.choppable || p.chopped) continue;
          if (filterFn && !filterFn(p)) continue;
          const dist = Math.hypot(p.gx - hero.gx, p.gy - hero.gy);
          if (dist > maxDist) continue;
          const ang = Math.atan2(p.gy - hero.gy, p.gx - hero.gx);
          const diff = Math.abs(Math.atan2(Math.sin(ang - aimAngle), Math.cos(ang - aimAngle)));
          if (dist > 2.2 && diff > 1.25) continue;
          const score = dist + diff * 1.8;
          if (score < bestScore) { bestScore = score; best = p; }
        }
      }
    }
    return best;
  }

  function isOreOrRockProp(p) {
    if (!p) return false;
    const k = String(p.spriteKey || p.resourceId || p.dropId || '').toLowerCase();
    return k.includes('stone') || k.includes('ore') || k.includes('crystal') || k.includes('crate') || k.includes('rock') || p.interiorAction === 'mine_ore';
  }

  // =========================================================================
  // 4. SMART LEFT-CLICK ACTION (NO CLICK-TO-MOVE!)
  // =========================================================================
  function handleLeftClick(zone, hero, wx, wy, deps) {
    if (!zone || !hero || state.actionCd > 0) return false;
    const { gridToWorld, getGroundScreenY, LAND_ELEV, worldToGrid, chopProp, showToast } = deps || {};

    updateAimFromWorld(wx, wy, hero, gridToWorld, getGroundScreenY, LAND_ELEV, worldToGrid);
    hero.facingAngle = state.aimAngle;
    const hw = gridToWorld(hero.gx, hero.gy);
    const hy = getGroundScreenY(hero.gx, hero.gy, LAND_ELEV, hero.smoothElev || 0);

    // Update Hero 4-direction facing to match aim direction cleanly!
    const dxScr = wx - hw.wx, dyScr = wy - (hy - 16);
    hero.facingLeft = dxScr < 0;
    if (dyScr < -6) hero.isoDir = dxScr < 0 ? 'nw' : 'ne';
    else hero.isoDir = dxScr < 0 ? 'sw' : 'se';

    const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
    const item = getActiveItem(inv);

    // A) CONSUMABLE (Berries / Bread / Potions): Eat/Drink immediately with 0.4s cooldown!
    if (item.kind === 'consumable' && item.id) {
      if (state.useCd > 0) return true;
      state.useCd = 0.40;
      state.useAnimT = state.useAnimDur;
      const st = CONSUMABLE_STATS[item.id] || { hp: 20, en: 25, sta: 15, col: '#6ef28a', vi: item.id, enName: item.id };
      if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.consumeHeldConsumable) {
        const ok = window.SURVIVAL_REBUILD.consumeHeldConsumable(item.id, st);
        if (ok) {
          spawnSparkles(hw.wx, hy, st.col, 12);
          state.floatTexts.push({
            wx: hw.wx, wy: hy - 34,
            text: `+${st.hp} HP  +${st.en} EN`,
            col: st.col, life: 1.05
          });
          refreshBar(true);
        }
      }
      return true;
    }

    // B) SWING ANIMATION SETUP (Weapon / Axe / Pickaxe / Bare Hand — faster with higher-tier axes!)
    const eqTool = (window.CRAFTING && window.CRAFTING.getEquippedTool) ? window.CRAFTING.getEquippedTool(inv) : null;
    const ttGather = (window.TALENT_TREE && window.TALENT_TREE.getStats) ? (window.TALENT_TREE.getStats().gatherMul || 1.0) : 1.0;
    const isGatherTool = item.kind === 'axe' || item.kind === 'pickaxe';
    const swingCd = isGatherTool
      ? Math.max(0.11, (0.24 * (eqTool && eqTool.cdMul ? eqTool.cdMul : 1.0)) / Math.sqrt(ttGather))
      : 0.24;
    state.actionCd = swingCd;
    state.swingDur = swingCd;
    state.swingT = state.swingDur;
    state.swingDir = -state.swingDir;
    state.swingAimAng = state.aimScreenAng;
    state.swingKind = item.kind;

    // 1) WEAPON: Full 3-hit combo with weapon-specific VFX & reach!
    if (item.kind === 'weapon') {
      if (window.BOSS_SYSTEM && window.BOSS_SYSTEM.performAttack) {
        window.BOSS_SYSTEM.performAttack(zone, hero, state.aimAngle, { dmgMul: 1.0, weaponId: item.id, attackKind: 'weapon' });
      }
      return true;
    }

    // 2) AXE: Chop Tree / Bush in aim cone; also damages Monsters/Boss (0.75x) with axe cleave VFX!
    if (item.kind === 'axe') {
      const target = findChoppableInAim(zone, hero, state.aimAngle, null, 4.4);
      if (target && chopProp) {
        chopProp(target);
        if (window.COMBAT_VFX && window.COMBAT_VFX.spawnSlash) {
          window.COMBAT_VFX.spawnSlash(hero.gx, hero.gy, state.aimAngle, { weaponId: item.id, attackKind: 'axe', step: state.swingDir > 0 ? 0 : 1 });
        }
      } else if (window.BOSS_SYSTEM && window.BOSS_SYSTEM.performAttack) {
        window.BOSS_SYSTEM.performAttack(zone, hero, state.aimAngle, { dmgMul: 0.75, weaponId: item.id, attackKind: 'axe' });
      }
      return true;
    }

    // 3) PICKAXE: Mine Stone / Ore / Crystal / Crate in aim cone; fallback pickaxe strike (0.70x)!
    if (item.kind === 'pickaxe') {
      const target = findChoppableInAim(zone, hero, state.aimAngle, isOreOrRockProp, 4.4)
        || findChoppableInAim(zone, hero, state.aimAngle, null, 3.8);
      if (target && chopProp) {
        chopProp(target);
        if (window.COMBAT_VFX && window.COMBAT_VFX.spawnSlash) {
          window.COMBAT_VFX.spawnSlash(hero.gx, hero.gy, state.aimAngle, { weaponId: item.id, attackKind: 'pickaxe', step: 0 });
        }
      } else if (window.BOSS_SYSTEM && window.BOSS_SYSTEM.performAttack) {
        window.BOSS_SYSTEM.performAttack(zone, hero, state.aimAngle, { dmgMul: 0.70, weaponId: item.id, attackKind: 'pickaxe' });
      }
      return true;
    }

    // 4) BARE HAND: Break nearby Bush, or clean air-jab punch (0.55x — ZERO fire!)
    const bush = findChoppableInAim(zone, hero, state.aimAngle, (p) => !!p.isBush, 3.8);
    if (bush && chopProp) {
      chopProp(bush);
    } else if (window.BOSS_SYSTEM && window.BOSS_SYSTEM.performAttack) {
      window.BOSS_SYSTEM.performAttack(zone, hero, state.aimAngle, { dmgMul: 0.55, weaponId: null, attackKind: 'bare' });
    }
    return true;
  }

  // =========================================================================
  // 5. RENDER AIM RETICLE + HELD ITEM DIRECTLY IN HERO'S HAND + SPARKLES
  // =========================================================================
  function renderAimReticle(ctx, wx, groundY, heroScale, now) {
    const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
    const item = getActiveItem(inv);
    if (!state.hasMouse || item.kind === 'bare' || item.kind === 'consumable') return;

    const r = 18 * heroScale;
    const ang = state.aimScreenAng;
    const tx = Math.round(wx + Math.cos(ang) * r);
    const ty = Math.round(groundY - 2 + Math.sin(ang) * (r * 0.52));

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 224, 130, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.ellipse(Math.round(wx), Math.round(groundY - 1), r, r * 0.52, 0, ang - 0.55, ang + 0.55);
    ctx.stroke();

    // Crisp directional aim tick pointing toward cursor
    ctx.fillStyle = '#141024';
    ctx.beginPath(); ctx.arc(tx, ty, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = item.kind === 'weapon' ? '#ffe082' : '#7ce8ff';
    ctx.beginPath(); ctx.arc(tx, ty, 2.0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function renderHeldItem(ctx, hero, wx, groundY, heroScale, now) {
    const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
    const item = getActiveItem(inv);
    if (!item || !item.img || item.kind === 'bare') return;

    const dir = hero.isoDir || (hero.facingLeft ? 'sw' : 'se');
    const isLeft = (dir === 'sw' || dir === 'nw');
    const handSide = isLeft ? -1 : 1;
    const walkBob = hero.moving ? Math.sin((hero.animT || 0) * Math.PI * 0.5) * 1.6 : Math.sin(now * 0.0045) * 0.6;

    // Hand anchor relative to Hero's feet (scaled by heroScale!)
    const handX = wx + handSide * 8 * heroScale;
    const handY = groundY - 14 * heroScale + walkBob * heroScale;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.translate(Math.round(handX), Math.round(handY));
    ctx.scale(heroScale, heroScale);

    if (item.kind === 'consumable') {
      // Held food/potion gently bounces up toward Hero when used
      const useProg = state.useAnimT > 0 ? Math.sin((state.useAnimT / state.useAnimDur) * Math.PI) : 0;
      const drawSz = 16;
      ctx.translate(0, -useProg * 7);
      ctx.drawImage(item.img, -drawSz / 2, -drawSz / 2 - 1, drawSz, drawSz);
    } else {
      // Weapon / Axe / Pickaxe: combat grip angle + smooth swing arc on Left-Click!
      let rot = isLeft ? (-Math.PI * 0.62) : (-Math.PI * 0.18);
      if (state.hasMouse) {
        const aimBias = Math.max(-0.45, Math.min(0.45, Math.sin(state.aimScreenAng) * 0.35));
        rot += aimBias;
      }
      if (state.swingT > 0) {
        const p = 1 - (state.swingT / state.swingDur); // 0 -> 1
        const ease = 1 - Math.pow(1 - p, 2);
        const sweep = (-1.15 + ease * 2.30) * state.swingDir;
        rot = state.swingAimAng + sweep;
      }
      ctx.rotate(rot);
      if (isLeft && state.swingT <= 0) ctx.scale(1, -1);
      const drawSz = item.kind === 'weapon' ? 23 : 21;
      ctx.drawImage(item.img, -4, -drawSz + 5, drawSz, drawSz);
    }
    ctx.restore();
  }

  function renderEffects(ctx) {
    if (!state.particles.length && !state.floatTexts.length) return;
    ctx.save();
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.col;
      ctx.fillRect(Math.round(p.wx - p.sz / 2), Math.round(p.wy - p.sz / 2), Math.ceil(p.sz), Math.ceil(p.sz));
    }
    ctx.globalAlpha = 1;
    ctx.font = '900 11px Consolas, monospace';
    ctx.textAlign = 'center';
    for (const ft of state.floatTexts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, ft.life * 1.4));
      ctx.fillStyle = '#141024';
      ctx.fillText(ft.text, Math.round(ft.wx + 1), Math.round(ft.wy + 1));
      ctx.fillStyle = ft.col;
      ctx.fillText(ft.text, Math.round(ft.wx), Math.round(ft.wy));
    }
    ctx.restore();
  }

  window.HELD_ITEM_ACTION = {
    state,
    CONSUMABLE_STATS,
    getActiveItem,
    getHotbarSlots,
    setActiveSlot,
    setHeldItem,
    updateAimFromWorld,
    update,
    handleLeftClick,
    renderAimReticle,
    renderHeldItem,
    renderEffects,
    refreshBar,
    registerHooks(h) { state.hooks = Object.assign(state.hooks, h || {}); }
  };
})();
