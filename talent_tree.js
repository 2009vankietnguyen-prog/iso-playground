// ============================================================================
// talent_tree.js — Balanced 4-Branch Interactive Skill/Talent Tree (v13)
// ============================================================================
// +1 Điểm Thiên Phú mỗi khi lên cấp (Level 2 trở đi).
// 4 nhánh chiến thuật cân bằng (KHÔNG phá game / không nhân tỉ dmg):
//   ⚔ Chiến Binh (Vanguard)  |  🛡 Sinh Tồn (Bastion)
//   ⚡ Pháp Thuật (Arcane)    |  🧭 Thám Hiểm (Explorer)
// ============================================================================
(() => {
  'use strict';

  const SAVE_KEY = 'iso_talent_tree_v13';

  const BRANCHES = {
    vanguard: { name: '⚔ CHIẾN BINH', color: '#ff6b57', labelPos: { x: 16, y: 10 } },
    bastion:  { name: '🛡 SINH TỒN',  color: '#38d9a9', labelPos: { x: 84, y: 10 } },
    arcane:   { name: '⚡ PHÁP THUẬT', color: '#a87dff', labelPos: { x: 16, y: 90 } },
    explorer: { name: '🧭 THÁM HIỂM',  color: '#ffd15c', labelPos: { x: 84, y: 90 } }
  };

  // Coordinates in % (0..100) inside the SVG/Nodes graph canvas
  const NODES = [
    // CENTER ROOT (always rank 1 free)
    {
      id: 'root', branch: 'root', ico: '✦', name: 'Cốt Lõi Khởi Nguyên',
      max: 1, free: true, x: 50, y: 50, req: [],
      desc: () => 'Khởi nguồn hành trình: +10 Max HP và +2% Tổng ATK. Nâng điểm từ đây ra 4 nhánh thiên phú cân bằng.'
    },

    // ---- BRANCH 1: VANGUARD (Top-Left) ----
    {
      id: 'v_might', branch: 'vanguard', ico: '⚔', name: 'Sức Mạnh Căn Bản',
      max: 5, x: 37, y: 39, req: ['root'],
      desc: (r) => `+4% Tổng ATK mỗi bậc (Hiện tại: +${r * 4}% / Tối đa: +20%).`
    },
    {
      id: 'v_crit', branch: 'vanguard', ico: '🎯', name: 'Nhãn Quan Sắc Bén',
      max: 4, x: 26, y: 31, req: ['v_might'],
      desc: (r) => `+2.5% Tỉ lệ Chí mạng mỗi bậc (Hiện tại: +${(r * 2.5).toFixed(1)}% / Tối đa: +10%).`
    },
    {
      id: 'v_cdmg', branch: 'vanguard', ico: '💥', name: 'Đòn Kết Liễu',
      max: 4, x: 36, y: 23, req: ['v_might'],
      desc: (r) => `+6% Sát thương Chí mạng mỗi bậc (Hiện tại: +${r * 6}% / Tối đa: +24%).`
    },
    {
      id: 'v_leech', branch: 'vanguard', ico: '🩸', name: 'Huyết Chiến',
      max: 3, x: 22, y: 42, req: ['v_crit'],
      desc: (r) => `Đòn đánh tay hồi ${(r * 1.5).toFixed(1)}% sát thương thành HP (trần 8% MaxHP/đòn). Tối đa 4.5%.`
    },
    {
      id: 'v_key', branch: 'vanguard', ico: '🔥', name: '★ Chiến Ý Bất Khuất',
      max: 1, keystone: true, branchReq: 8, x: 14, y: 20, req: ['v_crit', 'v_cdmg'],
      desc: () => 'KEYSTONE: Đánh trúng liên tiếp tích Chiến Ý (tối đa 5 tầng), mỗi tầng +3% ATK (+15% max) trong 4 giây.'
    },

    // ---- BRANCH 2: BASTION (Top-Right) ----
    {
      id: 'b_hp', branch: 'bastion', ico: '❤', name: 'Thể Chất Cứng Cáp',
      max: 5, x: 63, y: 39, req: ['root'],
      desc: (r) => `+35 Max HP mỗi bậc (Hiện tại: +${r * 35} HP / Tối đa: +175 HP).`
    },
    {
      id: 'b_def', branch: 'bastion', ico: '🛡', name: 'Da Sắt Xương Đồng',
      max: 4, x: 74, y: 31, req: ['b_hp'],
      desc: (r) => `+3% Giảm sát thương nhận vào mỗi bậc (Hiện tại: +${r * 3}% / Tối đa: +12%).`
    },
    {
      id: 'b_sta', branch: 'bastion', ico: '💨', name: 'Hơi Thở Bền Bỉ',
      max: 4, x: 64, y: 23, req: ['b_hp'],
      desc: (r) => `+15 Max Thể lực & +10% tốc độ hồi Thể lực mỗi bậc (Hiện tại: +${r * 15} STA, +${r * 10}% hồi).`
    },
    {
      id: 'b_dash', branch: 'bastion', ico: '🌀', name: 'Bộ Pháp Linh Hoạt',
      max: 3, x: 78, y: 42, req: ['b_def'],
      desc: (r) => `-10% hồi chiêu & tiêu hao Thể lực khi Lướt né [Space] mỗi bậc (Hiện tại: -${r * 10}% / Tối đa: -30%).`
    },
    {
      id: 'b_key', branch: 'bastion', ico: '💠', name: '★ Ý Chí Thép',
      max: 1, keystone: true, branchReq: 8, x: 86, y: 20, req: ['b_def', 'b_sta'],
      desc: () => 'KEYSTONE: Khi HP rơi xuống dưới 30%, tự kích hoạt Khiên Năng Lượng hấp thụ 25% Max HP trong 5s (hồi chiêu 25s).'
    },

    // ---- BRANCH 3: ARCANE (Bottom-Left) ----
    {
      id: 'a_mp', branch: 'arcane', ico: '💧', name: 'Bể Mana Sâu Thẳm',
      max: 5, x: 37, y: 61, req: ['root'],
      desc: (r) => `+20 Max Mana mỗi bậc (Hiện tại: +${r * 20} MP / Tối đa: +100 MP).`
    },
    {
      id: 'a_regen', branch: 'arcane', ico: '✨', name: 'Thiền Định Tinh Linh',
      max: 4, x: 26, y: 69, req: ['a_mp'],
      desc: (r) => `+1.5 MP/giây tốc độ hồi Mana mỗi bậc (Hiện tại: +${(r * 1.5).toFixed(1)} MP/s / Tối đa: +6 MP/s).`
    },
    {
      id: 'a_cdr', branch: 'arcane', ico: '⏳', name: 'Niệm Chú Thần Tốc',
      max: 4, x: 36, y: 77, req: ['a_mp'],
      desc: (r) => `-4% Thời gian hồi chiêu Kỹ năng [Z–R] mỗi bậc (Hiện tại: -${r * 4}% / Tối đa: -16%).`
    },
    {
      id: 'a_spow', branch: 'arcane', ico: '🔮', name: 'Cộng Hưởng Nguyên Tố',
      max: 4, x: 22, y: 58, req: ['a_regen'],
      desc: (r) => `+5% Sát thương Kỹ năng [Z–R] mỗi bậc (Hiện tại: +${r * 5}% / Tối đa: +20%).`
    },
    {
      id: 'a_key', branch: 'arcane', ico: '🌌', name: '★ Dòng Chảy Ma Pháp',
      max: 1, keystone: true, branchReq: 8, x: 14, y: 80, req: ['a_regen', 'a_cdr'],
      desc: () => 'KEYSTONE: Sau mỗi 3 lần tung Kỹ năng, kỹ năng thứ 4 giảm 35% hao Mana và gây thêm +15% sát thương.'
    },

    // ---- BRANCH 4: EXPLORER (Bottom-Right) ----
    {
      id: 'e_spd', branch: 'explorer', ico: '🥾', name: 'Bước Chân Gió',
      max: 4, x: 63, y: 61, req: ['root'],
      desc: (r) => `+3% Tốc độ di chuyển mỗi bậc (Hiện tại: +${r * 3}% / Tối đa: +12%).`
    },
    {
      id: 'e_greed', branch: 'explorer', ico: '🪙', name: 'Vận May Thương Nhân',
      max: 5, x: 74, y: 69, req: ['e_spd'],
      desc: (r) => `+8% Vàng & EXP rớt từ quái mỗi bậc (Hiện tại: +${r * 8}% / Tối đa: +40%).`
    },
    {
      id: 'e_gather', branch: 'explorer', ico: '⛏', name: 'Thợ Mỏ Lành Nghề',
      max: 3, x: 64, y: 77, req: ['e_spd'],
      desc: (r) => `+18% Tốc độ chặt cây & đào quặng mỗi bậc (Hiện tại: +${r * 18}% / Tối đa: +54%).`
    },
    {
      id: 'e_light', branch: 'explorer', ico: '🔦', name: 'Ngọn Lửa Vĩnh Cửu',
      max: 3, x: 78, y: 58, req: ['e_greed'],
      desc: (r) => `+22% Bán kính ánh sáng Đuốc/Đèn trong Hang Động mỗi bậc (Hiện tại: +${r * 22}% / Tối đa: +66%).`
    },
    {
      id: 'e_key', branch: 'explorer', ico: '💎', name: '★ Thợ Săn Kho Báu',
      max: 1, keystone: true, branchReq: 8, x: 86, y: 80, req: ['e_greed', 'e_gather'],
      desc: () => 'KEYSTONE: +15% tỉ lệ rớt nguyên liệu hiếm và nhận thêm +1 vật phẩm thưởng khi đào quặng / mở rương hang.'
    }
  ];

  const NODE_MAP = Object.create(null);
  NODES.forEach(n => { NODE_MAP[n.id] = n; });

  const state = {
    ranks: { root: 1 },
    selectedId: 'v_might',
    open: false,
    // Dynamic combat keystone states
    furyStacks: 0,
    furyTimer: 0,
    shieldHp: 0,
    shieldTimer: 0,
    shieldCd: 0,
    arcaneCastCount: 0,
    hooks: {}
  };

  function load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (d && d.ranks && typeof d.ranks === 'object') {
          state.ranks = { root: 1, ...d.ranks };
        }
      }
    } catch (_) {}
    state.ranks.root = 1;
  }

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({ ranks: state.ranks }));
    } catch (_) {}
  }

  function getRank(id) {
    if (id === 'root') return 1;
    return Math.max(0, Math.min(NODE_MAP[id] ? NODE_MAP[id].max : 0, state.ranks[id] || 0));
  }

  function getLevel() {
    return (window.LEVEL_SYSTEM && window.LEVEL_SYSTEM.state) ? Math.max(1, window.LEVEL_SYSTEM.state.level || 1) : 1;
  }

  function getEarnedPoints() {
    // 1 Talent Point per level gained (Level 2 => 1 pt, Level 10 => 9 pts, etc.)
    return Math.max(0, getLevel() - 1);
  }

  function getSpentPoints() {
    let total = 0;
    for (const n of NODES) {
      if (n.free) continue;
      total += getRank(n.id);
    }
    return total;
  }

  function getAvailablePoints() {
    return Math.max(0, getEarnedPoints() - getSpentPoints());
  }

  function getBranchPoints(branchId) {
    let total = 0;
    for (const n of NODES) {
      if (n.branch === branchId && !n.keystone) total += getRank(n.id);
    }
    return total;
  }

  function canUpgradeNode(id) {
    const n = NODE_MAP[id];
    if (!n || n.free) return { ok: false, reason: 'Nút khởi đầu đã mở sẵn.' };
    const r = getRank(id);
    if (r >= n.max) return { ok: false, reason: 'Đã đạt cấp tối đa.' };
    // Check parent prerequisites (at least 1 rank in at least one parent — or ALL parents for keystone)
    if (n.req && n.req.length) {
      const needAll = !!n.keystone;
      const met = needAll
        ? n.req.every(pid => getRank(pid) >= 1)
        : n.req.some(pid => getRank(pid) >= 1);
      if (!met) {
        const names = n.req.map(pid => NODE_MAP[pid]?.name || pid).join(needAll ? ' & ' : ' hoặc ');
        return { ok: false, reason: `Cần mở khóa trước: ${names}` };
      }
    }
    if (n.branchReq && getBranchPoints(n.branch) < n.branchReq) {
      return { ok: false, reason: `Cần cộng đủ ${n.branchReq} điểm vào nhánh này (hiện có ${getBranchPoints(n.branch)}/${n.branchReq}).` };
    }
    if (getAvailablePoints() <= 0) {
      return { ok: false, reason: 'Hết Điểm Thiên Phú — hãy lên cấp để nhận thêm (+1 điểm/cấp).' };
    }
    return { ok: true, reason: '' };
  }

  function upgradeNode(id) {
    const chk = canUpgradeNode(id);
    if (!chk.ok) return false;
    state.ranks[id] = getRank(id) + 1;
    save();
    if (window.AudioSFX) window.AudioSFX.play('pickup');
    if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.refreshHud) window.SURVIVAL_REBUILD.refreshHud();
    if (window.HERO_SKILLS && window.HERO_SKILLS.refreshUi) window.HERO_SKILLS.refreshUi();
    renderModal();
    refreshBadge();
    return true;
  }

  function respecAll() {
    if (getSpentPoints() <= 0) return;
    const lv = getLevel();
    const cost = lv < 10 ? 0 : 250;
    if (cost > 0 && state.hooks.spendGold) {
      if (!state.hooks.spendGold(cost)) {
        if (state.hooks.showToast) state.hooks.showToast('Thiếu Vàng', `Cần ${cost}G để Tẩy Điểm Thiên Phú (miễn phí dưới LV.10).`);
        return;
      }
    }
    state.ranks = { root: 1 };
    state.furyStacks = 0; state.furyTimer = 0;
    state.shieldHp = 0; state.shieldTimer = 0;
    save();
    if (window.AudioSFX) window.AudioSFX.play('door');
    if (state.hooks.showToast) state.hooks.showToast('🔄 Đã Tẩy Điểm Thiên Phú', 'Hoàn trả 100% điểm nâng cấp!');
    if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.refreshHud) window.SURVIVAL_REBUILD.refreshHud();
    renderModal();
    refreshBadge();
  }

  // =========================================================================
  // BALANCED STAT GETTERS (Clean, bounded, zero exponential bloat!)
  // =========================================================================
  function getStats() {
    const atkPct = 0.02 + getRank('v_might') * 0.04 + (state.furyTimer > 0 ? state.furyStacks * 0.03 : 0);
    return {
      atkMul: 1 + atkPct,                            // Max +37% (with full 5 stacks keystone)
      critChance: getRank('v_crit') * 0.025,         // Max +10%
      critDmgBonus: getRank('v_cdmg') * 0.06,        // Max +24%
      lifesteal: getRank('v_leech') * 0.015,         // Max 4.5% (capped at 8% MaxHP/hit)
      hasFuryKeystone: getRank('v_key') > 0,

      maxHpBonus: 10 + getRank('b_hp') * 35,         // Max +185 HP
      defReduction: getRank('b_def') * 0.03,         // Max +12% DR
      maxStaminaBonus: getRank('b_sta') * 15,        // Max +60 STA
      staminaRegenMul: 1 + getRank('b_sta') * 0.10,  // Max +40% regen
      dashCostMul: 1 - getRank('b_dash') * 0.10,     // Max -30% dash cd & cost
      hasShieldKeystone: getRank('b_key') > 0,

      maxManaBonus: getRank('a_mp') * 20,            // Max +100 MP
      manaRegenBonus: getRank('a_regen') * 1.5,      // Max +6 MP/s
      cooldownMul: 1 - getRank('a_cdr') * 0.04,      // Max -16% CD
      skillDmgMul: 1 + getRank('a_spow') * 0.05,     // Max +20% skill dmg
      hasArcaneFlowKeystone: getRank('a_key') > 0,

      speedMul: 1 + getRank('e_spd') * 0.03,         // Max +12% speed
      goldExpMul: 1 + getRank('e_greed') * 0.08,     // Max +40% Gold & EXP
      gatherMul: 1 + getRank('e_gather') * 0.18,     // Max +54% chop/mine speed
      caveLightMul: 1 + getRank('e_light') * 0.22,   // Max +66% torch/lantern radius
      rareDropBonus: getRank('e_key') > 0 ? 0.15 : 0,
      extraMineLoot: getRank('e_key') > 0 ? 1 : 0
    };
  }

  function onBasicHit() {
    if (getRank('v_key') > 0) {
      state.furyStacks = Math.min(5, state.furyStacks + 1);
      state.furyTimer = 4.0;
    }
  }

  function consumeArcaneFlow() {
    if (getRank('a_key') <= 0) return { empowered: false, manaMul: 1, dmgMul: 1 };
    state.arcaneCastCount++;
    if (state.arcaneCastCount >= 4) {
      state.arcaneCastCount = 0;
      return { empowered: true, manaMul: 0.65, dmgMul: 1.15 };
    }
    return { empowered: false, manaMul: 1, dmgMul: 1 };
  }

  function tryAbsorbDamage(amount, curHp, maxHp) {
    // 1) Active energy shield absorbs first
    let rem = amount;
    if (state.shieldHp > 0 && state.shieldTimer > 0) {
      const abs = Math.min(state.shieldHp, rem);
      state.shieldHp -= abs;
      rem -= abs;
    }
    // 2) Trigger Iron Will Keystone if HP drops below 30%
    if (getRank('b_key') > 0 && state.shieldCd <= 0 && (curHp - rem) <= maxHp * 0.30 && (curHp - rem) > 0) {
      state.shieldHp = Math.round(maxHp * 0.25);
      state.shieldTimer = 5.0;
      state.shieldCd = 25.0;
      if (state.hooks.showToast) {
        state.hooks.showToast('💠 Ý Chí Thép Kích Hoạt!', `Tạo Khiên Năng Lượng hấp thụ ${state.shieldHp} sát thương trong 5s!`);
      }
      if (window.AudioSFX) window.AudioSFX.play('pickup');
    }
    return Math.max(0, rem);
  }

  function update(dt) {
    if (state.furyTimer > 0) {
      state.furyTimer = Math.max(0, state.furyTimer - dt);
      if (state.furyTimer <= 0) state.furyStacks = 0;
    }
    if (state.shieldTimer > 0) {
      state.shieldTimer = Math.max(0, state.shieldTimer - dt);
      if (state.shieldTimer <= 0) state.shieldHp = 0;
    }
    if (state.shieldCd > 0) state.shieldCd = Math.max(0, state.shieldCd - dt);
  }

  // =========================================================================
  // UI RENDERING (Interactive SVG Graph + Node Inspector)
  // =========================================================================
  let modalEl = null;

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'talent-modal';
    modalEl.innerHTML = `
      <div class="tt-panel" onclick="event.stopPropagation()">
        <div class="tt-header">
          <div class="tt-title-wrap">
            <div class="tt-title-icon" id="tt-head-ico">🌳</div>
            <div>
              <div class="tt-title">CÂY THIÊN PHÚ • TALENT TREE</div>
              <div class="tt-sub">Mỗi khi lên cấp nhận +1 điểm • Cân bằng 4 nhánh chiến thuật</div>
            </div>
          </div>
          <div class="tt-pts-pill">✦ Điểm khả dụng: <b id="tt-pts-val">0</b></div>
          <div class="tt-head-actions">
            <button class="tt-btn" id="tt-respec-btn">🔄 Tẩy Điểm</button>
            <button class="tt-btn tt-btn-close" id="tt-close-btn">✕ [U]</button>
          </div>
        </div>
        <div class="tt-body">
          <div class="tt-canvas-wrap" id="tt-graph-wrap">
            <svg class="tt-svg" id="tt-svg" viewBox="0 0 100 100" preserveAspectRatio="none"></svg>
            <div class="tt-nodes-layer" id="tt-nodes"></div>
          </div>
          <div class="tt-sidebar">
            <div class="tt-card" id="tt-inspector"></div>
            <div class="tt-card" id="tt-summary"></div>
          </div>
        </div>
      </div>
    `;
    modalEl.addEventListener('click', () => close());
    document.body.appendChild(modalEl);

    modalEl.querySelector('#tt-close-btn').addEventListener('click', () => close());
    modalEl.querySelector('#tt-respec-btn').addEventListener('click', () => respecAll());

    // Try using custom icon if present
    const img = new Image();
    img.onload = () => {
      const box = modalEl.querySelector('#tt-head-ico');
      if (box) { box.innerHTML = ''; box.appendChild(img); }
    };
    img.src = 'assets/skills/talent_tree.png';
    return modalEl;
  }

  function renderModal() {
    const el = ensureModal();
    const avail = getAvailablePoints();
    const lv = getLevel();
    el.querySelector('#tt-pts-val').textContent = avail;
    const resBtn = el.querySelector('#tt-respec-btn');
    resBtn.textContent = lv < 10 ? '🔄 Tẩy Điểm (Miễn phí)' : '🔄 Tẩy Điểm (250G)';

    // Draw branch headers + SVG edges + nodes
    const wrap = el.querySelector('#tt-graph-wrap');
    wrap.querySelectorAll('.tt-branch-label').forEach(x => x.remove());
    for (const [bk, b] of Object.entries(BRANCHES)) {
      const lbl = document.createElement('div');
      lbl.className = 'tt-branch-label';
      lbl.style.color = b.color;
      lbl.style.left = b.labelPos.x + '%';
      lbl.style.top = b.labelPos.y + '%';
      lbl.style.transform = 'translate(-50%, -50%)';
      lbl.textContent = `${b.name} (${getBranchPoints(bk)})`;
      wrap.appendChild(lbl);
    }

    const svg = el.querySelector('#tt-svg');
    let linesHtml = '';
    for (const n of NODES) {
      const bcol = n.branch === 'root' ? '#ffd778' : (BRANCHES[n.branch]?.color || '#d6a25e');
      const nr = getRank(n.id);
      for (const pid of (n.req || [])) {
        const p = NODE_MAP[pid];
        if (!p) continue;
        const active = nr > 0 && getRank(pid) > 0;
        const canGlow = !active && getRank(pid) > 0;
        const stroke = active ? bcol : (canGlow ? 'rgba(220,210,185,0.45)' : 'rgba(110,120,155,0.28)');
        const sw = active ? '0.85' : '0.45';
        const dash = active ? '' : 'stroke-dasharray="1.2 1.1"';
        linesHtml += `<line x1="${p.x}" y1="${p.y}" x2="${n.x}" y2="${n.y}" stroke="${stroke}" stroke-width="${sw}" ${dash} />`;
      }
    }
    svg.innerHTML = linesHtml;

    const layer = el.querySelector('#tt-nodes');
    layer.innerHTML = '';
    for (const n of NODES) {
      const r = getRank(n.id);
      const chk = canUpgradeNode(n.id);
      const bcol = n.branch === 'root' ? '#ffd778' : (BRANCHES[n.branch]?.color || '#d6a25e');
      const btn = document.createElement('div');
      let cls = 'tt-node';
      if (n.free) cls += ' root';
      if (n.keystone) cls += ' keystone';
      if (state.selectedId === n.id) cls += ' selected';
      if (r >= n.max && !n.free) cls += ' maxed';
      else if (r > 0) cls += ' unlocked';
      else if (chk.ok) cls += ' available';
      else cls += ' locked';

      btn.className = cls;
      btn.style.left = n.x + '%';
      btn.style.top = n.y + '%';
      btn.style.setProperty('--bcol', bcol);
      btn.title = `${n.name} (${r}/${n.max})`;
      btn.innerHTML = `<span class="tt-node-ico">${n.ico}</span><span class="tt-node-rank">${n.free ? 'GỐC' : `${r}/${n.max}`}</span>`;
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (state.selectedId === n.id && chk.ok) {
          upgradeNode(n.id);
        } else {
          state.selectedId = n.id;
          renderModal();
        }
      });
      btn.addEventListener('dblclick', (ev) => {
        ev.stopPropagation();
        state.selectedId = n.id;
        upgradeNode(n.id);
      });
      layer.appendChild(btn);
    }

    // Inspector card
    const sel = NODE_MAP[state.selectedId] || NODE_MAP.root;
    const sr = getRank(sel.id);
    const chk = canUpgradeNode(sel.id);
    const bName = sel.branch === 'root' ? 'Khởi Nguyên' : (BRANCHES[sel.branch]?.name || '');
    const insp = el.querySelector('#tt-inspector');
    insp.innerHTML = `
      <div class="tt-sel-head">
        <div class="tt-sel-ico">${sel.ico}</div>
        <div>
          <div class="tt-sel-name">${sel.name}</div>
          <div class="tt-sel-tag">${bName} • Bậc ${sr}/${sel.max}</div>
        </div>
      </div>
      <div class="tt-sel-desc">${sel.desc(sr)}</div>
      ${(!chk.ok && !sel.free && sr < sel.max) ? `<div class="tt-sel-req">⚠ ${chk.reason}</div>` : ''}
      <button class="tt-up-btn" id="tt-do-up" ${chk.ok ? '' : 'disabled'}>
        ${sel.free ? '✓ Đã Mở Sẵn' : (sr >= sel.max ? '★ ĐÃ TỐI ĐA' : (chk.ok ? `⬆ Nâng Cấp (-1 Điểm)` : '🔒 Chưa Đủ Điều Kiện'))}
      </button>
    `;
    const upBtn = insp.querySelector('#tt-do-up');
    if (upBtn && chk.ok) upBtn.addEventListener('click', () => upgradeNode(sel.id));

    // Summary card
    const st = getStats();
    const sum = el.querySelector('#tt-summary');
    sum.innerHTML = `
      <div class="tt-summary-title">Tổng Chỉ Số Thiên Phú (${getSpentPoints()}/${getEarnedPoints()} điểm)</div>
      <div class="tt-stat-row"><span>⚔ Tổng ATK</span><span>+${Math.round((st.atkMul - 1) * 100)}%</span></div>
      <div class="tt-stat-row"><span>🎯 Chí mạng / ST Chí mạng</span><span>+${(st.critChance * 100).toFixed(1)}% / +${Math.round(st.critDmgBonus * 100)}%</span></div>
      <div class="tt-stat-row"><span>❤ Max HP / 🛡 Giảm ST</span><span>+${st.maxHpBonus} / +${Math.round(st.defReduction * 100)}%</span></div>
      <div class="tt-stat-row"><span>💧 Max Mana / Hồi MP</span><span>+${st.maxManaBonus} / +${st.manaRegenBonus.toFixed(1)}/s</span></div>
      <div class="tt-stat-row"><span>⚡ ST Kỹ năng / Hồi chiêu</span><span>+${Math.round((st.skillDmgMul - 1) * 100)}% / -${Math.round((1 - st.cooldownMul) * 100)}%</span></div>
      <div class="tt-stat-row"><span>🥾 Tốc chạy / 🪙 Vàng & EXP</span><span>+${Math.round((st.speedMul - 1) * 100)}% / +${Math.round((st.goldExpMul - 1) * 100)}%</span></div>
      <div class="tt-stat-row"><span>🔦 Sáng Hang / ⛏ Đào mỏ</span><span>+${Math.round((st.caveLightMul - 1) * 100)}% / +${Math.round((st.gatherMul - 1) * 100)}%</span></div>
    `;
  }

  function refreshBadge() {
    const b = document.getElementById('talent-dock-badge');
    if (!b) return;
    const avail = getAvailablePoints();
    if (avail > 0) {
      b.style.display = 'flex';
      b.textContent = avail > 99 ? '99+' : String(avail);
    } else {
      b.style.display = 'none';
    }
  }

  function open() {
    ensureModal();
    state.open = true;
    modalEl.classList.add('open');
    renderModal();
  }

  function close() {
    state.open = false;
    if (modalEl) modalEl.classList.remove('open');
  }

  function toggle() {
    if (state.open) close(); else open();
  }

  function init(hooks = {}) {
    state.hooks = hooks || {};
    load();
    refreshBadge();
  }

  load();

  window.TALENT_TREE = {
    state,
    NODES,
    BRANCHES,
    init,
    open,
    close,
    toggle,
    isOpen: () => state.open,
    getStats,
    getRank,
    getAvailablePoints,
    getSpentPoints,
    getEarnedPoints,
    onBasicHit,
    consumeArcaneFlow,
    tryAbsorbDamage,
    update,
    refreshBadge
  };
})();
