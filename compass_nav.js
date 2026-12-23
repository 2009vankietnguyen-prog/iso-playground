(() => {
  'use strict';

  /**
   * PROFESSIONAL RPG COMPASS & WAYPOINT NAVIGATION (compass_nav.js — window.COMPASS_NAV)
   * - Top-center scrolling 360° Skyrim-style compass bar showing N / NE / E / SE / S / SW / W / NW.
   * - Live pinned icons for Active Tracked Quest / Tutorial Objective, Boss Fortress, Waystones & Town Center.
   * - Orbiting golden arcane navigation arrow around Hero + pulsing target beacon when Guidance Mode is ON.
   */

  const STORAGE_KEY = 'iso_compass_nav_v1';

  const state = {
    guideEnabled: true,
    customPin: null, // optional { gx, gy, label, color }
    hooks: {}
  };

  let barEl = null;
  let lastDomMs = 0;

  function lang() {
    return (window.I18N && window.I18N.getLang) ? window.I18N.getLang() : 'vi';
  }
  function tr(vi, en) { return lang() === 'en' ? en : vi; }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const d = JSON.parse(raw);
        if (typeof d.guideEnabled === 'boolean') state.guideEnabled = d.guideEnabled;
      }
    } catch (_) {}
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ guideEnabled: state.guideEnabled }));
    } catch (_) {}
  }

  function ensureDom() {
    if (barEl) return barEl;
    barEl = document.createElement('div');
    barEl.id = 'rpg-compass-bar';
    barEl.innerHTML = `
      <div class="cmp-frame">
        <div class="cmp-center-tick"></div>
        <div class="cmp-track" id="cmp-track"></div>
      </div>
      <div class="cmp-subpill" id="cmp-subpill" title="Click để bật/tắt mũi tên chỉ đường">
        <span class="cmp-toggle-dot"></span>
        <span id="cmp-target-name">🧭 Khám phá tự do</span>
        <span class="cmp-dir-tag" id="cmp-target-dir"></span>
        <span class="cmp-dist" id="cmp-target-dist"></span>
      </div>
    `;
    document.body.appendChild(barEl);

    const pill = barEl.querySelector('#cmp-subpill');
    if (pill) {
      pill.addEventListener('mousedown', (e) => e.stopPropagation());
      pill.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleGuide();
      });
    }
    return barEl;
  }

  function toggleGuide() {
    state.guideEnabled = !state.guideEnabled;
    save();
    if (window.AudioSFX) window.AudioSFX.play('ui_open');
    if (state.hooks.showToast) {
      state.hooks.showToast(
        state.guideEnabled ? tr('🧭 Chế Độ Chỉ Đường: BẬT', '🧭 Waypoint Guide: ON') : tr('🧭 Chế Độ Chỉ Đường: TẮT', '🧭 Waypoint Guide: OFF'),
        state.guideEnabled
          ? tr('La bàn & mũi tên dẫn đường đang chỉ thẳng tới mục tiêu!', 'Compass & hero pointer arrow locked onto active objective!')
          : tr('Đã ẩn mũi tên dẫn đường quanh nhân vật.', 'Hidden hero guidance arrow.')
      );
    }
    return state.guideEnabled;
  }

  // Convert isometric grid delta (dx, dy) into screen-space bearing in degrees:
  // 0° = N (screen up), 90° = E (screen right), 180° = S (screen down), 270° = W (screen left)
  function gridDeltaToBearingDeg(dx, dy) {
    const sx = dx - dy;
    const sy = (dx + dy) * 0.5;
    // atan2(sx, -sy) gives 0 at up (N), +90 at right (E), ±180 at down (S), -90 at left (W)
    let deg = Math.atan2(sx, -sy) * (180 / Math.PI);
    return ((deg % 360) + 360) % 360;
  }

  function degToCardinal(deg) {
    const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const viDirs = ['Bắc', 'Đông Bắc', 'Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc'];
    const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
    return lang() === 'en' ? dirs[idx] : viDirs[idx];
  }

  function getActivePrimaryTarget(zone, hero) {
    if (!zone || !hero) return null;
    if (state.customPin && Number.isFinite(state.customPin.gx)) {
      return state.customPin;
    }
    // 1) Active Tutorial step target takes priority during onboarding!
    if (window.TUTORIAL_SYSTEM && window.TUTORIAL_SYSTEM.isActive && window.TUTORIAL_SYSTEM.isActive()) {
      const tt = window.TUTORIAL_SYSTEM.getTarget(zone, hero);
      if (tt) return { gx: tt.gx, gy: tt.gy, label: tt.label, icon: '✦', kind: 'quest', color: '#ffe066' };
    }
    // 2) Active Tracked Quest target from QUEST_SYSTEM
    if (window.QUEST_SYSTEM && window.QUEST_SYSTEM.getTrackedTarget) {
      const qt = window.QUEST_SYSTEM.getTrackedTarget(zone);
      if (qt && Number.isFinite(qt.gx)) {
        return { gx: qt.gx, gy: qt.gy, label: qt.title || tr('Nhiệm vụ', 'Quest'), icon: '★', kind: 'quest', color: '#ffd166' };
      }
    }
    return null;
  }

  function gatherCompassPins(zone, hero, primary) {
    const pins = [];
    if (!zone || !hero) return pins;
    const rk = zone.regionKey || zone.key;
    const tc = zone.townCenter || (zone.size >= 1400 && window.WORLD_BORDERS && window.WORLD_BORDERS.TOWN_CENTER) || { gx: Math.floor((zone.size || 1568) / 2), gy: Math.floor((zone.size || 1568) / 2) };

    if (primary) {
      pins.push({
        gx: primary.gx, gy: primary.gy,
        icon: primary.icon || '★',
        cls: 'quest',
        priority: 10
      });
    }

    if (!zone.isInterior && !zone.isCave) {
      // Boss Fortress pin
      const rc = window.WORLD_BORDERS && window.WORLD_BORDERS.ROYAL_CITADEL_POS && window.WORLD_BORDERS.ROYAL_CITADEL_POS[rk];
      if (rc) {
        pins.push({ gx: rc.gx, gy: rc.gy, icon: '👑', cls: 'boss', priority: 7 });
      }
      // Town Center pin
      pins.push({ gx: tc.gx, gy: tc.gy, icon: '🏛', cls: 'town', priority: 5 });

      // Closest Corridor World Event pin
      if (window.WORLD_EVENTS && window.WORLD_EVENTS.getEventDefs) {
        const evs = window.WORLD_EVENTS.getEventDefs(rk);
        if (evs && evs.length) {
          let bestEv = evs[0], bestD = Infinity;
          for (const ev of evs) {
            const d = Math.hypot(ev.gx - hero.gx, ev.gy - hero.gy);
            if (d < bestD) { bestD = d; bestEv = ev; }
          }
          if (bestEv && bestD < 420) {
            pins.push({ gx: bestEv.gx, gy: bestEv.gy, icon: bestEv.icon || '⚔', cls: 'waystone', priority: 6 });
          }
        }
      }

      // Closest 2 Waystones
      const adv = window.ADVENTURE_WORLD && window.ADVENTURE_WORLD.state && window.ADVENTURE_WORLD.state.zones && window.ADVENTURE_WORLD.state.zones[rk];
      if (adv && Array.isArray(adv.waystones)) {
        const sorted = adv.waystones
          .map((w) => ({ w, d: Math.hypot(w.gx - hero.gx, w.gy - hero.gy) }))
          .sort((a, b) => a.d - b.d)
          .slice(0, 2);
        for (const it of sorted) {
          pins.push({ gx: it.w.gx, gy: it.w.gy, icon: '❖', cls: 'waystone', priority: 4 });
        }
      }
    }
    return pins;
  }

  let _cnRefs = null, _cnLastTrack = '', _cnLastName = '', _cnLastDir = '', _cnLastDist = '', _cnLastOff = null;
  function updateDom(zone, hero, now) {
    if (!zone || !hero) return;
    if (now - lastDomMs < 120) return; // ~8 Hz smooth updates, zero DOM thrash
    lastDomMs = now;

    const el = ensureDom();
    if (!_cnRefs) {
      _cnRefs = {
        track:  el.querySelector('#cmp-track'),
        pill:   el.querySelector('#cmp-subpill'),
        nameEl: el.querySelector('#cmp-target-name'),
        dirEl:  el.querySelector('#cmp-target-dir'),
        distEl: el.querySelector('#cmp-target-dist')
      };
    }
    const { track, pill, nameEl, dirEl, distEl } = _cnRefs;
    if (!track) return;

    // Compass heading follows Hero facing direction (with smooth fallback to North = 0°)
    const faceAng = Number.isFinite(hero.facingAngle) ? hero.facingAngle : Math.PI / 2;
    const hDeg = gridDeltaToBearingDeg(Math.cos(faceAng), Math.sin(faceAng));

    const primary = getActivePrimaryTarget(zone, hero);
    const pins = gatherCompassPins(zone, hero, primary);

    // 180-degree visible field on the compass strip
    const fov = 190;
    const toPct = (deg) => {
      let diff = ((deg - hDeg + 540) % 360) - 180;
      return 50 + (diff / (fov / 2)) * 50;
    };

    const cardinals = [
      { deg: 0,   lbl: 'N',  cls: 'major north' },
      { deg: 45,  lbl: 'NE', cls: '' },
      { deg: 90,  lbl: 'E',  cls: 'major' },
      { deg: 135, lbl: 'SE', cls: '' },
      { deg: 180, lbl: 'S',  cls: 'major' },
      { deg: 225, lbl: 'SW', cls: '' },
      { deg: 270, lbl: 'W',  cls: 'major' },
      { deg: 315, lbl: 'NW', cls: '' }
    ];

    let html = '';
    for (const c of cardinals) {
      const pct = toPct(c.deg);
      if (pct < -6 || pct > 106) continue;
      html += `<span class="cmp-cardinal ${c.cls}" style="left:${pct.toFixed(1)}%">${c.lbl}</span>`;
    }

    for (const p of pins) {
      const dx = p.gx - hero.gx, dy = p.gy - hero.gy;
      const dist = Math.round(Math.hypot(dx, dy));
      if (dist < 2 && p.cls !== 'quest') continue;
      const bDeg = gridDeltaToBearingDeg(dx, dy);
      let pct = toPct(bDeg);
      // Clamp primary quest pin to edge so it NEVER vanishes off the compass!
      if (p.cls === 'quest') pct = Math.max(6, Math.min(94, pct));
      else if (pct < 2 || pct > 98) continue;
      const dTxt = p.cls === 'quest' ? ` ${dist}m` : '';
      html += `<span class="cmp-pin ${p.cls}" style="left:${pct.toFixed(1)}%">${p.icon}${dTxt}</span>`;
    }
    if (html !== _cnLastTrack) { _cnLastTrack = html; track.innerHTML = html; }

    const isOff = !state.guideEnabled;
    if (pill && isOff !== _cnLastOff) { _cnLastOff = isOff; pill.classList.toggle('off', isOff); }
    let nTxt, dTxt, rTxt;
    if (primary) {
      const dx = primary.gx - hero.gx, dy = primary.gy - hero.gy;
      const dist = Math.round(Math.hypot(dx, dy));
      const bDeg = gridDeltaToBearingDeg(dx, dy);
      nTxt = `${primary.icon || '★'} ${primary.label}`;
      dTxt = `• ${degToCardinal(bDeg)}`;
      rTxt = dist <= 3 ? tr('Tới nơi!', 'Arrived!') : `${dist}m`;
    } else {
      nTxt = tr('🧭 La Bàn Tự Do (Mở [L] chọn Nhiệm vụ)', '🧭 Free Compass ([L] Track Quest)');
      dTxt = '';
      rTxt = '';
    }
    if (nTxt !== _cnLastName) { _cnLastName = nTxt; nameEl.textContent = nTxt; }
    if (dTxt !== _cnLastDir)  { _cnLastDir = dTxt;  dirEl.textContent = dTxt; }
    if (rTxt !== _cnLastDist) { _cnLastDist = rTxt; distEl.textContent = rTxt; }
  }

  // World-Space Orbiting Golden Waypoint Arrow + Arrival Beacon (60 FPS lightweight Canvas 2D)
  function renderWorld(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (!zone || !hero) return;
    updateDom(zone, hero, now);

    if (!state.guideEnabled) return;
    if (window.UI_SETTINGS && window.UI_SETTINGS.uiHidden) return;

    const primary = getActivePrimaryTarget(zone, hero);
    if (!primary) return;

    const dx = primary.gx - hero.gx;
    const dy = primary.gy - hero.gy;
    const dist = Math.hypot(dx, dy);
    if (dist < 1.8) return;

    const hPos = gridToWorld(hero.gx, hero.gy);
    const hY = getGroundScreenY(hero.gx, hero.gy, LAND_ELEV, hero.smoothElev || 0);
    const tPos = gridToWorld(primary.gx, primary.gy);
    const tY = getGroundScreenY(primary.gx, primary.gy, LAND_ELEV, 0);

    const ang = Math.atan2(tY - hY, tPos.wx - hPos.wx);
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.008);
    const orbitR = 34 + pulse * 3.5;

    ctx.save();
    // 1) Subtle golden orbiting arrow right around Hero's plane
    const ax = hPos.wx + Math.cos(ang) * orbitR;
    const ay = (hY - 12) + Math.sin(ang) * (orbitR * 0.62);

    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang);
    // Dark outline chevron
    ctx.fillStyle = '#120e21';
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-7, -7.5);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-7, 7.5);
    ctx.closePath();
    ctx.fill();

    // Glowing gold core chevron
    ctx.fillStyle = primary.color || '#ffd166';
    ctx.beginPath();
    ctx.moveTo(8.5, 0);
    ctx.lineTo(-5, -5.2);
    ctx.lineTo(-2, 0);
    ctx.lineTo(-5, 5.2);
    ctx.closePath();
    ctx.fill();

    // Bright highlight center
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(5, 0);
    ctx.lineTo(-1, -2);
    ctx.lineTo(-1, 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2) Distance tag tucked neatly beside the arrow
    const distLbl = `${Math.round(dist)}m`;
    ctx.font = '900 9px Consolas, monospace';
    ctx.textAlign = 'center';
    const lx = hPos.wx + Math.cos(ang) * (orbitR + 16);
    const ly = (hY - 12) + Math.sin(ang) * ((orbitR + 16) * 0.62) + 3;
    ctx.fillStyle = '#120e21';
    ctx.fillText(distLbl, Math.round(lx + 1), Math.round(ly + 1));
    ctx.fillStyle = '#ffe899';
    ctx.fillText(distLbl, Math.round(lx), Math.round(ly));

    // 3) Pulsing golden beacon ring directly at the target tile when on screen
    if (dist <= 38) {
      const bRad = 18 + pulse * 8;
      ctx.globalAlpha = 0.55 + 0.35 * pulse;
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(tPos.wx, tY, bRad, bRad * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Floating vertical beam marker above target
      ctx.globalAlpha = 0.22 + 0.14 * pulse;
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(Math.round(tPos.wx - 3), Math.round(tY - 78), 6, 76);
    }

    ctx.restore();
  }

  load();

  window.COMPASS_NAV = {
    state,
    toggleGuide,
    isGuideEnabled: () => state.guideEnabled,
    setGuideEnabled(v) { state.guideEnabled = !!v; save(); },
    setCustomPin(pin) { state.customPin = pin; },
    getActivePrimaryTarget,
    renderWorld,
    registerHooks(h) { Object.assign(state.hooks, h || {}); }
  };
})();
