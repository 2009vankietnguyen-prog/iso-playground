(() => {
  'use strict';

  /**
   * ISO PLAYGROUND v25 — GRAND SURPRISE OVERHAUL ENGINE (v25_grand_overhaul.js)
   * 1. 6 Floating Pet Companions ([P] or Pet House): smooth spring orbit, elemental aura & real stat buffs!
   * 2. Dedicated Reforge / Tẩy Dòng Modal ([G] or Open Forge): 5-tier rarity roll + 1-3 substats + Đá Cường Hóa premium roll!
   * 3. Dynamic Hunting Bounty Board ([N] or Bounty Board): 3 rotating contracts with instant rewards!
   * 4. Interactive Shrine / Fountain / Wishing Well / Moon-Well / Solar Obelisk Blessings ([F]): 180s buff!
   * 5. Action-RPG Style Rank & Combo DPS Meter (D -> SSS) + Delayed Boss HP Trail!
   * 6. Cinematic Zone/District Entry Title Banner + Royal Quick-Access Side Dock!
   */

  const STORAGE_KEY = 'iso_v25_overhaul_v1';

  const PETS = [
    {
      id: 'pet_adventure_pup', name: 'Cún Con Thám Hiểm', price: 0,
      col: '#ffd166', buffText: '+18% EXP • +10% Vàng • Tự nhặt Mảnh Sao',
      stats: { atkMul: 1.05, speedMul: 1.06, goldMul: 1.10, expMul: 1.18, crit: 0.02, hpRegen: 1.5, bossMul: 1.0 }
    },
    {
      id: 'pet_wind_golem', name: 'Tiểu Golem Cối Xay', price: 600,
      col: '#5ef2ff', buffText: '+15% Tốc Độ • +8% ATK • Gió lướt cực mượt',
      stats: { atkMul: 1.08, speedMul: 1.15, goldMul: 1.0, expMul: 1.05, crit: 0.04, hpRegen: 1.0, bossMul: 1.0 }
    },
    {
      id: 'pet_emerald_dragon', name: 'Rồng Tiên Rừng Ngọc', price: 1500,
      col: '#52ff9a', buffText: '+18% ATK • Hồi +4 HP/giây • +5% Chí Mạng',
      stats: { atkMul: 1.18, speedMul: 1.06, goldMul: 1.0, expMul: 1.08, crit: 0.05, hpRegen: 4.0, bossMul: 1.08 }
    },
    {
      id: 'pet_golden_scarab', name: 'Bọ Hung Hoàng Kim', price: 2400,
      col: '#ffbe0b', buffText: '+40% Vàng • +20% May Mắn • +12% ATK',
      stats: { atkMul: 1.12, speedMul: 1.05, goldMul: 1.40, expMul: 1.12, crit: 0.04, hpRegen: 1.5, bossMul: 1.05 }
    },
    {
      id: 'pet_frost_owl', name: 'Cú Tuyết Pha Lê', price: 3200,
      col: '#8cf2ff', buffText: '+14% Chí Mạng • Hồi +3 MP/giây • +16% ATK',
      stats: { atkMul: 1.16, speedMul: 1.08, goldMul: 1.05, expMul: 1.10, crit: 0.14, hpRegen: 2.0, mpRegen: 3.0, bossMul: 1.10 }
    },
    {
      id: 'pet_aeternus_orb', name: 'Tinh Cầu Aeternus', price: 6500,
      col: '#c77dff', buffText: '+28% Toàn Bộ ATK • +22% Diệt Boss • +10% Crit',
      stats: { atkMul: 1.28, speedMul: 1.12, goldMul: 1.25, expMul: 1.25, crit: 0.10, hpRegen: 3.5, mpRegen: 2.5, bossMul: 1.22 }
    }
  ];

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
    prop_pet_house:       { action: 'pets',     label: '[F] 🐾 Nhà Tinh Linh Đồng Hành [P]',col: '#7ce8ff' },
    prop_open_forge:      { action: 'reforge',  label: '[F] ⚒ Lò Rèn Tẩy Dòng Vũ Khí [G]', col: '#ffae42' },
    prop_teleport_gazebo: { action: 'teleport', label: '[F] 🌀 Đài Dịch Chuyển [Tab]',      col: '#5ef2ff' },
    prop_arena_statue:    { action: 'arena',    label: '[F] 🏟️ Tượng Đấu Trường Vô Tận',    col: '#ffd166' },
    prop_merchant_wagon:  { action: 'merchant', label: '[F] 🟣 Xe Ngựa Thương Nhân Du Hành',col: '#d99bff' }
  };

  const state = {
    ownedPets: { pet_adventure_pup: true },
    activePet: 'pet_adventure_pup',
    petPos: { gx: 320, gy: 320, init: false },
    bounties: DEFAULT_BOUNTIES.map((b) => ({ ...b })),
    blessing: { name: '', timer: 0, atkMul: 1.0, speedMul: 1.0 },
    combo: { hits: 0, dmg: 0, timer: 0, maxT: 4.5 },
    lastBiome: '',
    lastDistrict: '',
    zoneBannerT: 0,
    ambientMotes: [],
    modalMode: null,
    hooks: {}
  };

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.ownedPets) state.ownedPets = Object.assign({ pet_adventure_pup: true }, d.ownedPets);
      if (d.activePet && state.ownedPets[d.activePet]) state.activePet = d.activePet;
      if (Array.isArray(d.bounties) && d.bounties.length === 3) state.bounties = d.bounties;
    } catch (_) {}
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        ownedPets: state.ownedPets,
        activePet: state.activePet,
        bounties: state.bounties
      }));
    } catch (_) {}
  }

  function fmtNum(n) {
    if (window.BOSS_SYSTEM && window.BOSS_SYSTEM.formatCompact) return window.BOSS_SYSTEM.formatCompact(n);
    return String(Math.round(n || 0));
  }

  function getActivePetDef() {
    return PETS.find((p) => p.id === state.activePet) || PETS[0];
  }

  function getPetStats() {
    const p = getActivePetDef();
    const bAtk = state.blessing.timer > 0 ? state.blessing.atkMul : 1.0;
    const bSpd = state.blessing.timer > 0 ? state.blessing.speedMul : 1.0;
    return {
      atkMul: (p.stats.atkMul || 1.0) * bAtk,
      speedMul: (p.stats.speedMul || 1.0) * bSpd,
      goldMul: p.stats.goldMul || 1.0,
      expMul: p.stats.expMul || 1.0,
      crit: p.stats.crit || 0,
      hpRegen: p.stats.hpRegen || 0,
      mpRegen: p.stats.mpRegen || 0,
      bossMul: p.stats.bossMul || 1.0
    };
  }

  // =========================================================================
  // 1. CINEMATIC ZONE BANNER, QUICK DOCK, COMBO METER & BLESSING PILL
  // =========================================================================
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
        <button class="v25-qbtn" id="v25-qb-pet"><span class="qk">P</span>🐾 Tinh Linh</button>
        <button class="v25-qbtn" id="v25-qb-reforge"><span class="qk">G</span>⚒ Tẩy Dòng</button>
        <button class="v25-qbtn" id="v25-qb-bounty"><span class="qk">N</span>📜 Truy Nã</button>
      `;
      document.body.appendChild(qd);
      qd.querySelector('#v25-qb-pet').onclick = () => openModal('pets');
      qd.querySelector('#v25-qb-reforge').onclick = () => openModal('reforge');
      qd.querySelector('#v25-qb-bounty').onclick = () => openModal('bounty');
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
  // 2. ROYAL MODALS (PETS [P], REFORGE [G], BOUNTY BOARD [N])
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
    state.modalMode = mode;
    renderModal();
    ensureModalEl().classList.add('open');
    if (window.AudioSFX) window.AudioSFX.play('ui_open');
  }

  function renderModal() {
    if (!state.modalMode) return;
    const el = ensureModalEl();
    const gold = (window.RPG_SYSTEMS && window.RPG_SYSTEMS.state) ? window.RPG_SYSTEMS.state.gold : 0;

    if (state.modalMode === 'pets') {
      const cards = PETS.map((p) => {
        const owned = !!state.ownedPets[p.id];
        const eq = state.activePet === p.id;
        const canBuy = !owned && gold >= p.price;
        return `<div class="v25-pet-card ${eq ? 'equipped' : ''}">
          <img src="assets/pets/${p.id}.png?v=25" alt="${p.name}" />
          <div class="v25-pet-name">${p.name}</div>
          <div class="v25-pet-buff">${p.buffText}</div>
          <button class="v25-act-btn ${eq ? 'equipped' : (!owned && !canBuy ? 'dim' : '')}" data-pet="${p.id}">
            ${eq ? '✓ Đang Đồng Hành' : (owned ? 'Triệu Hồi' : `🪙 Mở Khóa (${p.price} G)`)}
          </button>
        </div>`;
      }).join('');
      el.innerHTML = `<div class="v25-modal-card">
        <div class="v25-m-head"><span>🐾 NHÀ TINH LINH ĐỒNG HÀNH [P] • 🪙 ${fmtNum(gold)} G</span><button class="v25-m-close" id="v25-mc">✕</button></div>
        <div class="v25-m-body"><div class="v25-pet-grid">${cards}</div></div>
      </div>`;
      el.querySelector('#v25-mc').onclick = closeModal;
      el.querySelectorAll('[data-pet]').forEach((btn) => {
        btn.onclick = () => {
          const pid = btn.dataset.pet;
          const def = PETS.find((x) => x.id === pid);
          if (!def) return;
          if (!state.ownedPets[pid]) {
            if (!window.RPG_SYSTEMS || window.RPG_SYSTEMS.state.gold < def.price) return;
            window.RPG_SYSTEMS.state.gold -= def.price;
            window.RPG_SYSTEMS.save();
            state.ownedPets[pid] = true;
            if (window.AudioSFX) window.AudioSFX.play('buy');
          }
          state.activePet = pid;
          save();
          if (state.hooks.showToast) state.hooks.showToast(`🐾 Triệu Hồi: ${def.name}`, def.buffText);
          renderModal();
        };
      });
    } else if (state.modalMode === 'reforge') {
      const held = (window.HOTBAR_SYSTEM && window.HOTBAR_SYSTEM.getActiveItem) ? window.HOTBAR_SYSTEM.getActiveItem() : null;
      const isWeap = held && held.id && held.kind === 'weapon';
      let bodyHtml = '';
      if (!isWeap) {
        bodyHtml = `<div style="padding:26px;text-align:center;color:#cbd5e1;">Hãy cầm một <b>Vũ Khí</b> trên thanh Hotbar [1–8] trước khi Tẩy Dòng (Reforge)!</div>`;
      } else {
        const v24 = window.V24_SYSTEMS;
        const roll = v24 ? v24.getWeaponRoll(held.id) : { rarity: 'common', subs: [] };
        const rar = v24 ? v24.getRarityMeta(roll.rarity) : { id: 'common', vi: 'Thường', col: '#d8dce6', mul: 1 };
        const subMap = {};
        if (v24 && v24.SUBSTAT_POOL) v24.SUBSTAT_POOL.forEach((s) => { subMap[s.key] = s; });
        const subsHtml = (roll.subs || []).map((s) => {
          const meta = subMap[s.key] || { vi: s.key, unit: '%' };
          return `<div class="v25-rf-sub">✦ <b>+${s.val}${meta.unit}</b> ${meta.vi}</div>`;
        }).join('');
        bodyHtml = `
          <div class="v25-reforge-stage v24-rarity-${rar.id}">
            <div class="v25-rf-icon v24-rarity-${rar.id}">${held.file ? `<img src="${held.file}" alt=""/>` : '⚔️'}</div>
            <div style="flex:1;">
              <div style="font-size:16px;font-weight:900;color:${rar.col};">${held.name}</div>
              <div style="font-size:12px;margin-top:2px;color:${rar.col};">Phẩm chất: <b>${rar.vi} (×${rar.mul.toFixed(2)} ATK)</b></div>
              <div style="margin-top:6px;">${subsHtml || '<div class="v25-rf-sub">Chưa có dòng phụ</div>'}</div>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px;">
            <button class="v25-act-btn" id="v25-do-rf">⚒ Tẩy Dòng Thường (250 G)</button>
            <button class="v25-act-btn" id="v25-do-rf-gold" style="border-color:#c77dff;background:linear-gradient(180deg,#4c1d73,#280e42);">✨ Tẩy Hoàng Kim (1,200 G • May Mắn Cao)</button>
          </div>
        `;
      }
      el.innerHTML = `<div class="v25-modal-card">
        <div class="v25-m-head"><span>⚒ ĐE RÈN TẨY DÒNG VŨ KHÍ [G] • 🪙 ${fmtNum(gold)} G</span><button class="v25-m-close" id="v25-mc">✕</button></div>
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
      // Sync Arena Wave bounty progress live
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
            <div style="font-size:11.5px;color:#cbd5e1;margin-top:2px;">${b.desc} (${b.prog}/${b.goal}) • Thưởng: <b>+${b.gold}G</b> &amp; ${b.qty}× ${b.item}</div>
            <div class="v25-bounty-bar"><div class="v25-bounty-fill" style="width:${pct}%"></div></div>
          </div>
          <button class="v25-act-btn ${b.claimed ? 'equipped' : (!done ? 'dim' : '')}" style="width:128px;" data-bclaim="${idx}">
            ${b.claimed ? '✓ Đã Nhận' : (done ? '🎁 Nhận Thưởng' : 'Đang Làm')}
          </button>
        </div>`;
      }).join('');
      el.innerHTML = `<div class="v25-modal-card">
        <div class="v25-m-head"><span>📜 BẢNG TRUY NÃ &amp; HỢP ĐỒNG SĂN [N]</span><button class="v25-m-close" id="v25-mc">✕</button></div>
        <div class="v25-m-body">
          ${rows}
          <button class="v25-act-btn" id="v25-bounty-reset" style="margin-top:6px;">🔄 Làm Mới Hợp Đồng Mới (Miễn phí khi hoàn thành hết)</button>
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
  // 3. FIND NEARBY INTERACTIVE v25 STRUCTURES & SHRINES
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
        woods_spirit_archway: 'Cổng Tinh Linh Cổ Thụ'
      };
      grantBlessing(names[k] || 'Thánh Đài');
      return true;
    }
    const cfg = INTERACTIVE_PROPS[k];
    if (!cfg) return false;
    if (cfg.action === 'bounty') { openModal('bounty'); return true; }
    if (cfg.action === 'pets') { openModal('pets'); return true; }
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
  // 4. UPDATE & WORLD-SPACE RENDERING (PET COMPANION, PROMPTS, BOSS TRAIL)
  // =========================================================================
  function update(dt, zone, hero, inZone) {
    ensureHudElements();
    const qd = document.getElementById('v25-quick-dock');
    if (qd) qd.classList.toggle('visible', !!inZone);

    if (state.zoneBannerT > 0) {
      state.zoneBannerT -= dt;
      if (state.zoneBannerT <= 0) {
        const zb = document.getElementById('v25-zone-banner');
        if (zb) zb.classList.remove('show');
      }
    }

    if (state.combo.timer > 0) {
      state.combo.timer -= dt;
      if (state.combo.timer <= 0) { state.combo.hits = 0; state.combo.dmg = 0; }
      updateComboDom();
    }

    if (state.blessing.timer > 0) {
      state.blessing.timer = Math.max(0, state.blessing.timer - dt);
      const bp = document.getElementById('v25-blessing-pill');
      if (bp) {
        if (state.blessing.timer > 0) {
          bp.textContent = `✨ ${state.blessing.name} (+25% ATK • +18% SPD) • ⏳ ${Math.ceil(state.blessing.timer)}s`;
          bp.classList.add('visible');
        } else {
          bp.classList.remove('visible');
        }
      }
    }

    // Sync Boss HP Delayed Trail Bar
    const bhFill = document.getElementById('bh-fill');
    if (bhFill && bhFill.parentElement) {
      let bhTrail = document.getElementById('bh-trail');
      if (!bhTrail) {
        bhTrail = document.createElement('div');
        bhTrail.id = 'bh-trail';
        bhTrail.className = 'bh-trail';
        bhFill.parentElement.insertBefore(bhTrail, bhFill);
      }
      bhTrail.style.width = bhFill.style.width || '100%';
    }

    if (!inZone || !zone || !hero) return;

    // Trigger Cinematic Biome Banner when entering a new Biome!
    const rk = zone.regionKey || zone.key || 'MEADOW';
    if (!zone.isInterior && !zone.isCave && rk !== state.lastBiome) {
      state.lastBiome = rk;
      const bNames = {
        MEADOW:  ['CENTRAL MEADOW', 'THẢO NGUYÊN HOÀNG GIA • THỊ TRẤN ĐỒNG HỒ'],
        WOODS:   ['EMERALD WOODS',  'ĐẠI NGÀN RỪNG NGỌC • THÁNH ĐỊA CỔ THỤ'],
        PYRAMID: ['SUNKEN PYRAMID', 'ĐẾ CHẾ SA MẠC • ỐC ĐẢO HOÀNG KIM']
      };
      const pair = bNames[rk] || [rk, 'ISO PLAYGROUND v25'];
      showZoneBanner(pair[0], pair[1]);
    }

    // Smooth Spring-Follow Pet Companion Physics
    const targetGx = hero.gx - (hero.facingLeft ? -1.45 : 1.45);
    const targetGy = hero.gy - 0.85;
    if (!state.petPos.init || Math.hypot(state.petPos.gx - hero.gx, state.petPos.gy - hero.gy) > 18) {
      state.petPos.gx = targetGx;
      state.petPos.gy = targetGy;
      state.petPos.init = true;
    } else {
      const sp = 1 - Math.exp(-5.5 * dt);
      state.petPos.gx += (targetGx - state.petPos.gx) * sp;
      state.petPos.gy += (targetGy - state.petPos.gy) * sp;
    }

    // Pet Passive HP / MP Regeneration
    const ps = getPetStats();
    if (ps.hpRegen > 0 && window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.state) {
      const mx = window.SURVIVAL_REBUILD.getMaxHp();
      if (window.SURVIVAL_REBUILD.state.hp < mx) {
        window.SURVIVAL_REBUILD.state.hp = Math.min(mx, window.SURVIVAL_REBUILD.state.hp + ps.hpRegen * dt);
      }
    }
    if (ps.mpRegen > 0 && window.HERO_SKILLS && window.HERO_SKILLS.state) {
      const mx = window.HERO_SKILLS.getMaxMana ? window.HERO_SKILLS.getMaxMana() : 100;
      window.HERO_SKILLS.state.mana = Math.min(mx, (window.HERO_SKILLS.state.mana || 0) + ps.mpRegen * dt);
    }
  }

  function renderWorld(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (!zone || !hero) return;

    // 1) Draw Floating Pet Companion with glowing aura & smooth bob!
    const petDef = getActivePetDef();
    const petAsset = window.GAME_ASSETS && window.GAME_ASSETS.pets && window.GAME_ASSETS.pets[petDef.id];
    const pw = gridToWorld(state.petPos.gx, state.petPos.gy);
    const py = getGroundScreenY(state.petPos.gx, state.petPos.gy, LAND_ELEV, hero.smoothElev || 0);
    const bob = -18 + Math.sin(now * 0.0058) * 5.2;

    ctx.save();
    // Soft ground shadow beneath floating pet
    ctx.fillStyle = 'rgba(10, 8, 22, 0.34)';
    ctx.beginPath(); ctx.ellipse(Math.round(pw.wx), Math.round(py + 1), 10, 4.5, 0, 0, Math.PI * 2); ctx.fill();
    // Elemental halo ring
    const pulse = 0.45 + 0.35 * Math.sin(now * 0.007);
    ctx.strokeStyle = petDef.col;
    ctx.globalAlpha = pulse * 0.55;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(Math.round(pw.wx), Math.round(py + bob - 14), 17, 17, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
    if (petAsset && petAsset.img) {
      const sz = 38;
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(pw.wx), Math.round(py + bob));
      if (hero.facingLeft) ctx.scale(-1, 1);
      ctx.drawImage(petAsset.img, -sz / 2, -sz + 4, sz, sz);
    }
    ctx.restore();

    // 2) Draw Interactive Prompt above nearby v25 Town Centerpiece / Shrine!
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

  function unlockAllPets() {
    for (const p of PETS) state.ownedPets[p.id] = true;
    save();
    if (state.modalMode === 'pets') renderModal();
  }

  // Hotkeys: [P] Pet Sanctuary, [G] Reforge Anvil, [N] Bounty Board
  window.addEventListener('keydown', (e) => {
    const inInput = !!(e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA'));
    if (inInput) return;
    if (e.key === 'Escape' && state.modalMode) {
      closeModal();
      return;
    }
    const k = e.key.toLowerCase();
    if (!document.body.classList.contains('in-zone')) return;
    if (k === 'p') { e.preventDefault(); state.modalMode === 'pets' ? closeModal() : openModal('pets'); }
    else if (k === 'g') { e.preventDefault(); state.modalMode === 'reforge' ? closeModal() : openModal('reforge'); }
    else if (k === 'n') { e.preventDefault(); state.modalMode === 'bounty' ? closeModal() : openModal('bounty'); }
  });

  load();

  window.V25_OVERHAUL = {
    PETS,
    state,
    getPetStats,
    showZoneBanner,
    onDealDamage,
    onMonsterKilled,
    grantBlessing,
    openModal,
    closeModal,
    isOpen: () => !!state.modalMode,
    handleInteract,
    unlockAllPets,
    update,
    renderWorld,
    registerHooks(h) { state.hooks = Object.assign(state.hooks, h || {}); }
  };
})();
