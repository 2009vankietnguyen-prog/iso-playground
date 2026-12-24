(() => {
  'use strict';

  const SET_KEY = 'iso_pro_settings_v36';
  const HUD_KEY_PC = 'iso_hud_layout_pc_v1';
  const HUD_KEY_MOB = 'iso_hud_layout_mob_v1';

  window.GAME_SETTINGS = Object.assign({
    dayNightEnabled: true,
    timeSpeed: 1,
    weatherQuality: 'medium',
    weatherMode: 'auto',
    worldFog: false,
    occlusionFade: true,
    autoZoom: true,
    screenShake: true,
    showFps: true,
    resScale: 1.0,
    radarInterval: 140,
    lampGlow: true,
    smartAutoAim: true,
    masterVolume: 0.8,
    sfxVolume: 0.75,
    bgmVolume: 0.45,
    ambienceVolume: 0.35,
    muted: false
  }, window.GAME_SETTINGS || {});

  function loadSettings() {
    try {
      const raw = localStorage.getItem(SET_KEY);
      if (raw) Object.assign(window.GAME_SETTINGS, JSON.parse(raw));
    } catch (_) {}
    applySettingsLive();
  }

  function saveSettings() {
    try { localStorage.setItem(SET_KEY, JSON.stringify(window.GAME_SETTINGS)); } catch (_) {}
  }

  function isEn() {
    return !!(window.I18N && window.I18N.getLang && window.I18N.getLang() === 'en');
  }
  function tr(vi, en) { return isEn() ? en : vi; }

  const state = {
    open: false,
    uiHidden: false,
    tab: 'general',
    editorOpen: false,
    hooks: {}
  };

  function applySettingsLive() {
    const s = window.GAME_SETTINGS;
    window.GAME_SOUND_ENABLED = !s.muted;
    if (window.AudioSFX && window.AudioSFX.setVolume) {
      try { window.AudioSFX.setVolume(s.muted ? 0 : (s.masterVolume * s.sfxVolume)); } catch (_) {}
    }
    if (window.BGM_ENGINE && window.BGM_ENGINE.setVolume) {
      try { window.BGM_ENGINE.setVolume(s.muted ? 0 : (s.masterVolume * s.bgmVolume)); } catch (_) {}
    }
    if (window.ATMOSPHERE && window.ATMOSPHERE.setSpeed) {
      window.ATMOSPHERE.setSpeed(Number(s.timeSpeed) || 1);
      if (window.ATMOSPHERE.setPaused) window.ATMOSPHERE.setPaused(Number(s.timeSpeed) === 0);
    }
    if (window.PERF_PROFILER && window.PERF_PROFILER.toggles) {
      window.PERF_PROFILER.toggles.fog = !!s.worldFog;
      window.PERF_PROFILER.toggles.occlusion = s.occlusionFade !== false;
      window.PERF_PROFILER.toggles.lamps = s.lampGlow !== false;
      window.PERF_PROFILER.toggles.resScale = Number(s.resScale) || 1.0;
    }
    if (window.__PERF_SET_RES_SCALE) {
      window.__PERF_SET_RES_SCALE(Number(s.resScale) || 1.0);
    }
    if (fpsPillEl) fpsPillEl.style.display = s.showFps ? '' : 'none';
  }

  // =========================================================================
  // 1. SINGLE UNIFIED CLOCK & WEATHER WIDGET (NO DUPLICATES ON PC OR MOBILE!)
  // =========================================================================
  let clockEl = null, fpsPillEl = null, lastClockSig = '';
  let fpsFrames = 0, fpsLastMs = 0, fpsVal = 60;

  function ensureClockWidget() {
    if (clockEl) return clockEl;
    clockEl = document.createElement('div');
    clockEl.id = 'iso-clock-widget';
    clockEl.title = tr('Thời gian & Thời tiết (Bấm để mở Cài Đặt)', 'Time & Weather (Click for Settings)');
    clockEl.innerHTML = `
      <div class="icw-top">
        <span class="icw-ico" id="icw-ico">☀</span>
        <span class="icw-time" id="icw-time">12:00</span>
        <span class="icw-day" id="icw-day">Ngày 1</span>
      </div>
      <div class="icw-bot">
        <span class="icw-w" id="icw-w">Quang đãng</span>
        <span class="icw-fps" id="icw-fps">60 FPS</span>
      </div>
    `;
    clockEl.addEventListener('mousedown', (e) => e.stopPropagation());
    clockEl.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
    clockEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (state.editorOpen) return;
      toggleModal();
    });
    document.body.appendChild(clockEl);
    fpsPillEl = clockEl.querySelector('#icw-fps');
    if (fpsPillEl) fpsPillEl.style.display = window.GAME_SETTINGS.showFps ? '' : 'none';
    return clockEl;
  }

  function tickWidget(zone, now) {
    const el = ensureClockWidget();
    const inZone = !!zone && document.body.classList.contains('in-zone') && !state.uiHidden;
    const disp = inZone ? 'flex' : 'none';
    if (el.style.display !== disp) el.style.display = disp;
    if (!inZone) return;

    fpsFrames++;
    if (!fpsLastMs) fpsLastMs = now;
    if (now - fpsLastMs >= 450) {
      fpsVal = Math.round((fpsFrames * 1000) / Math.max(1, now - fpsLastMs));
      fpsFrames = 0;
      fpsLastMs = now;
    }

    const atm = window.ATMOSPHERE;
    const tStr = (atm && atm.getTimeString) ? atm.getTimeString() : '12:00';
    const dayNum = (atm && atm.worldTime) ? (atm.worldTime.day || 1) : 1;
    const hr = (atm && atm.worldTime) ? Math.floor((((atm.worldTime.minutes || 720) % 1440) + 1440) % 1440 / 60) : 12;
    const isNight = (hr >= 19 || hr < 5);
    const rk = (zone && (zone.regionKey || zone.key)) || 'MEADOW';
    const wId = (zone && (zone.isCave || zone.isInterior)) ? 'interior' : ((atm && atm.getActiveWeather) ? atm.getActiveWeather(rk) : 'clear');
    const ico = wId === 'interior' ? '🕯'
      : (wId === 'rain' || wId === 'cyber_rain') ? '🌧'
      : (wId === 'snow' || wId === 'blizzard') ? '❄'
      : (wId === 'sandstorm' || wId === 'sand_wind') ? '🌪'
      : (wId === 'mist' || wId === 'neon_fog') ? '🌫'
      : (wId === 'clouds') ? (isNight ? '☁' : '⛅')
      : (isNight ? '🌙' : '☀');
    const wLabel = wId === 'interior'
      ? (zone.isHouseInterior ? tr('Trong nhà', 'Indoors') : tr('Hang / Ải', 'Dungeon'))
      : ((atm && atm.getWeatherLabel) ? atm.getWeatherLabel(wId) : tr('Quang đãng', 'Clear Sky'));
    const isMob = document.body.classList.contains('is-mobile');
    const dayTxt = isMob ? (isEn() ? `D${dayNum}` : `N${dayNum}`) : (isEn() ? `Day ${dayNum}` : `Ngày ${dayNum}`);
    const fpsTxt = window.GAME_SETTINGS.showFps ? `${fpsVal} FPS` : '';
    const sig = `${ico}|${tStr}|${dayTxt}|${wLabel}|${fpsTxt}`;
    if (sig === lastClockSig) return;
    lastClockSig = sig;

    el.querySelector('#icw-ico').textContent = ico;
    el.querySelector('#icw-time').textContent = tStr;
    el.querySelector('#icw-day').textContent = dayTxt;
    el.querySelector('#icw-w').textContent = wLabel;
    if (fpsPillEl) {
      fpsPillEl.style.display = window.GAME_SETTINGS.showFps ? '' : 'none';
      fpsPillEl.textContent = fpsTxt;
      fpsPillEl.style.color = fpsVal >= 50 ? '#6ef29a' : (fpsVal >= 34 ? '#ffd166' : '#ff6b81');
    }
  }

  // =========================================================================
  // 2. FPS-STYLE FREE HUD LAYOUT EDITOR (DRAG, SCALE, OPACITY, SHOW/HIDE!)
  // =========================================================================
  const HUD_TARGETS = [
    { id: 'status',   sel: '#survival-hud',      vi: 'Thanh Máu & Chỉ Số', en: 'Health & Status',  devices: 'both' },
    { id: 'biome',    sel: '.hud-panel',         vi: 'Tên Vùng Đất',       en: 'Biome Plate',      devices: 'both' },
    { id: 'compass',  sel: '#rpg-compass-bar',   vi: 'La Bàn',             en: 'Compass',          devices: 'both' },
    { id: 'minimap',  sel: '.minimap-wrap',      vi: 'Bản Đồ Nhỏ',         en: 'Minimap',          devices: 'both' },
    { id: 'clock',    sel: '#iso-clock-widget',  vi: 'Đồng Hồ & Thời Tiết',en: 'Clock & Weather',  devices: 'both' },
    { id: 'hotbar',   sel: '#rpg-action-dock',   vi: 'Thanh Hotbar',       en: 'Hotbar / Dock',    devices: 'both' },
    { id: 'quests',   sel: '#quest-tracker-v2',  vi: 'Bảng Nhiệm Vụ',      en: 'Quest Tracker',    devices: 'pc'   },
    { id: 'skills',   sel: '#hero-skill-bar',    vi: 'Thanh Kỹ Năng',      en: 'Skill Bar',        devices: 'pc'   },
    { id: 'medals',   sel: '#v25-quick-dock',    vi: 'Tẩy Dòng & Truy Nã', en: 'Reforge & Bounty', devices: 'pc'   },
    { id: 'mobtop',   sel: '#mob-top-menu',      vi: 'Menu Nhanh (Trên)',  en: 'Top Quick Menu',   devices: 'mob'  },
    { id: 'mobjoy',   sel: '#mob-joy-base',      vi: 'Cần Joystick',       en: 'Joystick Visual',  devices: 'mob'  },
    { id: 'mobspr',   sel: '#mob-sprint-btn',    vi: 'Nút Chạy Nhanh',     en: 'Sprint Toggle',    devices: 'mob'  },
    { id: 'mobact',   sel: '#mob-right-cluster', vi: 'Cụm Đánh & Skill',   en: 'Combat & Skills',  devices: 'mob'  }
  ];

  let editorBarEl = null, editorShadeEl = null, selectedHudId = null;
  let hudDrag = null;

  function hudStorageKey() {
    return document.body.classList.contains('is-mobile') ? HUD_KEY_MOB : HUD_KEY_PC;
  }

  function loadHudLayout() {
    try {
      const raw = localStorage.getItem(hudStorageKey());
      return raw ? JSON.parse(raw) : {};
    } catch (_) { return {}; }
  }

  function saveHudLayout(map) {
    try { localStorage.setItem(hudStorageKey(), JSON.stringify(map)); } catch (_) {}
  }

  function applyHudLayout() {
    const isMob = document.body.classList.contains('is-mobile');
    const layout = loadHudLayout();
    for (const t of HUD_TARGETS) {
      const el = document.querySelector(t.sel);
      if (!el) continue;
      const applies = t.devices === 'both' || (t.devices === 'mob' && isMob) || (t.devices === 'pc' && !isMob);
      const cfg = applies ? layout[t.id] : null;
      if (!cfg) {
        if (el.dataset.hudCustom === '1') {
          el.style.removeProperty('left');
          el.style.removeProperty('top');
          el.style.removeProperty('right');
          el.style.removeProperty('bottom');
          el.style.removeProperty('transform');
          el.style.removeProperty('opacity');
          el.style.removeProperty('visibility');
          delete el.dataset.hudCustom;
        }
        continue;
      }
      el.dataset.hudCustom = '1';
      if (typeof cfg.xPct === 'number' && typeof cfg.yPct === 'number') {
        const px = Math.max(0, Math.min(window.innerWidth - 36, Math.round(cfg.xPct * window.innerWidth)));
        const py = Math.max(0, Math.min(window.innerHeight - 24, Math.round(cfg.yPct * window.innerHeight)));
        el.style.setProperty('left', px + 'px', 'important');
        el.style.setProperty('top', py + 'px', 'important');
        el.style.setProperty('right', 'auto', 'important');
        el.style.setProperty('bottom', 'auto', 'important');
        el.style.setProperty('margin', '0', 'important');
        el.style.setProperty('transform-origin', 'top left', 'important');
      }
      const sc = typeof cfg.scale === 'number' ? cfg.scale : 1.0;
      if (typeof cfg.xPct === 'number') {
        el.style.setProperty('transform', `scale(${sc.toFixed(2)})`, 'important');
      } else if (sc !== 1.0) {
        el.style.setProperty('transform', `scale(${sc.toFixed(2)})`, 'important');
      }
      if (typeof cfg.opacity === 'number') {
        el.style.setProperty('opacity', String(cfg.opacity), 'important');
      }
      if (cfg.hidden) {
        el.style.setProperty('visibility', 'hidden', 'important');
      } else {
        el.style.removeProperty('visibility');
      }
    }
  }

  function clearHudLayout() {
    try { localStorage.removeItem(hudStorageKey()); } catch (_) {}
    applyHudLayout();
  }

  function ensureEditorUi() {
    if (editorBarEl) return;
    editorShadeEl = document.createElement('div');
    editorShadeEl.id = 'hud-editor-shade';
    document.body.appendChild(editorShadeEl);

    editorBarEl = document.createElement('div');
    editorBarEl.id = 'hud-editor-bar';
    editorBarEl.addEventListener('mousedown', (e) => e.stopPropagation());
    editorBarEl.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
    document.body.appendChild(editorBarEl);

    const onMove = (clientX, clientY) => {
      if (!hudDrag) return;
      const nx = Math.max(0, Math.min(window.innerWidth - 36, hudDrag.startLeft + (clientX - hudDrag.startX)));
      const ny = Math.max(0, Math.min(window.innerHeight - 24, hudDrag.startTop + (clientY - hudDrag.startY)));
      const el = hudDrag.el;
      el.style.setProperty('left', Math.round(nx) + 'px', 'important');
      el.style.setProperty('top', Math.round(ny) + 'px', 'important');
      el.style.setProperty('right', 'auto', 'important');
      el.style.setProperty('bottom', 'auto', 'important');
      el.style.setProperty('margin', '0', 'important');
      el.style.setProperty('transform-origin', 'top left', 'important');
      const layout = loadHudLayout();
      const cur = layout[hudDrag.id] || { scale: 1.0, opacity: 1.0, hidden: false };
      cur.xPct = nx / Math.max(1, window.innerWidth);
      cur.yPct = ny / Math.max(1, window.innerHeight);
      layout[hudDrag.id] = cur;
      el.style.setProperty('transform', `scale(${(cur.scale || 1).toFixed(2)})`, 'important');
      saveHudLayout(layout);
    };

    window.addEventListener('mousemove', (e) => { if (hudDrag) onMove(e.clientX, e.clientY); });
    window.addEventListener('mouseup', () => { hudDrag = null; });
    window.addEventListener('touchmove', (e) => {
      if (!hudDrag || !e.touches[0]) return;
      e.preventDefault();
      onMove(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });
    window.addEventListener('touchend', () => { hudDrag = null; }, { passive: true });
  }

  function renderEditorBar() {
    if (!editorBarEl) return;
    const layout = loadHudLayout();
    const t = HUD_TARGETS.find((x) => x.id === selectedHudId);
    const cur = (t && layout[t.id]) ? layout[t.id] : { scale: 1.0, opacity: 1.0, hidden: false };
    const nameTxt = t ? tr(t.vi, t.en) : tr('Chạm / Kéo 1 khung HUD để chỉnh', 'Tap / Drag any HUD box to edit');
    editorBarEl.innerHTML = `
      <div class="heb-top">
        <span class="heb-title">🎛 ${tr('CHỈNH BỐ CỤC HUD', 'HUD LAYOUT EDITOR')} — <b>${nameTxt}</b></span>
        <div class="heb-btns">
          ${t ? `<button type="button" class="heb-btn" id="heb-hide">${cur.hidden ? tr('👁 Hiện', '👁 Show') : tr('🙈 Ẩn', '🙈 Hide')}</button>` : ''}
          ${t ? `<button type="button" class="heb-btn" id="heb-reset-one">${tr('↺ Mặc định ô này', '↺ Reset Item')}</button>` : ''}
          <button type="button" class="heb-btn warn" id="heb-reset-all">${tr('↺ Reset Tất Cả', '↺ Reset All')}</button>
          <button type="button" class="heb-btn ok" id="heb-done">✓ ${tr('Lưu & Xong', 'Save & Exit')}</button>
        </div>
      </div>
      ${t ? `
      <div class="heb-sliders">
        <label>${tr('Cỡ', 'Scale')}: <b id="heb-sc-v">${Math.round((cur.scale || 1) * 100)}%</b>
          <input type="range" id="heb-sc" min="0.60" max="1.50" step="0.05" value="${(cur.scale || 1).toFixed(2)}" />
        </label>
        <label>${tr('Độ mờ', 'Opacity')}: <b id="heb-op-v">${Math.round((cur.opacity != null ? cur.opacity : 1) * 100)}%</b>
          <input type="range" id="heb-op" min="0.30" max="1.00" step="0.05" value="${(cur.opacity != null ? cur.opacity : 1).toFixed(2)}" />
        </label>
      </div>` : ''}
    `;

    editorBarEl.querySelector('#heb-done').onclick = closeHudEditor;
    editorBarEl.querySelector('#heb-reset-all').onclick = () => {
      clearHudLayout();
      renderEditorBar();
    };
    const bOne = editorBarEl.querySelector('#heb-reset-one');
    if (bOne && t) {
      bOne.onclick = () => {
        const lm = loadHudLayout();
        delete lm[t.id];
        saveHudLayout(lm);
        applyHudLayout();
        renderEditorBar();
      };
    }
    const bHide = editorBarEl.querySelector('#heb-hide');
    if (bHide && t) {
      bHide.onclick = () => {
        const lm = loadHudLayout();
        const c = lm[t.id] || { scale: 1, opacity: 1, hidden: false };
        c.hidden = !c.hidden;
        lm[t.id] = c;
        saveHudLayout(lm);
        applyHudLayout();
        renderEditorBar();
      };
    }
    const scIn = editorBarEl.querySelector('#heb-sc');
    if (scIn && t) {
      scIn.oninput = () => {
        const v = Number(scIn.value);
        editorBarEl.querySelector('#heb-sc-v').textContent = Math.round(v * 100) + '%';
        const lm = loadHudLayout();
        const c = lm[t.id] || { scale: 1, opacity: 1, hidden: false };
        c.scale = v;
        lm[t.id] = c;
        saveHudLayout(lm);
        applyHudLayout();
      };
    }
    const opIn = editorBarEl.querySelector('#heb-op');
    if (opIn && t) {
      opIn.oninput = () => {
        const v = Number(opIn.value);
        editorBarEl.querySelector('#heb-op-v').textContent = Math.round(v * 100) + '%';
        const lm = loadHudLayout();
        const c = lm[t.id] || { scale: 1, opacity: 1, hidden: false };
        c.opacity = v;
        lm[t.id] = c;
        saveHudLayout(lm);
        applyHudLayout();
      };
    }
  }

  function openHudEditor() {
    closeModal();
    ensureEditorUi();
    state.editorOpen = true;
    selectedHudId = null;
    document.body.classList.add('hud-edit-mode');
    const isMob = document.body.classList.contains('is-mobile');

    for (const t of HUD_TARGETS) {
      const el = document.querySelector(t.sel);
      if (!el) continue;
      const applies = t.devices === 'both' || (t.devices === 'mob' && isMob) || (t.devices === 'pc' && !isMob);
      if (!applies) continue;
      el.classList.add('hud-editable');
      el.dataset.hudEditId = t.id;
      el.dataset.hudEditLabel = tr(t.vi, t.en);

      const startDrag = (clientX, clientY, ev) => {
        if (!state.editorOpen) return;
        ev.preventDefault();
        ev.stopPropagation();
        selectedHudId = t.id;
        document.querySelectorAll('.hud-editable.selected').forEach((n) => n.classList.remove('selected'));
        el.classList.add('selected');
        const r = el.getBoundingClientRect();
        hudDrag = { id: t.id, el, startX: clientX, startY: clientY, startLeft: r.left, startTop: r.top };
        renderEditorBar();
      };

      el._hudDownMouse = (e) => startDrag(e.clientX, e.clientY, e);
      el._hudDownTouch = (e) => { if (e.touches[0]) startDrag(e.touches[0].clientX, e.touches[0].clientY, e); };
      el.addEventListener('mousedown', el._hudDownMouse, true);
      el.addEventListener('touchstart', el._hudDownTouch, { capture: true, passive: false });
    }
    renderEditorBar();
  }

  function closeHudEditor() {
    if (!state.editorOpen) return;
    state.editorOpen = false;
    hudDrag = null;
    document.body.classList.remove('hud-edit-mode');
    for (const t of HUD_TARGETS) {
      const el = document.querySelector(t.sel);
      if (!el) continue;
      el.classList.remove('hud-editable', 'selected');
      if (el._hudDownMouse) { el.removeEventListener('mousedown', el._hudDownMouse, true); delete el._hudDownMouse; }
      if (el._hudDownTouch) { el.removeEventListener('touchstart', el._hudDownTouch, true); delete el._hudDownTouch; }
    }
    applyHudLayout();
    if (window.AudioSFX) window.AudioSFX.play('ui_close');
  }

  // =========================================================================
  // 3. PRO 5-TAB SETTINGS MODAL (GENERAL/LANG, GRAPHICS, AUDIO, HUD, SAVE)
  // =========================================================================
  let modalEl = null;

  function ensureModal() {
    if (modalEl) return modalEl;
    modalEl = document.createElement('div');
    modalEl.id = 'settings-modal';
    modalEl.addEventListener('mousedown', (e) => { if (e.target === modalEl) closeModal(); });
    document.body.appendChild(modalEl);
    return modalEl;
  }

  function applyPreset(preset) {
    const s = window.GAME_SETTINGS;
    if (preset === 'ultra') {
      s.resScale = 1.0; s.dayNightEnabled = true; s.weatherQuality = 'high';
      s.worldFog = true; s.occlusionFade = true; s.lampGlow = true; s.screenShake = true; s.radarInterval = 90;
    } else if (preset === 'balanced') {
      s.resScale = 0.85; s.dayNightEnabled = true; s.weatherQuality = 'medium';
      s.worldFog = false; s.occlusionFade = true; s.lampGlow = true; s.screenShake = true; s.radarInterval = 140;
    } else {
      // Smooth 60 FPS (Potato / Low-end Mobile)
      s.resScale = 0.70; s.dayNightEnabled = false; s.weatherQuality = 'off';
      s.worldFog = false; s.occlusionFade = false; s.lampGlow = false; s.screenShake = false; s.radarInterval = 240;
    }
    saveSettings();
    applySettingsLive();
    renderModal();
  }

  function setLanguage(langCode) {
    if (window.I18N && window.I18N.setLang) {
      window.I18N.setLang(langCode);
    }
    lastClockSig = '';
    renderModal();
  }

  function renderModal() {
    const el = ensureModal();
    const s = window.GAME_SETTINGS;
    const curLang = isEn() ? 'en' : 'vi';
    const curDev = (window.MOBILE_CONTROLS && window.MOBILE_CONTROLS.mode) || 'auto';

    const tabs = [
      ['general',  '🌐', tr('Chung & Ngôn Ngữ', 'General & Lang')],
      ['graphics', '⚡', tr('Đồ Họa & FPS',     'Graphics & FPS')],
      ['audio',    '🔊', tr('Âm Thanh',         'Audio')],
      ['hud',      '🎛', tr('HUD & Điều Khiển', 'HUD & Controls')],
      ['save',     '💾', tr('Lưu Trữ',          'Save & Data')]
    ];

    let body = '';
    if (state.tab === 'general') {
      body = `
        <div class="set-sec-title">${tr('🌐 NGÔN NGỮ HIỂN THỊ (CHUYỂN ĐỔI 100% TOÀN GAME)', '🌐 DISPLAY LANGUAGE (FULL GAME SWITCH)')}</div>
        <div class="set-row">
          <div><b>${tr('Ngôn ngữ', 'Language')}</b><div class="set-sub">${tr('Áp dụng tức thì cho toàn bộ HUD, Thời tiết, Bản đồ, Nhiệm vụ & Mobile', 'Applies instantly to HUD, Weather, Map, Quests & Mobile')}</div></div>
          <div class="set-seg">
            <button type="button" class="${curLang === 'vi' ? 'on' : ''}" data-set-lang="vi">🇻🇳 Tiếng Việt</button>
            <button type="button" class="${curLang === 'en' ? 'on' : ''}" data-set-lang="en">🇬🇧 English</button>
          </div>
        </div>

        <div class="set-sec-title">${tr('📱 CHẾ ĐỘ GIAO DIỆN THIẾT BỊ', '📱 DEVICE INTERFACE MODE')}</div>
        <div class="set-row">
          <div><b>${tr('Giao diện PC / Điện thoại', 'PC / Mobile Layout')}</b><div class="set-sub">${tr('Tự động nhận diện thiết bị hoặc chọn cứng thủ công', 'Auto-detects device or force a specific layout')}</div></div>
          <div class="set-seg">
            <button type="button" class="${curDev === 'auto' ? 'on' : ''}" data-set-dev="auto">${tr('Tự động', 'Auto')}</button>
            <button type="button" class="${curDev === 'pc' ? 'on' : ''}" data-set-dev="pc">PC</button>
            <button type="button" class="${curDev === 'mobile' ? 'on' : ''}" data-set-dev="mobile">Mobile</button>
          </div>
        </div>

        <div class="set-row">
          <div><b>${tr('Toàn màn hình & Xoay ngang', 'Fullscreen & Landscape Lock')}</b><div class="set-sub">${tr('Tối ưu góc nhìn rộng tối đa cho điện thoại & PC', 'Maximizes viewport on phones and desktop')}</div></div>
          <button type="button" class="set-act-btn" id="set-btn-fs">⛶ ${tr('Bật Toàn Màn Hình', 'Toggle Fullscreen')}</button>
        </div>

        <div class="set-row">
          <div><b>${tr('Gỡ kẹt nhân vật', 'Unstuck Hero')}</b><div class="set-sub">${tr('Đưa Hero về ô đất an toàn gần nhất nếu bị kẹt địa hình', 'Moves Hero to the nearest safe walkable tile')}</div></div>
          <button type="button" class="set-act-btn" id="set-btn-unstuck">🧭 ${tr('Gỡ Kẹt Ngay', 'Unstuck Now')}</button>
        </div>
      `;
    } else if (state.tab === 'graphics') {
      const wQuals = [['off', tr('Tắt', 'Off')], ['low', tr('Thấp', 'Low')], ['medium', tr('Vừa', 'Med')], ['high', tr('Cao', 'High')]];
      const speeds = [[0, tr('Dừng', 'Pause')], [0.5, '0.5×'], [1, '1×'], [2, '2×'], [4, '4×']];
      body = `
        <div class="set-sec-title">${tr('🚀 CẤU HÌNH NHANH (1 CHẠM TỐI ƯU THIẾT BỊ)', '🚀 ONE-TAP PERFORMANCE PRESETS')}</div>
        <div class="set-preset-grid">
          <button type="button" class="set-preset" data-preset="ultra"><b>🔥 Ultra</b><span>${tr('Đầy đủ ánh sáng, sương mù, 100% nét', 'Full lighting, fog & 100% res')}</span></button>
          <button type="button" class="set-preset" data-preset="balanced"><b>⚖ ${tr('Cân Bằng', 'Balanced')}</b><span>${tr('Đẹp & mượt, tắt mây nặng (Khuyên dùng)', 'Sharp & smooth, no heavy mist')}</span></button>
          <button type="button" class="set-preset" data-preset="smooth"><b>🚀 ${tr('Siêu Mượt 60FPS', 'Max 60 FPS')}</b><span>${tr('Tối đa tốc độ cho máy yếu / điện thoại', 'Maximum FPS for mobile / low-end')}</span></button>
        </div>

        <div class="set-row">
          <div><b>${tr('Độ phân giải Render', 'Render Resolution')}</b><div class="set-sub">${tr('Hạ xuống 70–80% giúp tăng mạnh FPS trên điện thoại', 'Lowering to 70–80% greatly boosts mobile FPS')}</div></div>
          <div class="set-slider-wrap">
            <input type="range" id="set-res" min="0.55" max="1.00" step="0.05" value="${(s.resScale || 1).toFixed(2)}" />
            <span id="set-res-v">${Math.round((s.resScale || 1) * 100)}%</span>
          </div>
        </div>

        <div class="set-grid-2">
          <label class="set-chk"><input type="checkbox" data-gkey="showFps" ${s.showFps ? 'checked' : ''} /><span>📊 ${tr('Hiện số FPS', 'Show FPS Counter')}</span></label>
          <label class="set-chk"><input type="checkbox" data-gkey="dayNightEnabled" ${s.dayNightEnabled !== false ? 'checked' : ''} /><span>🌗 ${tr('Chu kỳ Ngày / Đêm', 'Day / Night Lighting')}</span></label>
          <label class="set-chk"><input type="checkbox" data-gkey="worldFog" ${s.worldFog ? 'checked' : ''} /><span>☁ ${tr('Mây sương mù ngoài map', 'World Cloud Fog')}</span></label>
          <label class="set-chk"><input type="checkbox" data-gkey="occlusionFade" ${s.occlusionFade !== false ? 'checked' : ''} /><span>🌳 ${tr('Làm mờ cây che Hero', 'Tree Occlusion Fade')}</span></label>
          <label class="set-chk"><input type="checkbox" data-gkey="lampGlow" ${s.lampGlow !== false ? 'checked' : ''} /><span>🏮 ${tr('Ánh đèn ban đêm', 'Night Lamp Glow')}</span></label>
          <label class="set-chk"><input type="checkbox" data-gkey="screenShake" ${s.screenShake !== false ? 'checked' : ''} /><span>💥 ${tr('Rung màn hình khi đánh', 'Combat Screen Shake')}</span></label>
        </div>

        <div class="set-row">
          <div><b>${tr('Chất lượng thời tiết', 'Weather Quality')}</b></div>
          <div class="set-seg">${wQuals.map(([v, l]) => `<button type="button" class="${s.weatherQuality === v ? 'on' : ''}" data-wq="${v}">${l}</button>`).join('')}</div>
        </div>

        <div class="set-row">
          <div><b>${tr('Tốc độ thời gian', 'Time Speed')}</b></div>
          <div class="set-seg">${speeds.map(([v, l]) => `<button type="button" class="${Number(s.timeSpeed) === v ? 'on' : ''}" data-tspd="${v}">${l}</button>`).join('')}</div>
        </div>
      `;
    } else if (state.tab === 'audio') {
      const sl = (id, lbl, val) => `
        <div class="set-row">
          <div><b>${lbl}</b></div>
          <div class="set-slider-wrap">
            <input type="range" data-aud="${id}" min="0" max="1" step="0.05" value="${Number(val).toFixed(2)}" />
            <span id="aud-v-${id}">${Math.round(val * 100)}%</span>
          </div>
        </div>`;
      body = `
        <div class="set-row">
          <div><b>${tr('Tắt toàn bộ âm thanh', 'Mute All Audio')}</b></div>
          <label class="set-chk"><input type="checkbox" data-gkey="muted" ${s.muted ? 'checked' : ''} /><span>${s.muted ? tr('Đang Tắt tiếng', 'Muted') : tr('Đang Bật', 'Active')}</span></label>
        </div>
        ${sl('masterVolume', tr('🔊 Âm lượng tổng (Master)', '🔊 Master Volume'), s.masterVolume)}
        ${sl('sfxVolume',    tr('⚔ Hiệu ứng chiến đấu (SFX)', '⚔ Combat & UI SFX'), s.sfxVolume)}
        ${sl('bgmVolume',    tr('🎵 Nhạc nền (BGM)', '🎵 Background Music'), s.bgmVolume)}
        ${sl('ambienceVolume', tr('🍃 Âm thanh thiên nhiên', '🍃 Nature Ambience'), s.ambienceVolume)}
      `;
    } else if (state.tab === 'hud') {
      body = `
        <div class="set-hud-hero">
          <div class="set-hud-hero-txt">
            <b>🎛 ${tr('TÙY CHỈNH BỐ CỤC HUD TỰ DO (KIỂU GAME FPS)', 'FREE HUD LAYOUT CUSTOMIZER (FPS-STYLE)')}</b>
            <div>${tr('Tự do kéo thả vị trí, phóng to/thu nhỏ, chỉnh độ mờ hoặc ẩn từng nút (Máu, Minimap, Đồng hồ, Joystick, Nút Skill...) — lưu riêng cho PC và Điện thoại!', 'Freely drag, resize, change opacity or hide any HUD widget (Health, Minimap, Clock, Joystick, Skills...) — saved separately for PC & Mobile!')}</div>
          </div>
          <button type="button" class="set-gold-cta" id="set-open-hud-ed">🎛 ${tr('Mở Trình Chỉnh HUD', 'Customize HUD')}</button>
        </div>

        <div class="set-grid-2">
          <label class="set-chk"><input type="checkbox" data-gkey="smartAutoAim" ${s.smartAutoAim !== false ? 'checked' : ''} /><span>🎯 ${tr('Tự khóa mục tiêu (Mobile)', 'Smart Auto-Aim (Mobile)')}</span></label>
          <label class="set-chk"><input type="checkbox" data-gkey="autoZoom" ${s.autoZoom !== false ? 'checked' : ''} /><span>🎥 ${tr('Camera dẫn hướng mượt', 'Smooth Camera Look-Ahead')}</span></label>
        </div>

        <div class="set-row">
          <div><b>${tr('Chế độ Ẩn UI chụp ảnh [H]', 'Clean Photo Mode [H]')}</b></div>
          <button type="button" class="set-act-btn" id="set-btn-hideui">${state.uiHidden ? tr('👁 Hiện lại HUD', '👁 Show HUD') : tr('👁 Ẩn HUD', '👁 Hide HUD')}</button>
        </div>

        <div class="set-row">
          <div><b>${tr('Đặt lại bố cục HUD về mặc định', 'Reset HUD Layout to Default')}</b></div>
          <button type="button" class="set-act-btn" id="set-btn-reset-hud">↺ ${tr('Reset HUD', 'Reset HUD')}</button>
        </div>
      `;
    } else {
      body = `
        <div class="set-row">
          <div><b>${tr('Lưu tiến trình ngay', 'Save Progress Now')}</b><div class="set-sub">${tr('Lưu vị trí, túi đồ, nhiệm vụ, bản đồ khám phá & kỹ năng', 'Saves position, inventory, quests, fog map & skills')}</div></div>
          <button type="button" class="set-gold-cta" id="set-btn-savenow">💾 ${tr('Lưu Ngay', 'Save Now')}</button>
        </div>
        <div class="set-row">
          <div><b>${tr('Đặt lại toàn bộ Cài đặt & HUD', 'Reset All Settings & HUD')}</b><div class="set-sub">${tr('Không ảnh hưởng tới nhân vật hay vật phẩm đã lưu', 'Does not affect your hero progress or inventory')}</div></div>
          <button type="button" class="set-act-btn" id="set-btn-reset-all">↺ ${tr('Reset Cài Đặt', 'Reset Settings')}</button>
        </div>
      `;
    }

    el.innerHTML = `
      <div class="settings-card set-pro-card">
        <div class="set-pro-head">
          <div class="set-pro-title">
            <img class="rpg-ui-ico" src="assets/ui/ui_settings.png?v=34" alt="" />
            <span>${tr('CÀI ĐẶT HỆ THỐNG & TỐI ƯU', 'SYSTEM SETTINGS & OPTIMIZATION')}</span>
          </div>
          <button type="button" class="set-pro-close" id="set-pro-close">✕ ${tr('Đóng', 'Close')}</button>
        </div>
        <div class="set-pro-tabs">
          ${tabs.map(([id, ico, lbl]) => `<button type="button" class="set-pro-tab ${state.tab === id ? 'active' : ''}" data-stab="${id}">${ico} ${lbl}</button>`).join('')}
        </div>
        <div class="set-pro-body">${body}</div>
      </div>
    `;

    el.querySelector('#set-pro-close').onclick = closeModal;
    el.querySelectorAll('[data-stab]').forEach((b) => {
      b.onclick = () => { state.tab = b.dataset.stab; renderModal(); };
    });
    el.querySelectorAll('[data-set-lang]').forEach((b) => {
      b.onclick = () => setLanguage(b.dataset.setLang);
    });
    el.querySelectorAll('[data-set-dev]').forEach((b) => {
      b.onclick = () => {
        if (window.MOBILE_CONTROLS && window.MOBILE_CONTROLS.setMode) {
          window.MOBILE_CONTROLS.setMode(b.dataset.setDev);
        }
        applyHudLayout();
        renderModal();
      };
    });
    el.querySelectorAll('[data-preset]').forEach((b) => {
      b.onclick = () => applyPreset(b.dataset.preset);
    });
    el.querySelectorAll('[data-wq]').forEach((b) => {
      b.onclick = () => { s.weatherQuality = b.dataset.wq; saveSettings(); applySettingsLive(); renderModal(); };
    });
    el.querySelectorAll('[data-tspd]').forEach((b) => {
      b.onclick = () => { s.timeSpeed = Number(b.dataset.tspd); saveSettings(); applySettingsLive(); renderModal(); };
    });
    el.querySelectorAll('[data-gkey]').forEach((chk) => {
      chk.onchange = () => {
        s[chk.dataset.gkey] = !!chk.checked;
        saveSettings();
        applySettingsLive();
        if (chk.dataset.gkey === 'muted') renderModal();
      };
    });
    const resSl = el.querySelector('#set-res');
    if (resSl) {
      resSl.oninput = () => {
        s.resScale = Number(resSl.value);
        el.querySelector('#set-res-v').textContent = Math.round(s.resScale * 100) + '%';
        saveSettings();
        applySettingsLive();
      };
    }
    el.querySelectorAll('[data-aud]').forEach((sl) => {
      sl.oninput = () => {
        const k = sl.dataset.aud;
        s[k] = Number(sl.value);
        const vEl = el.querySelector('#aud-v-' + k);
        if (vEl) vEl.textContent = Math.round(s[k] * 100) + '%';
        saveSettings();
        applySettingsLive();
      };
    });
    const bFs = el.querySelector('#set-btn-fs');
    if (bFs) {
      bFs.onclick = () => {
        if (window.MOBILE_CONTROLS && window.MOBILE_CONTROLS.requestLandscapeFullscreen) {
          window.MOBILE_CONTROLS.requestLandscapeFullscreen();
        } else if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
          document.documentElement.requestFullscreen().catch(() => {});
        } else if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      };
    }
    const bUnst = el.querySelector('#set-btn-unstuck');
    if (bUnst) bUnst.onclick = () => { closeModal(); if (state.hooks.onUnstuck) state.hooks.onUnstuck(); };
    const bHud = el.querySelector('#set-open-hud-ed');
    if (bHud) bHud.onclick = openHudEditor;
    const bHideUi = el.querySelector('#set-btn-hideui');
    if (bHideUi) bHideUi.onclick = () => { toggleUiHidden(); renderModal(); };
    const bResHud = el.querySelector('#set-btn-reset-hud');
    if (bResHud) bResHud.onclick = () => { clearHudLayout(); };
    const bSave = el.querySelector('#set-btn-savenow');
    if (bSave) bSave.onclick = () => { if (state.hooks.onSaveNow) state.hooks.onSaveNow(); };
    const bResetAll = el.querySelector('#set-btn-reset-all');
    if (bResetAll) {
      bResetAll.onclick = () => {
        try { localStorage.removeItem(SET_KEY); } catch (_) {}
        clearHudLayout();
        applyPreset('balanced');
      };
    }
  }

  function openModal() {
    if (state.editorOpen) closeHudEditor();
    if (state.hooks.onBeforeOpen) state.hooks.onBeforeOpen();
    state.open = true;
    renderModal();
    ensureModal().classList.add('show');
    if (window.AudioSFX) window.AudioSFX.play('ui_open');
  }

  function closeModal() {
    if (!state.open) return;
    state.open = false;
    if (modalEl) modalEl.classList.remove('show');
    if (window.AudioSFX) window.AudioSFX.play('ui_close');
  }

  function toggleModal() {
    if (state.open) closeModal();
    else openModal();
  }

  function setUiHidden(flag) {
    state.uiHidden = !!flag;
    document.body.classList.toggle('ui-hidden', state.uiHidden);
    const ids = ['hud', 'survival-hud', 'rpg-action-dock', 'hero-skill-bar', 'rpg-compass-bar', 'quest-tracker-v2', 'v25-quick-dock', 'iso-clock-widget'];
    for (const id of ids) {
      const n = document.getElementById(id);
      if (n) n.style.visibility = state.uiHidden ? 'hidden' : '';
    }
  }

  function toggleUiHidden() { setUiHidden(!state.uiHidden); }

  // Auto-apply saved HUD layout on boot, resize, and device switch!
  const scheduleHudApply = () => setTimeout(applyHudLayout, 180);
  if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', () => { loadSettings(); ensureClockWidget(); scheduleHudApply(); });
  else { loadSettings(); ensureClockWidget(); scheduleHudApply(); }
  window.addEventListener('resize', () => { if (!state.editorOpen) applyHudLayout(); });
  if (window.I18N && window.I18N.onChange) {
    window.I18N.onChange(() => {
      lastClockSig = '';
      if (state.open) renderModal();
      if (state.editorOpen) renderEditorBar();
    });
  }

  window.UI_SETTINGS = {
    get open() { return state.open || state.editorOpen; },
    get uiHidden() { return state.uiHidden; },
    get editorOpen() { return state.editorOpen; },
    openModal,
    closeModal,
    toggleModal,
    setUiHidden,
    toggleUiHidden,
    openHudEditor,
    closeHudEditor,
    applyHudLayout,
    clearHudLayout,
    tickWidget,
    applySettingsLive,
    registerHooks(h) { Object.assign(state.hooks, h || {}); }
  };
})();
