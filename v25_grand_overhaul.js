(() => {
  'use strict';

  /**
   * ISO PLAYGROUND v26 — ROYAL OVERHAUL ENGINE (v25_grand_overhaul.js)
   * - Dedicated Reforge / Tẩy Dòng Modal ([G] or Open Forge)
   * - Dynamic Hunting Bounty Board ([N] or Bounty Board)
   * - Interactive Shrine / Fountain / Wishing Well / Moon-Well / Solar Obelisk Blessings ([F])
   * - Action-RPG Style Rank & Combo DPS Meter (D -> SSS) + Delayed Boss HP Trail
   * - Cinematic Zone Entry Title Banner + Clean Quick-Access Dock ([G] / [N])
   * (All floating pets permanently removed in v26!)
   */

  const STORAGE_KEY = 'iso_v25_overhaul_v1';

  const DEFAULT_BOUNTIES = [
    { id: 'b_slay8',   title: 'Quét Sạch Rừng Sâu',     desc: 'Tiêu diệt 8 quái vật bất kỳ',         kind: 'kill',   goal: 8,  prog: 0, gold: 450,  item: 'upgrade_stone', qty: 2, claimed: false },
    { id: 'b_elite1',  title: 'Thợ Săn Tinh Anh',       desc: 'Hạ 2 Quái Tinh Anh hoặc Biến Dị',     kind: 'elite',  goal: 2,  prog: 0, gold: 900,  item: 'starlight_dust',qty: 3, claimed: false },
    { id: 'b_wave3',   title: 'Chiến Binh Đấu Trường',  desc: 'Đạt Wave 3 tại Tượng Đấu Trường',     kind: 'wave',   goal: 3,  prog: 0, gold: 1200, item: 'upgrade_stone', qty: 4, claimed: false }
  ];

  const SHRINE_KEYS = new Set([
    'meadow_wishing_well', 'meadow_royal_fountain', 'woods_moonwell_shrine',
    'desert_oasis_bathhouse', 'desert_solar_obelisk', 'woods_spirit_archway'
  ]);

  const INTERACTIVE_PROPS = {
    prop_bounty_board:    { action: 'bounty',   label: '[F] 📜 Mở Bảng Truy Nã [N]',       col: '#ffe082' },
    prop_open_forge:      { action: 'reforge',  label: '[F] ⚒ Lò Rèn Tẩy Dòng Vũ Khí [G]', col: '#ffae42' },
    prop_teleport_gazebo: { action: 'teleport', label: '[F] 🌀 Đài Dịch Chuyển [Tab]',      col: '#5ef2ff' },
    prop_arena_statue:    { action: 'arena',    label: '[F] 🏟️ Tượng Đấu Trường Vô Tận',    col: '#ffd166' },
    prop_merchant_wagon:  { action: 'merchant', label: '[F] 🟣 Xe Ngựa Thương Nhân Du Hành',col: '#d99bff' }
  };

  const state = {
    bounties: DEFAULT_BOUNTIES.map((b) => ({ ...b })),
    blessing: { name: '', timer: 0, atkMul: 1.0, speedMul: 1.0 },
    combo: { hits: 0, dmg: 0, timer: 0, maxT: 4.5 },
    lastBiome: '',
    zoneBannerT: 0,
    modalMode: null,
    hooks: {}
  };

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (Array.isArray(d.bounties) && d.bounties.length === 3) state.bounties = d.bounties;
    } catch (_) {}
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ bounties: state.bounties }));
    } catch (_) {}
  }

  function fmtNum(n) {
    if (window.BOSS_SYSTEM && window.BOSS_SYSTEM.formatCompact) return window.BOSS_SYSTEM.formatCompact(n);
    return String(Math.round(n || 0));
  }

  function getBlessingStats() {
    const bAtk = state.blessing.timer > 0 ? state.blessing.atkMul : 1.0;
    const bSpd = state.blessing.timer > 0 ? state.blessing.speedMul : 1.0;
    return { atkMul: bAtk, speedMul: bSpd, goldMul: 1.0, expMul: 1.0, crit: 0, hpRegen: 0, mpRegen: 0, bossMul: 1.0 };
  }

  // =========================================================================
  // 1. CINEMATIC ZONE BANNER, QUICK DOCK, COMBO METER & BLESSING PILL
  // =========================================================================
  function isEn() { return !!(window.I18N && window.I18N.getLang && window.I18N.getLang() === 'en'); }
  function tr(vi, en) { return isEn() ? en : vi; }

  function refreshQuickDockLang() {
    const r = document.querySelector('#v25-qb-reforge .v25-qlabel');
    const b = document.querySelector('#v25-qb-bounty .v25-qlabel');
    const rb = document.getElementById('v25-qb-reforge');
    const bb = document.getElementById('v25-qb-bounty');
    if (r) r.textContent = tr('Tẩy Dòng', 'Reforge');
    if (b) b.textContent = tr('Truy Nã', 'Bounty');
    if (rb) rb.title = tr('Lò Rèn Tẩy Dòng Vũ Khí [G]', 'Weapon Reforge Anvil [G]');
    if (bb) bb.title = tr('Bảng Truy Nã & Hợp Đồng Săn [N]', 'Bounty Hunting Board [N]');
  }

  function ensureHudElements() {
    if (!document.getElementById('v25-zone-banner')) {
      const zb = document.createElement('div');
      zb.id = 'v25-zone-banner';
      zb.innerHTML = `<div class="v25-zb-line"></div><div class="v25-zb-title" id="v25-zb-title">CENTRAL MEADOW</div><div class="v25-zb-sub" id="v25-zb-sub">THẢO NGUYÊN HOÀNG GIA</div><div class="v25-zb-line"></div>`;
      document.body.appendChild(zb);
    }
    if (!document.getElementById('v25-combo-hud')) {
      const ch = document.createElement('div');
      ch.id = 'v25-combo-hud';
      ch.innerHTML = `<div class="v25-combo-rank" id="v25-c-rank">S</div><div class="v25-combo-hits" id="v25-c-hits">12 HITS</div><div class="v25-combo-dmg" id="v25-c-dmg">14.2K DMG</div><div class="v25-combo-bar"><div class="v25-combo-fill" id="v25-c-fill" style="width:100%"></div></div>`;
      document.body.appendChild(ch);
    }
    if (!document.getElementById('v25-blessing-pill')) {
      const bp = document.createElement('div');
      bp.id = 'v25-blessing-pill';
      document.body.appendChild(bp);
    }
    if (!document.getElementById('v25-quick-dock')) {
      const qd = document.createElement('div');
      qd.id = 'v25-quick-dock';
      qd.innerHTML = `
        <button class="v25-qbtn" id="v25-qb-reforge" title="Lò Rèn Tẩy Dòng Vũ Khí [G]">
          <span class="qk">G</span>
          <img class="rpg-ui-ico" src="assets/ui/ui_reforge.png?v=34" alt="Tẩy Dòng" />
          <span class="v25-qlabel">Tẩy Dòng</span>
        </button>
        <button class="v25-qbtn" id="v25-qb-bounty" title="Bảng Truy Nã & Hợp Đồng Săn [N]">
          <span class="qk">N</span>
          <img class="rpg-ui-ico" src="assets/ui/ui_bounty.png?v=34" alt="Truy Nã" />
          <span class="v25-qlabel">Truy Nã</span>
        </button>
      `;
      document.body.appendChild(qd);
      qd.querySelector('#v25-qb-reforge').onclick = () => openModal('reforge');
      qd.querySelector('#v25-qb-bounty').onclick = () => openModal('bounty');
      refreshQuickDockLang();
    }
  }

  function showZoneBanner(title, sub) {
    ensureHudElements();
    const el = document.getElementById('v25-zone-banner');
    el.querySelector('#v25-zb-title').textContent = title;
    el.querySelector('#v25-zb-sub').textContent = sub;
    el.classList.add('show');
    state.zoneBannerT = 3.2;
  }

  function onDealDamage(dmg) {
    if (!dmg || dmg <= 0) return;
    state.combo.hits++;
    state.combo.dmg += dmg;
    state.combo.timer = state.combo.maxT;
    updateComboDom();
  }

  function getStyleRank(hits) {
    if (hits >= 45) return { r: 'SSS', col: '#ff4d8d' };
    if (hits >= 30) return { r: 'SS',  col: '#ff9e00' };
    if (hits >= 20) return { r: 'S',   col: '#ffd166' };
    if (hits >= 12) return { r: 'A',   col: '#c77dff' };
    if (hits >= 6)  return { r: 'B',   col: '#5ef2ff' };
    if (hits >= 3)  return { r: 'C',   col: '#6ef28a' };
    return { r: 'D', col: '#cbd5e1' };
  }

  function updateComboDom() {
    ensureHudElements();
    const el = document.getElementById('v25-combo-hud');
    if (state.combo.hits < 2 || state.combo.timer <= 0) {
      el.classList.remove('show');
      return;
    }
    const sr = getStyleRank(state.combo.hits);
    const rkEl = el.querySelector('#v25-c-rank');
    rkEl.textContent = sr.r;
    rkEl.style.color = sr.col;
    el.querySelector('#v25-c-hits').textContent = `${state.combo.hits} HITS`;
    el.querySelector('#v25-c-dmg').textContent = `${fmtNum(state.combo.dmg)} DMG`;
    el.querySelector('#v25-c-fill').style.width = `${Math.max(0, (state.combo.timer / state.combo.maxT) * 100).toFixed(1)}%`;
    el.classList.add('show');
  }

  function onMonsterKilled(m) {
    for (const b of state.bounties) {
      if (b.claimed) continue;
      if (b.kind === 'kill') b.prog = Math.min(b.goal, b.prog + 1);
      if (b.kind === 'elite' && m && (m.mutantType || (m.def && m.def.isElite))) b.prog = Math.min(b.goal, b.prog + 1);
    }
    save();
  }

  function grantBlessing(name) {
    state.blessing = { name, timer: 180, atkMul: 1.25, speedMul: 1.18 };
    if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.state) {
      window.SURVIVAL_REBUILD.state.hp = window.SURVIVAL_REBUILD.getMaxHp();
      window.SURVIVAL_REBUILD.state.stamina = window.SURVIVAL_REBUILD.getMaxStamina ? window.SURVIVAL_REBUILD.getMaxStamina() : 100;
      window.SURVIVAL_REBUILD.state.energy = 100;
      window.SURVIVAL_REBUILD.refreshHud(true);
    }
    if (window.HERO_SKILLS && window.HERO_SKILLS.state) {
      window.HERO_SKILLS.state.mana = window.HERO_SKILLS.getMaxMana ? window.HERO_SKILLS.getMaxMana() : 100;
    }
    if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
    if (state.hooks.showToast) {
      state.hooks.showToast(`✨ Phước Lành: ${name}`, 'Hồi đầy 100% HP/MP +25% Sát Thương & +18% Tốc Độ (3 phút)!');
    }
  }

  // =========================================================================
  // 2. ROYAL MODALS (REFORGE [G], BOUNTY BOARD [N])
  // =========================================================================
  function ensureModalEl() {
    let el = document.getElementById('v25-modal-overlay');
    if (!el) {
      el = document.createElement('div');
      el.id = 'v25-modal-overlay';
      el.addEventListener('mousedown', (e) => { if (e.target === el) closeModal(); });
      document.body.appendChild(el);
    }
    return el;
  }

  function closeModal() {
    state.modalMode = null;
    const el = document.getElementById('v25-modal-overlay');
    if (el) el.classList.remove('open');
  }

  function openModal(mode) {
    if (mode !== 'reforge' && mode !== 'bounty') return;
    state.modalMode = mode;
    renderModal();
    ensureModalEl().classList.add('open');
    if (window.AudioSFX) window.AudioSFX.play('ui_open');
  }

  function renderModal() {
    if (!state.modalMode) return;
    const el = ensureModalEl();
    const gold = (window.RPG_SYSTEMS && window.RPG_SYSTEMS.state) ? window.RPG_SYSTEMS.state.gold : 0;

    if (state.modalMode === 'reforge') {
      const held = (window.HOTBAR_SYSTEM && window.HOTBAR_SYSTEM.getActiveItem) ? window.HOTBAR_SYSTEM.getActiveItem() : null;
      const isWeap = held && held.id && held.kind === 'weapon';
      let bodyHtml = '';
      if (!isWeap) {
        bodyHtml = `<div style="padding:26px;text-align:center;color:#cbd5e1;">${tr('Hãy cầm một <b>Vũ Khí</b> trên thanh Hotbar [1–8] trước khi Tẩy Dòng!', 'Equip a <b>Weapon</b> on your Hotbar [1–8] before Reforging!')}</div>`;
      } else {
        const v24 = window.V24_SYSTEMS;
        const roll = v24 ? v24.getWeaponRoll(held.id) : { rarity: 'common', subs: [] };
        const rar = v24 ? v24.getRarityMeta(roll.rarity) : { id: 'common', vi: 'Thường', en: 'Common', col: '#d8dce6', mul: 1 };
        const rarLbl = isEn() ? (rar.en || rar.id.toUpperCase()) : rar.vi;
        const subMap = {};
        if (v24 && v24.SUBSTAT_POOL) v24.SUBSTAT_POOL.forEach((s) => { subMap[s.key] = s; });
        const subsHtml = (roll.subs || []).map((s) => {
          const meta = subMap[s.key] || { vi: s.key, en: s.key, unit: '%' };
          return `<div class="v25-rf-sub">✦ <b>+${s.val}${meta.unit}</b> ${isEn() ? (meta.en || meta.vi) : meta.vi}</div>`;
        }).join('');
        bodyHtml = `
          <div class="v25-reforge-stage v24-rarity-${rar.id}">
            <div class="v25-rf-icon v24-rarity-${rar.id}">${held.file ? `<img src="${held.file}" alt=""/>` : '⚔️'}</div>
            <div style="flex:1;">
              <div style="font-size:16px;font-weight:900;color:${rar.col};">${held.name}</div>
              <div style="font-size:12px;margin-top:2px;color:${rar.col};">${tr('Phẩm chất', 'Rarity')}: <b>${rarLbl} (×${rar.mul.toFixed(2)} ATK)</b></div>
              <div style="margin-top:6px;">${subsHtml || `<div class="v25-rf-sub">${tr('Chưa có dòng phụ', 'No bonus stats yet')}</div>`}</div>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px;">
            <button class="v25-act-btn" id="v25-do-rf">⚒ ${tr('Tẩy Dòng Thường (250 G)', 'Standard Reforge (250 G)')}</button>
            <button class="v25-act-btn" id="v25-do-rf-gold" style="border-color:#c77dff;background:linear-gradient(180deg,#4c1d73,#280e42);">✨ ${tr('Tẩy Hoàng Kim (1,200 G • May Mắn Cao)', 'Golden Reforge (1,200 G • High Luck)')}</button>
          </div>
        `;
      }
      el.innerHTML = `<div class="v25-modal-card">
        <div class="v25-m-head"><span>⚒ ${tr('ĐE RÈN TẨY DÒNG VŨ KHÍ [G]', 'WEAPON REFORGE ANVIL [G]')} • 🪙 ${fmtNum(gold)} G</span><button class="v25-m-close" id="v25-mc">✕</button></div>
        <div class="v25-m-body">${bodyHtml}</div>
      </div>`;
      el.querySelector('#v25-mc').onclick = closeModal;
      const b1 = el.querySelector('#v25-do-rf');
      if (b1 && isWeap && window.V24_SYSTEMS) {
        b1.onclick = () => {
          const res = window.V24_SYSTEMS.reforgeWeapon(held.id);
          if (!res.ok && state.hooks.showToast) state.hooks.showToast('⚒ Không đủ Gold', res.reason);
          renderModal();
        };
      }
      const b2 = el.querySelector('#v25-do-rf-gold');
      if (b2 && isWeap && window.V24_SYSTEMS) {
        b2.onclick = () => {
          if (!window.RPG_SYSTEMS || window.RPG_SYSTEMS.state.gold < 1200) {
            if (state.hooks.showToast) state.hooks.showToast('✨ Cần 1,200 Gold', 'Hãy săn thêm quái hoặc nhận thưởng Bảng Truy Nã [N]!');
            return;
          }
          window.RPG_SYSTEMS.state.gold -= 1200;
          window.RPG_SYSTEMS.save();
          window.V24_SYSTEMS.rollWeapon(held.id, 42);
          if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
          renderModal();
        };
      }
    } else if (state.modalMode === 'bounty') {
      const bw = (window.V24_SYSTEMS && window.V24_SYSTEMS.state) ? window.V24_SYSTEMS.state.bestWave : 0;
      for (const b of state.bounties) {
        if (b.kind === 'wave' && !b.claimed) b.prog = Math.min(b.goal, Math.max(b.prog, bw));
      }
      const rows = state.bounties.map((b, idx) => {
        const done = b.prog >= b.goal;
        const pct = Math.min(100, Math.round((b.prog / Math.max(1, b.goal)) * 100));
        return `<div class="v25-bounty-row">
          <div>
            <div style="font-weight:900;color:#ffe8ad;">📜 ${b.title}</div>
            <div style="font-size:11.5px;color:#cbd5e1;margin-top:2px;">${b.desc} (${b.prog}/${b.goal}) • ${tr('Thưởng', 'Reward')}: <b>+${b.gold}G</b> &amp; ${b.qty}× ${b.item}</div>
            <div class="v25-bounty-bar"><div class="v25-bounty-fill" style="width:${pct}%"></div></div>
          </div>
          <button class="v25-act-btn ${b.claimed ? 'equipped' : (!done ? 'dim' : '')}" style="width:128px;" data-bclaim="${idx}">
            ${b.claimed ? tr('✓ Đã Nhận', '✓ Claimed') : (done ? tr('🎁 Nhận Thưởng', '🎁 Claim') : tr('Đang Làm', 'In Progress'))}
          </button>
        </div>`;
      }).join('');
      el.innerHTML = `<div class="v25-modal-card">
        <div class="v25-m-head"><span>📜 ${tr('BẢNG TRUY NÃ & HỢP ĐỒNG SĂN [N]', 'BOUNTY HUNTING BOARD [N]')}</span><button class="v25-m-close" id="v25-mc">✕</button></div>
        <div class="v25-m-body">
          ${rows}
          <button class="v25-act-btn" id="v25-bounty-reset" style="margin-top:6px;">🔄 ${tr('Làm Mới Hợp Đồng Mới', 'Refresh Contracts')}</button>
        </div>
      </div>`;
      el.querySelector('#v25-mc').onclick = closeModal;
      el.querySelectorAll('[data-bclaim]').forEach((btn) => {
        btn.onclick = () => {
          const b = state.bounties[Number(btn.dataset.bclaim)];
          if (!b || b.claimed || b.prog < b.goal) return;
          b.claimed = true;
          if (window.RPG_SYSTEMS) window.RPG_SYSTEMS.addGold(b.gold);
          if (state.hooks.addItem) state.hooks.addItem(b.item, b.qty);
          if (window.LEVEL_SYSTEM) window.LEVEL_SYSTEM.addExp(b.gold);
          if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
          save();
          renderModal();
        };
      });
      const rBtn = el.querySelector('#v25-bounty-reset');
      if (rBtn) {
        rBtn.onclick = () => {
          state.bounties = DEFAULT_BOUNTIES.map((b) => ({ ...b, prog: 0, claimed: false }));
          save();
          renderModal();
        };
      }
    }
  }

  // =========================================================================
  // 3. INTERACTIVE TOWN CENTERPIECES & SHRINES
  // =========================================================================
  function findNearbyV25Prop(zone, hero) {
    if (!zone || !hero || !zone.propChunks || zone.isInterior || zone.isCave) return null;
    const zc = zone.chunkCount || Math.ceil((zone.size || 640) / 16);
    const cx0 = Math.max(0, Math.floor(hero.gx / 16) - 1);
    const cx1 = Math.min(zc - 1, Math.floor(hero.gx / 16) + 1);
    const cy0 = Math.max(0, Math.floor(hero.gy / 16) - 1);
    const cy1 = Math.min(zc - 1, Math.floor(hero.gy / 16) + 1);
    let best = null, bestD = 7.2;
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cy = cy0; cy <= cy1; cy++) {
        const ch = zone.propChunks[cx * zc + cy];
        if (!ch) continue;
        for (const p of ch) {
          const k = p && (p.buildingKey || p.meadowKey);
          if (!k) continue;
          if (!INTERACTIVE_PROPS[k] && !SHRINE_KEYS.has(k)) continue;
          const d = Math.hypot(hero.gx - p.gx, hero.gy - p.gy);
          if (d < bestD) { bestD = d; best = { prop: p, key: k, dist: d }; }
        }
      }
    }
    return best;
  }

  function handleInteract(zone, hero) {
    const hit = findNearbyV25Prop(zone, hero);
    if (!hit) return false;
    const k = hit.key;
    if (SHRINE_KEYS.has(k)) {
      const names = {
        meadow_wishing_well: 'Giếng Ước Thảo Nguyên',
        meadow_royal_fountain: 'Đài Phun Nước Hoàng Gia',
        woods_moonwell_shrine: 'Giếng Ánh Trăng Rừng Ngọc',
        desert_oasis_bathhouse: 'Hồ Tắm Ốc Đảo Hoàng Gia',
        desert_solar_obelisk: 'Đài Dương Thạch Mặt Trời',
        woods_spirit_archway: 'Cổng Cổ Thụ Thần'
      };
      grantBlessing(names[k] || 'Thánh Đài');
      return true;
    }
    const cfg = INTERACTIVE_PROPS[k];
    if (!cfg) return false;
    if (cfg.action === 'bounty') { openModal('bounty'); return true; }
    if (cfg.action === 'reforge') { openModal('reforge'); return true; }
    if (cfg.action === 'teleport') {
      if (window.FULLMAP_SYSTEM && window.FULLMAP_SYSTEM.openModal) window.FULLMAP_SYSTEM.openModal();
      return true;
    }
    if (cfg.action === 'arena' && window.V24_SYSTEMS) {
      if (!window.V24_SYSTEMS.state.arena.active) window.V24_SYSTEMS.startArena(zone, hero);
      else window.V24_SYSTEMS.stopArena();
      return true;
    }
    if (cfg.action === 'merchant' && window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.openWanderingMerchant) {
      window.ADVENTURE_WORLD.openWanderingMerchant(zone.regionKey || zone.key || 'MEADOW');
      return true;
    }
    return false;
  }

  // =========================================================================
  // 4. UPDATE & WORLD-SPACE PROMPTS (NO FLOATING PETS!)
  // =========================================================================
  let _v25Dom = null, _v25LastInZone = null, _v25LastBlessSec = -1, _v25LastBhW = '', _v25ComboDomT = 0;
  function update(dt, zone, hero, inZone) {
    if (!_v25Dom) {
      ensureHudElements();
      _v25Dom = {
        qd: document.getElementById('v25-quick-dock'),
        zb: document.getElementById('v25-zone-banner'),
        bp: document.getElementById('v25-blessing-pill'),
        bhFill: null, bhTrail: null
      };
    }
    const iz = !!inZone;
    if (iz !== _v25LastInZone) {
      _v25LastInZone = iz;
      if (_v25Dom.qd) _v25Dom.qd.classList.toggle('visible', iz);
    }

    if (state.zoneBannerT > 0) {
      state.zoneBannerT -= dt;
      if (state.zoneBannerT <= 0 && _v25Dom.zb) _v25Dom.zb.classList.remove('show');
    }

    if (state.combo.timer > 0) {
      state.combo.timer -= dt;
      _v25ComboDomT += dt;
      if (state.combo.timer <= 0) {
        state.combo.hits = 0; state.combo.dmg = 0; _v25ComboDomT = 0;
        updateComboDom();
      } else if (_v25ComboDomT >= 0.08) {
        _v25ComboDomT = 0;
        updateComboDom();
      }
    }

    if (state.blessing.timer > 0) {
      state.blessing.timer = Math.max(0, state.blessing.timer - dt);
      const sec = Math.ceil(state.blessing.timer);
      if (_v25Dom.bp && sec !== _v25LastBlessSec) {
        _v25LastBlessSec = sec;
        if (sec > 0) {
          _v25Dom.bp.textContent = `✨ ${state.blessing.name} (+25% ATK • +18% SPD) • ⏳ ${sec}s`;
          _v25Dom.bp.classList.add('visible');
        } else {
          _v25Dom.bp.classList.remove('visible');
        }
      }
    }

    if (!_v25Dom.bhFill || !_v25Dom.bhFill.isConnected) {
      _v25Dom.bhFill = document.getElementById('bh-fill');
      _v25Dom.bhTrail = null;
    }
    if (_v25Dom.bhFill && _v25Dom.bhFill.parentElement) {
      if (!_v25Dom.bhTrail || !_v25Dom.bhTrail.isConnected) {
        _v25Dom.bhTrail = document.getElementById('bh-trail');
        if (!_v25Dom.bhTrail) {
          _v25Dom.bhTrail = document.createElement('div');
          _v25Dom.bhTrail.id = 'bh-trail';
          _v25Dom.bhTrail.className = 'bh-trail';
          _v25Dom.bhFill.parentElement.insertBefore(_v25Dom.bhTrail, _v25Dom.bhFill);
        }
      }
      const nw = _v25Dom.bhFill.style.width || '100%';
      if (nw !== _v25LastBhW) { _v25LastBhW = nw; _v25Dom.bhTrail.style.width = nw; }
    }

    if (!inZone || !zone || !hero) return;

    const rk = zone.regionKey || zone.key || 'MEADOW';
    if (!zone.isInterior && !zone.isCave && rk !== state.lastBiome) {
      state.lastBiome = rk;
      const bNames = {
        MEADOW:  ['CENTRAL MEADOW', 'THẢO NGUYÊN HOÀNG GIA • THỊ TRẤN ĐỒNG HỒ'],
        WOODS:   ['EMERALD WOODS',  'ĐẠI NGÀN RỪNG NGỌC • THÁNH ĐỊA CỔ THỤ'],
        PYRAMID: ['SUNKEN PYRAMID', 'ĐẾ CHẾ SA MẠC • ỐC ĐẢO HOÀNG KIM']
      };
      const pair = bNames[rk] || [rk, 'ISO PLAYGROUND v26'];
      showZoneBanner(pair[0], pair[1]);
    }
  }

  function renderWorld(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (!zone || !hero) return;
    const hit = findNearbyV25Prop(zone, hero);
    if (hit) {
      const p = hit.prop;
      const w = gridToWorld(p.gx, p.gy);
      const gy = getGroundScreenY(p.gx, p.gy, LAND_ELEV, 0);
      const cfg = INTERACTIVE_PROPS[hit.key];
      const lbl = cfg ? cfg.label : '[F] ✨ Nhận Phước Lành Thánh Đài (+25% ATK)';
      const col = cfg ? cfg.col : '#7ce8ff';
      const by = Math.round(gy - 115 + Math.sin(now * 0.007) * 3);
      ctx.save();
      ctx.font = '900 10.5px Consolas, monospace';
      ctx.textAlign = 'center';
      const tw = Math.ceil(ctx.measureText(lbl).width) + 16;
      ctx.fillStyle = 'rgba(12, 10, 22, 0.92)';
      ctx.fillRect(Math.round(w.wx - tw / 2), by - 11, tw, 20);
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(Math.round(w.wx - tw / 2) + 0.5, by - 10.5, tw - 1, 19);
      ctx.fillStyle = col;
      ctx.fillText(lbl, Math.round(w.wx), by + 3);
      ctx.restore();
    }
  }

  // Hotkeys: [G] Reforge Anvil, [N] Bounty Board
  window.addEventListener('keydown', (e) => {
    const inInput = !!(e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA'));
    if (inInput) return;
    if (e.key === 'Escape' && state.modalMode) {
      closeModal();
      return;
    }
    const k = e.key.toLowerCase();
    if (!document.body.classList.contains('in-zone')) return;
    if (k === 'g') { e.preventDefault(); state.modalMode === 'reforge' ? closeModal() : openModal('reforge'); }
    else if (k === 'n') { e.preventDefault(); state.modalMode === 'bounty' ? closeModal() : openModal('bounty'); }
  });

  load();

  if (window.I18N && window.I18N.onChange) {
    window.I18N.onChange(() => {
      refreshQuickDockLang();
      if (state.modalMode) renderModal();
    });
  }

  window.V25_OVERHAUL = {
    state,
    getBlessingStats,
    getPetStats: getBlessingStats,
    showZoneBanner,
    onDealDamage,
    onMonsterKilled,
    grantBlessing,
    openModal,
    closeModal,
    isOpen: () => !!state.modalMode,
    handleInteract,
    update,
    renderWorld,
    registerHooks(h) { state.hooks = Object.assign(state.hooks, h || {}); }
  };
})();
