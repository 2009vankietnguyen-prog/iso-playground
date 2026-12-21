// ============================================================================
// talent_tree.js — 6-Branch Hexagonal Interactive Talent Tree (v16 • LV. 500 Ready)
// ============================================================================
// +1 Điểm Thiên Phú mỗi khi lên cấp (LV. 2 -> LV. 500, tối đa 499 điểm + điểm Dev).
// 6 nhánh chiến thuật cân bằng (37 nút SVG, trần chỉ số hợp lý KHÔNG phá game):
//   ⚔ Chiến Binh (Vanguard)   |  🗡 Sát Thủ (Assassin)
//   ⚡ Pháp Sư (Arcane)       |  🛡 Hộ Vệ (Bastion)
//   🧭 Thám Hiểm (Explorer)   |  💎 Vận Mệnh (Fortune)
// ============================================================================
(() => {
  'use strict';

  const SAVE_KEY = 'iso_talent_tree_v16';

  const BRANCHES = {
    vanguard: { name: '⚔ CHIẾN BINH', color: '#ff6b57', labelPos: { x: 25, y: 5 } },
    assassin: { name: '🗡 SÁT THỦ',   color: '#ff5ee2', labelPos: { x: 75, y: 5 } },
    arcane:   { name: '⚡ PHÁP SƯ',   color: '#a87dff', labelPos: { x: 10, y: 34 } },
    bastion:  { name: '🛡 HỘ VỆ',     color: '#38d9a9', labelPos: { x: 90, y: 34 } },
    explorer: { name: '🧭 THÁM HIỂM', color: '#5ef2ff', labelPos: { x: 25, y: 95 } },
    fortune:  { name: '💎 VẬN MỆNH',  color: '#ffd15c', labelPos: { x: 75, y: 95 } }
  };

  // 37 Nodes (1 Root + 6 Branches × 6 Nodes) — guaranteed >= 72px spacing, zero overlap!
  const NODES = [
    // CENTER ROOT (always rank 1 free)
    {
      id: 'root', branch: 'root', ico: '✦', name: 'Cốt Lõi Khởi Nguyên',
      max: 1, free: true, x: 50, y: 50, req: [],
      desc: () => 'Khởi nguồn hành trình (LV. 1 → LV. 500): +15 Max HP và +2% Tổng ATK. Nâng điểm từ đây ra 6 nhánh thiên phú cân bằng. Mẹo: giữ Shift+Click để cộng nhanh +5 điểm!'
    },

    // ---- BRANCH 1: VANGUARD — Top-Left (ATK, Lifesteal, Boss Damage) ----
    {
      id: 'v_might', branch: 'vanguard', ico: '⚔', name: 'Sức Mạnh Căn Bản',
      max: 20, x: 39, y: 38, req: ['root'],
      desc: (r) => `+1.5% Tổng ATK mỗi bậc (Hiện tại: +${(r * 1.5).toFixed(1)}% / Tối đa: +30%).`
    },
    {
      id: 'v_fury', branch: 'vanguard', ico: '💢', name: 'Cường Hóa Chiến Đấu',
      max: 15, x: 29, y: 30, req: ['v_might'],
      desc: (r) => `+1.2% Tổng ATK & +1% Sát thương Kỹ năng mỗi bậc (Hiện tại: +${(r * 1.2).toFixed(1)}% ATK, +${r}% SKL).`
    },
    {
      id: 'v_boss', branch: 'vanguard', ico: '👑', name: 'Đồ Long Trảm',
      max: 15, x: 40, y: 23, req: ['v_might'],
      desc: (r) => `+2% Sát thương gây lên Boss 2 Dạng mỗi bậc (Hiện tại: +${r * 2}% / Tối đa: +30%).`
    },
    {
      id: 'v_leech', branch: 'vanguard', ico: '🩸', name: 'Huyết Chiến',
      max: 10, x: 20, y: 24, req: ['v_fury'],
      desc: (r) => `Đòn đánh tay hồi ${(r * 0.6).toFixed(1)}% sát thương thành HP (trần 8% MaxHP/đòn). Tối đa 6%.`
    },
    {
      id: 'v_breaker', branch: 'vanguard', ico: '🪓', name: 'Phá Giáp Vương Giả',
      max: 12, x: 31, y: 14, req: ['v_boss'],
      desc: (r) => `+1.5% Sát thương lên Boss & +1% Tổng ATK mỗi bậc (Hiện tại: +${(r * 1.5).toFixed(1)}% Boss, +${r}% ATK).`
    },
    {
      id: 'v_key', branch: 'vanguard', ico: '🔥', name: '★ Chiến Ý Bất Khuất',
      max: 1, keystone: true, branchReq: 20, x: 14, y: 13, req: ['v_leech', 'v_breaker'],
      desc: () => 'KEYSTONE: Đánh trúng liên tiếp tích Chiến Ý (tối đa 5 tầng), mỗi tầng +4% ATK (+20% max) trong 5 giây.'
    },

    // ---- BRANCH 2: ASSASSIN — Top-Right (Crit, Crit DMG, Execution) ----
    {
      id: 's_crit', branch: 'assassin', ico: '🎯', name: 'Nhãn Quan Sắc Bén',
      max: 16, x: 61, y: 38, req: ['root'],
      desc: (r) => `+1% Tỉ lệ Chí mạng mỗi bậc (Hiện tại: +${r}% / Tối đa: +16%).`
    },
    {
      id: 's_cdmg', branch: 'assassin', ico: '💥', name: 'Đòn Kết Liễu',
      max: 15, x: 60, y: 23, req: ['s_crit'],
      desc: (r) => `+3% Sát thương Chí mạng mỗi bậc (Hiện tại: +${r * 3}% / Tối đa: +45%).`
    },
    {
      id: 's_swift', branch: 'assassin', ico: '🌪', name: 'Thân Pháp Ám Sát',
      max: 12, x: 71, y: 30, req: ['s_crit'],
      desc: (r) => `+1% Tốc chạy & +0.5% Chí mạng mỗi bậc (Hiện tại: +${r}% SPD, +${(r * 0.5).toFixed(1)}% CRIT).`
    },
    {
      id: 's_exec', branch: 'assassin', ico: '🗡', name: 'Lưỡi Dao Tẩm Độc',
      max: 12, x: 69, y: 14, req: ['s_cdmg'],
      desc: (r) => `+2.5% Sát thương Chí mạng & +1% Tổng ATK mỗi bậc (Hiện tại: +${(r * 2.5).toFixed(1)}% CDMG, +${r}% ATK).`
    },
    {
      id: 's_reflex', branch: 'assassin', ico: '⚡', name: 'Phản Xạ Thần Tốc',
      max: 10, x: 80, y: 24, req: ['s_swift'],
      desc: (r) => `-2% Hồi chiêu Lướt né & +1% ST Chí mạng mỗi bậc (Hiện tại: -${r * 2}% Dash CD, +${r}% CDMG).`
    },
    {
      id: 's_key', branch: 'assassin', ico: '☠', name: '★ Ảo Ảnh Kết Liễu',
      max: 1, keystone: true, branchReq: 20, x: 86, y: 13, req: ['s_exec', 's_reflex'],
      desc: () => 'KEYSTONE: Cộng vĩnh viễn +6% Tỉ lệ Chí mạng và +25% Sát thương Chí mạng cho mọi đòn đánh.'
    },

    // ---- BRANCH 3: ARCANE — Mid-Left (Mana, Regen, CDR, Skill Power, Siphon) ----
    {
      id: 'a_mp', branch: 'arcane', ico: '💧', name: 'Bể Mana Sâu Thẳm',
      max: 20, x: 35, y: 50, req: ['root'],
      desc: (r) => `+10 Max Mana mỗi bậc (Hiện tại: +${r * 10} MP / Tối đa: +200 MP).`
    },
    {
      id: 'a_regen', branch: 'arcane', ico: '✨', name: 'Thiền Định Tinh Linh',
      max: 15, x: 24, y: 43, req: ['a_mp'],
      desc: (r) => `+0.7 MP/giây tốc độ hồi Mana mỗi bậc (Hiện tại: +${(r * 0.7).toFixed(1)} MP/s / Tối đa: +10.5 MP/s).`
    },
    {
      id: 'a_cdr', branch: 'arcane', ico: '⏳', name: 'Niệm Chú Thần Tốc',
      max: 15, x: 24, y: 57, req: ['a_mp'],
      desc: (r) => `-1.6% Thời gian hồi chiêu Kỹ năng [Z–R] mỗi bậc (Hiện tại: -${(r * 1.6).toFixed(1)}% / Tối đa: -24%).`
    },
    {
      id: 'a_spow', branch: 'arcane', ico: '🔮', name: 'Cộng Hưởng Nguyên Tố',
      max: 15, x: 14, y: 44, req: ['a_regen'],
      desc: (r) => `+2% Sát thương Kỹ năng [Z–R] mỗi bậc (Hiện tại: +${r * 2}% / Tối đa: +30%).`
    },
    {
      id: 'a_siphon', branch: 'arcane', ico: '🌀', name: 'Hấp Thụ Linh Lực',
      max: 10, x: 14, y: 56, req: ['a_cdr'],
      desc: (r) => `Mỗi đòn đánh tay trúng địch hồi ngay +${(r * 0.8).toFixed(1)} Mana (Tối đa +8 MP/đòn).`
    },
    {
      id: 'a_key', branch: 'arcane', ico: '🌌', name: '★ Dòng Chảy Ma Pháp',
      max: 1, keystone: true, branchReq: 20, x: 6, y: 50, req: ['a_spow', 'a_siphon'],
      desc: () => 'KEYSTONE: Sau mỗi 3 lần tung Kỹ năng, kỹ năng thứ 4 giảm 35% hao Mana và gây thêm +20% sát thương.'
    },

    // ---- BRANCH 4: BASTION — Mid-Right (HP, DEF, Stamina, HP Regen, Shield) ----
    {
      id: 'b_hp', branch: 'bastion', ico: '❤', name: 'Thể Chất Cứng Cáp',
      max: 20, x: 65, y: 50, req: ['root'],
      desc: (r) => `+35 Max HP mỗi bậc (Hiện tại: +${r * 35} HP / Tối đa: +700 HP).`
    },
    {
      id: 'b_def', branch: 'bastion', ico: '🛡', name: 'Da Sắt Xương Đồng',
      max: 15, x: 76, y: 43, req: ['b_hp'],
      desc: (r) => `+1.2% Giảm sát thương nhận vào mỗi bậc (Hiện tại: +${(r * 1.2).toFixed(1)}% / Tối đa: +18%).`
    },
    {
      id: 'b_sta', branch: 'bastion', ico: '💨', name: 'Hơi Thở Bền Bỉ',
      max: 15, x: 76, y: 57, req: ['b_hp'],
      desc: (r) => `+8 Max Thể lực & +4% tốc độ hồi Thể lực mỗi bậc (Hiện tại: +${r * 8} STA, +${r * 4}% hồi).`
    },
    {
      id: 'b_regen', branch: 'bastion', ico: '💚', name: 'Sinh Lực Bất Tận',
      max: 12, x: 86, y: 44, req: ['b_def'],
      desc: (r) => `Tự động hồi +${(r * 1.5).toFixed(1)} HP/giây mọi lúc (Tối đa +18 HP/s).`
    },
    {
      id: 'b_thorns', branch: 'bastion', ico: '🪨', name: 'Thành Lũy Bất Bại',
      max: 12, x: 86, y: 56, req: ['b_sta'],
      desc: (r) => `+25 Max HP & +0.5% Giảm ST mỗi bậc (Hiện tại: +${r * 25} HP, +${(r * 0.5).toFixed(1)}% DEF).`
    },
    {
      id: 'b_key', branch: 'bastion', ico: '💠', name: '★ Ý Chí Thép',
      max: 1, keystone: true, branchReq: 20, x: 94, y: 50, req: ['b_regen', 'b_thorns'],
      desc: () => 'KEYSTONE: Khi HP rơi xuống dưới 30%, tự kích hoạt Khiên Năng Lượng hấp thụ 28% Max HP trong 6s (hồi chiêu 22s).'
    },

    // ---- BRANCH 5: EXPLORER — Bottom-Left (Speed, Gather, Dash, Cave Light) ----
    {
      id: 'e_spd', branch: 'explorer', ico: '🥾', name: 'Bước Chân Gió',
      max: 15, x: 39, y: 62, req: ['root'],
      desc: (r) => `+1.2% Tốc độ di chuyển mỗi bậc (Hiện tại: +${(r * 1.2).toFixed(1)}% / Tối đa: +18%).`
    },
    {
      id: 'e_gather', branch: 'explorer', ico: '⛏', name: 'Thợ Mỏ Lành Nghề',
      max: 12, x: 29, y: 70, req: ['e_spd'],
      desc: (r) => `+8% Tốc độ chặt cây, phá bụi & đào quặng mỗi bậc (Hiện tại: +${r * 8}% / Tối đa: +96%).`
    },
    {
      id: 'e_dash', branch: 'explorer', ico: '🌀', name: 'Bộ Pháp Linh Hoạt',
      max: 12, x: 40, y: 77, req: ['e_spd'],
      desc: (r) => `-3% Tiêu hao Thể lực & hồi chiêu khi Lướt né [Space] mỗi bậc (Hiện tại: -${r * 3}% / Tối đa: -36%).`
    },
    {
      id: 'e_light', branch: 'explorer', ico: '🔦', name: 'Ngọn Lửa Vĩnh Cửu',
      max: 10, x: 20, y: 76, req: ['e_gather'],
      desc: (r) => `+10% Bán kính ánh sáng Đuốc/Đèn trong Hang Động mỗi bậc (Hiện tại: +${r * 10}% / Tối đa: +100%).`
    },
    {
      id: 'e_stamina', branch: 'explorer', ico: '🍃', name: 'Sức Bền Đường Dài',
      max: 10, x: 31, y: 86, req: ['e_dash'],
      desc: (r) => `+6 Max Thể lực & +1% Tốc độ chạy mỗi bậc (Hiện tại: +${r * 6} STA, +${r}% SPD).`
    },
    {
      id: 'e_key', branch: 'explorer', ico: '🧭', name: '★ Bước Chân Lữ Hành',
      max: 1, keystone: true, branchReq: 18, x: 14, y: 87, req: ['e_light', 'e_stamina'],
      desc: () => 'KEYSTONE: +8% Tốc độ di chuyển, +25% tốc độ thu hoạch tài nguyên và +25% tầm sáng hang động.'
    },

    // ---- BRANCH 6: FORTUNE — Bottom-Right (Gold, EXP, Rare Drops, Extra Loot) ----
    {
      id: 'f_greed', branch: 'fortune', ico: '🪙', name: 'Vận May Thương Nhân',
      max: 20, x: 61, y: 62, req: ['root'],
      desc: (r) => `+3% Vàng & EXP rớt từ quái mỗi bậc (Hiện tại: +${r * 3}% / Tối đa: +60%).`
    },
    {
      id: 'f_exp', branch: 'fortune', ico: '📚', name: 'Trí Tuệ Cổ Nhân',
      max: 15, x: 60, y: 77, req: ['f_greed'],
      desc: (r) => `+3.5% Vàng & EXP nhận được mỗi bậc (Hiện tại: +${(r * 3.5).toFixed(1)}% / Tối đa: +52.5%).`
    },
    {
      id: 'f_rare', branch: 'fortune', ico: '🍀', name: 'Bàn Tay Hoàng Kim',
      max: 12, x: 71, y: 70, req: ['f_greed'],
      desc: (r) => `+2% Tỉ lệ rơi nguyên liệu hiếm từ quái mỗi bậc (Hiện tại: +${r * 2}% / Tối đa: +24%).`
    },
    {
      id: 'f_loot', branch: 'fortune', ico: '🎁', name: 'Lộc Kho Báu',
      max: 8, x: 69, y: 86, req: ['f_exp'],
      desc: (r) => `+2% Vàng & EXP và +${Math.floor(r / 4)} vật phẩm thưởng thêm khi đào mỏ/mở rương (Mốc 4 & 8).`
    },
    {
      id: 'f_bargain', branch: 'fortune', ico: '⚖', name: 'Mắt Nhìn Châu Báu',
      max: 10, x: 80, y: 76, req: ['f_rare'],
      desc: (r) => `+1.5% Rơi đồ hiếm & +2% Vàng mỗi bậc (Hiện tại: +${(r * 1.5).toFixed(1)}% Rare, +${r * 2}% Gold/EXP).`
    },
    {
      id: 'f_key', branch: 'fortune', ico: '💎', name: '★ Thợ Săn Kho Báu',
      max: 1, keystone: true, branchReq: 18, x: 86, y: 87, req: ['f_loot', 'f_bargain'],
      desc: () => 'KEYSTONE: +15% Tỉ lệ rớt nguyên liệu hiếm, +20% Vàng/EXP và luôn nhận thêm +1 vật phẩm thưởng khi đào mỏ / mở rương hang.'
    }
  ];

  const NODE_MAP = Object.create(null);
  NODES.forEach(n => { NODE_MAP[n.id] = n; });

  const state = {
    ranks: { root: 1 },
    bonusPoints: 0,
    selectedId: 'v_might',
    open: false,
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
        if (typeof d.bonusPoints === 'number' && d.bonusPoints > 0) {
          state.bonusPoints = Math.floor(d.bonusPoints);
        }
      }
    } catch (_) {}
    state.ranks.root = 1;
  }

  function save() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        ranks: state.ranks,
        bonusPoints: state.bonusPoints || 0
      }));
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
    return Math.max(0, getLevel() - 1) + (state.bonusPoints || 0);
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

  function addBonusPoints(n) {
    const add = Math.max(0, Math.floor(Number(n) || 0));
    if (!add) return;
    state.bonusPoints = (state.bonusPoints || 0) + add;
    save();
    refreshBadge();
    if (state.open) renderModal();
  }

  function canUpgradeNode(id) {
    const n = NODE_MAP[id];
    if (!n || n.free) return { ok: false, reason: 'Nút khởi đầu đã mở sẵn.' };
    const r = getRank(id);
    if (r >= n.max) return { ok: false, reason: 'Đã đạt cấp tối đa.' };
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

  function upgradeNode(id, count = 1) {
    let applied = 0;
    const steps = Math.max(1, Math.min(50, Math.floor(count || 1)));
    for (let i = 0; i < steps; i++) {
      const chk = canUpgradeNode(id);
      if (!chk.ok) break;
      state.ranks[id] = getRank(id) + 1;
      applied++;
    }
    if (!applied) return false;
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
  // BALANCED STAT GETTERS (Clean hard-capped curves for LV. 1 -> LV. 500!)
  // =========================================================================
  function getStats() {
    const atkPct = Math.min(0.95,
      0.02
      + getRank('v_might') * 0.015
      + getRank('v_fury') * 0.012
      + getRank('v_breaker') * 0.01
      + getRank('s_exec') * 0.01
      + (state.furyTimer > 0 ? state.furyStacks * 0.04 : 0)
    );
    const critChance = Math.min(0.32,
      getRank('s_crit') * 0.01
      + getRank('s_swift') * 0.005
      + (getRank('s_key') > 0 ? 0.06 : 0)
    );
    const critDmgBonus = Math.min(1.15,
      getRank('s_cdmg') * 0.03
      + getRank('s_exec') * 0.025
      + getRank('s_reflex') * 0.01
      + (getRank('s_key') > 0 ? 0.25 : 0)
    );
    const bossDmgMul = 1 + Math.min(0.55, getRank('v_boss') * 0.02 + getRank('v_breaker') * 0.015);
    const maxHpBonus = 15 + getRank('b_hp') * 35 + getRank('b_thorns') * 25; // max +1015 HP
    const defReduction = Math.min(0.26, getRank('b_def') * 0.012 + getRank('b_thorns') * 0.005);
    const maxStaminaBonus = getRank('b_sta') * 8 + getRank('e_stamina') * 6; // max +180 STA
    const staminaRegenMul = 1 + getRank('b_sta') * 0.04;
    const hpRegenPerSec = getRank('b_regen') * 1.5; // max +18 HP/s
    const dashCostMul = Math.max(0.45, 1 - getRank('e_dash') * 0.03 - getRank('s_reflex') * 0.02);

    const maxManaBonus = getRank('a_mp') * 10; // max +200 MP
    const manaRegenBonus = getRank('a_regen') * 0.7; // max +10.5 MP/s
    const cooldownMul = Math.max(0.70, 1 - getRank('a_cdr') * 0.016);
    const skillDmgMul = 1 + Math.min(0.50, getRank('a_spow') * 0.02 + getRank('v_fury') * 0.01);
    const manaOnHit = getRank('a_siphon') * 0.8; // max +8 MP/hit

    const speedMul = 1 + Math.min(0.42,
      getRank('e_spd') * 0.012
      + getRank('s_swift') * 0.01
      + getRank('e_stamina') * 0.01
      + (getRank('e_key') > 0 ? 0.08 : 0)
    );
    const gatherMul = 1 + getRank('e_gather') * 0.08 + (getRank('e_key') > 0 ? 0.25 : 0);
    const caveLightMul = 1 + getRank('e_light') * 0.10 + (getRank('e_key') > 0 ? 0.25 : 0);

    const goldExpMul = 1 + Math.min(1.65,
      getRank('f_greed') * 0.03
      + getRank('f_exp') * 0.035
      + getRank('f_loot') * 0.02
      + getRank('f_bargain') * 0.02
      + (getRank('f_key') > 0 ? 0.20 : 0)
    );
    const rareDropBonus = Math.min(0.55,
      getRank('f_rare') * 0.02
      + getRank('f_bargain') * 0.015
      + (getRank('f_key') > 0 ? 0.15 : 0)
    );
    const extraMineLoot = Math.floor(getRank('f_loot') / 4) + (getRank('f_key') > 0 ? 1 : 0);

    return {
      atkMul: 1 + atkPct,
      critChance,
      critDmgBonus,
      lifesteal: getRank('v_leech') * 0.006,
      bossDmgMul,
      hasFuryKeystone: getRank('v_key') > 0,

      maxHpBonus,
      defReduction,
      maxStaminaBonus,
      staminaRegenMul,
      hpRegenPerSec,
      dashCostMul,
      hasShieldKeystone: getRank('b_key') > 0,

      maxManaBonus,
      manaRegenBonus,
      cooldownMul,
      skillDmgMul,
      manaOnHit,
      hasArcaneFlowKeystone: getRank('a_key') > 0,

      speedMul,
      goldExpMul,
      gatherMul,
      caveLightMul,
      rareDropBonus,
      extraMineLoot
    };
  }

  function onBasicHit() {
    if (getRank('v_key') > 0) {
      state.furyStacks = Math.min(5, state.furyStacks + 1);
      state.furyTimer = 5.0;
    }
  }

  function consumeArcaneFlow() {
    if (getRank('a_key') <= 0) return { empowered: false, manaMul: 1, dmgMul: 1 };
    state.arcaneCastCount++;
    if (state.arcaneCastCount >= 4) {
      state.arcaneCastCount = 0;
      return { empowered: true, manaMul: 0.65, dmgMul: 1.20 };
    }
    return { empowered: false, manaMul: 1, dmgMul: 1 };
  }

  function tryAbsorbDamage(amount, curHp, maxHp) {
    let rem = amount;
    if (state.shieldHp > 0 && state.shieldTimer > 0) {
      const abs = Math.min(state.shieldHp, rem);
      state.shieldHp -= abs;
      rem -= abs;
    }
    if (getRank('b_key') > 0 && state.shieldCd <= 0 && (curHp - rem) <= maxHp * 0.30 && (curHp - rem) > 0) {
      state.shieldHp = Math.round(maxHp * 0.28);
      state.shieldTimer = 6.0;
      state.shieldCd = 22.0;
      if (state.hooks.showToast) {
        state.hooks.showToast('💠 Ý Chí Thép Kích Hoạt!', `Tạo Khiên Năng Lượng hấp thụ ${state.shieldHp} sát thương trong 6s!`);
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
  // UI RENDERING (6-Branch Interactive SVG Constellation + Quick-Spend Controls)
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
              <div class="tt-title">CÂY THIÊN PHÚ 6 NHÁNH • TALENT TREE</div>
              <div class="tt-sub">+1 điểm/cấp (LV. 500) • 37 nút chiến thuật • Shift+Click cộng nhanh +5</div>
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
        const stroke = active ? bcol : (canGlow ? 'rgba(220,210,185,0.42)' : 'rgba(110,120,155,0.24)');
        const sw = active ? '0.78' : '0.42';
        const dash = active ? '' : 'stroke-dasharray="1.1 1.0"';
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
      btn.title = `${n.name} (${r}/${n.max}) — Shift+Click: +5`;
      btn.innerHTML = `<span class="tt-node-ico">${n.ico}</span><span class="tt-node-rank">${n.free ? 'GỐC' : `${r}/${n.max}`}</span>`;
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        if (ev.shiftKey && chk.ok) {
          state.selectedId = n.id;
          upgradeNode(n.id, 5);
        } else if (state.selectedId === n.id && chk.ok) {
          upgradeNode(n.id, 1);
        } else {
          state.selectedId = n.id;
          renderModal();
        }
      });
      btn.addEventListener('dblclick', (ev) => {
        ev.stopPropagation();
        state.selectedId = n.id;
        upgradeNode(n.id, 1);
      });
      layer.appendChild(btn);
    }

    // Inspector card with +1 / +5 / MAX quick buttons!
    const sel = NODE_MAP[state.selectedId] || NODE_MAP.root;
    const sr = getRank(sel.id);
    const chk = canUpgradeNode(sel.id);
    const remRanks = Math.max(0, sel.max - sr);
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
      <div class="tt-up-row">
        <button class="tt-up-btn" id="tt-do-up" ${chk.ok ? '' : 'disabled'}>
          ${sel.free ? '✓ Mở Sẵn' : (sr >= sel.max ? '★ TỐI ĐA' : (chk.ok ? '⬆ +1 Điểm' : '🔒 Khóa'))}
        </button>
        ${(chk.ok && remRanks > 1 && avail > 1) ? `<button class="tt-up-btn tt-up-quick" id="tt-do-up5">+${Math.min(5, remRanks, avail)}</button>` : ''}
        ${(chk.ok && remRanks > 1 && avail > 1) ? `<button class="tt-up-btn tt-up-max" id="tt-do-max">MAX</button>` : ''}
      </div>
    `;
    const upBtn = insp.querySelector('#tt-do-up');
    if (upBtn && chk.ok) upBtn.addEventListener('click', () => upgradeNode(sel.id, 1));
    const up5Btn = insp.querySelector('#tt-do-up5');
    if (up5Btn && chk.ok) up5Btn.addEventListener('click', () => upgradeNode(sel.id, 5));
    const maxBtn = insp.querySelector('#tt-do-max');
    if (maxBtn && chk.ok) maxBtn.addEventListener('click', () => upgradeNode(sel.id, remRanks));

    // Summary card
    const st = getStats();
    const sum = el.querySelector('#tt-summary');
    sum.innerHTML = `
      <div class="tt-summary-title">Tổng Chỉ Số (${getSpentPoints()}/${getEarnedPoints()} điểm)</div>
      <div class="tt-stat-row"><span>⚔ Tổng ATK / 👑 Boss</span><span>+${Math.round((st.atkMul - 1) * 100)}% / +${Math.round((st.bossDmgMul - 1) * 100)}%</span></div>
      <div class="tt-stat-row"><span>🎯 CRIT / 💥 ST CRIT</span><span>+${(st.critChance * 100).toFixed(1)}% / +${Math.round(st.critDmgBonus * 100)}%</span></div>
      <div class="tt-stat-row"><span>❤ HP / 💚 Hồi / 🛡 DEF</span><span>+${st.maxHpBonus} / +${st.hpRegenPerSec.toFixed(0)}/s / +${Math.round(st.defReduction * 100)}%</span></div>
      <div class="tt-stat-row"><span>💧 MP / Hồi / Hút MP</span><span>+${st.maxManaBonus} / +${st.manaRegenBonus.toFixed(1)}/s / +${st.manaOnHit.toFixed(1)}</span></div>
      <div class="tt-stat-row"><span>⚡ SKL DMG / ⏳ CD</span><span>+${Math.round((st.skillDmgMul - 1) * 100)}% / -${Math.round((1 - st.cooldownMul) * 100)}%</span></div>
      <div class="tt-stat-row"><span>🥾 Tốc / ⛏ Thu hoạch</span><span>+${Math.round((st.speedMul - 1) * 100)}% / +${Math.round((st.gatherMul - 1) * 100)}%</span></div>
      <div class="tt-stat-row"><span>🪙 Vàng & EXP / 🍀 Hiếm</span><span>+${Math.round((st.goldExpMul - 1) * 100)}% / +${Math.round(st.rareDropBonus * 100)}%</span></div>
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
    addBonusPoints,
    onBasicHit,
    consumeArcaneFlow,
    tryAbsorbDamage,
    update,
    refreshBadge
  };
})();
