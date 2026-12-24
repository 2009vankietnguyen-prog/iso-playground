(() => {
  'use strict';

  const STORAGE_KEY = 'iso_device_ui_mode_v1'; // 'auto' | 'mobile' | 'pc'
  let forcedMode = 'auto';
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'mobile' || saved === 'pc' || saved === 'auto') forcedMode = saved;
  } catch (_) {}

  let isMobile = false;
  let isPortrait = false;
  let allowPortrait = false;
  let drawerOpen = false;
  let manualSprint = false;
  let clockTagged = false;

  // Multi-touch joystick state
  let joyTouchId = null;
  let joyOriginX = 0, joyOriginY = 0;
  const JOY_MAX_R = 44;
  const JOY_DEAD = 6;

  // Hold-to-attack timer
  let atkHolding = false;
  let atkHoldTimer = null;

  // Canvas multi-touch (pan / tap / pinch-to-zoom)
  let canvasTouchId = null;
  let cStartX = 0, cStartY = 0, cLastX = 0, cLastY = 0, cMoved = 0;
  let pinchDist0 = 0;

  // Cached DOM refs
  let rotEl = null, topMenuEl = null, clockPillEl = null, drawerEl = null, ctrlEl = null;
  let extClockEl = null, extGoldEl = null, extRpgTopEl = null;
  let joyZoneEl = null, joyBaseEl = null, joyKnobEl = null, sprintBtnEl = null;
  let atkBtnEl = null, interactBtnEl = null, dodgeBtnEl = null, qBtnEl = null;
  let skillBtns = [];

  function api() { return window.__GAME_MOBILE_API || null; }

  function detectMobileDevice() {
    if (forcedMode === 'mobile') return true;
    if (forcedMode === 'pc') return false;
    const coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const hasTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    const uaMob = /Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile/i.test(navigator.userAgent || '');
    const minSide = Math.min(window.innerWidth || 9999, window.innerHeight || 9999);
    const maxSide = Math.max(window.innerWidth || 9999, window.innerHeight || 9999);
    if (uaMob) return true;
    if (coarse && maxSide <= 1280) return true;
    if (hasTouch && minSide <= 760) return true;
    return false;
  }

  function applyDeviceClasses() {
    const nextMob = detectMobileDevice();
    const nextPort = (window.innerHeight > window.innerWidth);
    const changedMob = (nextMob !== isMobile);
    isMobile = nextMob;
    isPortrait = nextPort;

    document.body.classList.toggle('is-mobile', isMobile);
    document.body.classList.toggle('is-pc', !isMobile);
    document.body.classList.toggle('is-portrait', isMobile && isPortrait);
    document.body.classList.toggle('is-landscape', isMobile && !isPortrait);
    if (!isPortrait) {
      allowPortrait = false;
      document.body.classList.remove('mob-allow-portrait');
    }

    if (isMobile) {
      ensureMobileDom();
      syncExternalWidgets();
      // Auto-collapse Quest Tracker on mobile so it doesn't eat the left side
      if (changedMob && window.QUEST_SYSTEM && window.QUEST_SYSTEM.state && !window.QUEST_SYSTEM.state.collapsed) {
        const qt = document.getElementById('quest-tracker-v2');
        const tgl = document.getElementById('qtv2-toggle');
        if (qt && !qt.classList.contains('collapsed')) {
          window.QUEST_SYSTEM.state.collapsed = true;
          qt.classList.add('collapsed');
          if (tgl) tgl.textContent = '▸';
        }
      }
      // Comfortable mobile zoom default when entering mobile mode
      const a = api();
      if (changedMob && a && a.onDeviceModeChanged) a.onDeviceModeChanged(true);
    } else {
      resetJoystick();
      stopAtkHold();
      setDrawerOpen(false);
      syncExternalWidgets();
      const owMain = document.querySelector('#overworld-banner .ow-main');
      if (owMain && owMain.dataset.pcText) { owMain.textContent = owMain.dataset.pcText; delete owMain.dataset.mobTextSet; }
      const a = api();
      if (changedMob && a && a.onDeviceModeChanged) a.onDeviceModeChanged(false);
    }
  }

  async function requestLandscapeFullscreen() {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement) {
        if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' });
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      }
    } catch (_) {}
    try {
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock('landscape');
      }
    } catch (_) {}
    setTimeout(() => {
      applyDeviceClasses();
      window.dispatchEvent(new Event('resize'));
    }, 180);
  }

  // Bulletproof scanner: hides bulky external clock box on mobile & dynamically docks Gold pill cleanly below #survival-hud!
  function syncExternalWidgets() {
    if (!isMobile) {
      if (extClockEl) extClockEl.classList.remove('mob-ext-clock-hidden');
      if (extGoldEl) { extGoldEl.classList.remove('mob-gold-docked'); extGoldEl.style.top = ''; }
      if (extRpgTopEl) extRpgTopEl.classList.remove('mob-rpg-top-bar');
      return;
    }

    const kids = document.body.children;
    if (!extClockEl || !extClockEl.isConnected) {
      extClockEl = null;
      for (let i = 0; i < kids.length; i++) {
        const el = kids[i];
        if (!el || el.nodeType !== 1) continue;
        const id = el.id || '';
        if (id.startsWith('mob-') || id === 'hud' || id === 'survival-hud' || id === 'rpg-compass-bar' || id === 'rpg-action-dock' || id === 'perf-toggle-btn' || id === 'perf-profiler-panel') continue;
        const idCls = `${id} ${el.className || ''}`.toLowerCase();
        const txt = (el.textContent || '').trim();
        if (/clock|weather|time-widget|day-widget/.test(idCls) || (/\b\d{1,2}:\d{2}\b/.test(txt) && /(ngày|day|quang|mưa|sương|bão|tuyết|clear|rain|fog|fps)/i.test(txt) && txt.length < 90)) {
          extClockEl = el;
          break;
        }
      }
    }
    if (extClockEl) extClockEl.classList.add('mob-ext-clock-hidden');

    // Locate Gold pill / RPG top-left bar (injected by external rpg_systems.js)
    if (!extGoldEl || !extGoldEl.isConnected) {
      extGoldEl = document.getElementById('rpg-gold-pill') || document.querySelector('.rpg-gold-pill');
      if (!extGoldEl) {
        for (let i = 0; i < kids.length; i++) {
          const el = kids[i];
          if (!el || el.nodeType !== 1 || (el.id && el.id.startsWith('mob-'))) continue;
          const txt = (el.textContent || '').trim();
          if (/\d+\s*G\b/.test(txt) && txt.length < 42) {
            if (/Sổ Tay|Journal/i.test(txt)) { extRpgTopEl = el; }
            else { extGoldEl = el; }
          }
        }
      }
    }
    if (extRpgTopEl && extRpgTopEl.isConnected) {
      extRpgTopEl.classList.add('mob-rpg-top-bar');
    }
    const inZone = document.body.classList.contains('in-zone');
    if (extGoldEl && extGoldEl.isConnected) {
      if (inZone) {
        extGoldEl.classList.add('mob-gold-docked');
        const sh = document.getElementById('survival-hud');
        if (sh) {
          const r = sh.getBoundingClientRect();
          if (r.height > 20) extGoldEl.style.top = Math.round(r.bottom + 4) + 'px';
        }
      } else {
        extGoldEl.classList.remove('mob-gold-docked');
        extGoldEl.style.top = '';
      }
    }

    // Update clean mobile overworld banner prompt (replaces PC WASD text!)
    const owMain = document.querySelector('#overworld-banner .ow-main');
    if (owMain && !inZone && !owMain.dataset.mobTextSet) {
      owMain.dataset.pcText = owMain.textContent;
      owMain.textContent = '✦ CHẠM VÀO ĐẢO ĐỂ KHÁM PHÁ ✦';
      owMain.dataset.mobTextSet = '1';
    }
  }

  function setDrawerOpen(open) {
    drawerOpen = !!open;
    if (drawerEl) drawerEl.classList.toggle('open', drawerOpen);
  }

  // =========================================================================
  // BUILD MOBILE DOM (Rotate Overlay + Top Menu + All-Features Drawer + Controls)
  // =========================================================================
  function ensureMobileDom() {
    if (ctrlEl) return;

    // 1) Portrait -> Landscape Overlay
    rotEl = document.createElement('div');
    rotEl.id = 'mob-rotate-overlay';
    rotEl.innerHTML = `
      <div class="mob-rot-phone"></div>
      <div class="mob-rot-title">XOAY NGANG ĐIỆN THOẠI ĐỂ CHƠI</div>
      <div class="mob-rot-sub">Game thiết kế giao diện tối ưu màn hình ngang (Joystick trái • Tấn công &amp; Skill phải) mượt như PC!</div>
      <button type="button" class="mob-rot-btn" id="mob-rot-lock-btn">🔄 Toàn màn hình &amp; Xoay ngang</button>
      <button type="button" class="mob-rot-skip" id="mob-rot-skip-btn">Tiếp tục ở màn hình dọc</button>
    `;
    document.body.appendChild(rotEl);
    rotEl.querySelector('#mob-rot-lock-btn').onclick = () => requestLandscapeFullscreen();
    rotEl.querySelector('#mob-rot-skip-btn').onclick = () => {
      allowPortrait = true;
      document.body.classList.add('mob-allow-portrait');
      window.dispatchEvent(new Event('resize'));
    };

    // 2) Top-Right Quick Bar (next to compact Minimap)
    topMenuEl = document.createElement('div');
    topMenuEl.id = 'mob-top-menu';
    topMenuEl.innerHTML = `
      <button type="button" class="mob-top-btn" id="mob-t-bag" title="Túi đồ"><img class="rpg-ui-ico" src="assets/ui/ui_bag.png?v=34" alt="Bag" /><span class="mob-badge" id="mob-bag-badge">0</span></button>
      <button type="button" class="mob-top-btn" id="mob-t-quest" title="Nhiệm vụ"><img class="rpg-ui-ico" src="assets/ui/ui_quest.png?v=34" alt="Quests" /><span class="mob-quest-dot" id="mob-quest-dot">!</span></button>
      <button type="button" class="mob-top-btn" id="mob-t-map" title="Bản đồ lớn"><img class="rpg-ui-ico" src="assets/ui/ui_map.png?v=34" alt="Map" /></button>
      <button type="button" class="mob-top-btn" id="mob-t-menu" title="Menu đầy đủ"><img class="rpg-ui-ico" src="assets/ui/ui_menu.png?v=34" alt="Menu" /></button>
    `;
    document.body.appendChild(topMenuEl);
    topMenuEl.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
    topMenuEl.addEventListener('mousedown', (e) => e.stopPropagation());

    topMenuEl.querySelector('#mob-t-bag').onclick = () => { setDrawerOpen(false); api()?.toggleBag(); };
    topMenuEl.querySelector('#mob-t-quest').onclick = () => { setDrawerOpen(false); api()?.toggleQuests(); };
    topMenuEl.querySelector('#mob-t-map').onclick = () => { setDrawerOpen(false); api()?.toggleMap(); };
    topMenuEl.querySelector('#mob-t-menu').onclick = () => setDrawerOpen(!drawerOpen);

    // 2b) Ultra-Sleek Mini Clock & Weather Pill cleanly centered below the 78x78 Minimap!
    clockPillEl = document.createElement('button');
    clockPillEl.id = 'mob-clock-pill';
    clockPillEl.type = 'button';
    clockPillEl.title = 'Thời gian & Cài đặt';
    clockPillEl.textContent = '☀ 12:00 • N1';
    clockPillEl.onclick = (e) => { e.stopPropagation(); setDrawerOpen(false); api()?.toggleSettings(); };
    clockPillEl.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
    document.body.appendChild(clockPillEl);

    // 3) Expandable All-Features Drawer (every PC hotkey & tool!)
    drawerEl = document.createElement('div');
    drawerEl.id = 'mob-drawer';
    const drawerItems = [
      ['reforge', 'assets/ui/ui_reforge.png?v=34',  'Tẩy Dòng'],
      ['bounty',  'assets/ui/ui_bounty.png?v=34',   'Truy Nã'],
      ['talent',  'assets/ui/ui_talent.png?v=34',   'Thiên Phú'],
      ['codex',   'assets/ui/ui_codex.png?v=34',    'Bách Khoa'],
      ['journal', 'assets/ui/ui_journal.png?v=34',  'Sổ Tay'],
      ['hub',     'assets/ui/ui_hub.png?v=34',      'World Hub'],
      ['settings','assets/ui/ui_settings.png?v=34', 'Cài Đặt'],
      ['dev',     '🛠', 'Dev [F4]'],
      ['perf',    '⚡', 'FPS [F9]'],
      ['zin',     '➕', 'Zoom Gần'],
      ['zout',    '➖', 'Zoom Xa'],
      ['full',    '⛶', 'Toàn MH']
    ];
    drawerEl.innerHTML = drawerItems.map(([id, ico, lbl]) => {
      const icoHtml = ico.endsWith('34') ? `<img class="rpg-ui-ico" src="${ico}" alt="" />` : `<span class="ico">${ico}</span>`;
      return `<button type="button" class="mob-drw-btn" data-drw="${id}">${icoHtml}<span>${lbl}</span></button>`;
    }).join('');
    document.body.appendChild(drawerEl);
    drawerEl.addEventListener('touchstart', (e) => e.stopPropagation(), { passive: true });
    drawerEl.addEventListener('mousedown', (e) => e.stopPropagation());
    drawerEl.querySelectorAll('[data-drw]').forEach((b) => {
      b.onclick = () => {
        const act = b.dataset.drw;
        setDrawerOpen(false);
        const a = api();
        if (!a) return;
        if (act === 'reforge') a.toggleReforge();
        else if (act === 'bounty') a.toggleBounty();
        else if (act === 'talent') a.toggleTalent();
        else if (act === 'codex') a.toggleCodex();
        else if (act === 'journal') a.toggleJournal();
        else if (act === 'hub') a.toggleWorldHub();
        else if (act === 'settings') a.toggleSettings();
        else if (act === 'dev') a.toggleDev();
        else if (act === 'perf') a.togglePerf();
        else if (act === 'zin') a.zoomBy(1.18);
        else if (act === 'zout') a.zoomBy(0.84);
        else if (act === 'full') requestLandscapeFullscreen();
      };
    });

    // 4) Main Touch Controls Overlay (Left Joystick + Right Action Cluster)
    ctrlEl = document.createElement('div');
    ctrlEl.id = 'mob-controls';
    ctrlEl.innerHTML = `
      <div id="mob-joy-zone"></div>
      <div id="mob-joy-base"><div id="mob-joy-knob"></div></div>
      <button type="button" id="mob-sprint-btn">🏃 CHẠY</button>
      <div id="mob-right-cluster">
        <button type="button" class="mob-act-btn mob-sk-btn" data-mob-sk="0"></button>
        <button type="button" class="mob-act-btn mob-sk-btn" data-mob-sk="1"></button>
        <button type="button" class="mob-act-btn mob-sk-btn" data-mob-sk="2"></button>
        <button type="button" class="mob-act-btn mob-sk-btn" data-mob-sk="3"></button>
        <button type="button" class="mob-act-btn mob-sk-btn" data-mob-sk="4"></button>
        <button type="button" class="mob-act-btn" id="mob-btn-q"><span class="m-ico" id="mob-q-ico"><img class="rpg-ui-ico" src="assets/ui/ui_wind_dash.png?v=34" alt="Q" /></span><span class="m-cd" id="mob-q-cd">Q</span></button>
        <button type="button" class="mob-act-btn" id="mob-btn-dodge"><span class="m-ico"><img class="rpg-ui-ico" src="assets/ui/ui_dodge.png?v=34" alt="Lướt" /></span><span class="m-lbl">LƯỚT</span></button>
        <button type="button" class="mob-act-btn" id="mob-btn-interact"><span class="m-ico" id="mob-f-ico"><img class="rpg-ui-ico" src="assets/ui/ui_interact.png?v=34" alt="F" /></span><span class="m-lbl" id="mob-f-lbl">F</span></button>
        <button type="button" class="mob-act-btn" id="mob-btn-atk"><span class="m-ico" id="mob-atk-ico"><img class="rpg-ui-ico" src="assets/ui/ui_attack.png?v=34" alt="Đánh" /></span><span class="m-lbl" id="mob-atk-lbl">ĐÁNH</span></button>
      </div>
    `;
    document.body.appendChild(ctrlEl);

    joyZoneEl = ctrlEl.querySelector('#mob-joy-zone');
    joyBaseEl = ctrlEl.querySelector('#mob-joy-base');
    joyKnobEl = ctrlEl.querySelector('#mob-joy-knob');
    sprintBtnEl = ctrlEl.querySelector('#mob-sprint-btn');
    atkBtnEl = ctrlEl.querySelector('#mob-btn-atk');
    interactBtnEl = ctrlEl.querySelector('#mob-btn-interact');
    dodgeBtnEl = ctrlEl.querySelector('#mob-btn-dodge');
    qBtnEl = ctrlEl.querySelector('#mob-btn-q');
    skillBtns = Array.from(ctrlEl.querySelectorAll('[data-mob-sk]'));

    bindTouchControls();
    rebuildSkillIcons();
  }

  function resetJoystick() {
    joyTouchId = null;
    if (joyBaseEl) {
      joyBaseEl.classList.remove('active', 'sprinting');
      joyBaseEl.style.left = '';
      joyBaseEl.style.bottom = '';
      joyBaseEl.style.top = '';
    }
    if (joyKnobEl) joyKnobEl.style.transform = 'translate3d(0px, 0px, 0px)';
    api()?.setAnalogMove(0, 0, manualSprint);
  }

  function stopAtkHold() {
    atkHolding = false;
    if (atkHoldTimer) { clearInterval(atkHoldTimer); atkHoldTimer = null; }
    if (atkBtnEl) atkBtnEl.classList.remove('pressed');
  }

  function bindTouchControls() {
    // A) FLOATING ANALOG JOYSTICK (multi-touch isolated!)
    joyZoneEl.addEventListener('touchstart', (e) => {
      if (joyTouchId !== null) return;
      const t = e.changedTouches[0];
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      setDrawerOpen(false);
      joyTouchId = t.identifier;
      const pad = 62;
      joyOriginX = Math.max(pad, Math.min(window.innerWidth * 0.36, t.clientX));
      joyOriginY = Math.max(window.innerHeight * 0.42, Math.min(window.innerHeight - pad, t.clientY));
      joyBaseEl.style.left = joyOriginX + 'px';
      joyBaseEl.style.top = joyOriginY + 'px';
      joyBaseEl.style.bottom = 'auto';
      joyBaseEl.style.marginTop = '-54px';
      joyBaseEl.classList.add('active');
      updateJoystickFromTouch(t);
    }, { passive: false });

    const onJoyMove = (e) => {
      if (joyTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === joyTouchId) {
          e.preventDefault();
          updateJoystickFromTouch(t);
          return;
        }
      }
    };
    const onJoyEnd = (e) => {
      if (joyTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === joyTouchId) {
          resetJoystick();
          return;
        }
      }
    };
    window.addEventListener('touchmove', onJoyMove, { passive: false });
    window.addEventListener('touchend', onJoyEnd, { passive: true });
    window.addEventListener('touchcancel', onJoyEnd, { passive: true });

    // B) SPRINT LOCK TOGGLE
    sprintBtnEl.addEventListener('touchstart', (e) => {
      e.preventDefault(); e.stopPropagation();
      manualSprint = !manualSprint;
      sprintBtnEl.classList.toggle('on', manualSprint);
      if (joyTouchId === null) api()?.setAnalogMove(0, 0, manualSprint);
    }, { passive: false });
    sprintBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.pointerType === 'touch') return;
      manualSprint = !manualSprint;
      sprintBtnEl.classList.toggle('on', manualSprint);
    });

    // C) PRIMARY ATTACK / CHOP / USE (Hold for smooth continuous auto-swing!)
    const startAtk = (e) => {
      e.preventDefault(); e.stopPropagation();
      setDrawerOpen(false);
      if (atkHolding) return;
      atkHolding = true;
      atkBtnEl.classList.add('pressed');
      api()?.triggerAttack(true);
      atkHoldTimer = setInterval(() => {
        if (!atkHolding) return;
        api()?.triggerAttack(true);
      }, 160);
    };
    atkBtnEl.addEventListener('touchstart', startAtk, { passive: false });
    atkBtnEl.addEventListener('touchend', (e) => { e.stopPropagation(); stopAtkHold(); }, { passive: true });
    atkBtnEl.addEventListener('touchcancel', stopAtkHold, { passive: true });
    atkBtnEl.addEventListener('mousedown', startAtk);
    window.addEventListener('mouseup', stopAtkHold);

    // D) CONTEXT INTERACT [F]
    const doInteract = (e) => {
      e.preventDefault(); e.stopPropagation();
      setDrawerOpen(false);
      api()?.triggerInteract();
    };
    interactBtnEl.addEventListener('touchstart', doInteract, { passive: false });
    interactBtnEl.addEventListener('click', (e) => { e.stopPropagation(); if (e.pointerType !== 'touch') api()?.triggerInteract(); });

    // E) DODGE DASH [Space]
    const doDodge = (e) => {
      e.preventDefault(); e.stopPropagation();
      setDrawerOpen(false);
      api()?.triggerDodge();
    };
    dodgeBtnEl.addEventListener('touchstart', doDodge, { passive: false });
    dodgeBtnEl.addEventListener('click', (e) => { e.stopPropagation(); if (e.pointerType !== 'touch') api()?.triggerDodge(); });

    // F) BIOME [Q] SKILL
    const doQ = (e) => {
      e.preventDefault(); e.stopPropagation();
      setDrawerOpen(false);
      api()?.triggerBiomeQ();
    };
    qBtnEl.addEventListener('touchstart', doQ, { passive: false });
    qBtnEl.addEventListener('click', (e) => { e.stopPropagation(); if (e.pointerType !== 'touch') api()?.triggerBiomeQ(); });

    // G) 5 HERO SKILLS (Z/X/C/V/R with Smart Auto-Aim!)
    skillBtns.forEach((btn) => {
      const idx = Number(btn.dataset.mobSk);
      btn.addEventListener('touchstart', (e) => {
        e.preventDefault(); e.stopPropagation();
        setDrawerOpen(false);
        api()?.triggerSkill(idx);
      }, { passive: false });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (e.pointerType !== 'touch') api()?.triggerSkill(idx);
      });
    });
  }

  function updateJoystickFromTouch(t) {
    const dx = t.clientX - joyOriginX;
    const dy = t.clientY - joyOriginY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(JOY_MAX_R, dist);
    const nx = dist > 0.001 ? (dx / dist) : 0;
    const ny = dist > 0.001 ? (dy / dist) : 0;
    const kx = nx * clamped;
    const ky = ny * clamped;
    if (joyKnobEl) joyKnobEl.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0px)`;

    if (dist < JOY_DEAD) {
      joyBaseEl.classList.remove('sprinting');
      api()?.setAnalogMove(0, 0, manualSprint);
      return;
    }
    const mag = Math.min(1, (dist - JOY_DEAD) / (JOY_MAX_R - JOY_DEAD));
    const autoSprint = manualSprint || (dist >= JOY_MAX_R * 0.84);
    joyBaseEl.classList.toggle('sprinting', autoSprint);
    api()?.setAnalogMove(nx * mag, ny * mag, autoSprint);
  }

  // =========================================================================
  // CANVAS TOUCH GESTURES (Overworld Tap, Pinch-to-Zoom, World Tap-to-Act)
  // =========================================================================
  function bindCanvasTouch() {
    const cv = document.getElementById('game');
    if (!cv || cv._mobBound) return;
    cv._mobBound = true;

    cv.addEventListener('touchstart', (e) => {
      if (!isMobile) return;
      const a = api();
      if (!a) return;
      if (a.getScene() === 'TITLE') return;
      setDrawerOpen(false);

      // 2-finger pinch zoom!
      if (e.touches.length === 2) {
        e.preventDefault();
        canvasTouchId = null;
        pinchDist0 = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        return;
      }

      if (e.touches.length === 1 && canvasTouchId === null) {
        const t = e.changedTouches[0];
        if (!t || t.identifier === joyTouchId) return;
        e.preventDefault();
        canvasTouchId = t.identifier;
        cStartX = cLastX = t.clientX;
        cStartY = cLastY = t.clientY;
        cMoved = 0;
      }
    }, { passive: false });

    cv.addEventListener('touchmove', (e) => {
      if (!isMobile) return;
      const a = api();
      if (!a) return;

      if (e.touches.length === 2 && pinchDist0 > 10) {
        e.preventDefault();
        const d = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const ratio = d / pinchDist0;
        if (Math.abs(ratio - 1) > 0.025) {
          a.zoomBy(ratio);
          pinchDist0 = d;
        }
        return;
      }

      if (canvasTouchId !== null) {
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === canvasTouchId) {
            e.preventDefault();
            const dx = t.clientX - cLastX;
            const dy = t.clientY - cLastY;
            cMoved += Math.hypot(dx, dy);
            if (cMoved > 10 && a.getScene() === 'ZONE') {
              a.handleCanvasPan(dx, dy);
            }
            cLastX = t.clientX;
            cLastY = t.clientY;
            return;
          }
        }
      }
    }, { passive: false });

    const endCanvasTouch = (e) => {
      if (e.touches.length < 2) pinchDist0 = 0;
      if (canvasTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === canvasTouchId) {
          canvasTouchId = null;
          if (cMoved < 14) {
            api()?.handleCanvasTap(t.clientX, t.clientY);
          }
          return;
        }
      }
    };
    cv.addEventListener('touchend', endCanvasTouch, { passive: true });
    cv.addEventListener('touchcancel', () => { canvasTouchId = null; pinchDist0 = 0; }, { passive: true });
  }

  // =========================================================================
  // LIVE SYNC OF SKILL ICONS, COOLDOWNS, HELD ITEM ICON & CONTEXT [F] PROMPT
  // =========================================================================
  let lastSkillLoadoutSig = '';
  let lastSyncMs = 0;
  let lastBagCount = -1;
  let lastAtkSig = '';
  let lastCtxSig = '';
  let lastQSig = '';

  function rebuildSkillIcons() {
    if (!skillBtns.length || !window.HERO_SKILLS) return;
    const hs = window.HERO_SKILLS;
    const sig = (hs.state && hs.state.loadout) ? hs.state.loadout.join(',') : '';
    if (sig === lastSkillLoadoutSig && sig) return;
    lastSkillLoadoutSig = sig;

    skillBtns.forEach((btn, idx) => {
      const id = hs.state.loadout[idx];
      const sk = hs.SKILL_MAP[id] || hs.SKILLS[idx];
      if (!sk) return;
      const src = hs.getSkillIconSrc ? hs.getSkillIconSrc(sk) : '';
      btn.style.setProperty('--sk-col', sk.color || '#e6b86a');
      btn.innerHTML = `
        <img src="${src}" alt="" draggable="false" />
        <span class="ms-mp">${sk.mana}</span>
        <div class="ms-mask"></div>
        <span class="ms-cd"></span>
      `;
    });
  }

  function tickSync(now) {
    if (!isMobile || !ctrlEl) return;
    if (now - lastSyncMs < 130) return;
    lastSyncMs = now;
    syncExternalWidgets();

    const a = api();
    if (!a) return;

    // Dim controls cleanly when any modal/dialogue is open
    const locked = a.isUiLocked();
    ctrlEl.classList.toggle('modal-dim', locked);
    if (locked) {
      if (joyTouchId !== null) resetJoystick();
      if (atkHolding) stopAtkHold();
    }

    // 1) Sync Bag Badge
    const inv = a.getInventory();
    if (inv && Array.isArray(inv.slots)) {
      let used = 0;
      for (let i = 0; i < inv.slots.length; i++) if (inv.slots[i] && inv.slots[i].qty > 0) used++;
      if (used !== lastBagCount) {
        lastBagCount = used;
        const b = document.getElementById('mob-bag-badge');
        if (b) b.textContent = used;
      }
    }

    // 2) Sync Primary Attack button icon/label to active Held Item!
    if (window.HOTBAR_SYSTEM && window.HOTBAR_SYSTEM.getActiveItem) {
      const it = window.HOTBAR_SYSTEM.getActiveItem();
      let imgSrc = 'assets/ui/ui_attack.png?v=34', lbl = 'ĐÁNH';
      if (it && it.file) { imgSrc = it.file; }
      if (!it || it.kind === 'bare') { lbl = 'ĐẤM'; }
      else if (it.kind === 'weapon') { lbl = 'ĐÁNH'; }
      else if (it.kind === 'axe') { lbl = 'CHẶT'; }
      else if (it.kind === 'pickaxe') { lbl = 'ĐÀO'; }
      else if (it.kind === 'consumable') { imgSrc = it.file || 'assets/ui/ui_en.png?v=34'; lbl = 'ĂN'; }
      const asig = `${imgSrc}|${lbl}`;
      if (asig !== lastAtkSig) {
        lastAtkSig = asig;
        const ie = document.getElementById('mob-atk-ico');
        const le = document.getElementById('mob-atk-lbl');
        if (ie) ie.innerHTML = `<img class="rpg-ui-ico" src="${imgSrc}" alt="" />`;
        if (le) le.textContent = lbl;
      }
    }

    // 3) Sync Context Interact [F] button glow & label!
    const ctxInfo = a.getNearestContext();
    const csig = `${ctxInfo.hasInteract ? 1 : 0}|${ctxInfo.icon}|${ctxInfo.label}`;
    if (csig !== lastCtxSig && interactBtnEl) {
      lastCtxSig = csig;
      interactBtnEl.classList.toggle('ready', !!ctxInfo.hasInteract);
      const ie = document.getElementById('mob-f-ico');
      const le = document.getElementById('mob-f-lbl');
      if (ie) ie.innerHTML = ctxInfo.hasInteract ? `<span style="font-size:18px;line-height:1;">${ctxInfo.icon || '✦'}</span>` : '<img class="rpg-ui-ico" src="assets/ui/ui_interact.png?v=34" alt="F" />';
      if (le) le.textContent = ctxInfo.label || 'F';
    }

    // 3b) Sync Sleek Mini Clock Pill (☀ 11:06 • N2) directly from ATMOSPHERE
    if (clockPillEl && window.ATMOSPHERE && window.ATMOSPHERE.worldTime) {
      const wt = window.ATMOSPHERE.worldTime;
      const tStr = window.ATMOSPHERE.getTimeString ? window.ATMOSPHERE.getTimeString() : '12:00';
      const hr = wt.hour != null ? wt.hour : Math.floor((wt.minutes || 720) / 60);
      const isNight = (hr >= 19 || hr < 5);
      const wId = (window.ATMOSPHERE.weather && window.ATMOSPHERE.weather.current) || 'clear';
      const wIco = (wId === 'rain' || wId === 'cyber_rain') ? '🌧' : (wId === 'snow' ? '❄' : (wId === 'mist' || wId === 'neon_fog' ? '🌫' : (isNight ? '🌙' : '☀')));
      const cTxt = `${wIco} ${tStr} · N${wt.day || 1}`;
      if (clockPillEl.textContent !== cTxt) clockPillEl.textContent = cTxt;
    }

    // 3c) Sync Quest Ready-To-Claim Red/Gold Badge on Top-Right Quest Scroll Button!
    const zoneForQ = a.getZone();
    if (zoneForQ && window.QUEST_SYSTEM && window.QUEST_SYSTEM.evaluateQuests) {
      const allQ = window.QUEST_SYSTEM.evaluateQuests(zoneForQ);
      let readyCnt = 0;
      for (let i = 0; i < allQ.length; i++) if (allQ[i].readyToClaim) readyCnt++;
      const dot = document.getElementById('mob-quest-dot');
      if (dot) {
        dot.classList.toggle('show', readyCnt > 0);
        if (readyCnt > 0) dot.textContent = readyCnt > 9 ? '9+' : String(readyCnt);
      }
    }

    // 4) Sync Biome [Q] Skill icon & cooldown
    const zone = a.getZone();
    if (zone && window.BIOME_MECHANICS && window.BIOME_MECHANICS.SKILLS) {
      const rk = zone.regionKey || zone.key;
      const sk = window.BIOME_MECHANICS.SKILLS[rk];
      const cd = (window.BIOME_MECHANICS.rt && window.BIOME_MECHANICS.rt.cd && window.BIOME_MECHANICS.rt.cd[rk]) || 0;
      const cdTxt = cd > 0.05 ? `${cd.toFixed(1)}s` : 'Q';
      const qsig = `${sk ? sk.icon : '🌪'}|${cdTxt}|${cd > 0.05 ? 1 : 0}`;
      if (qsig !== lastQSig && qBtnEl) {
        lastQSig = qsig;
        const qi = document.getElementById('mob-q-ico');
        const qc = document.getElementById('mob-q-cd');
        if (qi && sk) { if (rk === 'MEADOW') qi.innerHTML = '<img class="rpg-ui-ico" src="assets/ui/ui_wind_dash.png?v=34" alt="Q" />'; else qi.textContent = sk.icon; }
        if (qc) qc.textContent = cdTxt;
        qBtnEl.classList.toggle('is-cd', cd > 0.05);
      }
    }

    // 5) Sync 5 Hero Skills (Z/X/C/V/R)
    if (window.HERO_SKILLS && window.HERO_SKILLS.state) {
      rebuildSkillIcons();
      const hs = window.HERO_SKILLS;
      skillBtns.forEach((btn, idx) => {
        const id = hs.state.loadout[idx];
        const sk = hs.SKILL_MAP[id];
        if (!sk) return;
        const cd = hs.state.noCdInfMana ? 0 : (hs.state.cooldowns[id] || 0);
        const unlocked = hs.isSkillUnlocked ? hs.isSkillUnlocked(id) : true;
        const lowMana = !hs.state.noCdInfMana && hs.state.mana < sk.mana;
        const pct = cd > 0.02 ? Math.min(100, (cd / sk.cd) * 100).toFixed(0) + '%' : '0%';
        const txt = !unlocked ? '🔒' : (cd > 0.05 ? cd.toFixed(1) : '');
        const sig = `${unlocked ? 1 : 0}|${lowMana ? 1 : 0}|${pct}|${txt}`;
        if (btn._lastSig === sig) return;
        btn._lastSig = sig;
        btn.classList.toggle('is-locked', !unlocked);
        btn.classList.toggle('low-mana', lowMana);
        const mask = btn.querySelector('.ms-mask');
        const cdEl = btn.querySelector('.ms-cd');
        if (mask) mask.style.height = pct;
        if (cdEl) cdEl.textContent = txt;
      });
    }
  }

  function setMode(mode) {
    if (mode !== 'auto' && mode !== 'mobile' && mode !== 'pc') return;
    forcedMode = mode;
    try { localStorage.setItem(STORAGE_KEY, mode); } catch (_) {}
    applyDeviceClasses();
  }

  function init() {
    applyDeviceClasses();
    bindCanvasTouch();

    // Tap anywhere on Dialogue Box to advance on mobile!
    const dlg = document.getElementById('dialogue-box');
    if (dlg) {
      dlg.addEventListener('click', (e) => {
        if (!isMobile || e.target.closest('button')) return;
        api()?.advanceDialogue();
      });
    }

    // Tap Minimap on mobile to open Full Map!
    const mm = document.getElementById('minimap');
    if (mm) {
      mm.addEventListener('touchstart', (e) => {
        if (!isMobile) return;
        e.preventDefault(); e.stopPropagation();
        api()?.toggleMap();
      }, { passive: false });
    }

    window.addEventListener('resize', applyDeviceClasses);
    window.addEventListener('orientationchange', () => setTimeout(applyDeviceClasses, 140));
    if (window.matchMedia) {
      try {
        const mq = window.matchMedia('(pointer: coarse)');
        if (mq.addEventListener) mq.addEventListener('change', applyDeviceClasses);
      } catch (_) {}
    }
    window.addEventListener('blur', () => { resetJoystick(); stopAtkHold(); });
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.MOBILE_CONTROLS = {
    get isMobile() { return isMobile; },
    get isPortrait() { return isPortrait; },
    get mode() { return forcedMode; },
    setMode,
    requestLandscapeFullscreen,
    tickSync,
    resetJoystick
  };
})();
