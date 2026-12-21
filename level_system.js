(() => {
  'use strict';

  /**
   * RPG LEVEL & EXP PROGRESSION ENGINE (level_system.js)
   * - LV. 1 -> LV. 50, smooth curve: xpToNext = Math.floor(80 * Math.pow(level, 1.38))
   * - Permanent per-level stats: +12 Max HP, +5 Max Stamina, +3 ATK, +1% CRIT, +5% Speed every 5 levels.
   * - Full HP & Stamina restore on Level Up + golden light pillar + rising star particles + top banner + fanfare SFX.
   * - Floating purple-blue '+XX EXP' world texts + bronze LV. X badge & violet EXP bar on top-left HUD.
   * - Full localStorage persistence ('iso_level_system_v1').
   */

  const STORAGE_KEY = 'iso_level_system_v1';
  const MAX_LEVEL = 500;

  const TITLES = [
    { lv: 1,   vi: 'Lữ Khách Tập Sự',          en: 'Apprentice Traveler' },
    { lv: 10,  vi: 'Trinh Sát Thảo Nguyên',    en: 'Meadow Scout' },
    { lv: 25,  vi: 'Thợ Săn Rừng Ngọc',        en: 'Emerald Woods Hunter' },
    { lv: 50,  vi: 'Kẻ Giải Mã Kim Tự Tháp',   en: 'Pyramid Breaker' },
    { lv: 100, vi: 'Hiệp Sĩ Bầu Trời',         en: 'Skyward Knight' },
    { lv: 160, vi: 'Chiến Tướng Cổ Đại',       en: 'Ancient Warlord' },
    { lv: 240, vi: 'Bá Chủ Quần Đảo',          en: 'Archipelago Overlord' },
    { lv: 330, vi: 'Huyền Thoại Tinh Tú',      en: 'Astral Legend' },
    { lv: 420, vi: 'Thần Chiến Vô Song',       en: 'Peerless War God' },
    { lv: 500, vi: 'Chí Tôn Vĩnh Hằng (LV.500)', en: 'Eternal Sovereign (LV.500)' }
  ];

  const state = {
    level: 1,
    exp: 0,
    totalExp: 0,
    floatTexts: [],   // { gx, gy, wyOff, text, life, maxLife }
    pillarT: 0,       // Golden level-up light pillar timer (s)
    stars: [],        // Rising golden stars around Hero on level up
    bannerT: 0,
    hooks: {}
  };

  let bannerEl = null;

  function lang() {
    return (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
  }

  function xpToNext(lv = state.level) {
    return Math.floor(80 * Math.pow(Math.max(1, lv), 1.38));
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (typeof d.level === 'number' && d.level >= 1) state.level = Math.min(MAX_LEVEL, Math.floor(d.level));
      if (typeof d.exp === 'number' && d.exp >= 0) state.exp = Math.floor(d.exp);
      if (typeof d.totalExp === 'number' && d.totalExp >= 0) state.totalExp = Math.floor(d.totalExp);
    } catch (_) {}
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        level: state.level,
        exp: state.exp,
        totalExp: state.totalExp
      }));
    } catch (_) {}
  }

  // =========================================================================
  // PERMANENT RPG STAT BONUSES
  // =========================================================================
  function getLevelsGained() { return Math.max(0, state.level - 1); }
  function getBonusMaxHp()      { return getLevelsGained() * 14; }
  function getBonusMaxStamina() { return Math.min(300, getLevelsGained() * 2); }
  function getBonusAtk()        { return getLevelsGained() * 3; }
  function getBonusCrit()       { return Math.min(0.45, getLevelsGained() * 0.004); } // +0.4% per level (cap +45%)
  function getSpeedMul()        { return 1 + Math.min(0.45, Math.floor(state.level / 15) * 0.04); } // +4% per 15 levels (cap +45%)

  function getTitle() {
    let cur = TITLES[0];
    for (const t of TITLES) {
      if (state.level >= t.lv) cur = t;
    }
    return lang() === 'en' ? cur.en : cur.vi;
  }

  // =========================================================================
  // LEVEL UP CELEBRATION BANNER & TOP-LEFT HUD WIDGET
  // =========================================================================
  function ensureBanner() {
    if (bannerEl) return bannerEl;
    bannerEl = document.createElement('div');
    bannerEl.id = 'level-up-banner';
    document.body.appendChild(bannerEl);
    return bannerEl;
  }

  function showLevelUpBanner(newLv, gainedCount) {
    const el = ensureBanner();
    const isEn = lang() === 'en';
    const hpAdd = gainedCount * 14;
    const atkAdd = gainedCount * 3;
    const critAdd = (gainedCount * 0.4).toFixed(1).replace(/\.0$/, '');
    const spdNote = (newLv % 15 === 0) ? (isEn ? ' • +4% SPD' : ' • +4% TỐC') : '';
    const tpNote = isEn ? ` • +${gainedCount} Talent Pt [U]` : ` • +${gainedCount} Điểm Thiên Phú [U]`;
    el.innerHTML = `
      <div class="lu-title">✦ LEVEL UP! LV. ${newLv} ✦</div>
      <div class="lu-sub">+${hpAdd} Max HP • +${atkAdd} ATK • +${critAdd}% CRIT${spdNote}${tpNote}</div>
    `;
    el.classList.add('show');
    state.bannerT = 3.2;
  }

  function refreshHud() {
    const survHud = document.getElementById('survival-hud');
    if (!survHud) return;

    let wrap = survHud.querySelector('#lv-exp-hud-row');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'lv-exp-hud-row';
      wrap.className = 'lv-exp-hud-row';
      wrap.innerHTML = `
        <span class="lv-badge-pill" id="lv-badge-val">LV. 1</span>
        <div class="lv-exp-track" id="lv-exp-track" title="EXP: 0 / 80">
          <div class="lv-exp-fill" id="lv-exp-fill" style="width:0%"></div>
          <span class="lv-exp-lbl" id="lv-exp-lbl">0 / 80 EXP</span>
        </div>
      `;
      const foods = survHud.querySelector('#surv-foods');
      if (foods) survHud.insertBefore(wrap, foods);
      else survHud.appendChild(wrap);
    }

    const need = xpToNext(state.level);
    const isMax = state.level >= MAX_LEVEL;
    const pct = isMax ? 100 : Math.max(0, Math.min(100, (state.exp / Math.max(1, need)) * 100));

    const badge = wrap.querySelector('#lv-badge-val');
    const track = wrap.querySelector('#lv-exp-track');
    const fill = wrap.querySelector('#lv-exp-fill');
    const lbl = wrap.querySelector('#lv-exp-lbl');

    if (badge) {
      badge.textContent = `LV. ${state.level}`;
      badge.title = `${getTitle()} (LV. ${state.level})`;
    }
    if (fill) fill.style.width = `${pct.toFixed(1)}%`;
    if (lbl) lbl.textContent = isMax ? 'MAX LV' : `${state.exp} / ${need}`;
    if (track) track.title = isMax ? `MAX LEVEL (${state.totalExp} EXP)` : `EXP: ${state.exp} / ${need} (${getTitle()})`;
  }

  // =========================================================================
  // GRANT EXP + LEVEL UP TRIGGER
  // =========================================================================
  function addExp(amount, opts = {}) {
    const ttExpMul = (window.TALENT_TREE && window.TALENT_TREE.getStats) ? (window.TALENT_TREE.getStats().goldExpMul || 1.0) : 1.0;
    const gain = Math.max(0, Math.round((amount || 0) * ttExpMul));
    if (gain <= 0) return false;

    state.totalExp += gain;
    if (state.level < MAX_LEVEL) {
      state.exp += gain;
    }

    // Spawn floating purple-blue '+XX EXP' text in world space
    const hero = state.hooks.getHero ? state.hooks.getHero() : null;
    const fxGx = opts.gx != null ? opts.gx : (hero ? hero.gx : null);
    const fxGy = opts.gy != null ? opts.gy : (hero ? hero.gy : null);
    if (fxGx != null && fxGy != null) {
      state.floatTexts.push({
        gx: fxGx + (Math.random() - 0.5) * 0.6,
        gy: fxGy + (Math.random() - 0.5) * 0.6,
        wyOff: -34,
        text: `+${gain} EXP`,
        life: 1.15,
        maxLife: 1.15
      });
    }

    // Check for level up(s)
    let leveled = 0;
    while (state.level < MAX_LEVEL && state.exp >= xpToNext(state.level)) {
      state.exp -= xpToNext(state.level);
      state.level += 1;
      leveled += 1;
    }
    if (state.level >= MAX_LEVEL) state.exp = 0;

    if (leveled > 0) {
      // Full 100% HP & Stamina recovery!
      if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.state) {
        const maxHp = window.SURVIVAL_REBUILD.getMaxHp ? window.SURVIVAL_REBUILD.getMaxHp() : 100;
        const maxSta = window.SURVIVAL_REBUILD.getMaxStamina ? window.SURVIVAL_REBUILD.getMaxStamina() : (100 + getBonusMaxStamina());
        window.SURVIVAL_REBUILD.state.hp = maxHp;
        window.SURVIVAL_REBUILD.state.stamina = maxSta;
        if (window.SURVIVAL_REBUILD.save) window.SURVIVAL_REBUILD.save();
        if (window.SURVIVAL_REBUILD.refreshHud) window.SURVIVAL_REBUILD.refreshHud(true);
      }

      // Golden pillar & rising star FX
      state.pillarT = 1.6;
      for (let i = 0; i < 18; i++) {
        state.stars.push({
          ox: (Math.random() - 0.5) * 34,
          oy: -4 - Math.random() * 14,
          vx: (Math.random() - 0.5) * 20,
          vy: -(28 + Math.random() * 38),
          sz: 2 + (i % 3),
          life: 0.9 + Math.random() * 0.6,
          maxLife: 1.5
        });
      }

      if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
      if (window.TALENT_TREE && window.TALENT_TREE.refreshBadge) window.TALENT_TREE.refreshBadge();
      showLevelUpBanner(state.level, leveled);
    }

    save();
    refreshHud();
    if (window.INVENTORY_RELICS_UI && window.INVENTORY_RELICS_UI.isOpen) {
      window.INVENTORY_RELICS_UI.render();
    }
    return leveled > 0;
  }

  // =========================================================================
  // UPDATE & WORLD-SPACE VFX (Golden Pillar, Rising Stars, '+XX EXP' Texts)
  // =========================================================================
  function update(dt) {
    if (state.pillarT > 0) state.pillarT = Math.max(0, state.pillarT - dt);
    if (state.bannerT > 0) {
      state.bannerT = Math.max(0, state.bannerT - dt);
      if (state.bannerT <= 0 && bannerEl) bannerEl.classList.remove('show');
    }
    for (let i = state.floatTexts.length - 1; i >= 0; i--) {
      const ft = state.floatTexts[i];
      ft.life -= dt;
      ft.wyOff -= 24 * dt;
      if (ft.life <= 0) state.floatTexts.splice(i, 1);
    }
    for (let i = state.stars.length - 1; i >= 0; i--) {
      const s = state.stars[i];
      s.life -= dt;
      s.ox += s.vx * dt;
      s.oy += s.vy * dt;
      if (s.life <= 0) state.stars.splice(i, 1);
    }
  }

  function renderWorld(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV) {
    if (!zone || !hero) return;
    ctx.save();

    // 1) Golden Level-Up Light Pillar + Rising Stars around Hero
    if (state.pillarT > 0 || state.stars.length) {
      const hw = gridToWorld(hero.gx, hero.gy);
      const hy = getGroundScreenY(hero.gx, hero.gy, LAND_ELEV, hero.smoothElev || 0);
      if (state.pillarT > 0) {
        const a = Math.min(1, state.pillarT / 0.8);
        const w = 18 + (1.6 - state.pillarT) * 14;
        const grad = ctx.createLinearGradient(hw.wx, hy - 140, hw.wx, hy + 8);
        grad.addColorStop(0, 'rgba(255, 232, 130, 0)');
        grad.addColorStop(0.5, `rgba(255, 224, 102, ${0.42 * a})`);
        grad.addColorStop(1, `rgba(255, 245, 190, ${0.72 * a})`);
        ctx.fillStyle = grad;
        ctx.fillRect(Math.round(hw.wx - w / 2), Math.round(hy - 140), Math.round(w), 146);

        ctx.strokeStyle = `rgba(255, 230, 110, ${0.85 * a})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(hw.wx, hy, 14 + (1.6 - state.pillarT) * 18, 7 + (1.6 - state.pillarT) * 9, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (const s of state.stars) {
        ctx.globalAlpha = Math.max(0, Math.min(1, s.life * 1.4));
        ctx.fillStyle = '#fff5be';
        ctx.fillRect(Math.round(hw.wx + s.ox), Math.round(hy + s.oy), s.sz, s.sz);
      }
      ctx.globalAlpha = 1;
    }

    // 2) Floating '+XX EXP' purple-blue world texts
    if (state.floatTexts.length) {
      ctx.font = '900 11.5px Consolas, monospace';
      ctx.textAlign = 'center';
      for (const ft of state.floatTexts) {
        const p = gridToWorld(ft.gx, ft.gy);
        const dy = getGroundScreenY(ft.gx, ft.gy, LAND_ELEV, 0) + ft.wyOff;
        ctx.globalAlpha = Math.max(0, Math.min(1, ft.life * 1.5));
        ctx.fillStyle = '#141024';
        ctx.fillText(ft.text, Math.round(p.wx + 1), Math.round(dy + 1));
        ctx.fillStyle = '#c89bff';
        ctx.fillText(ft.text, Math.round(p.wx), Math.round(dy));
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  function setLevel(targetLv, opts = {}) {
    const clamped = Math.max(1, Math.min(MAX_LEVEL, Math.floor(Number(targetLv) || 1)));
    const prev = state.level;
    state.level = clamped;
    state.exp = 0;
    if (window.SURVIVAL_REBUILD && window.SURVIVAL_REBUILD.state) {
      const maxHp = window.SURVIVAL_REBUILD.getMaxHp ? window.SURVIVAL_REBUILD.getMaxHp() : 100;
      const maxSta = window.SURVIVAL_REBUILD.getMaxStamina ? window.SURVIVAL_REBUILD.getMaxStamina() : (100 + getBonusMaxStamina());
      window.SURVIVAL_REBUILD.state.hp = maxHp;
      window.SURVIVAL_REBUILD.state.stamina = maxSta;
      if (window.SURVIVAL_REBUILD.save) window.SURVIVAL_REBUILD.save();
      if (window.SURVIVAL_REBUILD.refreshHud) window.SURVIVAL_REBUILD.refreshHud(true);
    }
    if (clamped > prev && !opts.silent) {
      state.pillarT = 1.6;
      if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
      showLevelUpBanner(clamped, clamped - prev);
    }
    save();
    refreshHud();
    if (window.TALENT_TREE && window.TALENT_TREE.refreshBadge) window.TALENT_TREE.refreshBadge();
    if (window.INVENTORY_RELICS_UI && window.INVENTORY_RELICS_UI.isOpen) window.INVENTORY_RELICS_UI.render();
    return state.level;
  }

  load();

  window.LEVEL_SYSTEM = {
    MAX_LEVEL,
    state,
    load,
    save,
    xpToNext,
    addExp,
    setLevel,
    getBonusMaxHp,
    getBonusMaxStamina,
    getBonusAtk,
    getBonusCrit,
    getSpeedMul,
    getTitle,
    refreshHud,
    update,
    renderWorld,
    registerHooks(h) { state.hooks = Object.assign(state.hooks, h || {}); }
  };
})();
