(() => {
  'use strict';

  /**
   * PROFESSIONAL SAVE MANAGER (save_manager.js — window.SAVE_MANAGER)
   * - Bundles ALL 'iso_*' localStorage keys into a single clean JSON snapshot.
   * - Supports Copy Save Code, Download .json file, Paste/Upload Import, and New Game Wipe.
   */

  function getAllIsoKeys() {
    const keys = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('iso_')) keys.push(k);
      }
    } catch (_) {}
    return keys.sort();
  }

  function hasExistingSave() {
    try {
      const keys = getAllIsoKeys();
      return keys.some((k) =>
        k.includes('world_state') || k.includes('inventory') || k.includes('rpg_save') || k.includes('level_system')
      );
    } catch (_) {
      return false;
    }
  }

  function exportJsonString() {
    const data = {};
    for (const k of getAllIsoKeys()) {
      try { data[k] = localStorage.getItem(k); } catch (_) {}
    }
    return JSON.stringify({
      game: 'ISO_PLAYGROUND',
      version: 11,
      exportedAt: new Date().toISOString(),
      keys: data
    }, null, 2);
  }

  function downloadSaveFile() {
    const json = exportJsonString();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const stamp = new Date().toISOString().slice(0, 10);
    a.download = `ISO_PLAYGROUND_save_${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return true;
  }

  function importFromJsonString(rawStr) {
    try {
      const parsed = JSON.parse(String(rawStr || '').trim());
      if (!parsed || typeof parsed !== 'object' || !parsed.keys || typeof parsed.keys !== 'object') {
        return { ok: false, error: 'Định dạng file Save không hợp lệ!' };
      }
      const entries = Object.entries(parsed.keys).filter(([k]) => typeof k === 'string' && k.startsWith('iso_'));
      if (entries.length === 0) {
        return { ok: false, error: 'File Save không chứa dữ liệu trò chơi!' };
      }
      // Clear previous iso_* save keys cleanly before restoring
      for (const oldK of getAllIsoKeys()) {
        try { localStorage.removeItem(oldK); } catch (_) {}
      }
      for (const [k, v] of entries) {
        if (typeof v === 'string') localStorage.setItem(k, v);
      }
      return { ok: true, count: entries.length };
    } catch (err) {
      return { ok: false, error: 'Lỗi đọc JSON: ' + (err && err.message ? err.message : 'Invalid JSON') };
    }
  }

  function wipeAllGameSave() {
    for (const k of getAllIsoKeys()) {
      // Preserve player's audio/keybind settings if desired? Full New Game wipes progression keys!
      if (k === 'iso_playground_settings_v1' || k === 'iso_keybinds_v1') continue;
      try { localStorage.removeItem(k); } catch (_) {}
    }
  }

  function openModal(onToast) {
    let ov = document.getElementById('save-mgr-modal');
    if (ov) ov.remove();
    ov = document.createElement('div');
    ov.id = 'save-mgr-modal';
    ov.innerHTML = `
      <div class="rpg-modal-card" style="width:min(580px,94vw);">
        <div class="rpg-m-head">
          <span>💾 QUẢN LÝ SAVE GAME (EXPORT / IMPORT)</span>
          <button class="rpg-m-x" id="sm-close">✕ [Esc]</button>
        </div>
        <div class="rpg-m-body">
          <div style="font-size:11.5px;color:#d6cde3;line-height:1.45;">
            Xuất toàn bộ tiến trình (Nhân vật, Túi đồ, Rương Kho, Cấp độ, Boss, Cường hóa) ra file <b>.json</b> hoặc copy mã để chuyển sang máy khác:
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin:4px 0;">
            <button class="rpg-act-btn" id="sm-download">⬇ Tải File .JSON</button>
            <button class="rpg-act-btn" id="sm-copy">📋 Copy Mã Save</button>
            <label class="rpg-act-btn" style="display:inline-flex;align-items:center;cursor:pointer;">
              ⬆ Chọn File .JSON <input type="file" id="sm-file" accept=".json,application/json" style="display:none;" />
            </label>
          </div>
          <textarea id="sm-textarea" class="sm-textarea" placeholder="Dán mã JSON Save vào đây rồi bấm Nạp Save..."></textarea>
          <div style="display:flex;gap:8px;justify-content:flex-end;">
            <button class="rpg-act-btn" id="sm-import">📥 Nạp Save &amp; Tải Lại Game</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(ov);
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) ov.remove(); });
    ov.querySelector('#sm-close').onclick = () => ov.remove();

    const ta = ov.querySelector('#sm-textarea');
    ta.value = exportJsonString();

    ov.querySelector('#sm-download').onclick = () => {
      downloadSaveFile();
      if (onToast) onToast('💾 Đã tải xuống file Save!', 'Lưu giữ file .json này để khôi phục bất cứ lúc nào.');
    };
    ov.querySelector('#sm-copy').onclick = () => {
      ta.value = exportJsonString();
      ta.select();
      try { navigator.clipboard.writeText(ta.value); } catch (_) { document.execCommand('copy'); }
      if (onToast) onToast('📋 Đã Copy mã Save!', 'Có thể dán lưu vào Notepad hoặc gửi qua máy khác.');
    };
    ov.querySelector('#sm-file').onchange = (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => { ta.value = String(reader.result || ''); };
      reader.readAsText(f);
    };
    ov.querySelector('#sm-import').onclick = () => {
      const res = importFromJsonString(ta.value);
      if (!res.ok) {
        if (onToast) onToast('⚠ Lỗi Nạp Save', res.error);
        return;
      }
      if (onToast) onToast('✅ Nạp Save Thành Công!', `Đã khôi phục ${res.count} mục dữ liệu — đang tải lại...`);
      setTimeout(() => location.reload(), 650);
    };
  }

  window.SAVE_MANAGER = {
    hasExistingSave,
    exportJsonString,
    downloadSaveFile,
    importFromJsonString,
    wipeAllGameSave,
    openModal
  };
})();
