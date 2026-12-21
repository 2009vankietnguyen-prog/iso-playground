(() => {
  'use strict';

  /**
   * RPG SYSTEMS MODULE (rpg_systems.js)
   * Complete Gold Economy, Buy/Sell Shop, Forge Tool Upgrades, Sleep Time-Skip,
   * 3-Tab World Journal [J] (Shards/Quests, Lore, Achievements), Full Auto-Save,
   * Interior Object Interaction Handler, and 6/6 Core Shards True Ending Celebration.
   */

  const RPG_SAVE_KEY = 'iso_rpg_save_v1';

  const LORE_ENTRIES = {
    MEADOW:  { title: 'Ký Ức Thảo Nguyên', text: 'Bệ Lõi Thiên Cầu tại Meadow Hub từng là trái tim giữ cho 6 hòn đảo lơ lửng hài hòa giữa bầu trời. Khi 6 Mảnh Lõi tụ hội, ánh sáng cổ đại sẽ hồi sinh.' },
    WOODS:   { title: 'Lời Thì Thầm Đại Ngàn', text: 'Ba Đền Cổ Thụ nằm ẩn trong các trảng rừng Emerald Woods. Bấm [Q] Firefly Sonar để lắng nghe tiếng vọng của chúng, và đi theo rễ phát sáng vào ban đêm.' },
    CYBER:   { title: 'Nhật Ký AI Neon', text: 'Hệ thống Cổng Laser tại Quảng trường Đông Bắc được cấp nguồn ngầm bởi 3 Trạm Biến Áp. Kính lọc [Q] Cyber-Vision sẽ làm lộ toàn bộ mạch cáp dưới mặt đường.' },
    PYRAMID: { title: 'Bia Đá Mặt Trời', text: 'Bốn Trụ Gương Obelisk dọc hành lang xoắn ốc phải phản chiếu tia sáng liên hoàn vào cổng Kim Tự Tháp. Kho báu ảo ảnh hiện nguyên hình rõ nhất lúc Hoàng Hôn.' },
    FROST:   { title: 'Biên Niên Băng Cực', text: 'Bốn Đài Lửa Cổ giữ ấm tuyến Đại Lộ Băng Hoàng Gia. Hai sân trượt băng cánh Đông và Tây cất giấu cổ vật cho những ai biết tận dụng tinh thể chặn làm điểm dừng.' },
    FOUNDRY: { title: 'Bản Vẽ Lò Cao', text: 'Ba Van Hơi Nước phải mở đúng thứ tự 1 → 2 → 3 để tránh quá áp. Các trạm Xe Goòng giúp công nhân di chuyển tức thời qua những rãnh dung nham nóng bỏng.' }
  };

  const RUMORS = [
    'Tin đồn #1: Ở Emerald Woods, ban đêm rễ cây phát sáng mở ra lối tắt nối giữa các trảng rừng!',
    'Tin đồn #2: Tại Sunken Pyramid, 3 Rương Ảo Ảnh hiện nguyên hình rõ nhất vào khung giờ Hoàng Hôn (16h–20h).',
    'Tin đồn #3: Trên Frost Citadel có 2 Sân Trượt Băng cánh Đông & Tây — trượt đúng góc sẽ tới rương cổ vật!',
    'Tin đồn #4: Trong mỗi hang động ở 6 đảo đều có mạch quặng quý và 1 Rương Kho Báu bí mật ở phòng sâu nhất.'
  ];

  const SHOP_ITEMS = [
    { id: 'boots',        name: 'Giày Chạy Nhanh',      icon: '🥾', price: 150, desc: 'Tăng vĩnh viễn +22% tốc độ di chuyển trên mọi đảo.' },
    { id: 'lantern',      name: 'Đèn Lồng Sáng Rộng',   icon: '🏮', price: 180, desc: 'Mở rộng vùng sáng ấm áp vào ban đêm & trong hang.' },
    { id: 'magnet',       name: 'Bùa Hút Đồ',           icon: '🧲', price: 220, desc: 'Tăng tầm tự động gom tài nguyên và thưởng +20% Gold.' },
    { id: 'treasure_map', name: 'Bản Đồ Kho Báu',       icon: '🗺', price: 140, desc: 'Mở khóa toàn bộ gợi ý vị trí bí mật trong Sổ Tay [J].' },
    { id: 'bag_expand',   name: 'Mở Rộng Túi Đồ (+8 Ô)',icon: '🎒', price: 450, desc: 'Nâng sức chứa Túi Đồ từ 24 ô lên tối đa 32 ô vĩnh viễn!' }
  ];

  const SHOP_SUPPLIES = [
    { id: 'hp_potion',      qty: 1, name: 'Bình Máu Đỏ',     icon: '🧪', price: 45,  desc: 'Hồi +65 HP ngay lập tức.' },
    { id: 'mana_potion',    qty: 1, name: 'Bình Mana Xanh',  icon: '💧', price: 55,  desc: 'Hồi +65 Mana & +45 Năng lượng.' },
    { id: 'stamina_potion', qty: 1, name: 'Bình Thể Lực',    icon: '⚡', price: 40,  desc: 'Hồi +85 Stamina để lướt né liên tục.' },
    { id: 'fiber',          qty: 5, name: 'Bó 5 Sợi Cỏ',     icon: '🌿', price: 30,  desc: 'Nguyên liệu chế tạo Giáp Da, Giáp Sắt & Bình Thể Lực.' },
    { id: 'upgrade_stone',  qty: 1, name: 'Đá Cường Hóa',    icon: '🔶', price: 180, desc: 'Dùng tại Đe Rèn để cường hóa Vũ Khí & Giáp lên +1 → +10!' }
  ];

  const SELL_PRICES = {
    stick: 4, fiber: 5, oak_wood: 8, woods_log: 12, frost_pine: 14, palm_wood: 12, charred_wood: 16,
    holo_timber: 22, scrap_wood: 10, stone: 10, iron_ore: 24, ice_shard: 32,
    desert_amber: 30, glow_shroom: 18, berries: 6, forest_berry: 8, resin: 16, neon_core: 55,
    starlight_dust: 65, ancient_relic: 90, ancient_leaf: 45, upgrade_stone: 90,
    bread: 15, herb_soup: 32, hp_potion: 22, mana_potion: 28, stamina_potion: 20,
    wooden_axe: 12, stone_axe: 25, iron_axe: 55, torch: 10,
    wooden_sword: 15, stone_sword: 35, iron_sword: 90,
    emerald_glaive: 220, verdant_reaper: 420, solar_blade: 750, eclipse_scimitar: 1400,
    crystal_sword: 2200, frost_battleaxe: 3600, magma_hammer: 5500, supernova_cleaver: 8500,
    neon_katana: 14000, singularity_edge: 28000,
    leather_helmet: 25, leather_armor: 35, leather_leggings: 28,
    iron_helmet: 75, iron_armor: 110, iron_leggings: 85, swift_boots: 95, crystal_shield: 260, boss_crown: 650
  };

  const AXE_TIERS = [
    { tier: 1, name: 'Rìu Gỗ',       icon: '🪓', gold: 0,   ore: 0,  desc: 'Công cụ cơ bản — chặt cây Vòng 2.' },
    { tier: 2, name: 'Rìu Đá',       icon: '⛏', gold: 90,  ore: 0,  desc: 'Tăng +35% tốc độ chặt & đào mạch quặng.' },
    { tier: 3, name: 'Rìu Sắt',      icon: '⚒', gold: 180, ore: 3,  desc: 'Tăng +70% tốc độ chặt, phá quặng cực nhanh.' },
    { tier: 4, name: 'Rìu Thiên Cầu',icon: '🌟', gold: 320, ore: 6,  desc: 'Tốc độ tối thượng + thưởng thêm tài nguyên hiếm!' }
  ];

  const SIDE_QUESTS = {
    MEADOW:  { title: 'Thu gom gỗ sửa cối xay',  needId: 'oak_wood',    needQty: 4, rewardGold: 85 },
    WOODS:   { title: 'Hái nấm phát sáng rừng',  needId: 'glow_shroom', needQty: 3, rewardGold: 95 },
    CYBER:   { title: 'Thu hồi linh kiện phế',   needId: 'scrap_wood',  needQty: 4, rewardGold: 110 },
    PYRAMID: { title: 'Tìm gỗ cọ ốc đảo',        needId: 'palm_wood',   needQty: 4, rewardGold: 100 },
    FROST:   { title: 'Gom thông tuyết nhóm lò', needId: 'frost_pine',  needQty: 4, rewardGold: 105 },
    FOUNDRY: { title: 'Đào quặng sắt Lò Cao',    needId: 'iron_ore',    needQty: 3, rewardGold: 130 }
  };

  const ACHIEVEMENTS = [
    { id: 'first_gold',    name: 'Thương Nhân Tập Sự',   desc: 'Sở hữu ít nhất 200 Gold.' },
    { id: 'shop_buyer',    name: 'Trang Bị Sẵn Sàng',    desc: 'Mua ít nhất 1 vật phẩm từ Cửa Hàng.' },
    { id: 'forge_master',  name: 'Thợ Rèn Bậc Thầy',     desc: 'Nâng cấp rìu lên Rìu Sắt hoặc Rìu Thiên Cầu.' },
    { id: 'lore_scholar',  name: 'Học Giả Cổ Đại',       desc: 'Đọc ít nhất 3 trang Lore trong các Đền / Phòng Lab.' },
    { id: 'frost_braziers',name: 'Ngọn Lửa Băng Cực',    desc: 'Thắp sáng đủ 4 Đài Lửa Cổ ở Frost Citadel.' },
    { id: 'solar_mirror',  name: 'Kẻ Giải Mã Mặt Trời',  desc: 'Căn chỉnh đủ 4 Trụ Gương Obelisk ở Sunken Pyramid.' },
    { id: 'cave_explorer', name: 'Thợ Săn Hang Động',    desc: 'Mở ít nhất 5 Rương Kho Báu hoặc Mạch Quặng trong hang.' },
    { id: 'core_guardian', name: 'Người Gìn Giữ Thiên Cầu', desc: 'Cắm đủ 6/6 Mảnh Lõi Thiên Cầu tại Central Meadow.' }
  ];

  const STASH_KEY = 'iso_stash_v1';
  const STASH_CAP = 24;

  const state = {
    gold: 120,
    axeTier: 1,
    weaponEnhance: 0, // +0 -> +10 (+15% ATK per level!)
    armorEnhance: 0,  // +0 -> +10 (+45 Max HP & +2% DEF per level!)
    stash: Array.from({ length: STASH_CAP }, () => null),
    shopItems: { boots: false, lantern: false, magnet: false, treasure_map: false, bag_expand: false },
    loreUnlocked: {},
    openedChests: {},
    cavesLooted: 0,
    quests: {},
    achievements: {},
    endingShown: false,
    title: '',
    modalOpen: false,
    hooks: {}
  };

  let hudEl = null;
  let modalEl = null;
  let journalTab = 'shards';
  let shopTab = 'buy';

  function load() {
    try {
      const raw = localStorage.getItem(RPG_SAVE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (typeof d.gold === 'number') state.gold = d.gold;
      if (typeof d.axeTier === 'number') state.axeTier = d.axeTier;
      if (typeof d.weaponEnhance === 'number') state.weaponEnhance = Math.max(0, Math.min(10, d.weaponEnhance));
      if (typeof d.armorEnhance === 'number') state.armorEnhance = Math.max(0, Math.min(10, d.armorEnhance));
      if (d.shopItems) Object.assign(state.shopItems, d.shopItems);
      try {
        const sraw = localStorage.getItem(STASH_KEY);
        if (sraw) {
          const arr = JSON.parse(sraw);
          if (Array.isArray(arr)) {
            for (let i = 0; i < STASH_CAP; i++) state.stash[i] = arr[i] || null;
          }
        }
      } catch (_) {}
      if (d.loreUnlocked) state.loreUnlocked = d.loreUnlocked;
      if (d.openedChests) state.openedChests = d.openedChests;
      if (typeof d.cavesLooted === 'number') state.cavesLooted = d.cavesLooted;
      if (d.quests) state.quests = d.quests;
      if (d.achievements) state.achievements = d.achievements;
      state.endingShown = !!d.endingShown;
      state.title = d.title || '';
    } catch (_) {}
  }

  function save() {
    try {
      localStorage.setItem(RPG_SAVE_KEY, JSON.stringify({
        gold: state.gold,
        axeTier: state.axeTier,
        weaponEnhance: state.weaponEnhance,
        armorEnhance: state.armorEnhance,
        shopItems: state.shopItems,
        loreUnlocked: state.loreUnlocked,
        openedChests: state.openedChests,
        cavesLooted: state.cavesLooted,
        quests: state.quests,
        achievements: state.achievements,
        endingShown: state.endingShown,
        title: state.title
      }));
      localStorage.setItem(STASH_KEY, JSON.stringify(state.stash));
    } catch (_) {}
    refreshHud();
  }

  function checkAchievements() {
    const unlock = (id) => {
      if (state.achievements[id]) return;
      state.achievements[id] = true;
      const a = ACHIEVEMENTS.find((x) => x.id === id);
      if (a && state.hooks.showToast) state.hooks.showToast(`🏆 Thành tựu: ${a.name}!`, a.desc);
    };
    if (state.gold >= 200) unlock('first_gold');
    if (Object.values(state.shopItems).some(Boolean)) unlock('shop_buyer');
    if (state.axeTier >= 3) unlock('forge_master');
    if (Object.keys(state.loreUnlocked).length >= 3) unlock('lore_scholar');
    if (state.cavesLooted >= 5) unlock('cave_explorer');
    if (window.BIOME_MECHANICS && window.BIOME_MECHANICS.prog) {
      const p = window.BIOME_MECHANICS.prog;
      if (p.frostBraziers && p.frostBraziers.every(Boolean)) unlock('frost_braziers');
      if (p.collected && p.collected.PYRAMID) unlock('solar_mirror');
      if (window.BIOME_MECHANICS.countSocketed() >= 6) {
        unlock('core_guardian');
        if (!state.endingShown) triggerTrueEnding();
      }
    }
    save();
  }

  function countInvItem(inv, id) {
    if (!inv) return 0;
    if (Array.isArray(inv.slots)) {
      let total = 0;
      for (const sl of inv.slots) { if (sl && sl.id === id) total += sl.qty || 0; }
      return total;
    }
    return (inv.items && inv.items[id]) || 0;
  }

  function consumeInvItem(inv, id, qty) {
    if (!inv || qty <= 0) return false;
    if (countInvItem(inv, id) < qty) return false;
    if (Array.isArray(inv.slots)) {
      let rem = qty;
      for (let i = 0; i < inv.slots.length && rem > 0; i++) {
        const sl = inv.slots[i];
        if (sl && sl.id === id) {
          const take = Math.min(sl.qty, rem);
          sl.qty -= take;
          rem -= take;
          if (sl.qty <= 0) inv.slots[i] = null;
        }
      }
      return true;
    }
    if (inv.items && inv.items[id] >= qty) {
      inv.items[id] -= qty;
      if (inv.items[id] <= 0) delete inv.items[id];
      return true;
    }
    return false;
  }

  function listSellableEntries(inv) {
    const map = {};
    if (inv && Array.isArray(inv.slots)) {
      for (const sl of inv.slots) {
        if (sl && sl.qty > 0 && SELL_PRICES[sl.id]) {
          map[sl.id] = (map[sl.id] || 0) + sl.qty;
        }
      }
    } else if (inv && inv.items) {
      for (const [id, qty] of Object.entries(inv.items)) {
        if (qty > 0 && SELL_PRICES[id]) map[id] = qty;
      }
    }
    return Object.entries(map);
  }

  function addGold(amount) {
    const bonus = (amount > 0 && state.shopItems.magnet) ? Math.round(amount * 1.2) : amount;
    state.gold = Math.max(0, state.gold + bonus);
    if (bonus > 0 && window.AudioSFX) window.AudioSFX.play('gold');
    checkAchievements();
    return bonus;
  }

  function ensureHud() {
    if (hudEl) return hudEl;
    hudEl = document.createElement('div');
    hudEl.id = 'rpg-gold-hud';
    hudEl.innerHTML = `
      <span class="rpg-gold-pill" id="rpg-gold-val">🪙 120 G</span>
      <button class="rpg-j-btn" id="rpg-journal-btn" title="Mở Sổ Tay Thế Giới (J)">📖 [J] Sổ Tay</button>
    `;
    document.body.appendChild(hudEl);
    hudEl.querySelector('#rpg-journal-btn').onclick = () => toggleJournalModal();
    return hudEl;
  }

  function refreshHud() {
    const el = ensureHud();
    const gEl = el.querySelector('#rpg-gold-val');
    if (gEl) gEl.textContent = (state.title ? '👑 ' : '🪙 ') + `${state.gold} G`;
    const jEl = el.querySelector('#rpg-journal-btn');
    if (jEl && window.I18N) jEl.textContent = window.I18N.t('hud.journal');
  }

  if (window.I18N && window.I18N.onChange) {
    window.I18N.onChange(() => refreshHud());
  }

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'rpg-modal-overlay';
    modalEl.innerHTML = `<div class="rpg-modal-card" id="rpg-modal-card"></div>`;
    modalEl.addEventListener('click', (e) => { if (e.target === modalEl) closeModal(); });
    document.body.appendChild(modalEl);
    return modalEl;
  }

  function openModalHtml(html) {
    if (state.hooks.onBeforeOpen) state.hooks.onBeforeOpen();
    const m = ensureModal();
    m.querySelector('#rpg-modal-card').innerHTML = html;
    if (!state.modalOpen && window.AudioSFX) window.AudioSFX.play('ui_open');
    m.classList.add('open');
    state.modalOpen = true;
    return m.querySelector('#rpg-modal-card');
  }

  function closeModal() {
    if (state.modalOpen && window.AudioSFX) window.AudioSFX.play('ui_close');
    if (modalEl) modalEl.classList.remove('open');
    state.modalOpen = false;
  }

  // =========================================================================
  // 1. SLEEP MODAL (06:00 Sáng / 20:00 Đêm)
  // =========================================================================
  function openSleepModal() {
    const card = openModalHtml(`
      <div class="rpg-m-head"><span>🛏 NGHỈ NGƠI TẠI GIƯỜNG</span><button class="rpg-m-x" id="rpg-close">✕ [Esc]</button></div>
      <div class="rpg-m-body">
        <p style="margin:0 0 8px;color:#d6cde3;font-size:12px;text-align:center;">Nghỉ ngơi giúp hồi đầy 100% HP, Stamina &amp; chuyển nhanh thời điểm trong ngày:</p>
        <div class="sleep-grid">
          <button class="sleep-card" id="sl-morning">
            <div class="sleep-ico">☀️</div>
            <div class="sleep-name">Thức dậy 06:00 Sáng</div>
            <div class="sleep-sub">Bình minh trong lành, an toàn farm gỗ &amp; làm nhiệm vụ</div>
          </button>
          <button class="sleep-card" id="sl-night">
            <div class="sleep-ico">🌙</div>
            <div class="sleep-name">Tỉnh giấc 20:00 Đêm</div>
            <div class="sleep-sub">Săn Đêm rớt Mảnh Ánh Sao &amp; ×1.8 Gold từ quái!</div>
          </button>
        </div>
      </div>
    `);
    card.querySelector('#rpg-close').onclick = closeModal;
    const doSleep = (hr, label) => {
      if (window.ATMOSPHERE && window.ATMOSPHERE.setTime) window.ATMOSPHERE.setTime(hr, 0);
      if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.state) {
        window.SURVIVAL_REBUILD.state.hp = window.SURVIVAL_REBUILD.getMaxHp();
        window.SURVIVAL_REBUILD.state.stamina = window.SURVIVAL_REBUILD.getMaxStamina ? window.SURVIVAL_REBUILD.getMaxStamina() : 100;
        window.SURVIVAL_REBUILD.save();
      }
      if (window.AudioSFX) window.AudioSFX.play('sleep');
      closeModal();
      if (state.hooks.showToast) state.hooks.showToast('🛏 Đã nghỉ ngơi đầy năng lượng!', label);
    };
    card.querySelector('#sl-morning').onclick = () => doSleep(6, 'Đã chuyển sang 06:00 Bình Minh + Hồi 100% HP!');
    card.querySelector('#sl-night').onclick = () => doSleep(20, 'Đã chuyển sang 20:00 Đêm Săn Kho Báu + Hồi 100% HP!');
  }

  // =========================================================================
  // 1b. AAA BULLETIN / RUMOR & BOUNTY NOTICE BOARD MODAL (v10)
  // =========================================================================
  function openBulletinBoardModal(rk = 'MEADOW') {
    const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
    const q = SIDE_QUESTS[rk] || SIDE_QUESTS.MEADOW;
    const qSt = state.quests[rk] || 'none';
    const have = countInvItem(inv, q.needId);
    const canTurnIn = qSt === 'active' && have >= q.needQty;

    const bountyBtnHtml = qSt === 'done'
      ? `<button class="rpg-act-btn done" disabled>✓ Đã Hoàn Thành</button>`
      : (qSt === 'none'
        ? `<button class="rpg-act-btn" id="bb-accept">📜 Nhận Hợp Đồng</button>`
        : (canTurnIn
          ? `<button class="rpg-act-btn" id="bb-claim">🎁 Giao Nộp (+${q.rewardGold}G)</button>`
          : `<button class="rpg-act-btn dim" disabled>Đang có ${have}/${q.needQty}</button>`));

    const rumorCards = RUMORS.map((txt, idx) => `
      <div class="notice-card">
        <span class="notice-pin"></span>
        <div class="notice-title">📌 Tin Đồn #${idx + 1}</div>
        <div class="notice-body">${txt}</div>
      </div>
    `).join('');

    const card = openModalHtml(`
      <div class="rpg-m-head"><span>📋 BẢNG TIN QUÁN TRỌ &amp; HỢP ĐỒNG SĂN THƯỞNG</span><button class="rpg-m-x" id="rpg-close">✕ [Esc]</button></div>
      <div class="rpg-m-body">
        <div class="notice-grid">
          <div class="notice-card notice-bounty">
            <div>
              <div class="notice-title" style="color:#ffd166;font-size:13px;">⚔ HỢP ĐỒNG ĐẢO HIỆN TẠI: ${q.title}</div>
              <div class="notice-body">Yêu cầu: <b>${q.needQty}× ${q.needId}</b> &nbsp;•&nbsp; Thưởng: <b style="color:#ffe082;">+${q.rewardGold} Gold &amp; +180 EXP</b></div>
            </div>
            ${bountyBtnHtml}
          </div>
          ${rumorCards}
        </div>
      </div>
    `);
    card.querySelector('#rpg-close').onclick = closeModal;
    const accBtn = card.querySelector('#bb-accept');
    if (accBtn) accBtn.onclick = () => {
      state.quests[rk] = 'active';
      save();
      if (window.AudioSFX) window.AudioSFX.play('pickup');
      if (state.hooks.showToast) state.hooks.showToast(`📜 Nhận hợp đồng: ${q.title}`, `Thu thập ${q.needQty}× ${q.needId} rồi quay lại giao nộp!`);
      openBulletinBoardModal(rk);
    };
    const clmBtn = card.querySelector('#bb-claim');
    if (clmBtn) clmBtn.onclick = () => {
      if (countInvItem(inv, q.needId) < q.needQty) return;
      consumeInvItem(inv, q.needId, q.needQty);
      state.quests[rk] = 'done';
      const g = addGold(q.rewardGold);
      if (window.LEVEL_SYSTEM) window.LEVEL_SYSTEM.addExp(180);
      if (state.hooks.onInventoryChanged) state.hooks.onInventoryChanged();
      if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
      if (state.hooks.showToast) state.hooks.showToast(`🎉 Hoàn thành: ${q.title}!`, `Nhận thưởng +${g} Gold & +180 EXP!`);
      openBulletinBoardModal(rk);
    };
  }

  // =========================================================================
  // 2. SHOP MODAL (BUY / SELL WITH GOLD)
  // =========================================================================
  function openShopModal() {
    const inv = state.hooks.getInventory ? state.hooks.getInventory() : { items: {} };
    const defs = state.hooks.getItemDefs ? state.hooks.getItemDefs() : {};

    let content = '';
    if (shopTab === 'buy') {
      const permHtml = SHOP_ITEMS.map((it) => {
        const owned = !!state.shopItems[it.id];
        const canBuy = !owned && state.gold >= it.price;
        return `
          <div class="rpg-row">
            <div><b>${it.icon} ${it.name}</b><div class="rpg-sub">${it.desc}</div></div>
            <button class="rpg-act-btn ${owned ? 'done' : (canBuy ? '' : 'dim')}" data-buy="${it.id}" ${owned || !canBuy ? 'disabled' : ''}>
              ${owned ? 'Đã sở hữu ✓' : `Mua ${it.price} G`}
            </button>
          </div>`;
      }).join('');
      const supHtml = SHOP_SUPPLIES.map((it) => {
        const canBuy = state.gold >= it.price;
        return `
          <div class="rpg-row">
            <div><b>${it.icon} ${it.name}</b><div class="rpg-sub">${it.desc}</div></div>
            <button class="rpg-act-btn ${canBuy ? '' : 'dim'}" data-sup="${it.id}" ${!canBuy ? 'disabled' : ''}>
              Mua ${it.price} G
            </button>
          </div>`;
      }).join('');
      content = `<div class="rpg-sec" style="font-size:10px;color:#ffd166;font-weight:900;letter-spacing:0.7px;">✦ NÂNG CẤP VĨNH VIỄN</div>${permHtml}<div class="rpg-sec" style="font-size:10px;color:#5ef2ff;font-weight:900;letter-spacing:0.7px;margin-top:8px;">🧪 VẬT TƯ &amp; ĐÁ CƯỜNG HÓA</div>${supHtml}`;
    } else {
      const entries = listSellableEntries(inv);
      if (!entries.length) {
        content = `<p style="color:#b5a8c4;font-size:12px;">Túi đồ chưa có tài nguyên để bán (hãy chặt cây, phá bụi hoặc đào quặng trong hang).</p>`;
      } else {
        content = entries.map(([id, qty]) => {
          const price = SELL_PRICES[id];
          const label = (defs[id] && defs[id].name) || id;
          return `
            <div class="rpg-row">
              <div><b>${label}</b> <span class="rpg-sub">×${qty} • ${price} G / cái</span></div>
              <div style="display:flex;gap:6px;">
                <button class="rpg-act-btn" data-sell1="${id}">Bán 1 (+${price}G)</button>
                <button class="rpg-act-btn" data-sellall="${id}">Bán hết (+${price * qty}G)</button>
              </div>
            </div>`;
        }).join('');
      }
    }

    const tr = (k) => (window.I18N ? window.I18N.t(k) : k);
    const card = openModalHtml(`
      <div class="rpg-m-head"><span>${tr('rpg.shop.title')} • 🪙 ${state.gold} G</span><button class="rpg-m-x" id="rpg-close">✕</button></div>
      <div class="rpg-tabs">
        <button class="rpg-tab ${shopTab === 'buy' ? 'active' : ''}" id="st-buy">${tr('rpg.shop.buy')}</button>
        <button class="rpg-tab ${shopTab === 'sell' ? 'active' : ''}" id="st-sell">${tr('rpg.shop.sell')}</button>
      </div>
      <div class="rpg-m-body">${content}</div>
    `);
    card.querySelector('#rpg-close').onclick = closeModal;
    card.querySelector('#st-buy').onclick = () => { shopTab = 'buy'; openShopModal(); };
    card.querySelector('#st-sell').onclick = () => { shopTab = 'sell'; openShopModal(); };

    card.querySelectorAll('[data-buy]').forEach((btn) => {
      btn.onclick = () => {
        const it = SHOP_ITEMS.find((x) => x.id === btn.dataset.buy);
        if (!it || state.shopItems[it.id] || state.gold < it.price) return;
        state.gold -= it.price;
        state.shopItems[it.id] = true;
        if (window.AudioSFX) window.AudioSFX.play('buy');
        checkAchievements();
        if (state.hooks.showToast) state.hooks.showToast(`🛒 Đã mua ${it.name}!`, it.desc);
        openShopModal();
      };
    });
    card.querySelectorAll('[data-sup]').forEach((btn) => {
      btn.onclick = () => {
        const it = SHOP_SUPPLIES.find((x) => x.id === btn.dataset.sup);
        if (!it || state.gold < it.price) return;
        state.gold -= it.price;
        if (state.hooks.addItem) state.hooks.addItem(it.id, it.qty || 1);
        if (window.AudioSFX) window.AudioSFX.play('buy');
        save();
        if (state.hooks.showToast) state.hooks.showToast(`🛒 Đã mua ${it.name}!`, `+${it.qty || 1} vào Túi Đồ.`);
        openShopModal();
      };
    });
    card.querySelectorAll('[data-sell1]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.sell1;
        if (!consumeInvItem(inv, id, 1)) return;
        const gained = addGold(SELL_PRICES[id]);
        if (state.hooks.onInventoryChanged) state.hooks.onInventoryChanged();
        if (state.hooks.showToast) state.hooks.showToast(`🪙 Bán thành công!`, `Nhận +${gained} Gold.`);
        openShopModal();
      };
    });
    card.querySelectorAll('[data-sellall]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.sellall;
        const qty = countInvItem(inv, id);
        if (qty <= 0 || !consumeInvItem(inv, id, qty)) return;
        const gained = addGold(SELL_PRICES[id] * qty);
        if (state.hooks.onInventoryChanged) state.hooks.onInventoryChanged();
        if (state.hooks.showToast) state.hooks.showToast(`🪙 Bán hết ×${qty}!`, `Nhận +${gained} Gold.`);
        openShopModal();
      };
    });
  }

  // =========================================================================
  // 3. FORGE ENHANCEMENT MODAL (+1 -> +10 WEAPON & ARMOR MASTERWORK — v11)
  // =========================================================================
  function getEnhanceCost(curLv) {
    const next = curLv + 1;
    const gold = Math.round(140 * Math.pow(next, 1.55));
    const ores = next <= 4 ? next * 2 : 0;
    const stones = next >= 5 ? (next - 3) : 0;
    return { next, gold, ores, stones };
  }

  function openForgeModal() {
    const inv = state.hooks.getInventory ? state.hooks.getInventory() : { slots: [] };
    const oreQty = countInvItem(inv, 'iron_ore');
    const stoneQty = countInvItem(inv, 'upgrade_stone');

    const buildCard = (kind, title, curLv, descNow, descNext) => {
      const isMax = curLv >= 10;
      const c = getEnhanceCost(curLv);
      const can = !isMax && state.gold >= c.gold && oreQty >= c.ores && stoneQty >= c.stones;
      const matTxt = c.ores > 0 ? `${c.ores} Quặng Sắt` : `${c.stones} Đá Cường Hóa`;
      return `
        <div class="rpg-row" style="align-items:flex-start;flex-direction:column;gap:8px;">
          <div style="display:flex;justify-content:space-between;width:100%;align-items:center;">
            <b style="font-size:13.5px;color:#ffe399;">${title} <span style="color:#5ef2ff;">+${curLv}</span> / +10</b>
            <span style="font-size:11px;color:#8affb8;font-weight:900;">${descNow}</span>
          </div>
          <div class="rpg-sub">${isMax ? '✨ Đã đạt cấp cường hóa tối đa!' : `Cấp tiếp theo (+${c.next}): <b style="color:#ffd166;">${descNext}</b> • Cần: <b>${c.gold}G</b> + <b>${matTxt}</b>`}</div>
          <button class="rpg-act-btn ${isMax ? 'done' : (can ? '' : 'dim')}" style="width:100%;" data-enh="${kind}" ${!can ? 'disabled' : ''}>
            ${isMax ? '★ ĐÃ ĐẠT TỐI ĐA (+10)' : `⚒ CƯỜNG HÓA LÊN +${c.next} (${c.gold}G + ${matTxt})`}
          </button>
        </div>
      `;
    };

    const wNow = `+${state.weaponEnhance * 15}% Tổng ATK`;
    const wNext = `+${(state.weaponEnhance + 1) * 15}% Tổng ATK`;
    const aNow = `+${state.armorEnhance * 45} HP • +${state.armorEnhance * 2}% Giáp`;
    const aNext = `+${(state.armorEnhance + 1) * 45} HP • +${(state.armorEnhance + 1) * 2}% Giáp`;

    const card = openModalHtml(`
      <div class="rpg-m-head"><span>⚒ ĐE RÈN CƯỜNG HÓA (+1 → +10) • 🪙 ${state.gold} G</span><button class="rpg-m-x" id="rpg-close">✕ [Esc]</button></div>
      <div class="rpg-m-body">
        <div style="display:flex;gap:10px;justify-content:center;font-size:11px;color:#c7bdd9;background:rgba(12,10,24,0.65);padding:6px 10px;border-radius:6px;">
          <span>⛏ Quặng Sắt: <b style="color:#fff;">${oreQty}</b></span>
          <span>•</span>
          <span>🔶 Đá Cường Hóa: <b style="color:#ffae42;">${stoneQty}</b> (mua tại Cửa Hàng / rớt Boss)</span>
        </div>
        ${buildCard('weapon', '⚔ Cường Hóa Vũ Khí', state.weaponEnhance, wNow, wNext)}
        ${buildCard('armor', '🛡 Cường Hóa Giáp Trụ', state.armorEnhance, aNow, aNext)}
      </div>
    `);
    card.querySelector('#rpg-close').onclick = closeModal;
    card.querySelectorAll('[data-enh]').forEach((btn) => {
      btn.onclick = () => {
        const kind = btn.dataset.enh;
        const curLv = kind === 'weapon' ? state.weaponEnhance : state.armorEnhance;
        if (curLv >= 10) return;
        const c = getEnhanceCost(curLv);
        if (state.gold < c.gold || countInvItem(inv, 'iron_ore') < c.ores || countInvItem(inv, 'upgrade_stone') < c.stones) return;
        state.gold -= c.gold;
        if (c.ores > 0) consumeInvItem(inv, 'iron_ore', c.ores);
        if (c.stones > 0) consumeInvItem(inv, 'upgrade_stone', c.stones);
        if (kind === 'weapon') state.weaponEnhance++;
        else state.armorEnhance++;
        state.axeTier = Math.max(state.axeTier, 1 + Math.floor((state.weaponEnhance + 1) / 3));
        if (window.AudioSFX) window.AudioSFX.play('craft');
        if (state.hooks.onInventoryChanged) state.hooks.onInventoryChanged();
        if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.refreshHud) window.SURVIVAL_REBUILD.refreshHud(true);
        checkAchievements();
        if (state.hooks.showToast) {
          state.hooks.showToast(
            kind === 'weapon' ? `⚔ Cường Hóa Vũ Khí +${state.weaponEnhance}!` : `🛡 Cường Hóa Giáp Trụ +${state.armorEnhance}!`,
            kind === 'weapon' ? `Tổng sát thương Vũ Khí nay tăng +${state.weaponEnhance * 15}%!` : `Max HP +${state.armorEnhance * 45} & Giáp +${state.armorEnhance * 2}%!`
          );
        }
        openForgeModal();
      };
    });
  }

  // =========================================================================
  // 3b. PERSISTENT 24-SLOT TOWN HALL STASH CHEST MODAL (#11)
  // =========================================================================
  function depositToStash(bagIdx) {
    const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
    if (!inv || !Array.isArray(inv.slots)) return false;
    const sl = inv.slots[bagIdx];
    if (!sl) return false;
    for (let i = 0; i < STASH_CAP; i++) {
      if (state.stash[i] && state.stash[i].id === sl.id) {
        state.stash[i].qty += sl.qty;
        inv.slots[bagIdx] = null;
        save();
        if (state.hooks.onInventoryChanged) state.hooks.onInventoryChanged();
        if (window.AudioSFX) window.AudioSFX.play('pickup');
        return true;
      }
    }
    for (let i = 0; i < STASH_CAP; i++) {
      if (!state.stash[i]) {
        state.stash[i] = { id: sl.id, qty: sl.qty };
        inv.slots[bagIdx] = null;
        save();
        if (state.hooks.onInventoryChanged) state.hooks.onInventoryChanged();
        if (window.AudioSFX) window.AudioSFX.play('pickup');
        return true;
      }
    }
    if (state.hooks.showToast) state.hooks.showToast('📦 Rương Kho Đã Đầy!', 'Tất cả 24 ô kho đều đã kín.');
    return false;
  }

  function withdrawFromStash(stashIdx) {
    const sl = state.stash[stashIdx];
    if (!sl) return false;
    const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
    if (!inv || !Array.isArray(inv.slots)) return false;
    const cap = getMaxBagSlots();
    for (let i = 0; i < cap; i++) {
      if (inv.slots[i] && inv.slots[i].id === sl.id) {
        inv.slots[i].qty += sl.qty;
        state.stash[stashIdx] = null;
        save();
        if (state.hooks.onInventoryChanged) state.hooks.onInventoryChanged();
        if (window.AudioSFX) window.AudioSFX.play('pickup');
        return true;
      }
    }
    for (let i = 0; i < cap; i++) {
      if (!inv.slots[i]) {
        inv.slots[i] = { id: sl.id, qty: sl.qty };
        state.stash[stashIdx] = null;
        save();
        if (state.hooks.onInventoryChanged) state.hooks.onInventoryChanged();
        if (window.AudioSFX) window.AudioSFX.play('pickup');
        return true;
      }
    }
    if (state.hooks.showToast) state.hooks.showToast('🎒 Túi Đồ Đã Đầy!', 'Hãy dọn bớt ô túi trước khi rút đồ.');
    return false;
  }

  function openStashModal() {
    const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
    const defs = state.hooks.getItemDefs ? state.hooks.getItemDefs() : {};
    const cap = getMaxBagSlots();

    const getSpriteUrl = (id) => {
      if (window.GAME_ASSETS && window.GAME_ASSETS.getItemSprite) {
        const sp = window.GAME_ASSETS.getItemSprite(id);
        if (sp && sp.file) return sp.file;
      }
      return null;
    };

    const renderCell = (sl, idx, attr) => {
      if (!sl) return `<div class="stash-cell" style="opacity:0.35;"></div>`;
      const nm = (defs[sl.id] && defs[sl.id].name) || sl.id;
      const src = getSpriteUrl(sl.id);
      const img = src ? `<img src="${src}" alt="${nm}" />` : `<span style="font-size:10px;text-align:center;">${nm.slice(0, 6)}</span>`;
      return `<div class="stash-cell" ${attr}="${idx}" title="${nm} (×${sl.qty}) — Click để chuyển">${img}${sl.qty > 1 ? `<span class="st-qty">${sl.qty}</span>` : ''}</div>`;
    };

    const bagUsed = (inv && inv.slots) ? inv.slots.slice(0, cap).filter(Boolean).length : 0;
    const stashUsed = state.stash.filter(Boolean).length;

    const bagHtml = Array.from({ length: cap }, (_, i) => renderCell(inv && inv.slots ? inv.slots[i] : null, i, 'data-dep')).join('');
    const stashHtml = Array.from({ length: STASH_CAP }, (_, i) => renderCell(state.stash[i], i, 'data-wd')).join('');

    const card = openModalHtml(`
      <div class="rpg-m-head"><span>📦 RƯƠNG KHO NHÀ CHÍNH (STASH CHEST)</span><button class="rpg-m-x" id="rpg-close">✕ [Esc]</button></div>
      <div class="rpg-m-body">
        <div style="font-size:11px;color:#c7bdd9;text-align:center;">Click bất kỳ món đồ nào để cất nhanh vào Rương Kho hoặc rút ra Túi Đồ (dữ liệu lưu chung cả 6 thế giới!).</div>
        <div class="stash-split">
          <div class="stash-col">
            <div class="stash-col-title"><span>🎒 TÚI ĐỒ</span><span>${bagUsed}/${cap}</span></div>
            <div class="stash-grid">${bagHtml}</div>
          </div>
          <div class="stash-col">
            <div class="stash-col-title"><span>📦 RƯƠNG KHO</span><span>${stashUsed}/${STASH_CAP}</span></div>
            <div class="stash-grid">${stashHtml}</div>
          </div>
        </div>
      </div>
    `);
    card.querySelector('#rpg-close').onclick = closeModal;
    card.querySelectorAll('[data-dep]').forEach((el) => {
      el.onclick = () => { depositToStash(Number(el.dataset.dep)); openStashModal(); };
    });
    card.querySelectorAll('[data-wd]').forEach((el) => {
      el.onclick = () => { withdrawFromStash(Number(el.dataset.wd)); openStashModal(); };
    });
  }

  function getMaxBagSlots() {
    return state.shopItems.bag_expand ? 32 : 24;
  }

  // =========================================================================
  // 4. WORLD JOURNAL [J] MODAL (3 Tabs: Shards & Quests / Lore / Achievements)
  // =========================================================================
  function toggleJournalModal() {
    if (state.modalOpen) { closeModal(); return; }
    openJournalModal();
  }

  function openJournalModal() {
    const bm = window.BIOME_MECHANICS;
    const prog = bm ? bm.prog : { collected: {}, socketed: {} };
    let body = '';

    if (journalTab === 'shards') {
      const shardRows = Object.keys(LORE_ENTRIES).map((rk) => {
        const got = !!prog.collected[rk];
        const sock = !!prog.socketed[rk];
        const status = sock ? '<span style="color:#6ef28a">Đã cắm Bệ Lõi ✓</span>'
                     : (got ? '<span style="color:#ffd166">Đang giữ — Mang về Meadow Hub!</span>' : '<span style="color:#8c859e">Chưa tìm thấy</span>');
        return `<div class="rpg-row"><div><b>💎 ${(bm && bm.SHARD_NAMES[rk]) || rk}</b></div><div>${status}</div></div>`;
      }).join('');
      const qRows = Object.entries(SIDE_QUESTS).map(([rk, q]) => {
        const st = state.quests[rk] || 'none';
        const tag = st === 'done' ? '<span style="color:#6ef28a">Hoàn thành ✓</span>'
                  : (st === 'active' ? `<span style="color:#ffd166">Đang làm (+${q.rewardGold}G)</span>` : '<span style="color:#8c859e">Nhận tại nhà dân</span>');
        return `<div class="rpg-row"><div><b>📜 ${q.title}</b> <span class="rpg-sub">(${rk})</span></div><div>${tag}</div></div>`;
      }).join('');
      body = `<div class="rpg-sec">HÀNH TRÌNH 6 MẢNH LÕI THIÊN CẦU (${bm ? bm.countSocketed() : 0}/6)</div>${shardRows}<div class="rpg-sec">NHIỆM VỤ PHỤ CÁC ĐẢO</div>${qRows}`;
    } else if (journalTab === 'lore') {
      body = Object.entries(LORE_ENTRIES).map(([rk, l]) => {
        const open = !!state.loreUnlocked[rk] || !!state.shopItems.treasure_map;
        return `<div class="rpg-row"><div><b>📖 ${l.title} (${rk})</b><div class="rpg-sub">${open ? l.text : '??? — Hãy đọc sách cổ trong Đền Thờ hoặc Terminal AI tại đảo này.'}</div></div></div>`;
      }).join('');
    } else {
      body = ACHIEVEMENTS.map((a) => {
        const ok = !!state.achievements[a.id];
        return `<div class="rpg-row"><div><b>${ok ? '🏆' : '🔒'} ${a.name}</b><div class="rpg-sub">${a.desc}</div></div><div style="color:${ok ? '#6ef28a' : '#8c859e'};font-weight:800;">${ok ? 'ĐẠT' : 'CHƯA'}</div></div>`;
      }).join('');
    }

    const tr = (k) => (window.I18N ? window.I18N.t(k) : k);
    const card = openModalHtml(`
      <div class="rpg-m-head"><span>${tr('rpg.journal.title')} ${state.title ? `• 👑 ${state.title}` : ''}</span><button class="rpg-m-x" id="rpg-close">✕</button></div>
      <div class="rpg-tabs">
        <button class="rpg-tab ${journalTab === 'shards' ? 'active' : ''}" id="jt-shards">${tr('rpg.journal.tab_shards')}</button>
        <button class="rpg-tab ${journalTab === 'lore' ? 'active' : ''}" id="jt-lore">${tr('rpg.journal.tab_lore')}</button>
        <button class="rpg-tab ${journalTab === 'ach' ? 'active' : ''}" id="jt-ach">${tr('rpg.journal.tab_ach')}</button>
      </div>
      <div class="rpg-m-body">${body}</div>
    `);
    card.querySelector('#rpg-close').onclick = closeModal;
    card.querySelector('#jt-shards').onclick = () => { journalTab = 'shards'; openJournalModal(); };
    card.querySelector('#jt-lore').onclick = () => { journalTab = 'lore'; openJournalModal(); };
    card.querySelector('#jt-ach').onclick = () => { journalTab = 'ach'; openJournalModal(); };
  }

  // =========================================================================
  // 5. TRUE ENDING CELEBRATION (6/6 Core Shards Socketed!)
  // =========================================================================
  function triggerTrueEnding() {
    state.endingShown = true;
    state.title = 'Người Gìn Giữ Thiên Cầu';
    if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
    save();
    const card = openModalHtml(`
      <div class="rpg-m-head" style="justify-content:center;color:#ffe484;"><span>✨ THIÊN CẦU HỒI SINH — TRUE ENDING ✨</span></div>
      <div class="rpg-m-body" style="text-align:center;padding:18px 14px;">
        <div style="font-size:38px;margin-bottom:8px;">👑💎🌟</div>
        <h3 style="margin:0 0 8px;color:#fff2cc;">Chúc mừng! Cả 6 Mảnh Lõi Thiên Cầu đã hòa làm một!</h3>
        <p style="color:#d6cde3;font-size:12.5px;line-height:1.5;margin:0 0 14px;">
          Ánh sáng Thiên Cầu lan tỏa khắp Thảo Nguyên, Đại Ngàn, Siêu Đô Thị Neon, Đế Chế Sa Mạc, Cực Băng và Lò Cao Công Nghiệp.
          Bạn đã mở khóa danh hiệu vĩnh viễn: <b style="color:#ffe082;">Người Gìn Giữ Thiên Cầu</b>!
        </p>
        <button class="rpg-act-btn" id="ending-continue" style="padding:9px 20px;">Tiếp tục khám phá tự do</button>
      </div>
    `);
    card.querySelector('#ending-continue').onclick = closeModal;
  }

  // =========================================================================
  // 6. INTERIOR OBJECT PROXIMITY & [F] HANDLER (All 8 Interior Templates!)
  // =========================================================================
  function findNearestInteriorObject(zone, hero) {
    if (!zone || !hero || (!zone.isInterior && !zone.isCave) || !zone.propChunks) return null;
    let best = null, bestD = 2.8;
    for (const ch of zone.propChunks) {
      if (!ch) continue;
      for (const p of ch) {
        if (!p.interiorAction || p.mined) continue;
        const d = Math.hypot(hero.gx - p.gx, hero.gy - p.gy);
        if (d < bestD) { bestD = d; best = p; }
      }
    }
    return best;
  }

  function handleInteriorAction(prop, zone) {
    if (!prop || !prop.interiorAction) return false;
    const act = prop.interiorAction;
    const inv = state.hooks.getInventory ? state.hooks.getInventory() : { items: {} };

    if (act === 'hotspring') {
      if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.state) {
        const st = window.SURVIVAL_REBUILD.state;
        st.hp = st.maxHp || 120;
        st.stamina = st.maxStamina || 100;
        st.energy = 100;
        if (window.SURVIVAL_REBUILD.save) window.SURVIVAL_REBUILD.save();
      }
      if (window.AudioSFX) window.AudioSFX.play('pickup');
      if (state.hooks.showToast) {
        state.hooks.showToast('♨️ Suối Nước Nóng Bắc Cực', 'Ngâm suối ấm áp — Hồi đầy 100% HP, Thể Lực & Năng Lượng!');
      }
      return true;
    }

    if (act === 'craft') {
      if (window.CRAFTING) window.CRAFTING.openModal();
      return true;
    }
    if (act === 'castle_world_portal') {
      if (window.CASTLE_INTERIORS) {
        return window.CASTLE_INTERIORS.handlePortalAction(zone, {
          showToast: state.hooks.showToast,
          onOpenWorldHub: state.hooks.onOpenWorldHub,
          onEnterCastleFloor: state.hooks.onEnterCastleFloor
        });
      }
      return true;
    }
    if (act === 'castle_floor_switch') {
      if (window.CASTLE_INTERIORS && window.CASTLE_INTERIORS.handleFloorSwitchAction) {
        return window.CASTLE_INTERIORS.handleFloorSwitchAction(zone, {
          showToast: state.hooks.showToast,
          onEnterCastleFloor: state.hooks.onEnterCastleFloor
        });
      }
      return true;
    }
    if (act === 'sleep') { openSleepModal(); return true; }
    if (act === 'shop') { openShopModal(); return true; }
    if (act === 'forge_upgrade') { openForgeModal(); return true; }
    if (act === 'stash') { openStashModal(); return true; }
    if (act === 'shard_shelf') { journalTab = 'shards'; openJournalModal(); return true; }

    if (act === 'rumor_board') {
      const rk = (zone && (zone.regionKey || zone.key)) || 'MEADOW';
      openBulletinBoardModal(rk);
      return true;
    }
    if (act === 'lore' || act === 'cyber_terminal') {
      const lk = prop.loreKey || (zone && (zone.regionKey || zone.key)) || 'MEADOW';
      state.loreUnlocked[lk] = true;
      checkAchievements();
      const entry = LORE_ENTRIES[lk] || LORE_ENTRIES.MEADOW;
      if (state.hooks.showToast) state.hooks.showToast(`📖 Mở khóa Lore: ${entry.title}`, entry.text);
      return true;
    }
    if (act === 'light_brazier') {
      if (prop.lit) {
        if (state.hooks.showToast) state.hooks.showToast('🔥 Chậu Lửa Đang Cháy', 'Ngọn lửa đang soi sáng ngã tư hang động này.');
        return true;
      }
      const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
      const tier = (window.CRAFTING && window.CRAFTING.getCaveLightTier) ? window.CRAFTING.getCaveLightTier(inv) : (window.GAME_HAS_TORCH ? 1 : 0);
      if (tier <= 0) {
        if (window.AudioSFX) window.AudioSFX.play('ui_close');
        if (state.hooks.showToast) state.hooks.showToast('🌑 Chưa Có Lửa!', 'Cần có Bó Đuốc hoặc Đèn Lồng Đồng trong túi để thắp sáng Chậu Lửa!');
        return true;
      }
      prop.lit = true;
      if (prop.litSprite) {
        prop.sprite = prop.litSprite;
        prop.origSprite = prop.litSprite;
        if (prop.litSprite._anchorOx) { prop.ox = prop.litSprite._anchorOx; prop.origOx = prop.ox; }
        if (prop.litSprite._anchorOy) { prop.oy = prop.litSprite._anchorOy; prop.origOy = prop.oy; }
      }
      prop.actionLabel = '🔥 Chậu Lửa Đã Thắp';
      if (window.AudioSFX) window.AudioSFX.play('craft');
      if (window.LEVEL_SYSTEM) window.LEVEL_SYSTEM.addExp(25, { gx: prop.gx, gy: prop.gy });
      if (state.hooks.showToast) state.hooks.showToast('🔥 Đã Thắp Sáng Chậu Lửa!', 'Mốc sáng vĩnh viễn đã bật sáng giữa mê cung hang động!');
      return true;
    }
    if (act === 'chest' || act === 'cave_chest') {
      const cid = prop.chestId || `chest_${zone.key}_${prop.gx}_${prop.gy}`;
      if (state.openedChests[cid]) {
        if (state.hooks.showToast) state.hooks.showToast('📦 Rương trống', 'Bạn đã nhận hết kho báu trong chiếc rương này rồi.');
        return true;
      }
      state.openedChests[cid] = true;
      const g = addGold(act === 'cave_chest' ? 120 : 65);
      if (act === 'cave_chest') {
        state.cavesLooted++;
        if (state.hooks.addItem) state.hooks.addItem('iron_ore', 2);
      } else if (state.hooks.addItem) {
        state.hooks.addItem('stone', 3);
      }
      checkAchievements();
      if (state.hooks.showToast) state.hooks.showToast(`🎁 Mở Rương Kho Báu!`, `Nhận +${g} Gold và khoáng thạch quý!`);
      return true;
    }
    if (act === 'mine_ore') {
      if (prop.mined) return true;
      prop.mined = true;
      prop.chopped = true;
      if (window.AudioSFX) window.AudioSFX.play('mine');
      state.cavesLooted++;
      const g = addGold(20);
      if (window.LEVEL_SYSTEM) window.LEVEL_SYSTEM.addExp(12, { gx: prop.gx, gy: prop.gy });
      const ttExtra = (window.TALENT_TREE && window.TALENT_TREE.getStats) ? (window.TALENT_TREE.getStats().extraMineLoot || 0) : 0;
      if (state.hooks.addItem) {
        state.hooks.addItem('stone', 2 + ttExtra);
        state.hooks.addItem('iron_ore', (state.axeTier >= 3 ? 2 : 1) + ttExtra);
      }
      checkAchievements();
      if (state.hooks.showToast) state.hooks.showToast('⛏ Đào Mạch Quặng!', `Thu được Đá, Quặng Sắt và +${g} Gold!`);
      return true;
    }
    if (act === 'side_quest') {
      const rk = prop.questBiome || (zone && (zone.regionKey || zone.key)) || 'MEADOW';
      openBulletinBoardModal(rk);
      return true;
    }
    if (false) {
      const rk = 'MEADOW';
      const q = SIDE_QUESTS[rk] || SIDE_QUESTS.MEADOW;
      const st = state.quests[rk] || 'none';
      if (st === 'done') {
        if (state.hooks.showToast) state.hooks.showToast(`📜 ${q.title}`, 'Nhiệm vụ phụ này đã hoàn thành!');
        return true;
      }
      if (st === 'none') {
        state.quests[rk] = 'active';
        save();
        if (state.hooks.showToast) state.hooks.showToast(`📜 Nhận nhiệm vụ: ${q.title}`, `Thu thập ${q.needQty}× ${q.needId} rồi quay lại đây nhận ${q.rewardGold} Gold!`);
        return true;
      }
      const have = countInvItem(inv, q.needId);
      if (have >= q.needQty) {
        consumeInvItem(inv, q.needId, q.needQty);
        state.quests[rk] = 'done';
        const g = addGold(q.rewardGold);
        if (window.LEVEL_SYSTEM) window.LEVEL_SYSTEM.addExp(180);
        if (state.hooks.onInventoryChanged) state.hooks.onInventoryChanged();
        if (state.hooks.showToast) state.hooks.showToast(`🎉 Hoàn thành: ${q.title}!`, `Nhận thưởng +${g} Gold!`);
      } else if (state.hooks.showToast) {
        state.hooks.showToast(`📜 ${q.title}`, `Đang có ${have}/${q.needQty} ${q.needId}. Hãy thu thập đủ rồi quay lại!`);
      }
      return true;
    }
    return false;
  }

  function drawInteriorPrompts(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    const p = findNearestInteriorObject(zone, hero);
    if (!p) return;
    const pos = gridToWorld(p.gx, p.gy);
    const y = getGroundScreenY(p.gx, p.gy, LAND_ELEV, 0) - 34 + Math.sin(now * 0.008) * 2;
    const lbl = p.actionLabel || '[F] Tương tác';
    ctx.save();
    ctx.font = 'bold 9.5px Consolas, monospace';
    const tw = Math.ceil(ctx.measureText(lbl).width) + 14;
    const bx = Math.round(pos.wx - tw / 2), by = Math.round(y - 9);
    ctx.fillStyle = 'rgba(28, 25, 38, 0.94)';
    ctx.fillRect(bx, by, tw, 17);
    ctx.strokeStyle = '#ffe082'; ctx.lineWidth = 1.4;
    ctx.strokeRect(bx + 0.5, by + 0.5, tw - 1, 16);
    ctx.fillStyle = '#fff4d4'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(lbl, Math.round(pos.wx), by + 8.5);
    ctx.restore();
  }

  function resetAllSaveData() {
    try {
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('iso_')) toRemove.push(k);
      }
      toRemove.forEach((k) => localStorage.removeItem(k));
    } catch (_) {}
  }

  load();

  window.RPG_SYSTEMS = {
    state,
    SHOP_ITEMS,
    SELL_PRICES,
    AXE_TIERS,
    LORE_ENTRIES,
    SIDE_QUESTS,
    ACHIEVEMENTS,
    load,
    save,
    addGold,
    checkAchievements,
    openSleepModal,
    openBulletinBoardModal,
    openShopModal,
    openForgeModal,
    openStashModal,
    getMaxBagSlots,
    getForgeWeaponMul: () => 1 + (state.weaponEnhance || 0) * 0.15,
    getForgeArmorHpBonus: () => (state.armorEnhance || 0) * 45,
    getForgeArmorDefBonus: () => (state.armorEnhance || 0) * 0.02,
    openJournalModal,
    toggleJournalModal,
    triggerTrueEnding,
    closeModal,
    findNearestInteriorObject,
    handleInteriorAction,
    drawInteriorPrompts,
    resetAllSaveData,
    getSpeedMul: () => state.shopItems.boots ? 1.22 : 1.0,
    getChopSpeedMul: () => 1 + (Math.max(1, state.axeTier) - 1) * 0.35,
    isOpen: () => state.modalOpen,
    registerHooks(h) { state.hooks = Object.assign(state.hooks, h || {}); refreshHud(); }
  };
})();
