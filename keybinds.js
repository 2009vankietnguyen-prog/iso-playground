(() => {
  'use strict';

  /**
   * COMPLETE KEYBINDS MANAGER (keybinds.js — window.KEYBINDS)
   * - 27 configurable actions across 3 groups (Movement & Combat, Hotbar 1-8, UI & Dev Tools).
   * - Persists to localStorage ('iso_keybinds_v1').
   * - Smart Swap Conflict Resolution: assigning a key already used by another action swaps them cleanly.
   * - Dynamic UI Key Label Sync: updates Dock badges, Hotbar numbers, Quest/HUD hints immediately without F5!
   */

  const STORAGE_KEY = 'iso_keybinds_v1';

  const GROUPS = [
    { id: 'movement_combat', vi: 'Di chuyển & Chiến đấu', en: 'Movement & Combat' },
    { id: 'hotbar',          vi: 'Thanh Công Cụ (Hotbar)', en: 'Hotbar Slots (1–8)' },
    { id: 'ui_dev',          vi: 'Giao diện & Công cụ Dev', en: 'UI & Developer Tools' }
  ];

  const ACTIONS = [
    // Group 1: Movement & Combat
    { id: 'moveUp',      group: 'movement_combat', def: 'KeyW',      vi: 'Đi Lên',                 en: 'Move Up' },
    { id: 'moveDown',    group: 'movement_combat', def: 'KeyS',      vi: 'Đi Xuống',               en: 'Move Down' },
    { id: 'moveLeft',    group: 'movement_combat', def: 'KeyA',      vi: 'Đi Trái',                en: 'Move Left' },
    { id: 'moveRight',   group: 'movement_combat', def: 'KeyD',      vi: 'Đi Phải',                en: 'Move Right' },
    { id: 'sprint',      group: 'movement_combat', def: 'ShiftLeft', vi: 'Chạy nhanh',             en: 'Sprint' },
    { id: 'dodge',       group: 'movement_combat', def: 'Space',     vi: 'Lướt né (Dodge)',        en: 'Dodge Roll' },
    { id: 'interact',    group: 'movement_combat', def: 'KeyF',      vi: 'Tương tác (Cửa/NPC/Cây)',en: 'Interact' },
    { id: 'biomeSkill',  group: 'movement_combat', def: 'KeyQ',      vi: 'Kỹ năng Biome',          en: 'Biome Skill' },
    { id: 'attackKey',   group: 'movement_combat', def: 'KeyK',      vi: 'Tấn công / Dùng nhanh',  en: 'Keyboard Attack' },
    { id: 'skill1',      group: 'movement_combat', def: 'KeyZ',      vi: 'Kỹ năng Ô 1 (Z)',        en: 'Hero Skill Slot 1' },
    { id: 'skill2',      group: 'movement_combat', def: 'KeyX',      vi: 'Kỹ năng Ô 2 (X)',        en: 'Hero Skill Slot 2' },
    { id: 'skill3',      group: 'movement_combat', def: 'KeyC',      vi: 'Kỹ năng Ô 3 (C)',        en: 'Hero Skill Slot 3' },
    { id: 'skill4',      group: 'movement_combat', def: 'KeyV',      vi: 'Kỹ năng Ô 4 (V)',        en: 'Hero Skill Slot 4' },
    { id: 'skill5',      group: 'movement_combat', def: 'KeyR',      vi: 'Kỹ năng Ô 5 (R)',        en: 'Hero Skill Slot 5' },

    // Group 2: Hotbar 1-8
    { id: 'hotbar1', group: 'hotbar', def: 'Digit1', vi: 'Ô Hotbar 1', en: 'Hotbar Slot 1' },
    { id: 'hotbar2', group: 'hotbar', def: 'Digit2', vi: 'Ô Hotbar 2', en: 'Hotbar Slot 2' },
    { id: 'hotbar3', group: 'hotbar', def: 'Digit3', vi: 'Ô Hotbar 3', en: 'Hotbar Slot 3' },
    { id: 'hotbar4', group: 'hotbar', def: 'Digit4', vi: 'Ô Hotbar 4', en: 'Hotbar Slot 4' },
    { id: 'hotbar5', group: 'hotbar', def: 'Digit5', vi: 'Ô Hotbar 5', en: 'Hotbar Slot 5' },
    { id: 'hotbar6', group: 'hotbar', def: 'Digit6', vi: 'Ô Hotbar 6', en: 'Hotbar Slot 6' },
    { id: 'hotbar7', group: 'hotbar', def: 'Digit7', vi: 'Ô Hotbar 7', en: 'Hotbar Slot 7' },
    { id: 'hotbar8', group: 'hotbar', def: 'Digit8', vi: 'Ô Hotbar 8', en: 'Hotbar Slot 8' },

    // Group 3: UI & Developer Tools
    { id: 'inventory',   group: 'ui_dev', def: 'KeyE',   vi: 'Túi đồ & Di vật',        en: 'Inventory & Relics' },
    { id: 'quests',      group: 'ui_dev', def: 'KeyL',   vi: 'Nhật ký Nhiệm vụ',       en: 'Quest Journal' },
    { id: 'journal',     group: 'ui_dev', def: 'KeyJ',   vi: 'Sổ tay Thế giới',        en: 'World Journal' },
    { id: 'fullMap',     group: 'ui_dev', def: 'Tab',    vi: 'Bản đồ lớn (Full Map)',  en: 'Full Map' },
    { id: 'worldHub',    group: 'ui_dev', def: 'KeyM',   vi: 'Chọn Thế Giới (Hub)',    en: 'World Hub' },
    { id: 'toggleHud',   group: 'ui_dev', def: 'KeyH',   vi: 'Ẩn / Hiện HUD',          en: 'Hide / Show HUD' },
    { id: 'settings',    group: 'ui_dev', def: 'KeyO',   vi: 'Cài đặt hệ thống',       en: 'Settings' },
    { id: 'debugF3',     group: 'ui_dev', def: 'F3',     vi: 'Debug Hitbox & Cửa',     en: 'Debug Hitboxes' },
    { id: 'devPanel',    group: 'ui_dev', def: 'F4',     vi: 'Bảng Dev Teleport',      en: 'Dev Teleport Panel' },
    { id: 'zoomFullMap', group: 'ui_dev', def: 'Digit0', vi: 'Zoom Toàn Bản Đồ',       en: 'Full-Map Fit Zoom' }
  ];

  const ACTION_MAP = Object.fromEntries(ACTIONS.map((a) => [a.id, a]));
  const DEFAULTS = Object.fromEntries(ACTIONS.map((a) => [a.id, a.def]));

  const bindings = Object.assign({}, DEFAULTS);
  const pressedCodes = new Set();
  const listeners = [];
  let capturing = false;

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          for (const a of ACTIONS) {
            if (typeof parsed[a.id] === 'string' && parsed[a.id]) {
              bindings[a.id] = parsed[a.id];
            }
          }
        }
      }
    } catch (_) {}
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bindings));
    } catch (_) {}
  }

  function codeToLabel(code) {
    if (!code) return '?';
    if (code.startsWith('Key')) return code.slice(3);
    if (code.startsWith('Digit')) return code.slice(5);
    if (code.startsWith('Numpad')) return 'Num' + code.slice(6);
    const map = {
      Space: 'Space',
      ShiftLeft: 'Shift',
      ShiftRight: 'RShift',
      ControlLeft: 'Ctrl',
      ControlRight: 'RCtrl',
      AltLeft: 'Alt',
      AltRight: 'RAlt',
      Tab: 'Tab',
      Backquote: '`',
      Minus: '-',
      Equal: '=',
      BracketLeft: '[',
      BracketRight: ']',
      Semicolon: ';',
      Quote: "'",
      Comma: ',',
      Period: '.',
      Slash: '/',
      Backslash: '\\',
      ArrowUp: '↑',
      ArrowDown: '↓',
      ArrowLeft: '←',
      ArrowRight: '→',
      Enter: 'Enter',
      Backspace: 'Bksp'
    };
    return map[code] || code;
  }

  function getCode(actionId) {
    return bindings[actionId] || DEFAULTS[actionId] || '';
  }

  function getLabel(actionId) {
    return codeToLabel(getCode(actionId));
  }

  function normalizeEventCode(e) {
    if (!e) return '';
    if (e.code) return e.code;
    const k = (e.key || '').toLowerCase();
    if (k.length === 1 && k >= 'a' && k <= 'z') return 'Key' + k.toUpperCase();
    if (k.length === 1 && k >= '0' && k <= '9') return 'Digit' + k;
    if (e.key === ' ') return 'Space';
    if (e.key === 'Tab') return 'Tab';
    if (e.key === 'Shift') return 'ShiftLeft';
    return e.key || '';
  }

  function isAction(e, actionId) {
    if (!e || capturing) return false;
    const code = normalizeEventCode(e);
    const bound = getCode(actionId);
    if (!bound) return false;
    if (code === bound) return true;
    // Friendly ergonomic aliases (ShiftRight matches ShiftLeft; Backquote also toggles zoomFullMap when Digit0 is bound)
    if (bound === 'ShiftLeft' && code === 'ShiftRight') return true;
    if (actionId === 'zoomFullMap' && bound === 'Digit0' && code === 'Backquote') return true;
    return false;
  }

  function isDown(actionId) {
    if (capturing) return false;
    const bound = getCode(actionId);
    if (pressedCodes.has(bound)) return true;
    if (bound === 'ShiftLeft' && pressedCodes.has('ShiftRight')) return true;
    // Built-in Arrow key ergonomic fallback for movement
    if (actionId === 'moveUp'    && pressedCodes.has('ArrowUp'))    return true;
    if (actionId === 'moveDown'  && pressedCodes.has('ArrowDown'))  return true;
    if (actionId === 'moveLeft'  && pressedCodes.has('ArrowLeft'))  return true;
    if (actionId === 'moveRight' && pressedCodes.has('ArrowRight')) return true;
    return false;
  }

  function getSkillSlotFromEvent(e) {
    if (!e || capturing) return -1;
    for (let i = 1; i <= 5; i++) {
      if (isAction(e, `skill${i}`)) return i - 1;
    }
    return -1;
  }

  function getHotbarSlotFromEvent(e) {
    if (!e || capturing) return -1;
    for (let i = 1; i <= 8; i++) {
      if (isAction(e, `hotbar${i}`)) return i - 1;
    }
    return -1;
  }

  function rebind(actionId, newCode) {
    if (!ACTION_MAP[actionId] || !newCode || newCode === 'Escape') {
      return { ok: false, reason: 'invalid' };
    }
    const oldCode = bindings[actionId];
    if (oldCode === newCode) return { ok: true, swapped: null, code: newCode };

    let swapped = null;
    for (const a of ACTIONS) {
      if (a.id !== actionId && bindings[a.id] === newCode) {
        bindings[a.id] = oldCode;
        swapped = a.id;
        break;
      }
    }
    bindings[actionId] = newCode;
    save();
    notifyChange();
    return { ok: true, swapped, oldCode, code: newCode };
  }

  function resetDefaults() {
    for (const a of ACTIONS) bindings[a.id] = a.def;
    save();
    notifyChange();
  }

  function setCapturing(flag) {
    capturing = !!flag;
    if (capturing) pressedCodes.clear();
  }

  function onChange(fn) {
    if (typeof fn === 'function') listeners.push(fn);
  }

  /**
   * Sync ALL live DOM keycap badges across Dock, Hotbar, Quest Tracker, HUD, Restore UI, etc.
   */
  function syncDomLabels() {
    if (typeof document === 'undefined') return;
    // 1) Action Dock icon badges
    const dockMap = [
      ['#dock-btn-q .dock-k',        'biomeSkill'],
      ['#dock-btn-inv .dock-k',      'inventory'],
      ['#dock-btn-quests .dock-k',   'quests'],
      ['#dock-btn-journal .dock-k',  'journal'],
      ['#dock-btn-map .dock-k',      'fullMap'],
      ['#dock-btn-hub .dock-k',      'worldHub'],
      ['#dock-btn-hide .dock-k',     'toggleHud'],
      ['#dock-btn-settings .dock-k', 'settings']
    ];
    for (const [sel, act] of dockMap) {
      const el = document.querySelector(sel);
      if (el) el.textContent = getLabel(act);
    }
    // 2) Any generic [data-kb-action] keycap
    document.querySelectorAll('[data-kb-action]').forEach((el) => {
      const act = el.getAttribute('data-kb-action');
      if (act && ACTION_MAP[act]) el.textContent = getLabel(act);
    });
    // 3) Quest Tracker header badge
    const qtKey = document.querySelector('#quest-tracker .qt-key');
    if (qtKey) qtKey.textContent = getLabel('quests');
    // 4) Restore UI pill
    const resSpan = document.querySelector('#btn-restore-ui span');
    if (resSpan) resSpan.textContent = `[${getLabel('toggleHud')}]`;
    // 5) Re-render Hotbar numbers (1..8 -> custom keys!)
    if (window.HOTBAR_SYSTEM && window.HOTBAR_SYSTEM.renderDockHotbar) {
      window.HOTBAR_SYSTEM.renderDockHotbar(true);
    }
    if (window.DEV_TOOLS && window.DEV_TOOLS.isOpen && window.DEV_TOOLS.isOpen()) {
      window.DEV_TOOLS.setOpen(true);
    }
  }

  function notifyChange() {
    syncDomLabels();
    for (const fn of listeners) {
      try { fn(bindings); } catch (_) {}
    }
  }

  // Track live pressed keys globally (cleared on window blur)
  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', (e) => {
      if (capturing) return;
      const code = normalizeEventCode(e);
      if (code) pressedCodes.add(code);
    }, true);
    window.addEventListener('keyup', (e) => {
      const code = normalizeEventCode(e);
      if (code) pressedCodes.delete(code);
    }, true);
    window.addEventListener('blur', () => pressedCodes.clear());
    window.addEventListener('DOMContentLoaded', () => setTimeout(syncDomLabels, 60));
  }

  load();

  window.KEYBINDS = {
    GROUPS,
    ACTIONS,
    ACTION_MAP,
    DEFAULTS,
    bindings,
    load,
    save,
    getCode,
    getLabel,
    codeToLabel,
    isAction,
    isDown,
    getHotbarSlotFromEvent,
    getSkillSlotFromEvent,
    rebind,
    resetDefaults,
    setCapturing,
    isCapturing: () => capturing,
    onChange,
    syncDomLabels
  };
})();
