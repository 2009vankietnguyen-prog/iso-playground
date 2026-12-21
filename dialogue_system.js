(() => {
  'use strict';

  /**
   * BRANCHING RPG DIALOGUE SYSTEM (dialogue_system.js)
   * Hi-Bit RPG Dialogue Box (#1c1926 / #d6a25e) with crisp NPC Portrait,
   * Typewriter text (F/Space/Click to skip), and 4 Branching Choices [1-4]:
   *   1) Boss Temple / Core Shard compass clue
   *   2) Town & Island Restoration progress
   *   3) Specialized Service (Shop / Forge / Craft / Side Quest)
   *   4) Dynamic Casual Chat (Day/Night, Weather, Restoration/Boss status)
   */

  const state = {
    open: false,
    npc: null,
    ctx: null,
    fullText: '',
    shownChars: 0,
    typingTimer: null,
    lastChoice: 'greet',
    chatIdx: 0
  };

  let rootEl = null;

  function tr(key, params) {
    return window.I18N ? window.I18N.t(key, params) : key;
  }

  function detectService(npc, zone) {
    const hay = ((npc && (npc.role || '') + ' ' + (npc.name || '')) + ' ' + ((zone && zone.interiorTemplate) || '')).toLowerCase();
    if (/merchant|trader|shop|vendor|thương|buôn|chợ|bán/.test(hay)) return 'shop';
    if (/blacksmith|smith|forge|thợ rèn|lò rèn/.test(hay)) return 'forge';
    if (/artisan|carpenter|craft|chế tạo|thợ mộc/.test(hay)) return 'craft';
    return 'quest';
  }

  function getLocalizedRole(npc, service) {
    if (service === 'shop') return tr('dlg.role.merchant');
    if (service === 'forge') return tr('dlg.role.blacksmith');
    const r = ((npc && npc.role) || '').toLowerCase();
    if (/elder|trưởng/.test(r)) return tr('dlg.role.elder');
    if (/guide|dẫn/.test(r)) return tr('dlg.role.guide');
    return (npc && npc.role) ? npc.role : tr('dlg.role.villager');
  }

  function getCompassToLandmark(zone, hero, rk) {
    if (!zone || !hero) return { dir: tr('dir.HERE'), dist: 0 };
    const C = Math.floor((zone.size || 640) / 2);
    // Point directly to the hidden outer Boss Sanctum when present!
    const tg = zone.bossSanctum || { gx: C, gy: C };
    const dx = tg.gx - hero.gx;
    const dy = tg.gy - hero.gy;
    const dist = Math.round(Math.hypot(dx, dy));
    if (dist <= 10) return { dir: tr('dir.HERE'), dist };
    // Map grid delta to screen compass (iso: +gx is SE, +gy is SW)
    const sx = dx - dy;
    const sy = dx + dy;
    const ang = Math.atan2(sy, sx) * (180 / Math.PI); // -180..180, 0=E, 90=S, -90=N
    let key = 'dir.E';
    if (ang >= -22.5 && ang < 22.5) key = 'dir.E';
    else if (ang >= 22.5 && ang < 67.5) key = 'dir.SE';
    else if (ang >= 67.5 && ang < 112.5) key = 'dir.S';
    else if (ang >= 112.5 && ang < 157.5) key = 'dir.SW';
    else if (ang >= 157.5 || ang < -157.5) key = 'dir.W';
    else if (ang >= -157.5 && ang < -112.5) key = 'dir.NW';
    else if (ang >= -112.5 && ang < -67.5) key = 'dir.N';
    else key = 'dir.NE';
    return { dir: tr(key), dist };
  }

  function buildRestorationLine(rk) {
    const bm = window.BIOME_MECHANICS;
    const prog = bm ? bm.prog : null;
    const socketed = bm ? bm.countSocketed() : 0;
    const biomeName = tr(`biome.${rk}.name`);

    if (prog && prog.collected && prog.collected[rk] && rk !== 'MEADOW') {
      return tr('dlg.restore.done', { biome: biomeName, socketed });
    }
    if (rk === 'MEADOW' && socketed >= 6) {
      return tr('dlg.restore.done', { biome: biomeName, socketed });
    }
    if (rk === 'WOODS' && prog) {
      const rem = 3 - (prog.woodsShrines || []).filter(Boolean).length;
      return tr('dlg.restore.todo.WOODS', { rem });
    }
    if (rk === 'CYBER' && prog) {
      const rem = 3 - (prog.cyberSubstations || []).filter(Boolean).length;
      return tr('dlg.restore.todo.CYBER', { rem });
    }
    if (rk === 'FROST' && prog) {
      const rem = 4 - (prog.frostBraziers || []).filter(Boolean).length;
      return tr('dlg.restore.todo.FROST', { rem });
    }
    if (rk === 'FOUNDRY' && prog) {
      const done = prog.foundryValves || 0;
      return tr('dlg.restore.todo.FOUNDRY', { done });
    }
    if (rk === 'PYRAMID') return tr('dlg.restore.todo.PYRAMID');
    return tr('dlg.restore.todo.MEADOW', { socketed });
  }

  function buildChatLine(npc, rk) {
    const biomeName = tr(`biome.${rk}.name`);
    const bm = window.BIOME_MECHANICS;
    const atm = window.ATMOSPHERE;
    const pool = [];

    if (bm && bm.countSocketed() >= 6) {
      pool.push(tr('dlg.chat.boss_done', { biome: biomeName }));
    }
    const hr = (atm && atm.worldTime) ? atm.worldTime.hour : 12;
    if (hr >= 19 || hr < 5) pool.push(tr('dlg.chat.night', { biome: biomeName }));
    else pool.push(tr('dlg.chat.day', { biome: biomeName }));

    const wth = atm && atm.weather ? atm.weather.current : 'clear';
    if (wth && wth !== 'clear') pool.push(tr('dlg.chat.rain', { biome: biomeName }));

    pool.push(tr('dlg.chat.normal', { biome: biomeName }));
    if (npc && Array.isArray(npc.lines) && npc.lines.length && (!window.I18N || window.I18N.getLang() === 'vi')) {
      pool.push(npc.lines[state.chatIdx % npc.lines.length]);
    }
    const pick = pool[state.chatIdx % pool.length];
    state.chatIdx++;
    return pick;
  }

  function ensureDOM() {
    if (rootEl) return rootEl;
    rootEl = document.createElement('div');
    rootEl.id = 'rpg-dialogue-box';
    rootEl.innerHTML = `
      <div class="rdlg-top">
        <div class="rdlg-portrait-wrap"><canvas id="rdlg-avatar" width="56" height="64"></canvas></div>
        <div class="rdlg-main">
          <div class="rdlg-header">
            <div class="rdlg-id">
              <span id="rdlg-name">NPC</span>
              <span id="rdlg-role">ROLE</span>
            </div>
            <button id="rdlg-close">✕ [Esc]</button>
          </div>
          <div id="rdlg-text">...</div>
        </div>
      </div>
      <div id="rdlg-choices"></div>
    `;
    document.body.appendChild(rootEl);
    rootEl.addEventListener('mousedown', (e) => e.stopPropagation());
    rootEl.querySelector('#rdlg-close').onclick = close;
    rootEl.querySelector('#rdlg-text').onclick = () => skipTypewriter();
    return rootEl;
  }

  function drawPortrait(npc, rk, SPRITES) {
    const cv = document.getElementById('rdlg-avatar') || document.getElementById('rdlg-portrait');
    if (!cv) return;
    const c = cv.getContext('2d');
    c.clearRect(0, 0, cv.width, cv.height);
    c.imageSmoothingEnabled = false;

    let spr = null;
    if (SPRITES && SPRITES.npc) {
      const arr = SPRITES.npc[npc.regionKey] || SPRITES.npc[rk] || SPRITES.npc.MEADOW;
      if (Array.isArray(arr) && arr.length) spr = arr[0];
      else if (arr) spr = arr;
    }
    if (spr && spr.width && spr.height) {
      const sc = Math.min((cv.width - 6) / spr.width, (cv.height - 6) / spr.height);
      const dw = Math.max(16, Math.round(spr.width * sc));
      const dh = Math.max(16, Math.round(spr.height * sc));
      c.drawImage(spr, Math.round((cv.width - dw) / 2), Math.round(cv.height - dh - 2), dw, dh);
    } else {
      // Crisp fallback silhouette if sprite hasn't loaded yet
      c.fillStyle = '#d6a25e';
      c.fillRect(20, 14, 16, 16);
      c.fillStyle = '#5a78a8';
      c.fillRect(16, 32, 24, 24);
    }
  }

  function startTypewriter(text) {
    if (state.typingTimer) { clearInterval(state.typingTimer); state.typingTimer = null; }
    state.fullText = String(text || '');
    state.shownChars = 0;
    const el = document.getElementById('rdlg-text');
    if (!el) return;
    el.textContent = '';
    state.typingTimer = setInterval(() => {
      state.shownChars += 2;
      if (state.shownChars >= state.fullText.length) {
        state.shownChars = state.fullText.length;
        el.textContent = state.fullText;
        clearInterval(state.typingTimer);
        state.typingTimer = null;
      } else {
        el.textContent = state.fullText.slice(0, state.shownChars);
      }
    }, 22);
  }

  function skipTypewriter() {
    if (!state.open) return false;
    if (state.typingTimer) {
      clearInterval(state.typingTimer);
      state.typingTimer = null;
      state.shownChars = state.fullText.length;
      const el = document.getElementById('rdlg-text');
      if (el) el.textContent = state.fullText;
      return true;
    }
    return false;
  }

  function getZoneRegionKey() {
    const z = state.ctx && state.ctx.zone;
    if (!z) return (state.npc && state.npc.regionKey) || 'MEADOW';
    return z.regionKey || z.key || (state.npc && state.npc.regionKey) || 'MEADOW';
  }

  function selectChoice(idx) {
    if (!state.open || !state.npc) return;
    if (window.AudioSFX) window.AudioSFX.play('ui_open');
    const rk = getZoneRegionKey();
    const service = detectService(state.npc, state.ctx && state.ctx.zone);

    if (idx === 1) {
      state.lastChoice = 'clue';
      const comp = getCompassToLandmark(state.ctx && state.ctx.zone, state.ctx && state.ctx.hero, rk);
      startTypewriter(tr(`dlg.clue.${rk}`, { dir: comp.dir, dist: comp.dist }));
    } else if (idx === 2) {
      state.lastChoice = 'restore';
      startTypewriter(buildRestorationLine(rk));
    } else if (idx === 3) {
      if (service === 'shop' && window.RPG_SYSTEMS) {
        close();
        window.RPG_SYSTEMS.openShopModal();
      } else if (service === 'forge' && window.RPG_SYSTEMS) {
        close();
        window.RPG_SYSTEMS.openForgeModal();
      } else if (service === 'craft' && window.CRAFTING) {
        close();
        window.CRAFTING.openModal();
      } else if (window.RPG_SYSTEMS) {
        window.RPG_SYSTEMS.handleInteriorAction({ interiorAction: 'side_quest', questBiome: rk }, state.ctx && state.ctx.zone);
        const q = window.RPG_SYSTEMS.SIDE_QUESTS && window.RPG_SYSTEMS.SIDE_QUESTS[rk];
        if (q) {
          startTypewriter(`📜 ${q.title} — ${q.needQty}× ${tr('item.' + q.needId)} → +${q.rewardGold} Gold!`);
        }
      }
    } else if (idx === 4) {
      state.lastChoice = 'chat';
      startTypewriter(buildChatLine(state.npc, rk));
    }
  }

  function renderUI(resetText) {
    if (!state.open || !state.npc) return;
    const el = ensureDOM();
    const rk = getZoneRegionKey();
    const service = detectService(state.npc, state.ctx && state.ctx.zone);

    el.querySelector('#rdlg-name').textContent = state.npc.name || 'NPC';
    el.querySelector('#rdlg-role').textContent = getLocalizedRole(state.npc, service);
    el.querySelector('#rdlg-close').textContent = tr('dlg.close');

    drawPortrait(state.npc, rk, state.ctx && state.ctx.SPRITES);

    const choicesEl = el.querySelector('#rdlg-choices');
    const svcKey = `dlg.opt.service.${service}`;
    const stripNum = (s) => String(s || '').replace(/^\s*\[?\d\]?\s*[.)\-:]?\s*/, '');
    choicesEl.innerHTML = `
      <button class="rdlg-btn" data-ch="1"><span class="rdlg-key">1</span><span>🧭 ${stripNum(tr('dlg.opt.clue'))}</span></button>
      <button class="rdlg-btn" data-ch="2"><span class="rdlg-key">2</span><span>🏛 ${stripNum(tr('dlg.opt.restore'))}</span></button>
      <button class="rdlg-btn accent" data-ch="3"><span class="rdlg-key">3</span><span>✦ ${stripNum(tr(svcKey))}</span></button>
      <button class="rdlg-btn" data-ch="4"><span class="rdlg-key">4</span><span>💬 ${stripNum(tr('dlg.opt.chat'))}</span></button>
    `;
    choicesEl.querySelectorAll('[data-ch]').forEach((btn) => {
      btn.onclick = () => selectChoice(Number(btn.dataset.ch));
    });

    if (resetText) {
      const biomeName = tr(`biome.${rk}.name`);
      startTypewriter(tr('dlg.greet', { biome: biomeName }));
    }
    el.classList.add('show');
    document.body.classList.add('dialogue-open');
  }

  function open(npc, ctxObj) {
    if (!npc) return false;
    state.open = true;
    state.npc = npc;
    state.ctx = ctxObj || {};
    state.lastChoice = 'greet';
    if (window.AudioSFX) window.AudioSFX.play('ui_open');
    renderUI(true);
    return true;
  }

  function close() {
    if (state.typingTimer) { clearInterval(state.typingTimer); state.typingTimer = null; }
    if (state.open && window.AudioSFX) window.AudioSFX.play('ui_close');
    state.open = false;
    state.npc = null;
    if (rootEl) rootEl.classList.remove('show');
    document.body.classList.remove('dialogue-open');
  }

  function handleKey(key) {
    if (!state.open) return false;
    const k = String(key || '').toLowerCase();
    if (k === 'escape') { close(); return true; }
    if (k === ' ' || k === 'f') {
      if (!skipTypewriter()) {
        // Already finished typing -> cycle casual chat or keep open cleanly
        selectChoice(4);
      }
      return true;
    }
    if (k === '1' || k === '2' || k === '3' || k === '4') {
      selectChoice(Number(k));
      return true;
    }
    return false;
  }

  if (window.I18N && window.I18N.onChange) {
    window.I18N.onChange(() => {
      if (state.open) renderUI(true);
    });
  }

  window.DIALOGUE_SYSTEM = {
    open,
    close,
    handleKey,
    skipTypewriter,
    selectChoice,
    isOpen: () => state.open,
    getActiveNpc: () => state.npc
  };
})();
