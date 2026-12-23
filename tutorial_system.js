(() => {
  'use strict';

  /**
   * INTERACTIVE EARLY-GAME TUTORIAL & GAME FLOW GUIDE (tutorial_system.js)
   * Guides brand-new players smoothly through the complete core loop:
   *  Step 0: Move (WASD + Shift + Space)
   *  Step 1: Break bushes for 3 Sticks (Left-Click / F)
   *  Step 2: Enter Town Center & Craft Wooden Axe or Wooden Sword at Crafting Bench
   *  Step 3: Open Inventory [E] & equip/use Hotbar [1-8]
   *  Step 4: Test Combat & 5 Active Skills [Z/X/C/V/R] on Training Dummy or Mobs
   *  Step 5: Open Quest Journal [L] & Track with Top Compass + Waypoint Arrow
   *  Step 6: Explore 6 Biomes [M], craft stronger weapons (T1->T6) & challenge 2-Form Bosses!
   */

  const STORAGE_KEY = 'iso_tutorial_v10';

  const STEPS = [
    {
      id: 'move',
      viTitle: '1. Di Chuyển & Lướt Né',
      enTitle: '1. Move & Dodge Dash',
      viDesc: 'Dùng <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> để di chuyển quanh thị trấn, giữ <kbd>Shift</kbd> chạy nhanh và bấm <kbd>Space</kbd> để lướt né bất tử.',
      enDesc: 'Use <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> to explore, hold <kbd>Shift</kbd> to sprint, and press <kbd>Space</kbd> for an invulnerable dodge dash.',
      viTip: '💡 Lăn con lăn chuột để phóng to/thu nhỏ camera (zoom xa nhìn được cả map!).',
      enTip: '💡 Scroll mouse wheel to zoom smoothly (even out to full-map view!).',
      rewardGold: 40
    },
    {
      id: 'gather_sticks',
      viTitle: '2. Phá Bụi Cây Nhặt 3 Que Gỗ',
      enTitle: '2. Break Bushes for 3 Sticks',
      viDesc: 'Đi theo <b>La Bàn phía trên</b> & <b>Mũi tên vàng</b> tới bụi cây gần nhất, rồi bấm <kbd>Chuột Trái</kbd> hoặc <kbd>F</kbd> để phá lấy <b>3 Que gỗ</b>.',
      enDesc: 'Follow the <b>Top Compass</b> & <b>Golden Arrow</b> to a nearby bush, then press <kbd>Left-Click</kbd> or <kbd>F</kbd> to gather <b>3 Sticks</b>.',
      viTip: '💡 Tay không chỉ phá được bụi cây — cần chế Rìu gỗ mới chặt được cây cổ thụ lớn!',
      enTip: '💡 Bare hands can break bushes — craft a Wooden Axe to chop full trees!',
      rewardGold: 60
    },
    {
      id: 'craft_tool',
      viTitle: '3. Vào Nhà Chính & Chế Tạo Đồ',
      enTitle: '3. Enter Town Hall & Craft Gear',
      viDesc: 'Đi theo mũi tên tới cửa <b>Nhà Trung Tâm</b>, đứng lên thảm sáng bấm <kbd>F</kbd> để vào, rồi lại gần <b>Bàn Chế Tạo</b> bấm <kbd>F</kbd> chế <b>Rìu gỗ</b> hoặc <b>Kiếm gỗ</b>.',
      enDesc: 'Follow the arrow to the <b>Town Center</b> door, press <kbd>F</kbd> to enter, then use the <b>Crafting Bench</b> (<kbd>F</kbd>) to craft a <b>Wooden Axe</b> or <b>Wooden Sword</b>.',
      viTip: '💡 Bàn Chế Tạo có đủ 6 bậc Vũ Khí (T1 Meadow → T6 Neon), Giáp trụ và Bình máu!',
      enTip: '💡 The Crafting Bench holds all 6 Weapon Tiers (T1 Meadow → T6 Neon), Armor & Potions!',
      rewardGold: 100
    },
    {
      id: 'inventory_hotbar',
      viTitle: '4. Mở Túi Đồ & Cầm Vũ Khí',
      enTitle: '4. Inventory & Hotbar [1-8]',
      viDesc: 'Bấm <kbd>E</kbd> mở <b>Túi Đồ kiểu Minecraft</b> để mặc Giáp, xem chỉ số & đổi 10 Kỹ năng. Bấm phím <kbd>1</kbd>–<kbd>8</kbd> để chọn món cầm trên tay.',
      enDesc: 'Press <kbd>E</kbd> to open the <b>Minecraft-style Inventory</b> for Armor, Stats & 10 Skills. Press <kbd>1</kbd>–<kbd>8</kbd> to hold items in hand.',
      viTip: '💡 Khi cầm Kiếm/Rìu/Đồ ăn trên tay, bấm <kbd>Chuột Trái</kbd> là chém, chặt hoặc ăn ngay!',
      enTip: '💡 Left-Click swings your held weapon/axe or eats your held food/potion!',
      rewardGold: 80
    },
    {
      id: 'combat_skills',
      viTitle: '5. Thử Bộ 5 Kỹ Năng Chủ Động',
      enTitle: '5. Cast Your 5 Active Skills',
      viDesc: 'Trỏ chuột về phía <b>Bù Nhìn Tập Luyện</b> (hoặc quái ngoài bìa rừng) và bấm <kbd>Z</kbd> <kbd>X</kbd> <kbd>C</kbd> <kbd>V</kbd> <kbd>R</kbd> để xả chiêu (nhớ thử <b>Hố Đen <kbd>C</kbd></b>!).',
      enDesc: 'Aim at the <b>Training Dummy</b> (or wild monsters) and press <kbd>Z</kbd> <kbd>X</kbd> <kbd>C</kbd> <kbd>V</kbd> <kbd>R</kbd> to unleash skills (try <b>Black Hole <kbd>C</kbd></b>!).',
      viTip: '💡 Sát thương của mọi kỹ năng scale thẳng theo Vũ Khí m đang cầm — không có hack dame ảo!',
      enTip: '💡 All skill damage scales directly off your real Weapon ATK!',
      rewardGold: 120
    },
    {
      id: 'quest_compass',
      viTitle: '6. Nhiệm Vụ & La Bàn Chỉ Đường',
      enTitle: '6. Quests & Compass Guidance',
      viDesc: 'Bấm <kbd>L</kbd> mở <b>Nhật Ký Nhiệm Vụ</b>, chọn 1 nhiệm vụ rồi bấm <b>Theo Dõi & Chỉ Đường</b>. La bàn trên cùng + mũi tên vàng sẽ dẫn đường chi tiết.',
      enDesc: 'Press <kbd>L</kbd> to open the <b>Quest Journal</b> and track any quest. The Top Compass + golden hero arrow will guide you straight there.',
      viTip: '💡 Bấm <kbd>Tab</kbd> để xem Bản Đồ Lớn & Dịch chuyển nhanh tới các Cột Waystone đã thắp.',
      enTip: '💡 Press <kbd>Tab</kbd> for Full Map & Fast Travel to lit Waystones.',
      rewardGold: 100
    },
    {
      id: 'world_flow',
      viTitle: '7. Lộ Trình 6 Thế Giới & Boss 2 Dạng',
      enTitle: '7. 6-Biome Progression & 2-Form Bosses',
      viDesc: 'Mỗi thế giới cách nhau <b>×200 → ×500 lần sức mạnh</b>: <b>Meadow → Woods → Pyramid → Frost → Foundry → Neon</b>. Hãy farm nguyên liệu từng map, rèn vũ khí bậc cao hơn rồi tiến vào <b>Pháo Đài Boss</b> ở rìa map hạ cả 2 Dạng Boss!',
      enDesc: 'Each realm jumps <b>200×–500× in power</b>: <b>Meadow → Woods → Pyramid → Frost → Foundry → Neon</b>. Farm biome materials, forge stronger tier weapons, and conquer each <b>2-Form Boss Fortress</b>!',
      viTip: '💡 Bấm <kbd>M</kbd> về Bản Đồ Thế Giới • Bấm <kbd>F4</kbd> mở Dev Menu test nhanh mọi map & Boss!',
      enTip: '💡 Press <kbd>M</kbd> for World Hub • Press <kbd>F4</kbd> for Dev Menu!',
      rewardGold: 250
    }
  ];

  const state = {
    stepIdx: 0,
    completed: false,
    dismissed: false,
    minimized: false,
    movedDist: 0,
    lastGx: null,
    lastGy: null,
    openedInv: false,
    castSkill: false,
    openedQuest: false,
    hooks: {}
  };

  let panelEl = null;

  function lang() {
    return (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
  }
  function tr(vi, en) { return lang() === 'en' ? en : vi; }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (typeof d.stepIdx === 'number') state.stepIdx = Math.max(0, Math.min(STEPS.length - 1, d.stepIdx));
      if (typeof d.completed === 'boolean') state.completed = d.completed;
      if (typeof d.dismissed === 'boolean') state.dismissed = d.dismissed;
    } catch (_) {}
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        stepIdx: state.stepIdx,
        completed: state.completed,
        dismissed: state.dismissed
      }));
    } catch (_) {}
  }

  function ensureDom() {
    if (panelEl) return panelEl;
    panelEl = document.createElement('div');
    panelEl.id = 'tutorial-panel';
    panelEl.addEventListener('mousedown', (e) => e.stopPropagation());
    panelEl.addEventListener('click', (e) => e.stopPropagation());
    document.body.appendChild(panelEl);
    return panelEl;
  }

  function isActive() {
    return !state.completed && !state.dismissed;
  }

  function advanceStep() {
    const cur = STEPS[state.stepIdx];
    if (cur && cur.rewardGold && window.RPG_SYSTEMS && window.RPG_SYSTEMS.addGold) {
      window.RPG_SYSTEMS.addGold(cur.rewardGold);
    }
    if (window.AudioSFX) window.AudioSFX.play('pickup');
    if (state.stepIdx + 1 >= STEPS.length) {
      state.completed = true;
      save();
      if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
      if (state.hooks.showToast) {
        state.hooks.showToast(
          tr('🎓 Hoàn Thành Hướng Dẫn Tân Thủ!', '🎓 Tutorial Complete!'),
          tr('Bạn đã nắm toàn bộ cơ chế — chúc chinh phục đủ 6 Pháo Đài Boss!', 'You mastered the basics — go conquer all 6 Boss Fortresses!')
        );
      }
      render();
      return;
    }
    state.stepIdx++;
    save();
    render();
  }

  function replay() {
    state.stepIdx = 0;
    state.completed = false;
    state.dismissed = false;
    state.minimized = false;
    state.movedDist = 0;
    state.openedInv = false;
    state.castSkill = false;
    state.openedQuest = false;
    save();
    render();
  }

  function skip() {
    state.dismissed = true;
    save();
    render();
  }

  function countInv(inv, id) {
    if (!inv || !Array.isArray(inv.slots)) return 0;
    let total = 0;
    for (const s of inv.slots) if (s && s.id === id) total += s.qty;
    return total;
  }

  function getTarget(zone, hero) {
    if (!isActive() || !zone || !hero) return null;
    const step = STEPS[state.stepIdx];
    if (!step) return null;
    const tc = zone.townCenter || (zone.size >= 1400 && window.WORLD_BORDERS && window.WORLD_BORDERS.TOWN_CENTER) || { gx: Math.floor((zone.size || 1568) / 2), gy: Math.floor((zone.size || 1568) / 2) };
    const rk = zone.regionKey || zone.key;

    if (step.id === 'gather_sticks' && !zone.isInterior && zone.propChunks) {
      let best = null, bestD = 999;
      const zChunks = zone.chunkCount || Math.ceil((zone.size || 1568) / 16);
      const hcx = (hero.gx / 16) | 0, hcy = (hero.gy / 16) | 0;
      for (let dx = -3; dx <= 3; dx++) {
        for (let dy = -3; dy <= 3; dy++) {
          const cx = hcx + dx, cy = hcy + dy;
          if (cx < 0 || cy < 0 || cx >= zChunks || cy >= zChunks) continue;
          const ch = zone.propChunks[cx * zChunks + cy];
          if (!ch) continue;
          for (const p of ch) {
            if (p && p.isBush && !p.chopped && !p._removed) {
              const d = Math.hypot(p.gx - hero.gx, p.gy - hero.gy);
              if (d < bestD) { bestD = d; best = p; }
            }
          }
        }
      }
      if (best) return { gx: best.gx, gy: best.gy, label: tr('Bụi cây (Lấy Que gỗ)', 'Bush (Gather Sticks)') };
    }

    if (step.id === 'craft_tool') {
      if (zone.isInterior && zone.propChunks) {
        for (const ch of zone.propChunks) {
          if (!ch) continue;
          for (const p of ch) {
            if (p && p.isCraftingBench) return { gx: p.gx, gy: p.gy, label: tr('Bàn Chế Tạo [F]', 'Crafting Bench [F]') };
          }
        }
      } else if (zone.enterables) {
        const tc = zone.enterables.find((e) => e.poiType === 'town_center' || e.buildingKey === 'center_meadow');
        if (tc) return { gx: tc.gx, gy: tc.gy, label: tr('Cửa Nhà Chính [F]', 'Town Hall Door [F]') };
      }
      return { gx: tc.gx, gy: tc.gy + 7, label: tr('Nhà Chính (Chế tạo)', 'Town Center (Craft)') };
    }

    if (step.id === 'combat_skills') {
      if (window.TRAINING_DUMMY && window.TRAINING_DUMMY.getDummies) {
        const dums = window.TRAINING_DUMMY.getDummies(zone);
        if (dums && dums.length) return { gx: dums[0].gx, gy: dums[0].gy, label: tr('Bù Nhìn Tập Luyện', 'Training Dummy') };
      }
      return { gx: tc.gx + 8, gy: tc.gy + 16, label: tr('Khu Tập Luyện', 'Training Area') };
    }

    if (step.id === 'world_flow') {
      const rc = window.WORLD_BORDERS && window.WORLD_BORDERS.ROYAL_CITADEL_POS && window.WORLD_BORDERS.ROYAL_CITADEL_POS[rk];
      if (rc) return { gx: rc.gx, gy: rc.gy + 26, label: tr('Pháo Đài Boss (2 Dạng)', 'Boss Fortress (2 Forms)') };
    }

    return null;
  }

  function render() {
    const el = ensureDom();
    if (!isActive()) {
      el.classList.remove('active');
      return;
    }
    el.classList.add('active');
    el.classList.toggle('minimized', state.minimized);

    const step = STEPS[state.stepIdx];
    const pct = Math.round(((state.stepIdx + 1) / STEPS.length) * 100);
    const isEn = lang() === 'en';

    if (state.minimized) {
      el.innerHTML = `
        <div class="tut-head" style="border:none;padding:0;">
          <span class="tut-badge">📖 ${tr('Tân Thủ', 'Tutorial')} <span class="tut-step-pill">${state.stepIdx + 1}/${STEPS.length}</span></span>
          <button class="tut-mini-btn" id="tut-expand">▾</button>
        </div>
      `;
      el.querySelector('#tut-expand').onclick = () => { state.minimized = false; render(); };
      return;
    }

    // Dynamic progress text for gather_sticks
    let extraProg = '';
    if (step.id === 'gather_sticks' && state.hooks.getInventory) {
      const st = countInv(state.hooks.getInventory(), 'stick');
      extraProg = ` <span style="color:${st >= 3 ? '#63e696' : '#ffd166'};font-weight:900;">(${Math.min(3, st)}/3)</span>`;
    }

    el.innerHTML = `
      <div class="tut-head">
        <span class="tut-badge">📖 ${tr('HƯỚNG DẪN TÂN THỦ', 'STARTER GUIDE')} <span class="tut-step-pill">${state.stepIdx + 1}/${STEPS.length}</span></span>
        <div class="tut-head-btns">
          <button class="tut-mini-btn" id="tut-min" title="${tr('Thu gọn', 'Minimize')}">—</button>
          <button class="tut-mini-btn" id="tut-skip" title="${tr('Bỏ qua hướng dẫn', 'Skip tutorial')}">✕</button>
        </div>
      </div>
      <div class="tut-progress-bar"><div class="tut-progress-fill" style="width:${pct}%"></div></div>
      <div class="tut-step-title">${isEn ? step.enTitle : step.viTitle}${extraProg}</div>
      <div class="tut-step-desc">${isEn ? step.enDesc : step.viDesc}</div>
      <div class="tut-tip-box">${isEn ? step.enTip : step.viTip}</div>
      <div class="tut-footer">
        <button class="tut-btn-primary" id="tut-next">${state.stepIdx === STEPS.length - 1 ? tr('🏆 Hoàn tất (+250G)', '🏆 Finish (+250G)') : tr(`Tiếp theo ▶ (+${step.rewardGold}G)`, `Next ▶ (+${step.rewardGold}G)`)}</button>
        <button class="tut-btn-ghost" id="tut-skip2">${tr('Bỏ qua', 'Skip')}</button>
      </div>
    `;

    el.querySelector('#tut-min').onclick = () => { state.minimized = true; render(); };
    el.querySelector('#tut-skip').onclick = skip;
    el.querySelector('#tut-skip2').onclick = skip;
    el.querySelector('#tut-next').onclick = advanceStep;
  }

  let tickAccum = 0;
  function update(dt, zone, hero) {
    if (!isActive() || !zone || !hero) return;
    const step = STEPS[state.stepIdx];
    if (!step) return;

    if (step.id === 'move') {
      if (state.lastGx != null) {
        state.movedDist += Math.hypot(hero.gx - state.lastGx, hero.gy - state.lastGy);
      }
      state.lastGx = hero.gx;
      state.lastGy = hero.gy;
      if (state.movedDist >= 5.5) {
        advanceStep();
        return;
      }
    }

    tickAccum += dt;
    if (tickAccum < 0.35) return;
    tickAccum = 0;

    const inv = state.hooks.getInventory ? state.hooks.getInventory() : null;
    if (step.id === 'gather_sticks' && inv) {
      if (countInv(inv, 'stick') >= 3 || (window.CRAFTING && window.CRAFTING.hasAxe(inv))) {
        advanceStep();
      } else {
        render();
      }
    } else if (step.id === 'craft_tool' && inv) {
      if ((window.CRAFTING && window.CRAFTING.hasAxe(inv)) || countInv(inv, 'wooden_sword') > 0 || countInv(inv, 'stone_sword') > 0) {
        advanceStep();
      }
    } else if (step.id === 'inventory_hotbar' && state.openedInv) {
      advanceStep();
    } else if (step.id === 'combat_skills' && state.castSkill) {
      advanceStep();
    } else if (step.id === 'quest_compass' && state.openedQuest) {
      advanceStep();
    }
  }

  load();

  window.TUTORIAL_SYSTEM = {
    STEPS,
    state,
    isActive,
    render,
    update,
    getTarget,
    replay,
    skip,
    advanceStep,
    onInventoryOpened: () => { state.openedInv = true; },
    onSkillCast: () => { state.castSkill = true; },
    onQuestOpened: () => { state.openedQuest = true; },
    registerHooks(h) { Object.assign(state.hooks, h || {}); render(); }
  };
})();
