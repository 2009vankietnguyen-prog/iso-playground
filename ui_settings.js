(() => {
  'use strict';

  const SETTINGS_KEY = 'iso_playground_settings_v1';

  const DEFAULT_SETTINGS = {
    masterVolume: 0.80,
    ambienceVolume: 0.35,
    bgmVolume: 0.35,
    bgmEnabled: true,
    sfxVolume: 0.70,
    sfxEnabled: true,
    muted: false,
    occlusionFade: true,
    occlusionFadeAlpha: 0.36,
    dayNightEnabled: true,
    nightBrightness: 100,
    worldFog: true,
    weatherQuality: 'medium',
    weatherMode: 'auto',
    screenShake: true,
    autoZoom: false,
    showFps: false,
    objectiveArrow: true,
    uiScale: 100,
    timeSpeed: 1
  };

  function lang() {
    return (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
  }
  function L(vi, en) { return lang() === 'en' ? en : vi; }

  function loadSettings() {
    let saved = {};
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) saved = JSON.parse(raw) || {};
    } catch (_) {}
    window.GAME_SETTINGS = Object.assign({}, DEFAULT_SETTINGS, window.GAME_SETTINGS || {}, saved);
    applySettingsLive();
  }

  function saveSettings() {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(window.GAME_SETTINGS));
    } catch (_) {}
  }

  function applySettingsLive() {
    const s = window.GAME_SETTINGS;
    window.GAME_SOUND_ENABLED = !s.muted && s.masterVolume > 0.01;
    if (window.AudioSFX) window.AudioSFX.syncFromSettings();
    if (window.BGM_ENGINE) window.BGM_ENGINE.syncFromSettings();
    if (window.ATMOSPHERE) {
      window.ATMOSPHERE.setSpeed(s.timeSpeed || 1);
    }
    const sc = Math.max(85, Math.min(115, Number(s.uiScale) || 100)) / 100;
    document.documentElement.style.setProperty('--ui-scale', sc.toFixed(2));
    const fpsEl = document.getElementById('fps-badge');
    if (fpsEl) fpsEl.style.display = s.showFps ? 'block' : 'none';
  }

  const state = {
    open: false,
    uiHidden: false,
    activeTab: 'general', // 3 tabs: 'general' | 'audio' | 'keybinds'
    capturingAction: null,
    swapNotice: '',
    swapTimer: null,
    hooks: {},
    confirmResetArm: false,
    confirmResetTimer: null
  };

  let widgetEl, restoreBtn, modalEl, fpsEl;
  let fpsFrames = 0, fpsLast = performance.now(), fpsVal = 60;

  function stopCapture() {
    state.capturingAction = null;
    if (window.KEYBINDS) window.KEYBINDS.setCapturing(false);
  }

  function startCapture(actionId) {
    state.capturingAction = actionId;
    if (window.KEYBINDS) window.KEYBINDS.setCapturing(true);
    renderActiveTab();
  }

  // Global capture listener (runs in capture phase before gameplay hotkeys!)
  window.addEventListener('keydown', (e) => {
    if (!state.open || !state.capturingAction) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.key === 'Escape') {
      stopCapture();
      renderActiveTab();
      return;
    }
    const kb = window.KEYBINDS;
    if (!kb) { stopCapture(); return; }
    const code = e.code || e.key;
    const targetId = state.capturingAction;
    const res = kb.rebind(targetId, code);
    stopCapture();
    if (res && res.ok) {
      if (window.AudioSFX) window.AudioSFX.play('pickup');
      if (res.swapped) {
        const a1 = kb.ACTION_MAP[targetId];
        const a2 = kb.ACTION_MAP[res.swapped];
        const n1 = a1 ? (lang() === 'en' ? a1.en : a1.vi) : targetId;
        const n2 = a2 ? (lang() === 'en' ? a2.en : a2.vi) : res.swapped;
        state.swapNotice = L(
          `⇄ Đã hoán đổi phím [${kb.codeToLabel(res.code)}] (${n1}) ↔ [${kb.codeToLabel(res.oldCode)}] (${n2})`,
          `⇄ Swapped [${kb.codeToLabel(res.code)}] (${n1}) ↔ [${kb.codeToLabel(res.oldCode)}] (${n2})`
        );
      } else {
        const a1 = kb.ACTION_MAP[targetId];
        const n1 = a1 ? (lang() === 'en' ? a1.en : a1.vi) : targetId;
        state.swapNotice = L(
          `✓ Đã gán [${kb.codeToLabel(res.code)}] cho ${n1}`,
          `✓ Bound [${kb.codeToLabel(res.code)}] to ${n1}`
        );
      }
      clearTimeout(state.swapTimer);
      state.swapTimer = setTimeout(() => {
        state.swapNotice = '';
        if (state.open && state.activeTab === 'keybinds') renderActiveTab();
      }, 3600);
    }
    renderActiveTab();
  }, true);

  function buildUI() {
    // 1) Floating FPS pill (only shown when showFps = true)
    fpsEl = document.createElement('div');
    fpsEl.id = 'fps-badge';
    fpsEl.textContent = '60 FPS';
    document.body.appendChild(fpsEl);

    // 2) Restore UI Eye Button (visible ONLY in Photo Mode / ui-hidden)
    restoreBtn = document.createElement('button');
    restoreBtn.id = 'btn-restore-ui';
    restoreBtn.innerHTML = `👁 <span>[${window.KEYBINDS ? window.KEYBINDS.getLabel('toggleHud') : 'H'}]</span>`;
    restoreBtn.title = L('Hiện lại giao diện', 'Show UI');
    restoreBtn.onclick = () => setUiHidden(false);
    document.body.appendChild(restoreBtn);

    // 3) Clock & Weather Widget (below Local Radar Minimap inside #hud)
    const hud = document.getElementById('hud');
    widgetEl = document.createElement('div');
    widgetEl.id = 'clock-weather-widget';
    widgetEl.innerHTML = `
      <div class="cw-top">
        <span class="cw-phase-icon" id="cw-phase-icon">☀️</span>
        <span class="cw-clock" id="cw-clock">08:30</span>
        <span class="cw-day" id="cw-day">Ngày 1</span>
      </div>
      <div class="cw-bar-track"><div class="cw-bar-fill" id="cw-bar-fill"></div></div>
      <div class="cw-bottom">
        <span class="cw-weather" id="cw-weather">☀️ Quang đãng</span>
        <div class="cw-btns">
          <button class="cw-icon-btn" id="btn-hud-hide" title="Ẩn giao diện">👁</button>
          <button class="cw-icon-btn" id="btn-hud-settings" title="Cài đặt">⚙</button>
        </div>
      </div>
    `;
    if (hud) hud.appendChild(widgetEl);

    document.getElementById('btn-hud-hide').onclick = (e) => { e.stopPropagation(); toggleUiHidden(); };
    document.getElementById('btn-hud-settings').onclick = (e) => { e.stopPropagation(); openModal(); };

    // 4) Master 3-Tab RPG Settings Modal (double brass border + 4 corner gems!)
    modalEl = document.createElement('div');
    modalEl.id = 'settings-modal';
    modalEl.innerHTML = `
      <div class="set-window">
        <span class="set-gem tl"></span><span class="set-gem tr"></span>
        <span class="set-gem bl"></span><span class="set-gem br"></span>
        <div class="set-header">
          <div class="set-title" id="set-title-text">⚙ CÀI ĐẶT HỆ THỐNG</div>
          <button class="set-close" id="btn-set-close">✕ Đóng [O / Esc]</button>
        </div>
        <div class="set-lang-bar">
          <span id="set-lang-label">🌐 Ngôn ngữ / Language</span>
          <div class="set-lang-btns">
            <button class="set-lang-btn" id="btn-lang-vi" data-lang="vi">🇻🇳 Tiếng Việt</button>
            <button class="set-lang-btn" id="btn-lang-en" data-lang="en">🇬🇧 English</button>
          </div>
        </div>
        <div class="set-body">
          <div class="set-tabs" id="set-tabs">
            <button class="set-tab active" data-tab="general" id="tab-lbl-general">🖥 Chung &amp; Đồ họa</button>
            <button class="set-tab" data-tab="audio" id="tab-lbl-audio">🔊 Âm thanh</button>
            <button class="set-tab" data-tab="keybinds" id="tab-lbl-keybinds">⌨ Phím tắt</button>
          </div>
          <div class="set-pane" id="set-pane"></div>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);

    const syncLangChrome = () => {
      const cur = lang();
      const setKey = window.KEYBINDS ? window.KEYBINDS.getLabel('settings') : 'O';
      const elT = document.getElementById('set-title-text'); if (elT) elT.textContent = L('⚙ CÀI ĐẶT HỆ THỐNG', '⚙ SYSTEM SETTINGS');
      const elC = document.getElementById('btn-set-close'); if (elC) elC.textContent = L(`✕ Đóng [${setKey} / Esc]`, `✕ Close [${setKey} / Esc]`);
      const elG = document.getElementById('tab-lbl-general'); if (elG) elG.textContent = L('🖥 Chung & Đồ họa', '🖥 General & Video');
      const elA = document.getElementById('tab-lbl-audio'); if (elA) elA.textContent = L('🔊 Âm thanh', '🔊 Audio');
      const elK = document.getElementById('tab-lbl-keybinds'); if (elK) elK.textContent = L('⌨ Phím tắt', '⌨ Keybinds');
      const bVi = document.getElementById('btn-lang-vi'); if (bVi) bVi.classList.toggle('active', cur === 'vi');
      const bEn = document.getElementById('btn-lang-en'); if (bEn) bEn.classList.toggle('active', cur === 'en');
    };
    modalEl.querySelectorAll('.set-lang-btn').forEach((btn) => {
      btn.onclick = () => {
        if (window.I18N) {
          window.I18N.setLang(btn.dataset.lang);
          if (window.AudioSFX) window.AudioSFX.play('ui_open');
          syncLangChrome();
          if (state.open) renderActiveTab();
        }
      };
    });
    if (window.I18N && window.I18N.onChange) {
      window.I18N.onChange(() => { syncLangChrome(); if (state.open) renderActiveTab(); });
    }
    if (window.KEYBINDS && window.KEYBINDS.onChange) {
      window.KEYBINDS.onChange(() => syncLangChrome());
    }
    syncLangChrome();

    document.getElementById('btn-set-close').onclick = closeModal;
    modalEl.addEventListener('mousedown', (e) => {
      if (e.target === modalEl) closeModal();
    });
    modalEl.addEventListener('wheel', (e) => e.stopPropagation());
    document.getElementById('set-tabs').addEventListener('click', (e) => {
      const btn = e.target.closest('.set-tab');
      if (!btn) return;
      stopCapture();
      state.activeTab = btn.dataset.tab;
      modalEl.querySelectorAll('.set-tab').forEach((b) => b.classList.toggle('active', b === btn));
      renderActiveTab();
    });

    applySettingsLive();
  }

  function renderActiveTab() {
    const pane = document.getElementById('set-pane');
    if (!pane) return;
    const s = window.GAME_SETTINGS;

    if (state.activeTab === 'general') {
      const atm = window.ATMOSPHERE;
      const paused = atm ? atm.worldTime.paused : false;
      const rk = state.hooks.getRegionKey ? state.hooks.getRegionKey() : 'MEADOW';
      const wPool = (atm && atm.BIOME_WEATHERS[rk]) ? atm.BIOME_WEATHERS[rk] : ['clear', 'clouds', 'rain', 'mist'];
      const wLabels = (atm && atm.WEATHER_LABELS) ? atm.WEATHER_LABELS : {};
      const wOpts = `<option value="auto" ${s.weatherMode === 'auto' ? 'selected' : ''}>${L('Tự động theo Biome', 'Auto by Biome')}</option>` +
        wPool.map((w) => `<option value="${w}" ${s.weatherMode === w ? 'selected' : ''}>${wLabels[w] || w}</option>`).join('');

      pane.innerHTML = `
        <div class="set-row-inline">
          <span>${L('Camera Tự Động Zoom Khi Di Chuyển', 'Auto-Zoom Camera While Moving')}</span>
          <button class="set-pill-btn ${s.autoZoom !== false ? 'on' : ''}" id="tgl-autozoom">${s.autoZoom !== false ? L('BẬT', 'ON') : L('TẮT', 'OFF')}</button>
        </div>
        <div class="set-row-inline">
          <span>${L('Mũi tên dẫn đường mục tiêu', 'Objective Compass Arrow')}</span>
          <button class="set-pill-btn ${s.objectiveArrow !== false ? 'on' : ''}" id="tgl-arrow">${s.objectiveArrow !== false ? L('BẬT', 'ON') : L('TẮT', 'OFF')}</button>
        </div>
        <div class="set-row-inline">
          <span>${L('Làm mờ vật cản che Hero', 'Fade Occluding Buildings/Trees')}</span>
          <button class="set-pill-btn ${s.occlusionFade ? 'on' : ''}" id="tgl-occ">${s.occlusionFade ? L('BẬT', 'ON') : L('TẮT', 'OFF')}</button>
        </div>
        <div class="set-row">
          <label>${L('Độ sáng ban đêm', 'Night Brightness')} <strong id="val-nightb">${s.nightBrightness || 100}%</strong></label>
          <input type="range" class="rpg-range" id="rng-nightb" min="70" max="140" value="${s.nightBrightness || 100}" />
        </div>
        <div class="set-row-inline">
          <span>${L('Chu kỳ Ngày – Đêm', 'Day–Night Cycle')} (${atm ? atm.getTimeString() : '08:30'})</span>
          <div class="set-btn-group">
            <button class="set-pill-btn ${s.dayNightEnabled ? 'on' : ''}" id="tgl-dn">${s.dayNightEnabled ? L('BẬT', 'ON') : L('TẮT', 'OFF')}</button>
            <button class="set-pill-btn ${paused ? 'on' : ''}" id="btn-time-pause">${paused ? '▶' : '⏸'}</button>
            <button class="set-pill-btn" data-jump="12">☀️</button>
            <button class="set-pill-btn" data-jump="21.5">🌙</button>
          </div>
        </div>
        <div class="set-row-inline">
          <span>${L('Sương mù bản đồ (World Fog)', 'World Cloud Fog')}</span>
          <button class="set-pill-btn ${s.worldFog !== false ? 'on' : ''}" id="tgl-fog">${s.worldFog !== false ? L('BẬT', 'ON') : L('TẮT', 'OFF')}</button>
        </div>
        <div class="set-row-inline">
          <span>${L('Thời tiết', 'Weather')} (${rk})</span>
          <div class="set-btn-group">
            <select class="rpg-select" id="sel-wq">
              <option value="off" ${s.weatherQuality === 'off' ? 'selected' : ''}>${L('Tắt', 'Off')}</option>
              <option value="low" ${s.weatherQuality === 'low' ? 'selected' : ''}>${L('Thấp', 'Low')}</option>
              <option value="medium" ${s.weatherQuality === 'medium' ? 'selected' : ''}>${L('Vừa', 'Med')}</option>
              <option value="high" ${s.weatherQuality === 'high' ? 'selected' : ''}>${L('Cao', 'High')}</option>
            </select>
            <select class="rpg-select" id="sel-weather">${wOpts}</select>
          </div>
        </div>
        <div class="set-row-inline">
          <span>${L('Rung màn hình & Bộ đếm FPS', 'Screen Shake & FPS Counter')}</span>
          <div class="set-btn-group">
            <button class="set-pill-btn ${s.screenShake ? 'on' : ''}" id="tgl-shake">${L('Rung', 'Shake')}</button>
            <button class="set-pill-btn ${s.showFps ? 'on' : ''}" id="tgl-fps">FPS: ${s.showFps ? 'ON' : 'OFF'}</button>
          </div>
        </div>
        <div class="set-row">
          <label>${L('Tỉ lệ kích thước UI', 'UI Scale')} <strong id="val-uiscale">${s.uiScale}%</strong></label>
          <input type="range" class="rpg-range" id="rng-uiscale" min="85" max="115" value="${s.uiScale}" />
        </div>
        <div class="set-data-actions">
          <button class="set-pill-btn" id="btn-unstuck">🧭 ${L('Gỡ kẹt', 'Unstuck')}</button>
          <button class="set-pill-btn on" id="btn-save-now">💾 ${L('Lưu ngay', 'Save Now')}</button>
          <button class="set-pill-btn" id="btn-export-import">📤 ${L('Xuất / Nhập Save', 'Export / Import')}</button>
          <button class="set-pill-btn danger" id="btn-reset-save">${state.confirmResetArm ? L('⚠ Bấm lại để XÓA HẾT!', '⚠ Click again to WIPE!') : L('🗑 Reset Save', '🗑 Reset Save')}</button>
        </div>
      `;
      pane.querySelector('#tgl-autozoom').onclick = () => { s.autoZoom = (s.autoZoom === false); saveSettings(); renderActiveTab(); };
      pane.querySelector('#tgl-arrow').onclick = () => { s.objectiveArrow = (s.objectiveArrow === false); saveSettings(); renderActiveTab(); };
      pane.querySelector('#tgl-occ').onclick = () => { s.occlusionFade = !s.occlusionFade; saveSettings(); renderActiveTab(); };
      pane.querySelector('#rng-nightb').oninput = (e) => {
        s.nightBrightness = Number(e.target.value);
        pane.querySelector('#val-nightb').textContent = e.target.value + '%';
        saveSettings();
      };
      pane.querySelector('#tgl-dn').onclick = () => { s.dayNightEnabled = !s.dayNightEnabled; saveSettings(); renderActiveTab(); };
      pane.querySelector('#btn-time-pause').onclick = () => { if (atm) atm.setPaused(!atm.worldTime.paused); renderActiveTab(); };
      pane.querySelectorAll('[data-jump]').forEach((btn) => {
        btn.onclick = () => {
          const val = Number(btn.dataset.jump);
          const hh = Math.floor(val), mm = Math.round((val - hh) * 60);
          if (atm) atm.setTime(hh, mm);
          renderActiveTab();
        };
      });
      pane.querySelector('#tgl-fog').onclick = () => { s.worldFog = (s.worldFog === false); saveSettings(); renderActiveTab(); };
      pane.querySelector('#sel-wq').onchange = (e) => { s.weatherQuality = e.target.value; saveSettings(); };
      pane.querySelector('#sel-weather').onchange = (e) => { if (atm) atm.setWeather(e.target.value, rk); s.weatherMode = e.target.value; saveSettings(); };
      pane.querySelector('#tgl-shake').onclick = () => { s.screenShake = !s.screenShake; saveSettings(); renderActiveTab(); };
      pane.querySelector('#tgl-fps').onclick = () => { s.showFps = !s.showFps; applySettingsLive(); saveSettings(); renderActiveTab(); };
      pane.querySelector('#rng-uiscale').oninput = (e) => {
        s.uiScale = Number(e.target.value);
        pane.querySelector('#val-uiscale').textContent = e.target.value + '%';
        applySettingsLive(); saveSettings();
      };
      pane.querySelector('#btn-unstuck').onclick = () => { if (state.hooks.onUnstuck) state.hooks.onUnstuck(); closeModal(); };
      pane.querySelector('#btn-save-now').onclick = () => { saveSettings(); if (state.hooks.onSaveNow) state.hooks.onSaveNow(); };
      const btnExIm = pane.querySelector('#btn-export-import');
      if (btnExIm) btnExIm.onclick = () => {
        saveSettings();
        if (state.hooks.onSaveNow) state.hooks.onSaveNow();
        closeModal();
        if (window.SAVE_MANAGER) window.SAVE_MANAGER.openModal();
      };
      pane.querySelector('#btn-reset-save').onclick = () => {
        if (!state.confirmResetArm) {
          state.confirmResetArm = true;
          renderActiveTab();
          clearTimeout(state.confirmResetTimer);
          state.confirmResetTimer = setTimeout(() => { state.confirmResetArm = false; if (state.open && state.activeTab === 'general') renderActiveTab(); }, 4000);
        } else {
          try { localStorage.clear(); } catch (_) {}
          location.reload();
        }
      };
    } else if (state.activeTab === 'audio') {
      pane.innerHTML = `
        <div class="set-row">
          <label>${L('Âm lượng Tổng (Master)', 'Master Volume')} <strong id="val-master">${Math.round(s.masterVolume * 100)}%</strong></label>
          <input type="range" class="rpg-range" id="rng-master" min="0" max="100" value="${Math.round(s.masterVolume * 100)}" />
        </div>
        <div class="set-row">
          <label>${L('Nhạc Nền (BGM)', 'Background Music (BGM)')} <strong id="val-bgm">${Math.round((s.bgmVolume != null ? s.bgmVolume : 0.35) * 100)}%</strong></label>
          <input type="range" class="rpg-range" id="rng-bgm" min="0" max="100" value="${Math.round((s.bgmVolume != null ? s.bgmVolume : 0.35) * 100)}" />
        </div>
        <div class="set-row-inline">
          <span>${L('Nhạc Nền Động Theo Biome & Boss', 'Dynamic Biome & Boss BGM')}</span>
          <button class="set-pill-btn ${s.bgmEnabled !== false ? 'on' : ''}" id="btn-bgm-toggle">${s.bgmEnabled !== false ? L('🎵 BẬT', '🎵 ON') : L('🔇 TẮT', '🔇 OFF')}</button>
        </div>
        <div class="set-row">
          <label>${L('Âm thanh Môi trường (Ambience)', 'Ambience Volume')} <strong id="val-amb">${Math.round(s.ambienceVolume * 100)}%</strong></label>
          <input type="range" class="rpg-range" id="rng-amb" min="0" max="100" value="${Math.round(s.ambienceVolume * 100)}" />
        </div>
        <div class="set-row">
          <label>${L('Hiệu ứng (SFX)', 'SFX Volume')} <strong id="val-sfx">${Math.round(s.sfxVolume * 100)}%</strong></label>
          <input type="range" class="rpg-range" id="rng-sfx" min="0" max="100" value="${Math.round(s.sfxVolume * 100)}" />
        </div>
        <div class="set-row-inline">
          <span>${L('Hiệu ứng âm thanh (SFX)', 'Sound Effects (SFX)')}</span>
          <button class="set-pill-btn ${s.sfxEnabled !== false ? 'on' : ''}" id="btn-sfx-toggle">${s.sfxEnabled !== false ? L('🔊 BẬT', '🔊 ON') : L('🔇 TẮT', '🔇 OFF')}</button>
        </div>
        <div class="set-row-inline">
          <span>${L('Tắt tiếng nhanh (Mute)', 'Quick Mute')}</span>
          <button class="set-pill-btn ${s.muted ? 'on' : ''}" id="btn-mute-quick">${s.muted ? L('🔇 Đang Tắt Tiếng', '🔇 Muted') : L('🔊 Đang Bật Tiếng', '🔊 Active')}</button>
        </div>
      `;
      pane.querySelector('#rng-master').oninput = (e) => {
        s.masterVolume = Number(e.target.value) / 100;
        pane.querySelector('#val-master').textContent = e.target.value + '%';
        applySettingsLive(); saveSettings();
      };
      pane.querySelector('#rng-bgm').oninput = (e) => {
        s.bgmVolume = Number(e.target.value) / 100;
        pane.querySelector('#val-bgm').textContent = e.target.value + '%';
        applySettingsLive(); saveSettings();
      };
      pane.querySelector('#btn-bgm-toggle').onclick = () => {
        s.bgmEnabled = (s.bgmEnabled === false);
        applySettingsLive(); saveSettings(); renderActiveTab();
      };
      pane.querySelector('#rng-amb').oninput = (e) => {
        s.ambienceVolume = Number(e.target.value) / 100;
        pane.querySelector('#val-amb').textContent = e.target.value + '%';
        applySettingsLive(); saveSettings();
      };
      pane.querySelector('#rng-sfx').oninput = (e) => {
        s.sfxVolume = Number(e.target.value) / 100;
        pane.querySelector('#val-sfx').textContent = e.target.value + '%';
        applySettingsLive(); saveSettings();
        if (window.AudioSFX) window.AudioSFX.play('ui_open');
      };
      pane.querySelector('#btn-sfx-toggle').onclick = () => {
        s.sfxEnabled = (s.sfxEnabled === false);
        applySettingsLive(); saveSettings(); renderActiveTab();
        if (s.sfxEnabled && window.AudioSFX) window.AudioSFX.play('pickup');
      };
      pane.querySelector('#btn-mute-quick').onclick = () => {
        s.muted = !s.muted;
        applySettingsLive(); saveSettings(); renderActiveTab();
      };
    } else {
      // Tab 3: KEYBINDS EDITOR (3 groups, live capture, smart Swap conflict, Reset Defaults!)
      const kb = window.KEYBINDS;
      if (!kb) { pane.innerHTML = '<div>Keybinds module not loaded.</div>'; return; }

      const noticeHtml = state.swapNotice
        ? `<div class="kb-notice">${state.swapNotice}</div>`
        : `<div class="kb-hint">${L('Bấm vào nút phím bất kỳ để đổi. Nếu trùng phím khác, hệ thống tự động hoán đổi thông minh.', 'Click any keycap to rebind. Duplicate keys are swapped automatically.')}</div>`;

      const groupsHtml = kb.GROUPS.map((grp) => {
        const rows = kb.ACTIONS.filter((a) => a.group === grp.id).map((a) => {
          const isCap = (state.capturingAction === a.id);
          const lbl = isCap ? L('Nhấn phím... / ESC hủy', 'Press key... / ESC') : kb.getLabel(a.id);
          const isCustom = kb.getCode(a.id) !== a.def;
          return `
            <div class="kb-row">
              <span class="kb-name">${lang() === 'en' ? a.en : a.vi}</span>
              <button type="button" class="kb-btn ${isCap ? 'capturing' : ''} ${isCustom ? 'custom' : ''}" data-kb-id="${a.id}">
                <kbd>${lbl}</kbd>
              </button>
            </div>
          `;
        }).join('');
        return `<div class="kb-group-title">${lang() === 'en' ? grp.en : grp.vi}</div><div class="kb-list">${rows}</div>`;
      }).join('');

      pane.innerHTML = `
        ${noticeHtml}
        <div class="kb-scroll">${groupsHtml}</div>
        <div class="kb-footer">
          <button type="button" class="set-pill-btn danger" id="btn-kb-reset">↺ ${L('Khôi phục mặc định (Reset Defaults)', 'Reset Defaults')}</button>
        </div>
      `;

      pane.querySelectorAll('[data-kb-id]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const aid = btn.getAttribute('data-kb-id');
          if (state.capturingAction === aid) { stopCapture(); renderActiveTab(); }
          else startCapture(aid);
        };
      });
      pane.querySelector('#btn-kb-reset').onclick = () => {
        stopCapture();
        kb.resetDefaults();
        if (window.AudioSFX) window.AudioSFX.play('ui_open');
        state.swapNotice = L('↺ Đã khôi phục toàn bộ phím tắt mặc định!', '↺ All keybinds reset to defaults!');
        clearTimeout(state.swapTimer);
        state.swapTimer = setTimeout(() => {
          state.swapNotice = '';
          if (state.open && state.activeTab === 'keybinds') renderActiveTab();
        }, 3000);
        renderActiveTab();
      };
    }
  }

  function openModal(tab = null) {
    if (state.hooks.onBeforeOpen) state.hooks.onBeforeOpen();
    state.open = true;
    state.confirmResetArm = false;
    stopCapture();
    if (tab && (tab === 'general' || tab === 'audio' || tab === 'keybinds')) {
      state.activeTab = tab;
      if (modalEl) modalEl.querySelectorAll('.set-tab').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    }
    renderActiveTab();
    if (modalEl) modalEl.classList.add('show');
  }

  function closeModal() {
    stopCapture();
    state.open = false;
    state.confirmResetArm = false;
    if (modalEl) modalEl.classList.remove('show');
  }

  function toggleModal() {
    if (state.open) closeModal();
    else openModal();
  }

  function setUiHidden(hidden) {
    state.uiHidden = !!hidden;
    document.body.classList.toggle('ui-hidden', state.uiHidden);
    if (state.uiHidden) closeModal();
  }

  function toggleUiHidden() { setUiHidden(!state.uiHidden); }

  function tickWidget(activeZone, now) {
    fpsFrames++;
    if (now - fpsLast >= 500) {
      fpsVal = Math.round((fpsFrames * 1000) / (now - fpsLast));
      fpsFrames = 0;
      fpsLast = now;
      if (fpsEl && window.GAME_SETTINGS.showFps) fpsEl.textContent = `${fpsVal} FPS`;
    }

    if (!activeZone || !window.ATMOSPHERE) return;
    const atm = window.ATMOSPHERE;
    const m = atm.worldTime.minutes;
    const phaseIcon = (m >= 300 && m < 450) ? '🌅' : (m >= 450 && m < 990) ? '☀️' : (m >= 990 && m < 1140) ? '🌇' : '🌙';
    const rk = activeZone.regionKey || activeZone.key || 'MEADOW';
    const wId = activeZone.isCave ? 'cave' : atm.getActiveWeather(rk);
    const wIcons = {
      clear: '☀️', clouds: '⛅', rain: '🌧', mist: '🌫', fireflies: '✨',
      sand_wind: '🌬', sandstorm: '🌪', snow: '❄️', blizzard: '🌨',
      ash: '🔥', steam: '💨', cinder_rain: '☄️', cyber_rain: '⚡', neon_fog: '🌆', cave: '🕳'
    };
    const wLabel = activeZone.isCave ? L('Trong hang', 'Cave') : (atm.WEATHER_LABELS[wId] || wId);

    const elIcon = document.getElementById('cw-phase-icon');
    const elClock = document.getElementById('cw-clock');
    const elDay = document.getElementById('cw-day');
    const elBar = document.getElementById('cw-bar-fill');
    const elW = document.getElementById('cw-weather');
    if (elIcon) elIcon.textContent = phaseIcon;
    if (elClock) elClock.textContent = atm.getTimeString();
    if (elDay) elDay.textContent = `${L('Ngày', 'Day')} ${atm.worldTime.day}`;
    if (elBar) elBar.style.width = `${((m / 1440) * 100).toFixed(1)}%`;
    if (elW) elW.textContent = `${wIcons[wId] || '☀️'} ${wLabel}`;
  }

  loadSettings();
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', buildUI);
  } else {
    buildUI();
  }

  window.UI_SETTINGS = {
    get open() { return state.open; },
    get uiHidden() { return state.uiHidden; },
    openModal,
    closeModal,
    toggleModal,
    setUiHidden,
    toggleUiHidden,
    tickWidget,
    saveSettings,
    registerHooks(h) { state.hooks = Object.assign(state.hooks, h || {}); }
  };
})();
