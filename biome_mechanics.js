(() => {
  'use strict';

  /**
   * BIOME MECHANICS MODULE (biome_mechanics.js)
   * 6 Exclusive Biome Gameplay Mechanics + Adaptive [Q] Skill + 6 Core Shards Storyline:
   *  1. Central Meadow:  [Q] Wind Dash (1.5s speed + 4-tile magnet, 5s CD) + Core Shard Pedestal (0/6..6/6)
   *  2. Emerald Woods:   [Q] Firefly Sonar + 3 Ancient Tree Shrines -> Emerald Shard + Night Glow-Root Shortcuts
   *  3. Neon Metropolis: [Q] Cyber-Vision (underground power cables) + 3 Substations Rhythm Hack -> Laser Gate & Neon Shard
   *  4. Sunken Pyramid:  [Q] Mirage Sight (ghost treasure chests, solid at Dusk) + 4 Rotatable Mirror Obelisks -> Solar Shard
   *  5. Frost Citadel:   [Q] Ember Torch (10s warmth) + Warmth Bar + 4 Ancient Braziers -> Frost Shard + 2 Ice-Slide Puzzle Arenas
   *  6. Iron Foundry:    [Q] Steam Overdrive (2x chop/mine 8s) + Minecart Rail Riding + 3 Sequential Steam Valves -> Foundry Shard
   */

  const STORAGE_KEY = 'iso_core_shards_v1';

  const SKILLS = {
    MEADOW:  { name: 'Wind Dash',      icon: '🌪', color: '#7be856', duration: 1.5, cooldown: 5.0,  toggle: false },
    WOODS:   { name: 'Firefly Sonar',  icon: '✨', color: '#58f287', duration: 2.8, cooldown: 4.5,  toggle: false },
    CYBER:   { name: 'Cyber-Vision',   icon: '👁', color: '#4ef2ff', duration: 999, cooldown: 0.4,  toggle: true  },
    PYRAMID: { name: 'Mirage Sight',   icon: '🏜', color: '#ffd166', duration: 6.0, cooldown: 6.0,  toggle: false },
    FROST:   { name: 'Ember Torch',    icon: '🔥', color: '#ff9b42', duration: 10.0,cooldown: 12.0, toggle: false },
    FOUNDRY: { name: 'Steam Overdrive',icon: '⚙', color: '#ff8a3d', duration: 8.0, cooldown: 12.0, toggle: false }
  };

  const SHARD_NAMES = {
    MEADOW:  'Mảnh Lõi Thảo Nguyên (Meadow Shard)',
    WOODS:   'Mảnh Lõi Rừng (Emerald Shard)',
    CYBER:   'Mảnh Lõi Dữ Liệu (Neon Shard)',
    PYRAMID: 'Mảnh Lõi Mặt Trời (Solar Shard)',
    FROST:   'Mảnh Lõi Băng (Frost Shard)',
    FOUNDRY: 'Mảnh Lõi Hơi Nước (Foundry Shard)'
  };

  const SHARD_COLORS = {
    MEADOW:  '#7be856',
    WOODS:   '#4ef28a',
    CYBER:   '#4ef2ff',
    PYRAMID: '#ffd166',
    FROST:   '#8bf4ff',
    FOUNDRY: '#ff8a3d'
  };

  // Persistent progression state
  const prog = {
    collected: { MEADOW: false, WOODS: false, CYBER: false, PYRAMID: false, FROST: false, FOUNDRY: false },
    socketed:  { MEADOW: false, WOODS: false, CYBER: false, PYRAMID: false, FROST: false, FOUNDRY: false },
    woodsShrines:     [false, false, false],
    cyberSubstations: [false, false, false],
    pyramidObelisks:  [1, 2, 3, 0], // Target: [3, 0, 1, 2]
    mirageChests:     [false, false, false],
    frostBraziers:    [false, false, false, false],
    iceChests:        [false, false],
    foundryValves:    0 // 0 -> 1 -> 2 -> 3
  };

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (d.collected) Object.assign(prog.collected, d.collected);
      if (d.socketed) Object.assign(prog.socketed, d.socketed);
      if (Array.isArray(d.woodsShrines)) prog.woodsShrines = d.woodsShrines.slice(0, 3);
      if (Array.isArray(d.cyberSubstations)) prog.cyberSubstations = d.cyberSubstations.slice(0, 3);
      if (Array.isArray(d.pyramidObelisks)) prog.pyramidObelisks = d.pyramidObelisks.slice(0, 4);
      if (Array.isArray(d.mirageChests)) prog.mirageChests = d.mirageChests.slice(0, 3);
      if (Array.isArray(d.frostBraziers)) prog.frostBraziers = d.frostBraziers.slice(0, 4);
      if (Array.isArray(d.iceChests)) prog.iceChests = d.iceChests.slice(0, 2);
      if (typeof d.foundryValves === 'number') prog.foundryValves = d.foundryValves;
    } catch (_) {}
  }

  function saveProgress() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(prog)); } catch (_) {}
  }

  // Transient runtime state
  const rt = {
    cd: { MEADOW: 0, WOODS: 0, CYBER: 0, PYRAMID: 0, FROST: 0, FOUNDRY: 0 },
    activeT: { MEADOW: 0, WOODS: 0, CYBER: 0, PYRAMID: 0, FROST: 0, FOUNDRY: 0 },
    cyberVisionOn: false,
    sonarOrigin: null,
    sonarR: 0,
    pedestalBurstT: 0,
    warmth: 100,
    // Frost ice-slide state
    sliding: false,
    slideDx: 0,
    slideDy: 0,
    // Foundry minecart state
    ridingCart: false,
    cartPath: null,
    cartSeg: 0,
    cartT: 0,
    // Neon rhythm hack minigame
    hack: null, // { idx, pos: 0..1, dir: 1|-1, hits: 0, zoneStart: 0.36, zoneEnd: 0.64, gx, gy }
    // Lightweight effect particles (wind streaks, sparks, steam)
    fx: []
  };

  let hudEl = null;
  let lastHudRk = '';
  let _bmRefs = null, _bmLastDisp = '', _bmLastStateSig = '';

  function ensureSkillHud() {
    if (hudEl) return hudEl;
    hudEl = document.createElement('div');
    hudEl.id = 'q-skill-hud';
    hudEl.innerHTML = `
      <span class="q-keycap">Q</span>
      <span class="q-icon" id="q-skill-icon">🌪</span>
      <div class="q-meta">
        <div class="q-name" id="q-skill-name">Wind Dash</div>
        <div class="q-bar-wrap"><div class="q-bar-fill" id="q-skill-bar"></div></div>
      </div>
      <span class="q-cd" id="q-skill-cd">READY</span>
    `;
    hudEl.addEventListener('click', () => {
      if (window.__GAME_BIOME_Q_TRIGGER__) window.__GAME_BIOME_Q_TRIGGER__();
    });
    document.body.appendChild(hudEl);
    return hudEl;
  }

  function updateSkillHud(regionKey, inZone) {
    const el = ensureSkillHud();
    if (!_bmRefs) {
      _bmRefs = {
        ico: document.getElementById('q-skill-icon'),
        nm:  document.getElementById('q-skill-name'),
        bar: document.getElementById('q-skill-bar'),
        cd:  document.getElementById('q-skill-cd')
      };
    }
    const show = !!(inZone && SKILLS[regionKey]);
    const disp = show ? 'inline-flex' : 'none';
    if (disp !== _bmLastDisp) { _bmLastDisp = disp; el.style.display = disp; }
    if (!show) return;
    const sk = SKILLS[regionKey];
    if (lastHudRk !== regionKey) {
      lastHudRk = regionKey;
      _bmRefs.ico.textContent = sk.icon;
      _bmRefs.nm.textContent = sk.name;
      el.style.setProperty('--q-col', sk.color);
    }
    const cd = rt.cd[regionKey] || 0;
    const act = sk.toggle ? (rt.cyberVisionOn ? 1 : 0) : (rt.activeT[regionKey] || 0);
    const mode = act > 0 ? 'A' : (cd > 0 ? 'C' : 'R');
    const txt = act > 0 ? (sk.toggle ? 'ON' : `${act.toFixed(1)}s`) : (cd > 0 ? `${cd.toFixed(1)}s` : 'READY');
    const pct = act > 0 ? (sk.toggle ? 100 : Math.min(100, (act / sk.duration) * 100)).toFixed(0) : (cd > 0 ? Math.max(0, 100 - (cd / sk.cooldown) * 100).toFixed(0) : '100');
    const sig = `${regionKey}|${mode}|${txt}|${pct}`;
    if (sig === _bmLastStateSig) return;
    _bmLastStateSig = sig;
    el.classList.toggle('is-active', mode === 'A');
    el.classList.toggle('is-cd', mode === 'C');
    _bmRefs.bar.style.width = pct + '%';
    _bmRefs.cd.textContent = txt;
  }

  // =========================================================================
  // PER-BIOME INTERACTIVE NODE DEFINITIONS (aligned with biome_layouts.js!)
  // =========================================================================
  function getTC(zone) {
    if (zone && zone.townCenter) return zone.townCenter;
    const N = (zone && zone.size) || 1568;
    if (N >= 1400 && window.WORLD_BORDERS && window.WORLD_BORDERS.TOWN_CENTER) return window.WORLD_BORDERS.TOWN_CENTER;
    return { gx: Math.floor(N / 2), gy: Math.floor(N / 2) };
  }

  function getBiomeNodes(zone) {
    if (!zone || zone.isCave || zone.isInterior) return null;
    const rk = zone.regionKey || zone.key;
    const tc = getTC(zone);
    const CX = tc.gx, CY = tc.gy;

    if (rk === 'MEADOW') {
      // Astrolabe / Vòng Thiên Cầu removed from Central Meadow for clean RPG progression!
      return {};
    }
    if (rk === 'WOODS') {
      return {
        shrines: [
          { idx: 0, gx: CX - 74, gy: CY + 12, name: 'Đền Cổ Thụ Tây' },
          { idx: 1, gx: CX + 74, gy: CY - 4,  name: 'Đền Cổ Thụ Đông' },
          { idx: 2, gx: CX + 64, gy: CY - 60, name: 'Đền Cổ Thụ Bắc' }
        ],
        nightPaths: [
          [{ gx: CX, gy: CY + 62 }, { gx: CX - 42, gy: CY + 36 }, { gx: CX - 74, gy: CY + 12 }],
          [{ gx: CX, gy: CY + 62 }, { gx: CX + 44, gy: CY + 28 }, { gx: CX + 74, gy: CY - 4 }],
          [{ gx: CX - 74, gy: CY + 12 }, { gx: CX - 40, gy: CY - 32 }, { gx: CX, gy: CY - 48 }]
        ]
      };
    }
    if (rk === 'CYBER') {
      return {
        laserGate: { gx: CX + 54, gy: CY - 28, name: 'Cổng Laser Citadel' },
        substations: [
          { idx: 0, gx: CX - 27, gy: CY + 18, name: 'Trạm Biến Áp Tây Nam' },
          { idx: 1, gx: CX + 27, gy: CY + 18, name: 'Trạm Biến Áp Đông Nam' },
          { idx: 2, gx: CX - 27, gy: CY - 18, name: 'Trạm Biến Áp Tây Bắc' }
        ]
      };
    }
    if (rk === 'PYRAMID') {
      return {
        pyramidGate: { gx: CX - 60, gy: CY + 4 },
        obelisks: [
          { idx: 0, gx: CX - 4,  gy: CY + 74, targetDir: 3, name: 'Trụ Gương 1 (Nam)' },
          { idx: 1, gx: CX - 68, gy: CY + 46, targetDir: 0, name: 'Trụ Gương 2 (Tây Nam)' },
          { idx: 2, gx: CX - 4,  gy: CY - 70, targetDir: 1, name: 'Trụ Gương 3 (Bắc)' },
          { idx: 3, gx: CX + 52, gy: CY - 32, targetDir: 2, name: 'Trụ Gương 4 (Đông)' }
        ],
        mirageChests: [
          { idx: 0, gx: CX + 32, gy: CY + 44, name: 'Rương Ảo Ảnh Đông Nam' },
          { idx: 1, gx: CX - 44, gy: CY - 36, name: 'Rương Ảo Ảnh Tây Bắc' },
          { idx: 2, gx: CX + 26, gy: CY - 56, name: 'Rương Ảo Ảnh Cồn Cát' }
        ]
      };
    }
    if (rk === 'FROST') {
      return {
        braziers: [
          { idx: 0, gx: CX - 6,  gy: CY + 36, name: 'Đài Lửa Làng Igloo' },
          { idx: 1, gx: CX + 6,  gy: CY + 6,  name: 'Đài Lửa Đại Lộ Băng' },
          { idx: 2, gx: CX - 50, gy: CY + 4,  name: 'Đài Lửa Cánh Tây' },
          { idx: 3, gx: CX + 50, gy: CY + 4,  name: 'Đài Lửa Cánh Đông' }
        ],
        arenas: [
          { cx: CX - 68, cy: CY + 4, half: 9 },
          { cx: CX + 68, cy: CY + 4, half: 9 }
        ],
        iceChests: [
          { idx: 0, gx: CX - 75, gy: CY - 3, name: 'Rương Cổ Vật Băng Tây' },
          { idx: 1, gx: CX + 75, gy: CY - 3, name: 'Rương Cổ Vật Băng Đông' }
        ]
      };
    }
    if (rk === 'FOUNDRY') {
      return {
        stations: [
          { idx: 0, gx: CX - 48, gy: CY + 64, name: 'Trạm Ray Kho Quặng',    dest: 1 },
          { idx: 1, gx: CX,      gy: CY,      name: 'Trạm Ray Khu Lò Hơi',   dest: 2 },
          { idx: 2, gx: CX + 52, gy: CY - 56, name: 'Trạm Ray Khu Luyện Kim',dest: 0 }
        ],
        valves: [
          { idx: 0, gx: CX - 40, gy: CY + 58, name: 'Van Hơi Nước #1' },
          { idx: 1, gx: CX + 6,  gy: CY + 6,  name: 'Van Hơi Nước #2' },
          { idx: 2, gx: CX + 44, gy: CY - 54, name: 'Van Hơi Nước #3' }
        ]
      };
    }
    return null;
  }

  function grantShard(rk, hooks) {
    if (prog.collected[rk]) return;
    prog.collected[rk] = true;
    saveProgress();
    if (window.AudioSFX) window.AudioSFX.play('shard_fanfare');
    if (hooks && hooks.showToast) {
      hooks.showToast(`💎 NHẬN ${SHARD_NAMES[rk]}!`, 'Mang về cắm vào Bệ Lõi Thiên Cầu tại Central Meadow để thức tỉnh sức mạnh!');
    }
  }

  function countSocketed() {
    return Object.values(prog.socketed).filter(Boolean).length;
  }

  // =========================================================================
  // TRIGGER [Q] SKILL
  // =========================================================================
  function triggerQSkill(zone, hero, hooks) {
    if (!zone || zone.isCave || zone.isInterior) return false;
    const rk = zone.regionKey || zone.key;
    const sk = SKILLS[rk];
    if (!sk) return false;
    if (rt.cd[rk] > 0) return false;

    if (sk.toggle) {
      rt.cyberVisionOn = !rt.cyberVisionOn;
      rt.cd[rk] = sk.cooldown;
      if (window.AudioSFX) window.AudioSFX.play('q_cyber');
      if (hooks && hooks.showToast) {
        hooks.showToast(rt.cyberVisionOn ? '👁 CYBER-VISION: BẬT' : '👁 CYBER-VISION: TẮT',
          rt.cyberVisionOn ? 'Lộ rõ đường dây cáp ngầm dẫn tới 3 Trạm Biến Áp!' : 'Đã tắt kính lọc Cyber-Vision.');
      }
      return true;
    }

    rt.activeT[rk] = sk.duration;
    rt.cd[rk] = sk.cooldown;

    if (rk === 'MEADOW') {
      if (window.AudioSFX) window.AudioSFX.play('q_wind');
      if (hooks && hooks.showToast) hooks.showToast('🌪 Wind Dash!', 'Lướt gió cực nhanh 1.5s + tự hút vật phẩm trong 4 ô!');
    } else if (rk === 'WOODS') {
      if (window.AudioSFX) window.AudioSFX.play('q_sonar');
      rt.sonarOrigin = { gx: hero.gx, gy: hero.gy };
      rt.sonarR = 1;
      if (hooks && hooks.showToast) hooks.showToast('✨ Firefly Sonar!', 'Sóng âm xanh ngọc đang dò vị trí các Đền Cổ Thụ ẩn...');
    } else if (rk === 'PYRAMID') {
      if (window.AudioSFX) window.AudioSFX.play('q_mirage');
      if (hooks && hooks.showToast) hooks.showToast('🏜 Mirage Sight!', 'Bóng mờ các Rương Kho Báu Ảo Ảnh đang hiện ra trong 6s!');
    } else if (rk === 'FROST') {
      if (window.AudioSFX) window.AudioSFX.play('q_torch');
      rt.warmth = Math.min(100, rt.warmth + 45);
      if (hooks && hooks.showToast) hooks.showToast('🔥 Ember Torch!', 'Đuốc cầm tay giữ ấm toàn thân trong 10s!');
    } else if (rk === 'FOUNDRY') {
      if (window.AudioSFX) window.AudioSFX.play('q_steam');
      if (hooks && hooks.showToast) hooks.showToast('⚙ Steam Overdrive!', 'Tốc độ chặt/đào tăng gấp đôi trong 8s!');
    }
    return true;
  }

  // =========================================================================
  // CONTEXT [F] INTERACTION FOR ALL 6 BIOMES (+ Space/F for Neon Hack!)
  // =========================================================================
  function handleKeyForMinigame(key, hooks) {
    if (!rt.hack) return false;
    if (key === ' ' || key === 'f') {
      const h = rt.hack;
      if (h.pos >= h.zoneStart && h.pos <= h.zoneEnd) {
        h.hits++;
        if (h.hits >= 2) {
          prog.cyberSubstations[h.idx] = true;
          saveProgress();
          const doneCount = prog.cyberSubstations.filter(Boolean).length;
          rt.hack = null;
          if (doneCount >= 3) {
            grantShard('CYBER', hooks);
            if (hooks && hooks.showToast) hooks.showToast('⚡ CỔNG LASER ĐÃ MỞ!', 'Đã tắt hết 3 Trạm Biến Áp và nhận Mảnh Lõi Dữ Liệu (Neon Shard)!');
          } else if (hooks && hooks.showToast) {
            hooks.showToast(`⚡ Hack thành công (${doneCount}/3)!`, 'Bật [Q] Cyber-Vision để lần theo dây cáp tới trạm tiếp theo.');
          }
        } else if (hooks && hooks.showToast) {
          hooks.showToast('⚡ Chuẩn xác (1/2)!', 'Bấm Space/F thêm 1 nhịp nữa trong vùng xanh!');
        }
      } else {
        h.hits = 0;
        if (hooks && hooks.showToast) hooks.showToast('⚠ Trượt nhịp!', 'Canh con trỏ chạy vào vùng xanh rồi bấm Space/F.');
      }
      return true;
    }
    if (key === 'escape') {
      rt.hack = null;
      return true;
    }
    return false;
  }

  function handleInteract(zone, hero, hooks) {
    if (!zone || zone.isCave || zone.isInterior) return false;
    if (rt.hack) return handleKeyForMinigame('f', hooks);

    const rk = zone.regionKey || zone.key;
    const nodes = getBiomeNodes(zone);
    if (!nodes) return false;

    // 1) MEADOW: Astrolabe / Vòng Thiên Cầu removed!

    // 2) WOODS: 3 Ancient Shrines
    if (rk === 'WOODS' && nodes.shrines) {
      for (const sh of nodes.shrines) {
        if (Math.hypot(hero.gx - sh.gx, hero.gy - sh.gy) <= 3.5) {
          if (!prog.woodsShrines[sh.idx]) {
            prog.woodsShrines[sh.idx] = true;
            saveProgress();
            const cnt = prog.woodsShrines.filter(Boolean).length;
            if (cnt >= 3) {
              grantShard('WOODS', hooks);
            } else if (hooks && hooks.showToast) {
              hooks.showToast(`🌿 Đã kích hoạt ${sh.name} (${cnt}/3)!`, 'Bấm [Q] Firefly Sonar để dò vị trí Đền Cổ Thụ tiếp theo.');
            }
          } else if (hooks && hooks.showToast) {
            hooks.showToast(`🌿 ${sh.name}`, 'Đền Cổ Thụ này đã phát sáng rực rỡ.');
          }
          return true;
        }
      }
    }

    // 3) CYBER: 3 Transformer Substations -> Rhythm Hack Minigame
    if (rk === 'CYBER' && nodes.substations) {
      for (const sub of nodes.substations) {
        if (Math.hypot(hero.gx - sub.gx, hero.gy - sub.gy) <= 3.6) {
          if (prog.cyberSubstations[sub.idx]) {
            if (hooks && hooks.showToast) hooks.showToast(`⚡ ${sub.name}`, 'Trạm biến áp này đã bị vô hiệu hóa.');
            return true;
          }
          rt.hack = { idx: sub.idx, name: sub.name, gx: sub.gx, gy: sub.gy, pos: 0.1, dir: 1, hits: 0, zoneStart: 0.36, zoneEnd: 0.64 };
          if (hooks && hooks.showToast) hooks.showToast(`⚡ Hacking ${sub.name}`, 'Bấm Space hoặc F khi con trỏ vào vùng xanh (2 lần)!');
          return true;
        }
      }
    }

    // 4) PYRAMID: 4 Rotatable Mirror Obelisks + 3 Mirage Chests
    if (rk === 'PYRAMID') {
      if (nodes.obelisks) {
        for (const ob of nodes.obelisks) {
          if (Math.hypot(hero.gx - ob.gx, hero.gy - ob.gy) <= 3.6) {
            prog.pyramidObelisks[ob.idx] = (prog.pyramidObelisks[ob.idx] + 1) % 4;
            saveProgress();
            const aligned = nodes.obelisks.every((o) => prog.pyramidObelisks[o.idx] === o.targetDir);
            if (aligned) {
              grantShard('PYRAMID', hooks);
              if (hooks && hooks.showToast) hooks.showToast('☀ TIA SÁNG MẶT TRỜI KẾT NỐI!', '4 Trụ Gương chiếu thẳng vào Kim Tự Tháp — nhận Mảnh Lõi Mặt Trời!');
            } else {
              const dirs = ['Bắc ▲', 'Đông ▶', 'Nam ▼', 'Tây ◀'];
              const ok = prog.pyramidObelisks[ob.idx] === ob.targetDir;
              if (hooks && hooks.showToast) {
                hooks.showToast(`🪞 Xoay ${ob.name} → ${dirs[prog.pyramidObelisks[ob.idx]]}`,
                  ok ? '✨ Tia gương đã bắt đúng hướng nối tiếp!' : 'Tiếp tục bấm [F] xoay cho tới khi tia sáng khớp trụ kế tiếp.');
              }
            }
            return true;
          }
        }
      }
      if (nodes.mirageChests) {
        const isDusk = window.ATMOSPHERE && window.ATMOSPHERE.worldTime && (window.ATMOSPHERE.worldTime.hour >= 16 && window.ATMOSPHERE.worldTime.hour <= 20);
        const visible = isDusk || rt.activeT.PYRAMID > 0;
        for (const ch of nodes.mirageChests) {
          if (!prog.mirageChests[ch.idx] && visible && Math.hypot(hero.gx - ch.gx, hero.gy - ch.gy) <= 3.2) {
            prog.mirageChests[ch.idx] = true;
            saveProgress();
            if (hooks && hooks.addItem) hooks.addItem('desert_amber', 3);
            if (hooks && hooks.showToast) hooks.showToast(`🎁 Mở ${ch.name}!`, 'Thu được +3 Hổ Phách Sa Mạc từ kho báu ảo ảnh!');
            return true;
          }
        }
      }
    }

    // 5) FROST: 4 Ancient Braziers + 2 Ice-Slide Relic Chests
    if (rk === 'FROST') {
      if (nodes.braziers) {
        for (const br of nodes.braziers) {
          if (Math.hypot(hero.gx - br.gx, hero.gy - br.gy) <= 3.6) {
            if (!prog.frostBraziers[br.idx]) {
              prog.frostBraziers[br.idx] = true;
              rt.warmth = 100;
              saveProgress();
              if (window.MINIMAP_RADAR) window.MINIMAP_RADAR.revealFog(zone, br.gx, br.gy, 26);
              const lit = prog.frostBraziers.filter(Boolean).length;
              if (lit >= 4) {
                grantShard('FROST', hooks);
              } else if (hooks && hooks.showToast) {
                hooks.showToast(`🔥 Đã thắp ${br.name} (${lit}/4)!`, 'Ngọn lửa sưởi ấm vĩnh viễn và xua tan sương mù quanh khu vực!');
              }
            } else {
              rt.warmth = 100;
              if (hooks && hooks.showToast) hooks.showToast(`🔥 ${br.name}`, 'Độ ấm đã hồi đầy 100%!');
            }
            return true;
          }
        }
      }
      if (nodes.iceChests) {
        for (const ic of nodes.iceChests) {
          if (!prog.iceChests[ic.idx] && Math.hypot(hero.gx - ic.gx, hero.gy - ic.gy) <= 3.4) {
            prog.iceChests[ic.idx] = true;
            saveProgress();
            if (hooks && hooks.addItem) hooks.addItem('ice_shard', 4);
            if (hooks && hooks.showToast) hooks.showToast(`❄ Mở ${ic.name}!`, 'Giải đố sân băng thành công — nhận +4 Mảnh Băng Cổ!');
            return true;
          }
        }
      }
    }

    // 6) FOUNDRY: 3 Sequential Steam Valves + Minecart Rail Stations
    if (rk === 'FOUNDRY') {
      if (nodes.valves) {
        for (const v of nodes.valves) {
          if (Math.hypot(hero.gx - v.gx, hero.gy - v.gy) <= 3.4) {
            if (v.idx === prog.foundryValves) {
              prog.foundryValves++;
              saveProgress();
              if (prog.foundryValves >= 3) {
                grantShard('FOUNDRY', hooks);
                if (hooks && hooks.showToast) hooks.showToast('🔥 LÒ CAO KHỞI ĐỘNG!', 'Đã mở đủ 3 Van Hơi Nước theo thứ tự — nhận Mảnh Lõi Hơi Nước!');
              } else if (hooks && hooks.showToast) {
                hooks.showToast(`⚙ Đã mở ${v.name} (${prog.foundryValves}/3)!`, `Hãy tới mở Van Hơi Nước #${prog.foundryValves + 1} tiếp theo!`);
              }
            } else if (v.idx < prog.foundryValves) {
              if (hooks && hooks.showToast) hooks.showToast(`⚙ ${v.name}`, 'Van hơi này đã mở áp suất tối đa.');
            } else if (hooks && hooks.showToast) {
              hooks.showToast(`⚠ Sai thứ tự van!`, `Cần mở Van Hơi Nước #${prog.foundryValves + 1} trước!`);
            }
            return true;
          }
        }
      }
      if (nodes.stations && !rt.ridingCart) {
        for (const st of nodes.stations) {
          if (Math.hypot(hero.gx - st.gx, hero.gy - st.gy) <= 3.6) {
            const dst = nodes.stations[st.dest];
            // Build orthogonal rail path along Foundry's parallel tracks
            const mid = { gx: dst.gx, gy: st.gy };
            rt.ridingCart = true;
            rt.cartPath = [{ gx: st.gx, gy: st.gy }, mid, { gx: dst.gx, gy: dst.gy }];
            rt.cartSeg = 0;
            rt.cartT = 0;
            if (hooks && hooks.showToast) hooks.showToast('🚃 Lên Xe Goòng!', `Đang lao tốc độ cao tới ${dst.name}...`);
            return true;
          }
        }
      }
    }

    return false;
  }

  // =========================================================================
  // UPDATE LOOP (Cooldowns, Wind Dash, Sonar, Hack Bar, Frost Warmth/Slide, Foundry Cart)
  // =========================================================================
  function update(dt, zone, hero, input, hooks) {
    // Tick cooldowns & active durations
    for (const k of Object.keys(SKILLS)) {
      if (rt.cd[k] > 0) rt.cd[k] = Math.max(0, rt.cd[k] - dt);
      if (rt.activeT[k] > 0 && !SKILLS[k].toggle) rt.activeT[k] = Math.max(0, rt.activeT[k] - dt);
    }
    if (rt.pedestalBurstT > 0) rt.pedestalBurstT = Math.max(0, rt.pedestalBurstT - dt);

    const inZone = !!(zone && !zone.isCave && !zone.isInterior);
    const rk = inZone ? (zone.regionKey || zone.key) : '';
    updateSkillHud(rk, inZone);

    if (!inZone || !hero) {
      rt.hack = null;
      rt.sliding = false;
      rt.ridingCart = false;
      return { overrideMove: false, speedBonus: 1.0, chopSpeedMul: 1.0 };
    }

    // Update FX particles
    for (let i = rt.fx.length - 1; i >= 0; i--) {
      const f = rt.fx[i];
      f.gx += f.vx * dt;
      f.gy += f.vy * dt;
      f.life -= dt * f.decay;
      if (f.life <= 0) rt.fx.splice(i, 1);
    }

    // 1) WOODS: Expand Firefly Sonar ring
    if (rt.activeT.WOODS > 0 && rt.sonarOrigin) {
      rt.sonarR += dt * 42;
    }

    // 2) CYBER: Tick Rhythm Hack cursor
    if (rt.hack) {
      rt.hack.pos += rt.hack.dir * dt * 1.15;
      if (rt.hack.pos >= 1) { rt.hack.pos = 1; rt.hack.dir = -1; }
      if (rt.hack.pos <= 0) { rt.hack.pos = 0; rt.hack.dir = 1; }
      return { overrideMove: true, speedBonus: 1.0, chopSpeedMul: 1.0 };
    }

    // 3) MEADOW: Wind Dash speed + trailing particles
    let speedBonus = 1.0;
    if (rk === 'MEADOW' && rt.activeT.MEADOW > 0) {
      speedBonus = 1.75;
      if (Math.random() < 0.45 && rt.fx.length < 36) {
        rt.fx.push({ gx: hero.gx, gy: hero.gy, vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2, col: '#b8ff9c', sz: 3, life: 0.6, decay: 1.8 });
      }
    }

    // 4) FOUNDRY: Steam Overdrive (2x chop speed) + Minecart Riding
    let chopSpeedMul = 1.0;
    if (rk === 'FOUNDRY' && rt.activeT.FOUNDRY > 0) {
      chopSpeedMul = 2.0;
      if (Math.random() < 0.35 && rt.fx.length < 36) {
        rt.fx.push({ gx: hero.gx, gy: hero.gy, vx: (Math.random() - 0.5) * 2, vy: -1.5, col: '#e8f0ff', sz: 4, life: 0.7, decay: 1.6 });
      }
    }

    if (rk === 'FOUNDRY' && rt.ridingCart && rt.cartPath) {
      const a = rt.cartPath[rt.cartSeg];
      const b = rt.cartPath[rt.cartSeg + 1];
      if (!a || !b) {
        rt.ridingCart = false;
      } else {
        const segLen = Math.max(1, Math.hypot(b.gx - a.gx, b.gy - a.gy));
        rt.cartT += (26 * dt) / segLen;
        if (rt.cartT >= 1) {
          hero.gx = b.gx; hero.gy = b.gy;
          rt.cartSeg++;
          rt.cartT = 0;
          if (rt.cartSeg >= rt.cartPath.length - 1) rt.ridingCart = false;
        } else {
          hero.gx = a.gx + (b.gx - a.gx) * rt.cartT;
          hero.gy = a.gy + (b.gy - a.gy) * rt.cartT;
        }
        hero.moving = true;
        if (window.AudioSFX) window.AudioSFX.play('minecart');
        if (rt.fx.length < 36) {
          rt.fx.push({ gx: hero.gx, gy: hero.gy, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4, col: '#ffbe42', sz: 3, life: 0.4, decay: 2.2 });
        }
        return { overrideMove: true, speedBonus: 1.0, chopSpeedMul };
      }
    }

    // 5) FROST: Warmth system + Ice-Slide Puzzle Arenas
    if (rk === 'FROST') {
      const nodes = getBiomeNodes(zone);
      const tc = getTC(zone);
      let nearHeat = (Math.hypot(hero.gx - tc.gx, hero.gy - (tc.gy + 60)) < 36) || (rt.activeT.FROST > 0);
      if (!nearHeat && nodes && nodes.braziers) {
        for (const br of nodes.braziers) {
          if (prog.frostBraziers[br.idx] && Math.hypot(hero.gx - br.gx, hero.gy - br.gy) < 16) {
            nearHeat = true; break;
          }
        }
      }
      if (nearHeat) rt.warmth = Math.min(100, rt.warmth + dt * 28);
      else rt.warmth = Math.max(12, rt.warmth - dt * 3.8);
      if (rt.warmth < 25) speedBonus *= 0.78;

      // Ice-Slide Puzzle physics inside the 2 compact 18x18 ice arenas
      const T = hooks && hooks.T;
      const onIce = T && zone.tiles[Math.round(hero.gx) * zone.size + Math.round(hero.gy)] === T.ICE_SLIP;
      if (onIce) {
        if (!rt.sliding && input && (input.sx !== 0 || input.sy !== 0)) {
          let dgx = input.sx + input.sy;
          let dgy = input.sy - input.sx;
          // Snap slide to cardinal grid axis for crisp RPG ice-slide puzzles!
          if (Math.abs(dgx) >= Math.abs(dgy)) { rt.slideDx = Math.sign(dgx); rt.slideDy = 0; }
          else { rt.slideDx = 0; rt.slideDy = Math.sign(dgy); }
          rt.sliding = true;
        }
        if (rt.sliding && hooks && hooks.zoneWalkable) {
          const step = 12.5 * dt;
          const nx = hero.gx + rt.slideDx * step;
          const ny = hero.gy + rt.slideDy * step;
          if (hooks.zoneWalkable(zone, Math.round(nx), Math.round(ny))) {
            hero.gx = nx; hero.gy = ny;
            hero.moving = true;
            return { overrideMove: true, speedBonus: 1.0, chopSpeedMul };
          } else {
            rt.sliding = false;
          }
        }
      } else {
        rt.sliding = false;
      }
    }

    return { overrideMove: false, speedBonus, chopSpeedMul };
  }

  // =========================================================================
  // WORLD-SPACE & SCREEN-SPACE RENDERING
  // =========================================================================
  function renderWorld(ctx, zone, hero, gridToWorld, getGroundScreenY, LAND_ELEV, now) {
    if (!zone || zone.isCave || zone.isInterior) return;
    const rk = zone.regionKey || zone.key;
    const nodes = getBiomeNodes(zone);
    if (!nodes) return;

    const pulse = 0.5 + 0.5 * Math.sin(now * 0.006);
    const drawNodeTag = (gx, gy, text, col) => {
      const p = gridToWorld(gx, gy);
      const y = getGroundScreenY(gx, gy, LAND_ELEV, 0) - 24;
      ctx.font = 'bold 8.5px Consolas, monospace';
      const tw = Math.ceil(ctx.measureText(text).width) + 12;
      ctx.fillStyle = 'rgba(28, 25, 38, 0.92)';
      ctx.fillRect(Math.round(p.wx - tw / 2), Math.round(y - 8), tw, 15);
      ctx.strokeStyle = col;
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(p.wx - tw / 2) + 0.5, Math.round(y - 8) + 0.5, tw - 1, 14);
      ctx.fillStyle = '#f3ead8';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, Math.round(p.wx), Math.round(y - 0.5));
    };

    ctx.save();

    // 1) MEADOW: Astrolabe pedestal visuals removed!

    // 2) WOODS: Firefly Sonar Waves + 3 Ancient Shrines + Night Glow-Root Shortcuts
    if (rk === 'WOODS') {
      const hour = (window.ATMOSPHERE && window.ATMOSPHERE.worldTime) ? window.ATMOSPHERE.worldTime.hour : 12;
      const isNight = (hour >= 19 || hour < 6);
      if (isNight && nodes.nightPaths) {
        ctx.strokeStyle = `rgba(94, 248, 168, ${(0.35 + 0.25 * pulse).toFixed(2)})`;
        ctx.lineWidth = 3;
                for (const path of nodes.nightPaths) {
          ctx.beginPath();
          path.forEach((pt, idx) => {
            const wp = gridToWorld(pt.gx, pt.gy);
            const wy = getGroundScreenY(pt.gx, pt.gy, LAND_ELEV, 0);
            if (idx === 0) ctx.moveTo(wp.wx, wy); else ctx.lineTo(wp.wx, wy);
          });
          ctx.stroke();
        }
              }
      if (rt.activeT.WOODS > 0 && rt.sonarOrigin) {
        const sp = gridToWorld(rt.sonarOrigin.gx, rt.sonarOrigin.gy);
        const sy = getGroundScreenY(rt.sonarOrigin.gx, rt.sonarOrigin.gy, LAND_ELEV, 0);
        const radPx = rt.sonarR * 16;
        ctx.strokeStyle = `rgba(88, 242, 135, ${Math.min(0.85, rt.activeT.WOODS / 2.8).toFixed(2)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(sp.wx, sy, radPx, radPx * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
      }
      for (const sh of nodes.shrines) {
        const sp = gridToWorld(sh.gx, sh.gy);
        const sy = getGroundScreenY(sh.gx, sh.gy, LAND_ELEV, 0);
        const lit = prog.woodsShrines[sh.idx];
        ctx.fillStyle = lit ? 'rgba(88, 242, 135, 0.36)' : 'rgba(180, 255, 200, 0.16)';
        ctx.beginPath(); ctx.ellipse(sp.wx, sy, 18, 9, 0, 0, Math.PI * 2); ctx.fill();
        if (!lit && rt.activeT.WOODS > 0) {
          const echoR = ((now * 0.08) % 64) + 12;
          ctx.strokeStyle = 'rgba(120, 255, 175, 0.78)';
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.ellipse(sp.wx, sy, echoR, echoR * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
        }
        if (Math.hypot(hero.gx - sh.gx, hero.gy - sh.gy) <= 4.5) {
          drawNodeTag(sh.gx, sh.gy, lit ? `${sh.name} ✓` : `[F] Kích hoạt ${sh.name}`, '#58f287');
        }
      }
    }

    // 3) CYBER: Underground Power Cables (in Cyber-Vision) + 3 Substations + Laser Gate
    if (rk === 'CYBER') {
      const lgPos = gridToWorld(nodes.laserGate.gx, nodes.laserGate.gy);
      const lgY = getGroundScreenY(nodes.laserGate.gx, nodes.laserGate.gy, LAND_ELEV, 0);
      const allHacked = prog.cyberSubstations.every(Boolean);

      if (rt.cyberVisionOn) {
        for (const sub of nodes.substations) {
          const sp = gridToWorld(sub.gx, sub.gy);
          const sy = getGroundScreenY(sub.gx, sub.gy, LAND_ELEV, 0);
          ctx.strokeStyle = prog.cyberSubstations[sub.idx] ? 'rgba(88, 242, 135, 0.8)' : `rgba(78, 242, 255, ${(0.55 + 0.35 * pulse).toFixed(2)})`;
          ctx.lineWidth = 2.5;
                    ctx.beginPath(); ctx.moveTo(sp.wx, sy); ctx.lineTo(lgPos.wx, lgY); ctx.stroke();
        }
              }
      if (!allHacked) {
        ctx.strokeStyle = `rgba(255, 70, 140, ${(0.65 + 0.3 * pulse).toFixed(2)})`;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(lgPos.wx - 44, lgY - 12); ctx.lineTo(lgPos.wx + 44, lgY - 12); ctx.stroke();
      }
      for (const sub of nodes.substations) {
        const sp = gridToWorld(sub.gx, sub.gy);
        const sy = getGroundScreenY(sub.gx, sub.gy, LAND_ELEV, 0);
        const hacked = prog.cyberSubstations[sub.idx];
        ctx.fillStyle = hacked ? 'rgba(88, 242, 135, 0.35)' : 'rgba(78, 242, 255, 0.32)';
        ctx.beginPath(); ctx.ellipse(sp.wx, sy, 16, 8, 0, 0, Math.PI * 2); ctx.fill();
        if (Math.hypot(hero.gx - sub.gx, hero.gy - sub.gy) <= 4.5) {
          drawNodeTag(sub.gx, sub.gy, hacked ? `${sub.name} ✓` : `[F] Hack ${sub.name}`, '#4ef2ff');
        }
      }
    }

    // 4) PYRAMID: 4 Mirror Obelisk Solar Beams + 3 Mirage Treasure Chests
    if (rk === 'PYRAMID') {
      const dirVec = [[0, -1], [1, 0], [0, 1], [-1, 0]];
      const aligned = nodes.obelisks.every((o) => prog.pyramidObelisks[o.idx] === o.targetDir);
      for (const ob of nodes.obelisks) {
        const sp = gridToWorld(ob.gx, ob.gy);
        const sy = getGroundScreenY(ob.gx, ob.gy, LAND_ELEV, 0) - 18;
        const d = prog.pyramidObelisks[ob.idx];
        const v = dirVec[d];
        const tp = gridToWorld(ob.gx + v[0] * 12, ob.gy + v[1] * 12);
        const ty = getGroundScreenY(ob.gx + v[0] * 12, ob.gy + v[1] * 12, LAND_ELEV, 0) - 18;
        ctx.strokeStyle = (d === ob.targetDir) ? 'rgba(255, 224, 96, 0.88)' : 'rgba(255, 190, 80, 0.42)';
        ctx.lineWidth = (d === ob.targetDir) ? 3 : 2;
        ctx.beginPath(); ctx.moveTo(sp.wx, sy); ctx.lineTo(tp.wx, ty); ctx.stroke();
        if (Math.hypot(hero.gx - ob.gx, hero.gy - ob.gy) <= 4.5) {
          drawNodeTag(ob.gx, ob.gy, `[F] Xoay ${ob.name}`, '#ffd166');
        }
      }
      if (aligned) {
        ctx.strokeStyle = 'rgba(255, 236, 120, 0.92)';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        nodes.obelisks.forEach((o, i) => {
          const p = gridToWorld(o.gx, o.gy);
          const y = getGroundScreenY(o.gx, o.gy, LAND_ELEV, 0) - 18;
          if (i === 0) ctx.moveTo(p.wx, y); else ctx.lineTo(p.wx, y);
        });
        const gp = gridToWorld(nodes.pyramidGate.gx, nodes.pyramidGate.gy);
        ctx.lineTo(gp.wx, getGroundScreenY(nodes.pyramidGate.gx, nodes.pyramidGate.gy, LAND_ELEV, 0) - 18);
        ctx.stroke();
      }
      const hour = (window.ATMOSPHERE && window.ATMOSPHERE.worldTime) ? window.ATMOSPHERE.worldTime.hour : 12;
      const isDusk = (hour >= 16 && hour <= 20);
      const mirageChestSpr = (window.GAME_ASSETS && window.GAME_ASSETS.interiorProps && window.GAME_ASSETS.interiorProps.int_treasure_chest && window.GAME_ASSETS.interiorProps.int_treasure_chest.img) || null;
      if (isDusk || rt.activeT.PYRAMID > 0) {
        for (const ch of nodes.mirageChests) {
          if (prog.mirageChests[ch.idx]) continue;
          const p = gridToWorld(ch.gx, ch.gy);
          const y = getGroundScreenY(ch.gx, ch.gy, LAND_ELEV, 0);
          if (mirageChestSpr) {
            ctx.save();
            ctx.globalAlpha = isDusk ? 0.95 : (0.45 + 0.25 * pulse);
            ctx.drawImage(mirageChestSpr, Math.round(p.wx - 15), Math.round(y - 26), 30, 30);
            ctx.restore();
          }
          if (Math.hypot(hero.gx - ch.gx, hero.gy - ch.gy) <= 4.2) drawNodeTag(ch.gx, ch.gy, `[F] Mở ${ch.name}`, '#ffd166');
        }
      }
    }

    // 5) FROST: 4 Ancient Braziers + Ember Torch Halo + 2 Ice Relic Chests
    if (rk === 'FROST') {
      if (rt.activeT.FROST > 0) {
        const hp = gridToWorld(hero.gx, hero.gy);
        const hy = getGroundScreenY(hero.gx, hero.gy, LAND_ELEV, 0) - 14;
        const warmSpr = window.ATMOSPHERE && window.ATMOSPHERE.GLOW_SPRITES && window.ATMOSPHERE.GLOW_SPRITES.warm;
        if (warmSpr) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.92;
          ctx.drawImage(warmSpr, Math.round(hp.wx - 58), Math.round(hy - 58), 116, 116);
          ctx.restore();
        }
      }
      const brazierSpr = (window.GAME_ASSETS && window.GAME_ASSETS.interiorProps && window.GAME_ASSETS.interiorProps.int_brazier_pillar && window.GAME_ASSETS.interiorProps.int_brazier_pillar.img) || null;
      const frostChestSpr = (window.GAME_ASSETS && window.GAME_ASSETS.interiorProps && window.GAME_ASSETS.interiorProps.int_treasure_chest && window.GAME_ASSETS.interiorProps.int_treasure_chest.img) || null;
      for (const br of nodes.braziers) {
        const p = gridToWorld(br.gx, br.gy);
        const y = getGroundScreenY(br.gx, br.gy, LAND_ELEV, 0);
        const lit = prog.frostBraziers[br.idx];
        if (brazierSpr) {
          const bh = 44, bw = Math.round((brazierSpr.width / Math.max(1, brazierSpr.height)) * bh);
          ctx.save();
          if (!lit) ctx.globalAlpha = 0.62;
          else if (window.ATMOSPHERE && window.ATMOSPHERE.GLOW_SPRITES) {
            ctx.drawImage(window.ATMOSPHERE.GLOW_SPRITES.warm, Math.round(p.wx - 36), Math.round(y - 54), 72, 72);
          }
          ctx.drawImage(brazierSpr, Math.round(p.wx - bw / 2), Math.round(y - bh + 4), bw, bh);
          ctx.restore();
        }
        if (Math.hypot(hero.gx - br.gx, hero.gy - br.gy) <= 4.5) {
          drawNodeTag(br.gx, br.gy, lit ? `${br.name} 🔥` : `[F] Thắp ${br.name}`, '#ff9b42');
        }
      }
      for (const ic of nodes.iceChests) {
        if (prog.iceChests[ic.idx]) continue;
        const p = gridToWorld(ic.gx, ic.gy);
        const y = getGroundScreenY(ic.gx, ic.gy, LAND_ELEV, 0);
        if (frostChestSpr) {
          ctx.save();
          if (window.ATMOSPHERE && window.ATMOSPHERE.GLOW_SPRITES) {
            ctx.drawImage(window.ATMOSPHERE.GLOW_SPRITES.cyan, Math.round(p.wx - 28), Math.round(y - 38), 56, 56);
          }
          ctx.drawImage(frostChestSpr, Math.round(p.wx - 15), Math.round(y - 26), 30, 30);
          ctx.restore();
        }
        if (Math.hypot(hero.gx - ic.gx, hero.gy - ic.gy) <= 4.0) drawNodeTag(ic.gx, ic.gy, `[F] Mở ${ic.name}`, '#8bf4ff');
      }
    }

    // 6) FOUNDRY: 3 Steam Valves (numbered 1-2-3) + 3 Rail Stations + Minecart
    if (rk === 'FOUNDRY') {
      for (const v of nodes.valves) {
        const p = gridToWorld(v.gx, v.gy);
        const y = getGroundScreenY(v.gx, v.gy, LAND_ELEV, 0);
        const open = v.idx < prog.foundryValves;
        const isNext = v.idx === prog.foundryValves;
        ctx.fillStyle = open ? '#58f287' : (isNext ? '#ffd166' : '#80758a');
        ctx.beginPath(); ctx.arc(p.wx, y - 10, 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#1c1926'; ctx.lineWidth = 1.5; ctx.stroke();
        if (!open) {
          ctx.fillStyle = `rgba(235, 245, 255, ${(0.35 + 0.3 * pulse).toFixed(2)})`;
          ctx.fillRect(Math.round(p.wx - 3), Math.round(y - 24 - pulse * 6), 6, 6);
        }
        if (Math.hypot(hero.gx - v.gx, hero.gy - v.gy) <= 4.5) {
          drawNodeTag(v.gx, v.gy, open ? `${v.name} ✓` : `[F] Mở ${v.name}`, '#ff8a3d');
        }
      }
      for (const st of nodes.stations) {
        const p = gridToWorld(st.gx, st.gy);
        const y = getGroundScreenY(st.gx, st.gy, LAND_ELEV, 0);
        ctx.fillStyle = 'rgba(255, 168, 72, 0.26)';
        ctx.beginPath(); ctx.ellipse(p.wx, y, 16, 8, 0, 0, Math.PI * 2); ctx.fill();
        if (Math.hypot(hero.gx - st.gx, hero.gy - st.gy) <= 4.2) {
          drawNodeTag(st.gx, st.gy, `[F] Lên Xe Goòng (${st.name})`, '#ffd166');
        }
      }
    }

    // FX particles
    for (const f of rt.fx) {
      const p = gridToWorld(f.gx, f.gy);
      const y = getGroundScreenY(f.gx, f.gy, LAND_ELEV, 0) - 10;
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.fillStyle = f.col;
      ctx.fillRect(Math.round(p.wx), Math.round(y), f.sz, f.sz);
    }
    ctx.restore();
  }

  function renderScreen(ctx, canvas, zone, now) {
    if (!zone || zone.isCave || zone.isInterior) return;
    const rk = zone.regionKey || zone.key;
    const W = canvas.width, H = canvas.height;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // 1) Cyber-Vision screen scanline filter
    if (rk === 'CYBER' && rt.cyberVisionOn) {
      ctx.fillStyle = 'rgba(26, 22, 76, 0.22)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(78, 242, 255, 0.05)';
      for (let y = (Math.floor(now * 0.04) % 6); y < H; y += 6) {
        ctx.fillRect(0, y, W, 1);
      }
    }

    // 2) Neon Rhythm Hack Minigame Bar (centered above bottom HUD)
    if (rt.hack) {
      const h = rt.hack;
      const bw = 260, bh = 54;
      const bx = Math.round(W / 2 - bw / 2), by = H - 140;
      ctx.fillStyle = '#1c1926';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = '#d6a25e'; ctx.lineWidth = 2;
      ctx.strokeRect(bx, by, bw, bh);

      ctx.font = 'bold 11px Consolas, monospace';
      ctx.fillStyle = '#4ef2ff'; ctx.textAlign = 'center';
      ctx.fillText(`HACK ${h.name.toUpperCase()} (${h.hits}/2) — [SPACE / F]`, W / 2, by + 16);

      const barX = bx + 18, barY = by + 28, barW = bw - 36, barH = 14;
      ctx.fillStyle = '#100d18'; ctx.fillRect(barX, barY, barW, barH);
      ctx.fillStyle = 'rgba(88, 242, 135, 0.55)';
      ctx.fillRect(Math.round(barX + barW * h.zoneStart), barY, Math.round(barW * (h.zoneEnd - h.zoneStart)), barH);
      const curX = Math.round(barX + barW * h.pos);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(curX - 2, barY - 2, 4, barH + 4);
    }

    // 3) Frost Slim Warmth Bar (only shown when warmth < 99% in Frost Citadel)
    if (rk === 'FROST' && rt.warmth < 99) {
      const bw = 156, bh = 18;
      const bx = 16, by = H - 64;
      ctx.fillStyle = 'rgba(28, 25, 38, 0.90)';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = '#d6a25e'; ctx.lineWidth = 1.5;
      ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, bh - 1);
      const col = rt.warmth > 50 ? '#ff9b42' : (rt.warmth > 25 ? '#ffd166' : '#5ef2ff');
      ctx.fillStyle = col;
      ctx.fillRect(bx + 4, by + 4, Math.round((bw - 8) * (rt.warmth / 100)), bh - 8);
      ctx.font = 'bold 9.5px Consolas, monospace';
      ctx.fillStyle = '#f3ead8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(`🔥 ĐỘ ẤM ${Math.round(rt.warmth)}%`, bx + bw / 2, by + bh / 2);
    }

    ctx.restore();
  }

  loadProgress();

  window.BIOME_MECHANICS = {
    SKILLS,
    SHARD_NAMES,
    prog,
    triggerQSkill,
    handleInteract,
    handleKeyForMinigame,
    update,
    renderWorld,
    renderScreen,
    getBiomeNodes,
    countSocketed,
    isHackOpen: () => !!rt.hack
  };
})();
